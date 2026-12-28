import { calculateAcquisitionAward } from "../utils/acquisitionCalc";
import { computeTotalDagArea } from "../utils/landAreaUtils";
import { calculateLdTax } from "../utils/ldTaxCalc";
import {
  generateCaseNo,
  generateLeaseNo,
  generateParcelId,
  generatePropertyNo,
  generateProposalNo,
} from "../utils/parcelIdGenerator";
import { appendLandAuditLog, getLandDb, updateLandDb } from "./mockLandDb";
import type {
  AcquisitionCase,
  BuildingRecord,
  CorrespondenceItem,
  DagEntry,
  EncroachmentCase,
  LandDocument,
  LandRecord,
  LeaseRecord,
  MutationProposal,
} from "../types/landTypes";

type OpResult<T = undefined> = { ok: boolean; data?: T; error?: string };

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Land Crime Prevention & Remedy Act, 2023 — Pre-Transfer Legal Guard.
 * Blocks Lease, Allotment, or Disposal when a Stay exists, Khatian is unmutated, or Tax is unpaid.
 */
export function checkPreTransferGuard(landId: string): { allowed: boolean; reasons: string[] } {
  const db = getLandDb();
  const land = db.lands.find((l) => l.id === landId);
  if (!land) return { allowed: false, reasons: ["Land plot not found in register."] };

  const reasons: string[] = [];
  if (land.hasActiveStay) {
    reasons.push("Active Court Stay / Injunction order restricts transfer or lease.");
  }
  if (land.mutationStatus !== "COMPLETED") {
    reasons.push("Khatian is not yet mutated in the Ministry's name.");
  }
  if (land.taxStatus === "DUE") {
    reasons.push("Unpaid LD Tax arrears exist without a valid Exemption Order.");
  }
  return { allowed: reasons.length === 0, reasons };
}

export function createLandRecord(params: {
  name: string;
  officeId: string;
  geo: LandRecord["geo"];
  surveyType: LandRecord["surveyType"];
  khatianNo: string;
  dags: DagEntry[];
  landClass: string;
  acquisitionMode: LandRecord["acquisitionMode"];
  acquisitionDate: string;
  deedOrOrderNo: string;
  mutationStatus: LandRecord["mutationStatus"];
  mutatedKhatianNo?: string;
  possessionStatus: LandRecord["possessionStatus"];
  currentUse: string;
  boundaries?: LandRecord["boundaries"];
  remarks?: string;
  actorName: string;
  actorRole: string;
}): OpResult<LandRecord> {
  if (!params.name.trim()) return { ok: false, error: "Land name is required." };
  if (!params.khatianNo.trim()) return { ok: false, error: "Khatian number is required." };
  if (params.dags.length === 0) return { ok: false, error: "Add at least one Dag entry." };
  if (params.mutationStatus === "COMPLETED" && !params.mutatedKhatianNo?.trim()) {
    return { ok: false, error: "Mutated Khatian No is required when Mutation is COMPLETED." };
  }

  const db = getLandDb();
  const primaryDag = params.dags[0].dagNo.trim();
  const dup = db.lands.some(
    (l) =>
      l.geo.mouza.toLowerCase() === params.geo.mouza.toLowerCase() &&
      l.geo.jlNo === params.geo.jlNo &&
      l.khatianNo === params.khatianNo.trim() &&
      l.dags.some((d) => d.dagNo === primaryDag),
  );
  if (dup) {
    return { ok: false, error: "Duplicate plot exists (same Mouza + JL + Khatian + Dag)." };
  }

  const propertyNo = generatePropertyNo(db.settings.nextPropertySerial);
  const parcelId = generateParcelId({
    division: params.geo.division,
    district: params.geo.district,
    upazila: params.geo.upazila,
    jlNo: params.geo.jlNo,
    primaryDagNo: primaryDag,
  });
  const totalAreaDecimal = computeTotalDagArea(params.dags);
  const record: LandRecord = {
    id: propertyNo.toLowerCase(),
    propertyNo,
    parcelId,
    name: params.name.trim(),
    officeId: params.officeId,
    geo: params.geo,
    surveyType: params.surveyType,
    khatianNo: params.khatianNo.trim(),
    dags: params.dags,
    totalAreaDecimal,
    mapAreaDecimal: totalAreaDecimal,
    landClass: params.landClass,
    acquisitionMode: params.acquisitionMode,
    acquisitionDate: params.acquisitionDate,
    deedOrOrderNo: params.deedOrOrderNo.trim(),
    mutationStatus: params.mutationStatus,
    mutatedKhatianNo: params.mutatedKhatianNo?.trim() || undefined,
    possessionStatus: params.possessionStatus,
    taxStatus: "DUE",
    hasActiveStay: false,
    currentUse: params.currentUse.trim(),
    boundaries: params.boundaries,
    remarks: params.remarks?.trim() || undefined,
    recordChain: [
      {
        survey: params.surveyType,
        khatianNo: params.khatianNo.trim(),
        recordedOwner:
          params.mutationStatus === "COMPLETED"
            ? db.settings.ministryNameEn
            : "Previous Recorded Holder",
        year: params.acquisitionDate.slice(0, 4),
      },
    ],
  };

  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        lands: [record, ...curr.lands],
        settings: { ...curr.settings, nextPropertySerial: curr.settings.nextPropertySerial + 1 },
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "LAND_CREATED",
        entityType: "LAND",
        entityRef: propertyNo,
        summary: `Registered ${record.name} (${totalAreaDecimal} dec) in ${record.geo.mouza}.`,
      },
    ),
  );
  return { ok: true, data: record };
}

