import type { VdsCategoryCode } from "../constants/procConstants";
import { checkFuelIssueAgainstCeiling } from "../utils/fuelCeilingCalc";
import {
  checkAbnormallyLowTender,
  checkNoaEligibility,
  detectPackageSplitting,
  getDofpApprovingTier,
  isValidTenderValidity,
  validateRule78Window,
} from "../utils/pprRulesEngine";
import { calculateVendorBillBreakdown } from "../utils/vdsAitCalc";
import { appendProcAuditLog, getProcDb, updateProcDb } from "./mockProcDb";
import type {
  AppPackage,
  BeneficialOwner,
  PurchaseRequisition,
  TenderClarification,
} from "../types/procurement.types";
import type { Contract, VendorBill } from "../types/contract.types";
import type { FixedAsset } from "../types/asset.types";
import type { VehicleRecord, VendorProfile } from "../types/vehicle.types";

type OpResult<T = undefined> = { ok: boolean; data?: T; error?: string };

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/* ────────────────────── PLANNING ────────────────────── */

export function createAppPackage(
  params: Omit<AppPackage, "id" | "stage" | "approvingTier" | "splittingAlertFlag">,
  actorName: string,
  actorRole: string,
): OpResult<AppPackage> {
  if (!params.packageCode.trim() || !params.title.trim()) {
    return { ok: false, error: "Package code and title are required." };
  }
  if (!params.strategyNoteRule24.trim()) {
    return { ok: false, error: "PPR 2025 Rule 24 Procurement Strategy note is required." };
  }
  if (!isValidTenderValidity(params.tenderValidityDays)) {
    return { ok: false, error: "Tender validity must be between 60 and 150 days under PPR 2025." };
  }
  const db = getProcDb();
  if (db.packages.some((p) => p.packageCode.toLowerCase() === params.packageCode.trim().toLowerCase())) {
    return { ok: false, error: `Package code ${params.packageCode} already exists.` };
  }
  const pkg: AppPackage = {
    ...params,
    id: `pkg-${Date.now()}`,
    packageCode: params.packageCode.trim(),
    title: params.title.trim(),
    stage: "APP_PLANNED",
    approvingTier: getDofpApprovingTier(params.estimatedCostExclVat),
    splittingAlertFlag: false,
  };
  updateProcDb((curr) =>
    appendProcAuditLog(
      { ...curr, packages: [pkg, ...curr.packages] },
      {
        actorName,
        actorRole,
        action: "APP_PACKAGE_CREATED",
        category: "GENERAL",
        entityRef: pkg.packageCode,
        summary: `Created APP package "${pkg.title}" (৳${pkg.estimatedCostExclVat.toLocaleString()}, tier ${pkg.approvingTier}).`,
      },
    ),
  );
  return { ok: true, data: pkg };
}

export function createRequisition(
  params: Omit<PurchaseRequisition, "id" | "reqNo" | "status" | "createdAt" | "splittingWarning">,
  actorName: string,
  actorRole: string,
): OpResult<PurchaseRequisition> {
  if (!params.itemSummary.trim()) return { ok: false, error: "Item summary is required." };
  const db = getProcDb();
  const req: PurchaseRequisition = {
    ...params,
    id: `req-${Date.now()}`,
    reqNo: `PR-${new Date().getFullYear()}-${String(db.requisitions.length + 1).padStart(3, "0")}`,
    status: "SUBMITTED",
    createdAt: todayIso(),
  };
  const nextList = [req, ...db.requisitions];
  const flagged = detectPackageSplitting(nextList, db.settings.rfqMaxBdt);
  const splittingWarning = flagged.has(req.id);
  const saved: PurchaseRequisition = { ...req, splittingWarning };

  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        requisitions: [saved, ...curr.requisitions].map((r) =>
          flagged.has(r.id) ? { ...r, splittingWarning: true } : r,
        ),
      },
      {
        actorName,
        actorRole,
        action: splittingWarning ? "REQUISITION_SPLITTING_ALERT" : "REQUISITION_CREATED",
        category: splittingWarning ? "STATUTORY_BLOCK" : "GENERAL",
        entityRef: saved.reqNo,
        summary: splittingWarning
          ? `Splitting warning triggered for "${saved.itemSummary}".`
          : `Submitted ${saved.reqType} requisition.`,
      },
    ),
  );
  return { ok: true, data: saved };
}