export function createBuildingRecord(
  payload: Omit<BuildingRecord, "id" | "buildingNo">,
  actorName: string,
  actorRole: string,
): OpResult<BuildingRecord> {
  if (!payload.buildingName.trim() || payload.floors < 1 || payload.floorAreaSqft <= 0) {
    return { ok: false, error: "Valid building name, floors (>=1) and area (>0) are required." };
  }
  const db = getLandDb();
  const serial = db.buildings.length + 1;
  const building: BuildingRecord = {
    ...payload,
    id: `bld-${Date.now()}`,
    buildingNo: `BLD-${new Date().getFullYear()}-${String(serial).padStart(3, "0")}`,
  };
  updateLandDb((curr) =>
    appendLandAuditLog(
      { ...curr, buildings: [building, ...curr.buildings] },
      {
        actorName,
        actorRole,
        action: "BUILDING_CREATED",
        entityType: "BUILDING",
        entityRef: building.buildingNo,
        summary: `Added building ${building.buildingName} (${building.floors} floors).`,
      },
    ),
  );
  return { ok: true, data: building };
}

export function uploadLandDocument(
  payload: Omit<LandDocument, "id" | "checkoutLog">,
  actorName: string,
  actorRole: string,
): OpResult<LandDocument> {
  if (!payload.docNo.trim() || !payload.fileName.trim()) {
    return { ok: false, error: "Document number and file are required." };
  }
  const doc: LandDocument = { ...payload, id: `ldoc-${Date.now()}`, checkoutLog: [] };
  updateLandDb((curr) =>
    appendLandAuditLog(
      { ...curr, documents: [doc, ...curr.documents] },
      {
        actorName,
        actorRole,
        action: "DOCUMENT_UPLOADED",
        entityType: "DOCUMENT",
        entityRef: doc.docNo,
        summary: `Uploaded ${doc.docType} (${doc.fileName}) to ${doc.almirahNo}/${doc.physicalFileNo}.`,
      },
    ),
  );
  return { ok: true, data: doc };
}

export function checkoutOriginalDocument(params: {
  documentId: string;
  checkedOutBy: string;
  dueReturnDate: string;
  purpose: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (!params.checkedOutBy.trim() || !params.dueReturnDate) {
    return { ok: false, error: "Borrower name and due return date are required." };
  }
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        documents: curr.documents.map((d) =>
          d.id === params.documentId
            ? {
                ...d,
                checkoutLog: [
                  {
                    id: `co-${Date.now()}`,
                    checkedOutBy: params.checkedOutBy.trim(),
                    checkedOutAt: localToday(),
                    dueReturnDate: params.dueReturnDate,
                    purpose: params.purpose.trim() || "Official inspection",
                  },
                  ...(d.checkoutLog || []),
                ],
              }
            : d,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "CUSTODY_CHECKOUT",
        entityType: "DOCUMENT",
        entityRef: params.documentId,
        summary: `Original checked out to ${params.checkedOutBy.trim()} (due ${params.dueReturnDate}).`,
      },
    ),
  );
  return { ok: true };
}

export function returnOriginalDocument(params: {
  documentId: string;
  checkoutId: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        documents: curr.documents.map((d) =>
          d.id === params.documentId
            ? {
                ...d,
                checkoutLog: (d.checkoutLog || []).map((c) =>
                  c.id === params.checkoutId ? { ...c, returnedAt: localToday() } : c,
                ),
              }
            : d,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "CUSTODY_RETURNED",
        entityType: "DOCUMENT",
        entityRef: params.documentId,
        summary: "Original document returned to physical vault custody.",
      },
    ),
  );
  return { ok: true };
}

export function createMutationProposal(params: {
  landId: string;
  reason: MutationProposal["reason"];
  proposedOwnerName: string;
  acLandOffice: string;
  urgency: MutationProposal["urgency"];
  proposalSummary: string;
  submittedByPostId: string;
  actorName: string;
  actorRole: string;
}): OpResult<MutationProposal> {
  const db = getLandDb();
  const land = db.lands.find((l) => l.id === params.landId);
  if (!land) return { ok: false, error: "Selected land plot not found." };
  if (params.proposalSummary.trim().length < 10) {
    return { ok: false, error: "Proposal summary must be at least 10 characters." };
  }
  const hasKhatianOrDeed = db.documents.some(
    (d) => d.entityId === land.id && (d.docType === "KHATIAN" || d.docType === "DEED"),
  );
  if (!hasKhatianOrDeed) {
    return {
      ok: false,
      error: "Attach a Khatian or Deed in Document Vault before submitting a Mutation proposal.",
    };
  }

  const proposalNo = generateProposalNo(db.settings.nextProposalSerial);
  const due = new Date();
  due.setDate(due.getDate() + db.settings.mutationSlaDays);
  const proposal: MutationProposal = {
    id: `mut-${Date.now()}`,
    proposalNo,
    landId: land.id,
    reason: params.reason,
    currentRecordedOwner: land.recordChain[land.recordChain.length - 1]?.recordedOwner || "Unknown",
    proposedOwnerName: params.proposedOwnerName.trim(),
    acLandOffice: params.acLandOffice.trim(),
    urgency: params.urgency,
    proposalSummary: params.proposalSummary.trim(),
    status: "UNDER_VERIFICATION",
    createdAt: localToday(),
    slaDueDate: `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`,
    submittedByPostId: params.submittedByPostId,
    chain: [
      { stepOrder: 1, titleEn: "Record Verification", roleCode: "RK", status: "CURRENT", slaDays: 7 },
      { stepOrder: 2, titleEn: "Section Officer", roleCode: "SO", status: "PENDING", slaDays: 5 },
      { stepOrder: 3, titleEn: "Joint Secretary", roleCode: "AUTH", status: "PENDING", slaDays: 7 },
      { stepOrder: 4, titleEn: "DCR & New Khatian", roleCode: "RK", status: "PENDING", slaDays: 9 },
    ],
  };

  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        mutations: [proposal, ...curr.mutations],
        lands: curr.lands.map((l) =>
          l.id === land.id ? { ...l, mutationStatus: "IN_PROGRESS" } : l,
        ),
        settings: { ...curr.settings, nextProposalSerial: curr.settings.nextProposalSerial + 1 },
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "MUTATION_SUBMITTED",
        entityType: "MUTATION",
        entityRef: proposalNo,
        summary: `Submitted mutation proposal for ${land.propertyNo}.`,
      },
    ),
  );
  return { ok: true, data: proposal };
}