export function recordSealedEstimateAccess(packageCode: string, actorName: string, actorRole: string) {
  updateProcDb((curr) =>
    appendProcAuditLog(curr, {
      actorName,
      actorRole,
      action: "ESTIMATE_REVEALED",
      category: "BID_ACCESS",
      entityRef: packageCode,
      summary: `Viewed Sealed Official Cost Estimate for ${packageCode}.`,
    }),
  );
}

/* ────────────────────── TENDERING ────────────────────── */

export function publishTenderEgp(params: {
  packageId: string;
  egpTenderId: string;
  publishDate: string;
  submissionDeadline: string;
  tenderValidityDays: number;
  isEmergency?: boolean;
  actorName: string;
  actorRole: string;
}): OpResult {
  const db = getProcDb();
  const pkg = db.packages.find((p) => p.id === params.packageId);
  if (!pkg) return { ok: false, error: "Package not found." };
  if (!params.egpTenderId.trim()) return { ok: false, error: "e-GP Tender ID is required." };
  if (!isValidTenderValidity(params.tenderValidityDays)) {
    return { ok: false, error: "PPR 2025 requires Tender Validity between 60 and 150 days." };
  }
  const win = validateRule78Window({
    publishDate: params.publishDate,
    submissionDeadline: params.submissionDeadline,
    estimatedValueBdt: pkg.estimatedCostExclVat,
    method: pkg.method,
    isEmergency: params.isEmergency,
  });
  if (!win.valid) {
    updateProcDb((curr) =>
      appendProcAuditLog(curr, {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "RULE_78_BLOCK",
        category: "STATUTORY_BLOCK",
        entityRef: pkg.packageCode,
        summary: win.reason || "Rule 78(4) minimum advertisement window violated.",
      }),
    );
    return { ok: false, error: win.reason };
  }
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        packages: curr.packages.map((p) =>
          p.id === pkg.id
            ? {
                ...p,
                egpTenderId: params.egpTenderId.trim(),
                publishDate: params.publishDate,
                submissionDeadline: params.submissionDeadline,
                tenderValidityDays: params.tenderValidityDays,
                stage: "PUBLISHED_EGP",
              }
            : p,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "TENDER_PUBLISHED_EGP",
        category: "GENERAL",
        entityRef: pkg.packageCode,
        summary: `Published ${params.egpTenderId} (${win.actualDays}d window, valid ${params.tenderValidityDays}d).`,
      },
    ),
  );
  return { ok: true };
}

export function addClarification(
  payload: Omit<TenderClarification, "id" | "issuedAt">,
  actorName: string,
  actorRole: string,
): OpResult {
  if (!payload.text.trim()) return { ok: false, error: "Clarification text is required." };
  const entry: TenderClarification = {
    ...payload,
    id: `clr-${Date.now()}`,
    issuedAt: todayIso(),
  };
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        clarifications: [entry, ...curr.clarifications],
        packages:
          payload.type === "TIME_EXTENSION" && payload.newDeadline
            ? curr.packages.map((p) =>
                p.id === payload.packageId ? { ...p, submissionDeadline: payload.newDeadline } : p,
              )
            : curr.packages,
      },
      {
        actorName,
        actorRole,
        action: `TENDER_${payload.type}`,
        category: "GENERAL",
        entityRef: payload.packageId,
        summary: `${payload.referenceClause}: ${payload.text.slice(0, 80)}`,
      },
    ),
  );
  return { ok: true };
}