export function actOnMutationProposal(params: {
  proposalId: string;
  decision: "APPROVE" | "RETURN" | "REJECT";
  remark: string;
  actorName: string;
  actorRole: string;
  actorPostId: string;
}): OpResult {
  const db = getLandDb();
  const prop = db.mutations.find((m) => m.id === params.proposalId);
  if (!prop) return { ok: false, error: "Mutation proposal not found." };
  if (prop.status === "COMPLETED" || prop.status === "REJECTED") {
    return { ok: false, error: `Proposal is already ${prop.status}.` };
  }
  if ((params.decision === "RETURN" || params.decision === "REJECT") && params.remark.trim().length < 10) {
    return { ok: false, error: "Justification (min 10 chars) is required for Return or Reject." };
  }
  if (params.decision === "APPROVE" && params.actorPostId === prop.submittedByPostId) {
    return { ok: false, error: "Self-approval blocked: submitter cannot approve own proposal." };
  }

  let nextStatus: MutationProposal["status"] = prop.status;
  if (params.decision === "RETURN") nextStatus = "RETURNED";
  else if (params.decision === "REJECT") nextStatus = "REJECTED";
  else if (prop.status === "UNDER_VERIFICATION") nextStatus = "AWAITING_APPROVAL";
  else if (prop.status === "HEARING_OBJECTION" || prop.status === "AWAITING_APPROVAL") {
    nextStatus = "APPROVED_AWAITING_DCR";
  }

  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        mutations: curr.mutations.map((m) => {
          if (m.id !== params.proposalId) return m;
          const nextChain = m.chain.map((step) => {
            if (step.status !== "CURRENT") return step;
            return {
              ...step,
              status:
                params.decision === "APPROVE"
                  ? ("COMPLETED" as const)
                  : params.decision === "RETURN"
                    ? ("RETURNED" as const)
                    : ("REJECTED" as const),
              actorName: params.actorName,
              actedAt: localToday(),
              remark: params.remark.trim(),
            };
          });
          if (params.decision === "APPROVE") {
            const firstPending = nextChain.findIndex((s) => s.status === "PENDING");
            if (firstPending >= 0) {
              nextChain[firstPending] = { ...nextChain[firstPending], status: "CURRENT" };
            }
          }
          return { ...m, status: nextStatus, chain: nextChain };
        }),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: `MUTATION_${params.decision}`,
        entityType: "MUTATION",
        entityRef: prop.proposalNo,
        summary: `${params.decision}: ${params.remark.trim()}`,
      },
    ),
  );
  return { ok: true };
}

export function recordMutationDcr(params: {
  proposalId: string;
  dcrReceiptNo: string;
  dcrFeeBdt: number;
  newKhatianNo: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (!params.dcrReceiptNo.trim() || !params.newKhatianNo.trim()) {
    return { ok: false, error: "DCR receipt number and new Khatian number are required." };
  }
  const db = getLandDb();
  const prop = db.mutations.find((m) => m.id === params.proposalId);
  if (!prop) return { ok: false, error: "Proposal not found." };
  if (prop.status !== "APPROVED_AWAITING_DCR") {
    return { ok: false, error: "DCR can only be recorded for APPROVED_AWAITING_DCR proposals." };
  }

  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        mutations: curr.mutations.map((m) =>
          m.id === prop.id
            ? {
                ...m,
                status: "COMPLETED",
                dcrReceiptNo: params.dcrReceiptNo.trim(),
                dcrFeeBdt: params.dcrFeeBdt,
                newKhatianNo: params.newKhatianNo.trim(),
                chain: m.chain.map((s) =>
                  s.status === "CURRENT" || s.status === "PENDING"
                    ? { ...s, status: "COMPLETED", actorName: params.actorName, actedAt: localToday() }
                    : s,
                ),
              }
            : m,
        ),
        lands: curr.lands.map((l) =>
          l.id === prop.landId
            ? {
                ...l,
                mutationStatus: "COMPLETED",
                mutatedKhatianNo: params.newKhatianNo.trim(),
                recordChain: [
                  ...l.recordChain,
                  {
                    survey: "MUTATION",
                    khatianNo: params.newKhatianNo.trim(),
                    recordedOwner: prop.proposedOwnerName,
                    year: localToday().slice(0, 4),
                  },
                ],
              }
            : l,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "MUTATION_COMPLETED",
        entityType: "MUTATION",
        entityRef: prop.proposalNo,
        summary: `Recorded DCR ${params.dcrReceiptNo} & Khatian ${params.newKhatianNo}.`,
      },
    ),
  );
  return { ok: true };
}

export function createLeaseRecord(
  payload: Omit<LeaseRecord, "id" | "leaseNo" | "status" | "duesBdt">,
  actorName: string,
  actorRole: string,
): OpResult<LeaseRecord> {
  const guard = checkPreTransferGuard(payload.landId);
  if (!guard.allowed) {
    return { ok: false, error: `Pre-Transfer Guard blocked lease: ${guard.reasons.join(" ")}` };
  }
  if (payload.endDate <= payload.startDate) {
    return { ok: false, error: "Lease end date must be after start date." };
  }
  const db = getLandDb();
  const leaseNo = generateLeaseNo(db.settings.nextLeaseSerial);
  const lease: LeaseRecord = {
    ...payload,
    id: `lse-${Date.now()}`,
    leaseNo,
    duesBdt: 0,
    status: "ACTIVE",
  };
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        leases: [lease, ...curr.leases],
        lands: curr.lands.map((l) =>
          l.id === payload.landId ? { ...l, possessionStatus: "LEASED" } : l,
        ),
        settings: { ...curr.settings, nextLeaseSerial: curr.settings.nextLeaseSerial + 1 },
      },
      {
        actorName,
        actorRole,
        action: "LEASE_CREATED",
        entityType: "LEASE",
        entityRef: leaseNo,
        summary: `Leased to ${lease.lesseeName} (BDT ${lease.annualRentBdt.toLocaleString()}/yr).`,
      },
    ),
  );
  return { ok: true, data: lease };
}

export function togglePlotStayOrder(params: {
  landId: string;
  hasActiveStay: boolean;
  reason: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (params.reason.trim().length < 5) {
    return { ok: false, error: "Reason (min 5 chars) is required to update a Stay Order." };
  }
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        lands: curr.lands.map((l) =>
          l.id === params.landId ? { ...l, hasActiveStay: params.hasActiveStay } : l,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: params.hasActiveStay ? "STAY_ACTIVATED" : "STAY_LIFTED",
        entityType: "LAND",
        entityRef: params.landId,
        summary: params.reason.trim(),
      },
    ),
  );
  return { ok: true };
}

export function issueEvictionNotice(params: {
  caseId: string;
  vacateDays: number;
  publicInterestReason?: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (params.vacateDays < 7) {
    return { ok: false, error: "Minimum statutory vacate period is 7 days (Ordinance XXIV 1970)." };
  }
  if (params.vacateDays < 30 && (!params.publicInterestReason || params.publicInterestReason.trim().length < 10)) {
    return {
      ok: false,
      error: "Reducing vacate period below 30 days requires a public-interest justification (min 10 chars).",
    };
  }
  const noticeDate = localToday();
  const appealDt = new Date();
  appealDt.setDate(appealDt.getDate() + 30);
  const appealDeadline = `${appealDt.getFullYear()}-${String(appealDt.getMonth() + 1).padStart(2, "0")}-${String(appealDt.getDate()).padStart(2, "0")}`;

  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        encroachments: curr.encroachments.map((e) =>
          e.id === params.caseId
            ? {
                ...e,
                status: "NOTICE_ISSUED",
                evictionNoticeDate: noticeDate,
                evictionVacateDays: params.vacateDays,
                appealDeadline,
              }
            : e,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "EVICTION_NOTICE_ISSUED",
        entityType: "ENCROACHMENT",
        entityRef: params.caseId,
        summary: `Issued ${params.vacateDays}-day Ordinance XXIV notice (Sec 10 appeal deadline: ${appealDeadline}).`,
      },
    ),
  );
  return { ok: true };
}