export function evaluateBid(params: {
  bidId: string;
  responsiveness: "RESPONSIVE" | "NON_RESPONSIVE";
  coiSigned: boolean;
  reason?: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (!params.coiSigned) {
    return { ok: false, error: "TEC/PEC Conflict of Interest (COI) declaration must be signed first." };
  }
  const db = getProcDb();
  const bid = db.bids.find((b) => b.id === params.bidId);
  if (!bid) return { ok: false, error: "Bid not found." };
  const vendor = db.vendors.find((v) => v.id === bid.vendorId);
  if (params.responsiveness === "RESPONSIVE" && vendor?.debarmentStatus === "DEBARRED") {
    return {
      ok: false,
      error: `Blocked: ${vendor.vendorName} is BPPA-debarred (${vendor.debarmentRef || "Active"}). Cannot mark Responsive.`,
    };
  }
  const pkg = db.packages.find((p) => p.id === bid.packageId);
  const alt = checkAbnormallyLowTender(bid.readOutPriceBdt, pkg?.estimatedCostExclVat || 0);

  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        bids: curr.bids.map((b) =>
          b.id === bid.id
            ? {
                ...b,
                responsiveness: params.responsiveness,
                isAbnormallyLow: alt.isAlt,
                debarmentPassed: vendor?.debarmentStatus !== "DEBARRED",
                reason: params.reason,
              }
            : b,
        ),
        packages: curr.packages.map((p) =>
          p.id === bid.packageId
            ? {
                ...p,
                altCheckTriggered: p.altCheckTriggered || alt.isAlt,
                coiSignedBy: Array.from(new Set([...(p.coiSignedBy || []), params.actorName])),
              }
            : p,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "BID_EVALUATED",
        category: "GENERAL",
        entityRef: pkg?.packageCode || bid.id,
        summary: `Marked ${vendor?.vendorName || bid.vendorId} ${params.responsiveness}${alt.isAlt ? " (ALT <80% flagged)" : ""}.`,
      },
    ),
  );
  return { ok: true };
}

export function issueNoa(params: {
  packageId: string;
  awardedVendorId: string;
  awardValueBdt: number;
  beneficialOwners: BeneficialOwner[];
  actorName: string;
  actorRole: string;
}): OpResult {
  const db = getProcDb();
  const pkg = db.packages.find((p) => p.id === params.packageId);
  if (!pkg) return { ok: false, error: "Package not found." };
  const elig = checkNoaEligibility(pkg);
  if (!elig.allowed) {
    return { ok: false, error: elig.reasons.join(" ") };
  }
  if (!params.beneficialOwners.length) {
    return { ok: false, error: "PPR 2025 requires Beneficial Ownership disclosure before issuing NOA." };
  }
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        packages: curr.packages.map((p) =>
          p.id === pkg.id
            ? {
                ...p,
                stage: "NOA_ISSUED",
                noaIssueDate: todayIso(),
                awardedVendorId: params.awardedVendorId,
                awardValueBdt: params.awardValueBdt,
                beneficialOwners: params.beneficialOwners,
              }
            : p,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "NOA_ISSUED",
        category: "GENERAL",
        entityRef: pkg.packageCode,
        summary: `Issued NOA (৳${params.awardValueBdt.toLocaleString()}) with Beneficial Ownership record.`,
      },
    ),
  );
  return { ok: true };
}

export function fileBidderComplaint(params: {
  packageId: string;
  complainantVendorId: string;
  stage: "PE" | "HOPE" | "REVIEW_PANEL";
  grounds: string;
  pausesAward: boolean;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (params.grounds.trim().length < 15) {
    return { ok: false, error: "Complaint grounds must be at least 15 characters." };
  }
  const db = getProcDb();
  const cmpNo = `CMP-${new Date().getFullYear()}-${String(db.complaints.length + 1).padStart(2, "0")}`;
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        complaints: [
          {
            id: `cmp-${Date.now()}`,
            complaintNo: cmpNo,
            packageId: params.packageId,
            complainantVendorId: params.complainantVendorId,
            stage: params.stage,
            grounds: params.grounds.trim(),
            pausesAward: params.pausesAward,
            status: "OPEN",
            filedAt: todayIso(),
          },
          ...curr.complaints,
        ],
        packages: params.pausesAward
          ? curr.packages.map((p) =>
              p.id === params.packageId ? { ...p, stage: "COMPLAINT_PAUSED" } : p,
            )
          : curr.packages,
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "COMPLAINT_FILED",
        category: "STATUTORY_BLOCK",
        entityRef: cmpNo,
        summary: `Complaint filed at ${params.stage} stage${params.pausesAward ? " (award paused)" : ""}.`,
      },
    ),
  );
  return { ok: true };
}

/* ────────────────────── CONTRACTS & BILLING ────────────────────── */

export function createContract(
  payload: Omit<Contract, "id" | "status" | "milestones" | "acceptedQtyRatio">,
  actorName: string,
  actorRole: string,
): OpResult {
  if (!payload.contractNo.trim()) return { ok: false, error: "Contract No is required." };
  if (payload.completionDate <= payload.signingDate) {
    return { ok: false, error: "Completion date must be after signing date." };
  }
  const cnt: Contract = {
    ...payload,
    id: `cnt-${Date.now()}`,
    status: "ACTIVE",
    acceptedQtyRatio: 0,
    milestones: [
      { id: `ms-${Date.now()}`, title: "Final Delivery & Acceptance", dueDate: payload.completionDate, amountPct: 100, status: "PENDING" },
    ],
  };
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        contracts: [cnt, ...curr.contracts],
        packages: curr.packages.map((p) =>
          p.id === payload.packageId ? { ...p, stage: "CONTRACT_SIGNED" } : p,
        ),
      },
      {
        actorName,
        actorRole,
        action: "CONTRACT_SIGNED",
        category: "GENERAL",
        entityRef: cnt.contractNo,
        summary: `Signed contract ${cnt.contractNo} (৳${cnt.contractValueBdt.toLocaleString()}).`,
      },
    ),
  );
  return { ok: true };
}

export function submitVendorBill(params: {
  contractId: string;
  billType: VendorBill["billType"];
  linkedGrnRef: string;
  grossAmountBdt: number;
  billedQtyRatio: number;
  daysDelayed: number;
  vdsCategory: VdsCategoryCode;
  aitRatePct: number;
  actorName: string;
  actorRole: string;
}): OpResult<VendorBill> {
  const db = getProcDb();
  const cnt = db.contracts.find((c) => c.id === params.contractId);
  if (!cnt) return { ok: false, error: "Contract not found." };
  if (params.billedQtyRatio > cnt.acceptedQtyRatio + 0.001) {
    return {
      ok: false,
      error: `3-Way Match blocked: Billed qty (${Math.round(params.billedQtyRatio * 100)}%) exceeds accepted GRN/Measurement (${Math.round(cnt.acceptedQtyRatio * 100)}%).`,
    };
  }
  const vendor = db.vendors.find((v) => v.id === cnt.vendorId);
  const breakdown = calculateVendorBillBreakdown({
    grossAmountBdt: params.grossAmountBdt,
    daysDelayed: params.daysDelayed,
    ldDailyRatePct: cnt.ldDailyRatePct,
    ldMaxPct: cnt.ldMaxPct,
    retentionPct: cnt.retentionPct,
    vdsCategory: params.vdsCategory,
    aitRatePct: params.aitRatePct,
    isRegisteredStartup: vendor?.isRegisteredStartup,
  });
  const bill: VendorBill = {
    id: `bill-${Date.now()}`,
    billNo: `BILL-${new Date().getFullYear()}-${String(db.bills.length + 101)}`,
    contractId: cnt.id,
    vendorId: cnt.vendorId,
    billType: params.billType,
    linkedGrnRef: params.linkedGrnRef.trim() || "GRN-PENDING",
    daysDelayed: params.daysDelayed,
    billedQtyRatio: params.billedQtyRatio,
    breakdown,
    mushak66No: `M66-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000 + 1000))}`,
    status: "MATCHED",
    submittedAt: todayIso(),
  };
  updateProcDb((curr) =>
    appendProcAuditLog(
      { ...curr, bills: [bill, ...curr.bills] },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "VENDOR_BILL_MATCHED",
        category: "GENERAL",
        entityRef: bill.billNo,
        summary: `3-Way Matched bill (Gross ৳${breakdown.grossAmountBdt.toLocaleString()} → Net ৳${breakdown.netPayableBdt.toLocaleString()}, VDS ${breakdown.vdsRatePct}%).`,
      },
    ),
  );
  return { ok: true, data: bill };
}

export function approveVendorBill(billId: string, actorName: string, actorRole: string): OpResult {
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        bills: curr.bills.map((b) => (b.id === billId ? { ...b, status: "PAID" } : b)),
      },
      {
        actorName,
        actorRole,
        action: "BILL_APPROVED_PAID",
        category: "GENERAL",
        entityRef: billId,
        summary: "Approved & marked bill PAID with Mushak-6.6 VDS certificate.",
      },
    ),
  );
  return { ok: true };
}

/* ────────────────────── STORE & ASSETS ────────────────────── */