export function createEncroachmentCase(
  payload: Omit<EncroachmentCase, "id" | "caseNo" | "status">,
  actorName: string,
  actorRole: string,
): OpResult<EncroachmentCase> {
  const db = getLandDb();
  const caseNo = generateCaseNo("ENC", db.settings.nextCaseSerial);
  const enc: EncroachmentCase = { ...payload, id: `enc-${Date.now()}`, caseNo, status: "OPEN" };
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        encroachments: [enc, ...curr.encroachments],
        lands: curr.lands.map((l) =>
          l.id === payload.landId ? { ...l, possessionStatus: "ENCROACHED" } : l,
        ),
        settings: { ...curr.settings, nextCaseSerial: curr.settings.nextCaseSerial + 1 },
      },
      {
        actorName,
        actorRole,
        action: "ENCROACHMENT_LOGGED",
        entityType: "ENCROACHMENT",
        entityRef: caseNo,
        summary: `Logged ${enc.encroachedAreaDecimal} dec encroachment on ${enc.landId}.`,
      },
    ),
  );
  return { ok: true, data: enc };
}

export function createAcquisitionCase(params: {
  projectName: string;
  requestingOffice: string;
  acquiringEntityType: AcquisitionCase["acquiringEntityType"];
  mouza: string;
  khatianDagSummary: string;
  areaDecimal: number;
  dcOffice: string;
  baseMarketValueBdt: number;
  structuresValueBdt: number;
  treesCropsValueBdt: number;
  severanceDamagesBdt: number;
  actorName: string;
  actorRole: string;
}): OpResult<AcquisitionCase> {
  const calc = calculateAcquisitionAward({
    acquiringEntityType: params.acquiringEntityType,
    baseMarketValueBdt: params.baseMarketValueBdt,
    structuresValueBdt: params.structuresValueBdt,
    treesCropsValueBdt: params.treesCropsValueBdt,
    severanceDamagesBdt: params.severanceDamagesBdt,
    awardDateIso: localToday(),
  });
  const db = getLandDb();
  const caseNo = generateCaseNo("ACQ", db.settings.nextCaseSerial);
  const acq: AcquisitionCase = {
    id: `acq-${Date.now()}`,
    caseNo,
    projectName: params.projectName.trim(),
    requestingOffice: params.requestingOffice,
    acquiringEntityType: params.acquiringEntityType,
    mouza: params.mouza,
    khatianDagSummary: params.khatianDagSummary,
    areaDecimal: params.areaDecimal,
    dcOffice: params.dcOffice,
    stage: "AWARD",
    baseMarketValueBdt: params.baseMarketValueBdt,
    structuresValueBdt: params.structuresValueBdt,
    treesCropsValueBdt: params.treesCropsValueBdt,
    severanceDamagesBdt: params.severanceDamagesBdt,
    premiumBdt: calc.premiumBdt,
    totalAwardBdt: calc.totalAwardBdt,
    sec28ArbitratorDeadline: calc.sec28ArbitratorDeadline,
  };
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        acquisitions: [acq, ...curr.acquisitions],
        settings: { ...curr.settings, nextCaseSerial: curr.settings.nextCaseSerial + 1 },
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "ACQUISITION_CREATED",
        entityType: "ACQUISITION",
        entityRef: caseNo,
        summary: `Created acquisition case ${caseNo} (Award BDT ${calc.totalAwardBdt.toLocaleString()}).`,
      },
    ),
  );
  return { ok: true, data: acq };
}

export function issueCorrespondenceItem(
  payload: Omit<CorrespondenceItem, "id" | "smarokNo" | "issuedAt" | "reminderCount">,
  actorName: string,
  actorRole: string,
): OpResult<CorrespondenceItem> {
  const db = getLandDb();
  const smarokNo = `SMR-LP-${new Date().getFullYear()}-${String(db.settings.nextSmarokSerial).padStart(3, "0")}`;
  const item: CorrespondenceItem = {
    ...payload,
    id: `cor-${Date.now()}`,
    smarokNo,
    issuedAt: localToday(),
    reminderCount: 0,
  };
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        correspondence: [item, ...curr.correspondence],
        settings: { ...curr.settings, nextSmarokSerial: curr.settings.nextSmarokSerial + 1 },
      },
      {
        actorName,
        actorRole,
        action: "CORRESPONDENCE_ISSUED",
        entityType: "CORRESPONDENCE",
        entityRef: smarokNo,
        summary: `Issued ${item.kind}: ${item.subject}`,
      },
    ),
  );
  return { ok: true, data: item };
}