export function createGrn(params: {
  contractNo: string;
  challanNo: string;
  storeName: string;
  itemSummary: string;
  orderedQty: number;
  receivedQty: number;
  acceptedQty: number;
  unitCostBdt: number;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (params.acceptedQty > params.receivedQty) {
    return { ok: false, error: "Accepted qty cannot exceed received qty." };
  }
  const db = getProcDb();
  const autoCapitalized = params.unitCostBdt >= db.settings.capitalizationThresholdBdt;
  const grnNo = `GRN-${new Date().getFullYear()}-${String(db.grns.length + 1).padStart(3, "0")}`;
  const newAssets: FixedAsset[] = autoCapitalized
    ? [
        {
          id: `ast-${Date.now()}`,
          assetCode: `AST-${new Date().getFullYear()}-${String(db.assets.length + 1).padStart(4, "0")}`,
          name: params.itemSummary,
          assetClass: "OFFICE_APPLIANCE",
          purchaseCostBdt: params.unitCostBdt * params.acceptedQty,
          accumulatedDepBdt: 0,
          netBookValueBdt: params.unitCostBdt * params.acceptedQty,
          usefulLifeYears: 5,
          purchaseDate: todayIso(),
          locationRoom: params.storeName,
          custodianName: params.actorName,
          serialNo: `SN-${Date.now().toString().slice(-6)}`,
          condition: "GOOD",
          status: "ACTIVE",
        },
      ]
    : [];

  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        grns: [
          {
            id: `grn-${Date.now()}`,
            grnNo,
            ...params,
            autoCapitalized,
            receivedAt: todayIso(),
          },
          ...curr.grns,
        ],
        assets: [...newAssets, ...curr.assets],
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "GRN_RECORDED",
        category: "GENERAL",
        entityRef: grnNo,
        summary: `Accepted ${params.acceptedQty} unit(s) of ${params.itemSummary}${autoCapitalized ? " (auto-capitalized into Asset Register)" : ""}.`,
      },
    ),
  );
  return { ok: true };
}

export function issueStockVoucher(params: {
  voucherType: "ISSUE" | "RETURN" | "TRANSFER";
  itemId: string;
  qty: number;
  targetUnit: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  const db = getProcDb();
  const item = db.stockItems.find((s) => s.id === params.itemId);
  if (!item) return { ok: false, error: "Stock item not found." };
  if (params.qty <= 0) return { ok: false, error: "Quantity must be greater than zero." };
  if (params.voucherType !== "RETURN" && params.qty > item.qtyOnHand) {
    return { ok: false, error: `Insufficient stock: ${item.qtyOnHand} ${item.unit} available.` };
  }
  const delta = params.voucherType === "RETURN" ? params.qty : -params.qty;
  const voucherNo = `${params.voucherType === "RETURN" ? "RET" : "ISS"}-${new Date().getFullYear()}-${String(db.vouchers.length + 1).padStart(3, "0")}`;
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        stockItems: curr.stockItems.map((s) =>
          s.id === item.id ? { ...s, qtyOnHand: Math.max(0, s.qtyOnHand + delta), lastMovedAt: todayIso() } : s,
        ),
        vouchers: [
          {
            id: `vch-${Date.now()}`,
            voucherNo,
            voucherType: params.voucherType,
            itemId: item.id,
            itemName: item.name,
            qty: params.qty,
            targetUnit: params.targetUnit.trim() || "General Wing",
            approvedBy: params.actorName,
            issuedAt: todayIso(),
          },
          ...curr.vouchers,
        ],
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: `STOCK_${params.voucherType}`,
        category: "GENERAL",
        entityRef: voucherNo,
        summary: `${params.voucherType} ${params.qty} ${item.unit} of ${item.name} → ${params.targetUnit}.`,
      },
    ),
  );
  return { ok: true };
}

export function transferAssetCustody(params: {
  assetId: string;
  toCustodian: string;
  condition: string;
  hrmisTransferClearanceRef?: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  const db = getProcDb();
  const asset = db.assets.find((a) => a.id === params.assetId);
  if (!asset) return { ok: false, error: "Asset not found." };
  if (!params.toCustodian.trim()) return { ok: false, error: "Recipient custodian is required." };
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        assets: curr.assets.map((a) =>
          a.id === asset.id
            ? { ...a, custodianName: params.toCustodian.trim(), hrmisClearanceRef: params.hrmisTransferClearanceRef }
            : a,
        ),
        custodyTransfers: [
          {
            id: `ct-${Date.now()}`,
            assetId: asset.id,
            assetCode: asset.assetCode,
            fromCustodian: asset.custodianName,
            toCustodian: params.toCustodian.trim(),
            handoverDate: todayIso(),
            condition: params.condition,
            hrmisTransferClearanceRef: params.hrmisTransferClearanceRef,
          },
          ...curr.custodyTransfers,
        ],
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "ASSET_CUSTODY_TRANSFERRED",
        category: "GENERAL",
        entityRef: asset.assetCode,
        summary: `Transferred ${asset.assetCode} from ${asset.custodianName} to ${params.toCustodian}.`,
      },
    ),
  );
  return { ok: true };
}

export function closeDisposalWithTreasury(params: {
  disposalId: string;
  winningBidder: string;
  winningBidBdt: number;
  treasuryChallanNo: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (!params.treasuryChallanNo.trim()) {
    return { ok: false, error: "Treasury Challan No is mandatory before closing an auction disposal." };
  }
  const db = getProcDb();
  const dsp = db.disposals.find((d) => d.id === params.disposalId);
  if (!dsp) return { ok: false, error: "Disposal case not found." };

  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        disposals: curr.disposals.map((d) =>
          d.id === dsp.id
            ? {
                ...d,
                winningBidder: params.winningBidder.trim(),
                winningBidBdt: params.winningBidBdt,
                treasuryChallanNo: params.treasuryChallanNo.trim(),
                status: "CLOSED",
              }
            : d,
        ),
        assets: curr.assets.map((a) =>
          dsp.assetIds.includes(a.id) ? { ...a, status: "DISPOSED", condition: "DISPOSED" } : a,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "DISPOSAL_CLOSED_TREASURY",
        category: "GENERAL",
        entityRef: dsp.caseNo,
        summary: `Closed ${dsp.caseNo} (Challan ${params.treasuryChallanNo}, Bid ৳${params.winningBidBdt.toLocaleString()}).`,
      },
    ),
  );
  return { ok: true };
}

/* ────────────────────── FLEET & FUEL ────────────────────── */

export function logVehicleTrip(params: {
  vehicleId: string;
  driverName: string;
  purpose: string;
  endOdometerKm: number;
  actorName: string;
  actorRole: string;
}): OpResult {
  const db = getProcDb();
  const v = db.vehicles.find((x) => x.id === params.vehicleId);
  if (!v) return { ok: false, error: "Vehicle not found." };
  if (params.endOdometerKm <= v.currentOdometerKm) {
    return { ok: false, error: `End odometer must exceed current reading (${v.currentOdometerKm} km).` };
  }
  const dist = params.endOdometerKm - v.currentOdometerKm;
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        vehicles: curr.vehicles.map((x) =>
          x.id === v.id ? { ...x, currentOdometerKm: params.endOdometerKm } : x,
        ),
        trips: [
          {
            id: `trp-${Date.now()}`,
            vehicleId: v.id,
            driverName: params.driverName.trim() || v.assignedDriver,
            tripDate: todayIso(),
            purpose: params.purpose.trim() || "Official duty",
            startOdometerKm: v.currentOdometerKm,
            endOdometerKm: params.endOdometerKm,
            distanceKm: dist,
          },
          ...curr.trips,
        ],
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "VEHICLE_TRIP_LOGGED",
        category: "GENERAL",
        entityRef: v.regNo,
        summary: `Logged ${dist} km trip (${params.purpose}).`,
      },
    ),
  );
  return { ok: true };
}

export function issueVehicleFuel(params: {
  vehicleId: string;
  quantity: number;
  approvalMemo?: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  const db = getProcDb();
  const v = db.vehicles.find((x) => x.id === params.vehicleId);
  if (!v) return { ok: false, error: "Vehicle not found." };
  const check = checkFuelIssueAgainstCeiling({
    vehicleClass: v.vehicleClass,
    fuelType: v.fuelType,
    alreadyUsedThisMonth: v.monthlyFuelUsed,
    requestedQty: params.quantity,
    austerityCutEnabled: db.settings.austerityCutEnabled,
  });
  if (check.overCeiling && (!params.approvalMemo || params.approvalMemo.trim().length < 5)) {
    return {
      ok: false,
      error: `MoPA Fuel Ceiling exceeded (${check.projectedTotal}/${check.ceiling} ${check.unit}). Approval memo required.`,
    };
  }
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        vehicles: curr.vehicles.map((x) =>
          x.id === v.id ? { ...x, monthlyFuelUsed: check.projectedTotal } : x,
        ),
        fuelIssues: [
          {
            id: `fl-${Date.now()}`,
            vehicleId: v.id,
            regNo: v.regNo,
            month: todayIso().slice(0, 7),
            fuelType: v.fuelType,
            quantityIssued: params.quantity,
            monthlyCeiling: check.ceiling,
            overCeiling: check.overCeiling,
            approvalMemo: params.approvalMemo?.trim() || undefined,
            issuedAt: todayIso(),
          },
          ...curr.fuelIssues,
        ],
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: check.overCeiling ? "FUEL_OVER_CEILING_APPROVED" : "FUEL_ISSUED",
        category: check.overCeiling ? "STATUTORY_BLOCK" : "GENERAL",
        entityRef: v.regNo,
        summary: `Issued ${params.quantity}${check.unit} (${check.projectedTotal}/${check.ceiling}${check.unit}).`,
      },
    ),
  );
  return { ok: true };
}