export function sendCorrespondenceReminder(id: string, actorName: string, actorRole: string): OpResult {
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        correspondence: curr.correspondence.map((c) =>
          c.id === id ? { ...c, reminderCount: c.reminderCount + 1 } : c,
        ),
      },
      {
        actorName,
        actorRole,
        action: "TAGID_SENT",
        entityType: "CORRESPONDENCE",
        entityRef: id,
        summary: "Sent reminder (তাগিদ) for overdue reply.",
      },
    ),
  );
  return { ok: true };
}

export function payTaxRecord(params: {
  taxId: string;
  dakhilaNo: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  if (!params.dakhilaNo.trim()) return { ok: false, error: "e-Dakhila receipt number is required." };
  const db = getLandDb();
  const tax = db.taxes.find((t) => t.id === params.taxId);
  if (!tax) return { ok: false, error: "Tax record not found." };
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        taxes: curr.taxes.map((t) =>
          t.id === params.taxId
            ? { ...t, status: "PAID", dakhilaNo: params.dakhilaNo.trim(), paidDate: localToday() }
            : t,
        ),
        lands: curr.lands.map((l) => (l.id === tax.landId ? { ...l, taxStatus: "UP_TO_DATE" } : l)),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "TAX_PAID",
        entityType: "TAX",
        entityRef: params.dakhilaNo.trim(),
        summary: `Recorded payment BDT ${tax.totalDemandBdt.toLocaleString()} for ${tax.fiscalYear}.`,
      },
    ),
  );
  return { ok: true };
}

export function recordLdTaxAssessment(params: {
  landId: string;
  fiscalYear: string;
  ratePerDecimal: number;
  arrearsYears: number;
  isExempt: boolean;
  exemptionOrderRef?: string;
  actorName: string;
  actorRole: string;
}): OpResult {
  const db = getLandDb();
  const land = db.lands.find((l) => l.id === params.landId);
  if (!land) return { ok: false, error: "Land plot not found." };
  const calc = calculateLdTax({
    areaDecimal: land.totalAreaDecimal,
    ratePerDecimal: params.ratePerDecimal,
    arrearsYears: params.arrearsYears,
    isExempt: params.isExempt,
  });
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        taxes: [
          {
            id: `tax-${Date.now()}`,
            landId: land.id,
            taxType: "LD_TAX",
            fiscalYear: params.fiscalYear,
            isExempt: params.isExempt,
            exemptionOrderRef: params.exemptionOrderRef,
            ratePerDecimal: params.ratePerDecimal,
            baseDemandBdt: calc.baseDemandBdt,
            arrearsYears: params.arrearsYears,
            penaltyBdt: calc.penaltyBdt,
            totalDemandBdt: calc.totalDemandBdt,
            status: params.isExempt ? "EXEMPT" : "DUE",
          },
          ...curr.taxes,
        ],
        lands: curr.lands.map((l) =>
          l.id === land.id
            ? { ...l, taxStatus: params.isExempt ? "EXEMPT" : "DUE" }
            : l,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "LD_TAX_ASSESSED",
        entityType: "TAX",
        entityRef: land.propertyNo,
        summary: `Assessed FY ${params.fiscalYear}: BDT ${calc.totalDemandBdt.toLocaleString()}.`,
      },
    ),
  );
  return { ok: true };
}

export function reconcileSurveyMismatch(
  surveyId: string,
  actorName: string,
  actorRole: string,
): OpResult {
  const db = getLandDb();
  const srv = db.surveys.find((s) => s.id === surveyId);
  if (!srv) return { ok: false, error: "Survey record not found." };
  updateLandDb((curr) =>
    appendLandAuditLog(
      {
        ...curr,
        surveys: curr.surveys.map((s) => (s.id === surveyId ? { ...s, reconciled: true } : s)),
        lands: curr.lands.map((l) =>
          l.id === srv.landId ? { ...l, mapAreaDecimal: srv.measuredAreaDecimal } : l,
        ),
      },
      {
        actorName,
        actorRole,
        action: "SURVEY_RECONCILED",
        entityType: "SURVEY",
        entityRef: srv.workOrderNo,
        summary: `Reconciled map variance on ${srv.landId} (${srv.measuredAreaDecimal} dec).`,
      },
    ),
  );
  return { ok: true };
}