export function closeVehicleRepair(
  repairId: string,
  oldPartsReturnedToStore: boolean,
  actorName: string,
  actorRole: string,
): OpResult {
  if (!oldPartsReturnedToStore) {
    return {
      ok: false,
      error: "Audit Gate: Replaced old/unserviceable spare parts must be returned to Store before closing repair.",
    };
  }
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        vehicleRepairs: curr.vehicleRepairs.map((r) =>
          r.id === repairId ? { ...r, oldPartsReturnedToStore: true, status: "CLOSED" } : r,
        ),
      },
      {
        actorName,
        actorRole,
        action: "VEHICLE_REPAIR_CLOSED",
        category: "GENERAL",
        entityRef: repairId,
        summary: "Verified old spare parts returned to store and closed repair bill.",
      },
    ),
  );
  return { ok: true };
}

/* ────────────────────── VENDORS ────────────────────── */

export function toggleVendorDebarment(
  vendorId: string,
  debar: boolean,
  ref: string,
  actorName: string,
  actorRole: string,
): OpResult {
  if (debar && !ref.trim()) return { ok: false, error: "BPPA debarment reference number is required." };
  updateProcDb((curr) =>
    appendProcAuditLog(
      {
        ...curr,
        vendors: curr.vendors.map((v) =>
          v.id === vendorId
            ? {
                ...v,
                debarmentStatus: debar ? "DEBARRED" : "ACTIVE",
                debarmentRef: debar ? ref.trim() : undefined,
              }
            : v,
        ),
      },
      {
        actorName,
        actorRole,
        action: debar ? "VENDOR_DEBARRED" : "VENDOR_REINSTATED",
        category: "STATUTORY_BLOCK",
        entityRef: vendorId,
        summary: debar ? `BPPA debarred (${ref}).` : "Reinstated vendor status to ACTIVE.",
      },
    ),
  );
  return { ok: true };
}

export function addVendorProfile(
  vendor: Omit<VendorProfile, "id" | "rating">,
  actorName: string,
  actorRole: string,
): OpResult {
  if (!vendor.vendorName.trim() || !vendor.tin.trim()) {
    return { ok: false, error: "Vendor name and TIN are required." };
  }
  const saved: VendorProfile = { ...vendor, id: `vnd-${Date.now()}`, rating: 4.0 };
  updateProcDb((curr) =>
    appendProcAuditLog(
      { ...curr, vendors: [saved, ...curr.vendors] },
      {
        actorName,
        actorRole,
        action: "VENDOR_REGISTERED",
        category: "GENERAL",
        entityRef: saved.tin,
        summary: `Enlisted vendor ${saved.vendorName}.`,
      },
    ),
  );
  return { ok: true };
}

export function addVehicleRecord(
  v: Omit<VehicleRecord, "id" | "monthlyFuelUsed">,
  actorName: string,
  actorRole: string,
): OpResult {
  const saved: VehicleRecord = { ...v, id: `veh-${Date.now()}`, monthlyFuelUsed: 0 };
  updateProcDb((curr) =>
    appendProcAuditLog(
      { ...curr, vehicles: [saved, ...curr.vehicles] },
      {
        actorName,
        actorRole,
        action: "VEHICLE_REGISTERED",
        category: "GENERAL",
        entityRef: saved.regNo,
        summary: `Registered vehicle ${saved.regNo} (${saved.model}).`,
      },
    ),
  );
  return { ok: true };
}
