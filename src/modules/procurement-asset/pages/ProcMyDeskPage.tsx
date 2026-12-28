import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  HelpCircle,
  Megaphone,
  Package,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { QrLabelCard } from "@/components/shared/data-display/QrLabelCard";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { createRequisition } from "../services/procService";
import type { PurchaseRequisition } from "../types/procurement.types";

const REQ_META: Record<
  PurchaseRequisition["reqType"],
  { title: string; subtitle: string; sla: string; icon: typeof FilePlus2 }
> = {
  PURCHASE: {
    title: "Purchase Requisition",
    subtitle: "Request new goods, works, or services to initiate APP/RFQ procurement.",
    sla: "3–5 working days",
    icon: FilePlus2,
  },
  STORE_ISSUE: {
    title: "Store Issue Requisition",
    subtitle: "Draw consumable items directly from available Central / Wing Store stock.",
    sla: "Same day / 24h",
    icon: Package,
  },
  ASSET_EQUIPMENT: {
    title: "Asset / Equipment Requisition",
    subtitle: "Request capital equipment (IT, furniture, machinery) subject to capitalization threshold.",
    sla: "5–7 working days",
    icon: ClipboardList,
  },
  VEHICLE: {
    title: "Vehicle Requisition",
    subtitle: "Book an official pool/field vehicle with driver, route, and trip schedule.",
    sla: "4–12 hours",
    icon: Car,
  },
  MAINTENANCE_REPAIR: {
    title: "Maintenance / Repair Request",
    subtitle: "Log a repair ticket for an asset, AC, generator, or government vehicle.",
    sla: "2–3 working days",
    icon: Wrench,
  },
  CUSTODY_TRANSFER: {
    title: "Custody Transfer / Return",
    subtitle: "Transfer an assigned asset to another officer or return it to Store.",
    sla: "1–2 working days",
    icon: ShieldCheck,
  },
  FRAMEWORK_CALL_OFF: {
    title: "Framework Call-Off Request",
    subtitle: "Place a call-off order under an active approved Framework Agreement.",
    sla: "1–2 working days",
    icon: ClipboardList,
  },
};

interface ProcMyDeskPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcMyDeskPage({ currentPath, onNavigate }: ProcMyDeskPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useProcDb();

  const isNewReq = currentPath.includes("/my-desk/new-requisition/");
  const defaultReqType: PurchaseRequisition["reqType"] = currentPath.includes("store-issue")
    ? "STORE_ISSUE"
    : currentPath.includes("asset-equipment")
      ? "ASSET_EQUIPMENT"
      : currentPath.includes("vehicle")
        ? "VEHICLE"
        : currentPath.includes("maintenance-repair")
          ? "MAINTENANCE_REPAIR"
          : currentPath.includes("custody-transfer")
            ? "CUSTODY_TRANSFER"
            : currentPath.includes("framework-call-off")
              ? "FRAMEWORK_CALL_OFF"
              : "PURCHASE";

  const reqMeta = REQ_META[defaultReqType];
  const ReqIcon = reqMeta.icon;

  // Shared fields
  const [unit, setUnit] = useState(profile.sectionEn || "ICT Cell");
  const [neededBy, setNeededBy] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [justification, setJustification] = useState("");

  // PURCHASE / ASSET fields
  const [itemSummary, setItemSummary] = useState("");
  const [qty, setQty] = useState("1");
  const [itemUnit, setItemUnit] = useState("Nos");
  const [estAmount, setEstAmount] = useState("250000");
  const [budgetHead, setBudgetHead] = useState("4112201-ICT");
  const [assetClass, setAssetClass] = useState("IT_EQUIPMENT");
  const [locationRoom, setLocationRoom] = useState("Bldg 4, Floor 3, Rm 302");

  // STORE_ISSUE fields
  const [stockItemId, setStockItemId] = useState(db.stockItems[0]?.id || "");
  const [storeQty, setStoreQty] = useState("5");
  const selectedStock = db.stockItems.find((s) => s.id === stockItemId);

  // VEHICLE fields
  const [destination, setDestination] = useState("");
  const [returnDate, setReturnDate] = useState(new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10));
  const [passengers, setPassengers] = useState("3");
  const [vehicleClass, setVehicleClass] = useState("ADMIN_POOL");

  // MAINTENANCE_REPAIR fields
  const [repairAssetId, setRepairAssetId] = useState(db.assets[0]?.id || "");
  const [urgency, setUrgency] = useState("MEDIUM");

  // CUSTODY_TRANSFER fields
  const [custodyAssetId, setCustodyAssetId] = useState(db.assets[0]?.id || "");
  const [transferAction, setTransferAction] = useState("HANDOVER");
  const [newCustodian, setNewCustodian] = useState("");
  const [hrmisRef, setHrmisRef] = useState("");
  const selectedCustodyAsset = db.assets.find((a) => a.id === custodyAssetId);

  // FRAMEWORK_CALL_OFF fields
  const [frameworkCntId, setFrameworkCntId] = useState(db.contracts[0]?.id || "");
  const [callOffAmount, setCallOffAmount] = useState("120000");

  const isCustody = currentPath.includes("/my-desk/my-custody/");
  const isCommittee = currentPath.includes("/my-desk/committees");
  const isNotices = currentPath.includes("/notices-help/notices");
  const isHelpdesk = currentPath.includes("/notices-help/helpdesk");
  const isApprovals = currentPath.endsWith("/approvals");
  const isReturned = currentPath.endsWith("/returned");
  const isAssigned = currentPath.endsWith("/assigned");

  const pageLabel = isNewReq
    ? reqMeta.title
    : isCustody
      ? "My Custody & Assets"
      : isCommittee
        ? "My Committees (TOC / TEC / PEC)"
        : isNotices
          ? "Notices & PPR 2025 Circulars"
          : isHelpdesk
            ? "Procurement Helpdesk"
            : isApprovals
              ? "Awaiting My Approval"
              : isReturned
                ? "Returned to Me"
                : isAssigned
                  ? "Assigned Packages & Contracts"
                  : currentPath.endsWith("/my-requisitions")
                    ? "My Requisitions"
                    : "My Inbox & Follow-Ups";

  const reqCols: DataTableColumn<PurchaseRequisition>[] = [
    { key: "reqNo", label: "Req No", sortable: true, accessor: (r) => r.reqNo, render: (r) => <span className="font-mono font-bold text-primary text-xs">{r.reqNo}</span> },
    {
      key: "item",
      label: "Item / Unit",
      accessor: (r) => `${r.itemSummary} ${r.requestingUnit}`,
      render: (r) => (
        <div>
          <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
            {r.itemSummary}
            {r.splittingWarning && (
              <span className="px-1.5 py-0.5 rounded bg-warning/15 text-amber-800 text-[9px] font-extrabold inline-flex items-center gap-0.5">
                <AlertTriangle className="size-2.5" /> Split Alert
              </span>
            )}
          </div>
          <div className="text-[10.5px] text-muted-foreground">{r.requestingUnit} • {r.reqType.replace(/_/g, " ")}</div>
        </div>
      ),
    },
    { key: "amt", label: "Est. Amount", sortable: true, accessor: (r) => r.estimatedAmountBdt, render: (r) => <span className="tabular-nums text-xs font-semibold">৳{r.estimatedAmountBdt.toLocaleString()}</span> },
    { key: "needed", label: "Needed By", sortable: true, accessor: (r) => r.neededByDate, render: (r) => <span className="tabular-nums text-xs">{r.neededByDate}</span> },
    {
      key: "status",
      label: "Status",
      sortable: true,
      accessor: (r) => r.status,
      render: (r) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === "APPROVED" ? "bg-success/15 text-success" : r.status === "REJECTED" ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-primary"}`}>
          {r.status}
        </span>
      ),
    },
  ];

  const myCustodyAssets = useMemo(
    () => db.assets.filter((a) => a.custodianName === profile.nameEn || a.custodianName.includes("Tahmid")),
    [db.assets, profile.nameEn],
  );

  const committeePackages = useMemo(() => {
    if (currentPath.includes("/committees/pec")) return db.packages.filter((p) => p.category === "CONSULTANT");
    if (currentPath.includes("/committees/tec")) return db.packages.filter((p) => p.stage === "UNDER_EVALUATION" || p.stage === "OPENED_TOC");
    if (currentPath.includes("/committees/inspection")) return db.packages.filter((p) => p.stage === "IN_EXECUTION" || p.stage === "CONTRACT_SIGNED");
    return db.packages.filter((p) => p.stage === "PUBLISHED_EGP" || p.stage === "OPENED_TOC" || p.stage === "UNDER_EVALUATION");
  }, [db.packages, currentPath]);

  const recentSameType = useMemo(
    () => db.requisitions.filter((r) => r.reqType === defaultReqType).slice(0, 4),
    [db.requisitions, defaultReqType],
  );

  const matchingStoreItems = useMemo(() => {
    const q = itemSummary.trim().toLowerCase();
    if (!q || defaultReqType !== "PURCHASE") return db.stockItems.filter((s) => s.qtyOnHand <= s.reorderLevel).slice(0, 3);
    return db.stockItems.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 3);
  }, [db.stockItems, itemSummary, defaultReqType]);

  const computedSummaryText = useMemo(() => {
    if (defaultReqType === "STORE_ISSUE") {
      return selectedStock ? `${selectedStock.name} × ${storeQty} ${selectedStock.unit}` : "";
    }
    if (defaultReqType === "VEHICLE") {
      return destination.trim() ? `Vehicle (${vehicleClass}) → ${destination.trim()} (${passengers} pax)` : "";
    }
    if (defaultReqType === "CUSTODY_TRANSFER") {
      return selectedCustodyAsset
        ? `${transferAction}: ${selectedCustodyAsset.assetCode} → ${transferAction === "RETURN_TO_STORE" ? "Central Store" : newCustodian || "TBD"}`
        : "";
    }
    if (defaultReqType === "MAINTENANCE_REPAIR") {
      const a = db.assets.find((x) => x.id === repairAssetId);
      const v = db.vehicles.find((x) => x.id === repairAssetId);
      return `${a?.assetCode || v?.regNo || repairAssetId} [${urgency}] — ${itemSummary.trim() || "Repair request"}`;
    }
    if (defaultReqType === "FRAMEWORK_CALL_OFF") {
      const c = db.contracts.find((x) => x.id === frameworkCntId);
      return `Call-Off (${c?.contractNo || "Framework"}) — ${itemSummary.trim() || "Supply order"}`;
    }
    return itemSummary.trim() ? `${itemSummary.trim()} (${qty} ${itemUnit})` : "";
  }, [defaultReqType, selectedStock, storeQty, destination, vehicleClass, passengers, selectedCustodyAsset, transferAction, newCustodian, repairAssetId, urgency, db.assets, db.vehicles, db.contracts, frameworkCntId, itemSummary, qty, itemUnit]);

  const computedAmount = useMemo(() => {
    if (defaultReqType === "STORE_ISSUE") return selectedStock ? Math.round(selectedStock.unitCostBdt * (Number(storeQty) || 0)) : 0;
    if (defaultReqType === "VEHICLE" || defaultReqType === "CUSTODY_TRANSFER") return 0;
    if (defaultReqType === "FRAMEWORK_CALL_OFF") return Math.max(0, Number(callOffAmount) || 0);
    return Math.max(0, Number(estAmount) || 0);
  }, [defaultReqType, selectedStock, storeQty, callOffAmount, estAmount]);

  const handleSubmitReq = (e: React.FormEvent) => {
    e.preventDefault();
    if (defaultReqType === "STORE_ISSUE" && selectedStock && Number(storeQty) > selectedStock.qtyOnHand) {
      toast.error(`Only ${selectedStock.qtyOnHand} ${selectedStock.unit} available in store.`);
      return;
    }
    if (defaultReqType === "VEHICLE" && !destination.trim()) {
      toast.error("Please enter destination / route.");
      return;
    }
    if (defaultReqType === "CUSTODY_TRANSFER" && transferAction === "HANDOVER" && !newCustodian.trim()) {
      toast.error("Please enter the receiving custodian's name.");
      return;
    }
    if (!computedSummaryText.trim()) {
      toast.error("Please fill in the required item or request details.");
      return;
    }

    const res = createRequisition(
      {
        reqType: defaultReqType,
        requestingUnit: unit,
        requestedBy: profile.nameEn,
        itemSummary: computedSummaryText,
        estimatedAmountBdt: computedAmount,
        neededByDate: neededBy,
      },
      profile.nameEn,
      activeRole,
    );
    if (!res.ok || !res.data) {
      toast.error(res.error || "Could not submit requisition.");
      return;
    }
    if (res.data.splittingWarning) {
      toast.warning(`${res.data.reqNo} submitted with Package Splitting Alert! Consolidate with PO.`);
    } else {
      toast.success(`Requisition ${res.data.reqNo} submitted successfully!`);
    }
    setItemSummary("");
    setDestination("");
    setJustification("");
    onNavigate("/procurement/my-desk/my-requisitions");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "আমার ডেস্ক" : "My Desk" },
          { label: pageLabel },
        ]}
        primaryAction={
          !isNewReq
            ? { label: "+ New Requisition", icon: FilePlus2, onClick: () => onNavigate("/procurement/my-desk/new-requisition/purchase") }
            : undefined
        }
      />

      {isNewReq ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT: Bespoke Full-Width Form */}
          <form onSubmit={handleSubmitReq} className="xl:col-span-8 rounded-2xl bg-card border border-border/80 p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border/70">
              <div className="flex items-start gap-3">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <ReqIcon className="size-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-foreground">{reqMeta.title}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{reqMeta.subtitle}</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10.5px] font-bold">
                Target SLA: {reqMeta.sla}
              </span>
            </div>

            {/* Common Header Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <FormSelect
                label="Requisition Type"
                value={defaultReqType}
                onChange={(e) => onNavigate(`/procurement/my-desk/new-requisition/${e.target.value.toLowerCase().replace(/_/g, "-")}`)}
                options={[
                  { value: "PURCHASE", label: "Purchase Requisition" },
                  { value: "STORE_ISSUE", label: "Store Issue Requisition" },
                  { value: "ASSET_EQUIPMENT", label: "Asset / Equipment" },
                  { value: "VEHICLE", label: "Vehicle Requisition" },
                  { value: "MAINTENANCE_REPAIR", label: "Maintenance / Repair" },
                  { value: "CUSTODY_TRANSFER", label: "Custody Transfer / Return" },
                  { value: "FRAMEWORK_CALL_OFF", label: "Framework Call-Off" },
                ]}
              />
              <FormInput label="Requesting Unit *" value={unit} onChange={(e) => setUnit(e.target.value)} />
              <FormInput label={defaultReqType === "VEHICLE" ? "Departure Date *" : "Needed By Date *"} type="date" value={neededBy} onChange={(e) => setNeededBy(e.target.value)} />
            </div>

            {/* TYPE-SPECIFIC FIELDS */}
            {defaultReqType === "STORE_ISSUE" && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <FormSelect
                      label="Select Store Item *"
                      value={stockItemId}
                      onChange={(e) => setStockItemId(e.target.value)}
                      options={db.stockItems.map((s) => ({
                        value: s.id,
                        label: `${s.sku} — ${s.name} (${s.qtyOnHand} ${s.unit} in stock)`,
                      }))}
                    />
                  </div>
                  <FormInput label={`Issue Quantity (${selectedStock?.unit || "Units"}) *`} type="number" min="1" value={storeQty} onChange={(e) => setStoreQty(e.target.value)} />
                </div>
                {selectedStock && (
                  <div className="rounded-xl bg-muted/40 border border-border/70 p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div><span className="text-[10px] uppercase text-muted-foreground font-bold block">Store</span><strong>{selectedStock.storeName}</strong></div>
                    <div><span className="text-[10px] uppercase text-muted-foreground font-bold block">Available</span><strong className={selectedStock.qtyOnHand <= selectedStock.reorderLevel ? "text-destructive" : "text-success"}>{selectedStock.qtyOnHand} {selectedStock.unit}</strong></div>
                    <div><span className="text-[10px] uppercase text-muted-foreground font-bold block">Unit Cost</span><strong>৳{selectedStock.unitCostBdt.toLocaleString()}</strong></div>
                    <div><span className="text-[10px] uppercase text-muted-foreground font-bold block">Est. Issue Value</span><strong className="text-primary">৳{computedAmount.toLocaleString()}</strong></div>
                  </div>
                )}
              </div>
            )}

            {(defaultReqType === "PURCHASE" || defaultReqType === "ASSET_EQUIPMENT") && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <FormInput label="Item / Service Description *" value={itemSummary} onChange={(e) => setItemSummary(e.target.value)} placeholder="e.g. Core i7 Business Laptops (Brand-neutral spec)" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <FormInput label="Qty *" type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
                  <FormInput label="Unit" value={itemUnit} onChange={(e) => setItemUnit(e.target.value)} />
                </div>
                <FormInput label="Estimated Value (BDT, Excl. VAT) *" type="number" value={estAmount} onChange={(e) => setEstAmount(e.target.value)} />
                {defaultReqType === "PURCHASE" ? (
                  <FormInput label="Budget Head Code" value={budgetHead} onChange={(e) => setBudgetHead(e.target.value)} />
                ) : (
                  <FormSelect
                    label="Asset Class"
                    value={assetClass}
                    onChange={(e) => setAssetClass(e.target.value)}
                    options={[
                      { value: "IT_EQUIPMENT", label: "IT Equipment" },
                      { value: "FURNITURE", label: "Furniture" },
                      { value: "OFFICE_APPLIANCE", label: "Office Appliance" },
                      { value: "MACHINERY", label: "Machinery" },
                    ]}
                  />
                )}
                <FormInput label="Delivery / Room Location" value={locationRoom} onChange={(e) => setLocationRoom(e.target.value)} />
              </div>
            )}

            {defaultReqType === "VEHICLE" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <FormInput label="Destination / Route *" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. Bangladesh Secretariat → Rajshahi DC Office" />
                </div>
                <FormInput label="Return Date" type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
                <FormInput label="Number of Passengers" type="number" min="1" value={passengers} onChange={(e) => setPassengers(e.target.value)} />
                <FormSelect
                  label="Vehicle Class"
                  value={vehicleClass}
                  onChange={(e) => setVehicleClass(e.target.value)}
                  options={[
                    { value: "ADMIN_POOL", label: "Admin Pool (140L cap)" },
                    { value: "ENTITLED_OFFICER", label: "Entitled Officer (200L cap)" },
                    { value: "FIELD_UNO", label: "Field Inspection SUV (230L cap)" },
                  ]}
                />
              </div>
            )}

            {defaultReqType === "MAINTENANCE_REPAIR" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormSelect
                  label="Asset or Vehicle *"
                  value={repairAssetId}
                  onChange={(e) => setRepairAssetId(e.target.value)}
                  options={[
                    ...db.assets.map((a) => ({ value: a.id, label: `${a.assetCode} — ${a.name}` })),
                    ...db.vehicles.map((v) => ({ value: v.id, label: `${v.regNo} — ${v.model}` })),
                  ]}
                />
                <FormSelect
                  label="Urgency Level"
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  options={[
                    { value: "LOW", label: "Low (Routine)" },
                    { value: "MEDIUM", label: "Medium" },
                    { value: "HIGH", label: "High (Operational Impact)" },
                    { value: "EMERGENCY", label: "Emergency" },
                  ]}
                />
                <FormInput label="Issue / Fault Summary *" value={itemSummary} onChange={(e) => setItemSummary(e.target.value)} placeholder="e.g. Cooling failure / brake pad replacement" />
                <FormInput label="Estimated Repair Cost (BDT)" type="number" value={estAmount} onChange={(e) => setEstAmount(e.target.value)} />
              </div>
            )}

            {defaultReqType === "CUSTODY_TRANSFER" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormSelect
                  label="Select Asset *"
                  value={custodyAssetId}
                  onChange={(e) => setCustodyAssetId(e.target.value)}
                  options={db.assets.map((a) => ({ value: a.id, label: `${a.assetCode} — ${a.name} (${a.custodianName})` }))}
                />
                <FormSelect
                  label="Action Type"
                  value={transferAction}
                  onChange={(e) => setTransferAction(e.target.value)}
                  options={[
                    { value: "HANDOVER", label: "Handover to Another Officer" },
                    { value: "RETURN_TO_STORE", label: "Return to Central Store" },
                  ]}
                />
                {transferAction === "HANDOVER" && (
                  <FormInput label="Receiving Officer / Custodian *" value={newCustodian} onChange={(e) => setNewCustodian(e.target.value)} placeholder="e.g. Farhana Yasmin" />
                )}
                <FormInput label="HRMIS Transfer LPC Ref (if transfer)" value={hrmisRef} onChange={(e) => setHrmisRef(e.target.value)} placeholder="e.g. HR-LPC-2026-44" />
              </div>
            )}

            {defaultReqType === "FRAMEWORK_CALL_OFF" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormSelect
                  label="Active Contract / Framework *"
                  value={frameworkCntId}
                  onChange={(e) => setFrameworkCntId(e.target.value)}
                  options={db.contracts.map((c) => ({ value: c.id, label: `${c.contractNo} — ${c.title}` }))}
                />
                <FormInput label="Call-Off Amount (BDT)" type="number" value={callOffAmount} onChange={(e) => setCallOffAmount(e.target.value)} />
                <div className="sm:col-span-2">
                  <FormInput label="Supply Summary *" value={itemSummary} onChange={(e) => setItemSummary(e.target.value)} placeholder="e.g. 200 Reams A4 Paper & 15 Toner Cartridges" />
                </div>
              </div>
            )}

            <FormTextarea
              label="Official Justification / Remarks"
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Explain the operational need, urgency, or delivery instructions..."
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/70">
              <div className="text-[11px] text-muted-foreground">
                Requested by <strong className="text-foreground">{profile.nameEn}</strong> ({profile.labelEn})
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => onNavigate("/procurement/my-desk/my-requisitions")} className="h-9 px-4 rounded-xl border border-border text-xs font-bold cursor-pointer hover:bg-muted">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-primary/90">
                  <CheckCircle2 className="size-4" /> Submit Requisition
                </button>
              </div>
            </div>
          </form>

          {/* RIGHT: Live Summary, Stock & Policy Sidebar */}
          <aside className="xl:col-span-4 space-y-4">
            <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3 text-xs">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary">
                Live Request Summary
              </div>
              <div className="space-y-1.5 rounded-xl bg-muted/35 border border-border/60 p-3">
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Type</span><strong className="text-right">{reqMeta.title}</strong></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Unit</span><strong className="text-right">{unit}</strong></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Target Date</span><strong className="tabular-nums">{neededBy}</strong></div>
                {computedAmount > 0 && (
                  <div className="flex justify-between gap-2 pt-1.5 border-t border-border/60"><span className="text-muted-foreground">Est. Value</span><strong className="text-primary tabular-nums">৳{computedAmount.toLocaleString()}</strong></div>
                )}
              </div>
              {defaultReqType === "ASSET_EQUIPMENT" && computedAmount >= db.settings.capitalizationThresholdBdt && (
                <div className="rounded-lg bg-violet/10 border border-violet/25 px-3 py-2 text-[11px] font-semibold text-violet">
                  Above ৳{db.settings.capitalizationThresholdBdt.toLocaleString()} — will be QR-tagged & capitalized on GRN.
                </div>
              )}
              {defaultReqType === "PURCHASE" && (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-warning flex items-start gap-1.5">
                  <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
                  <span>Anti-Splitting Engine automatically checks similar FY requisitions crossing ৳10 Lakh RFQ cap.</span>
                </div>
              )}
            </div>

            {matchingStoreItems.length > 0 && (
              <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-2.5 text-xs">
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  {itemSummary.trim() && defaultReqType === "PURCHASE" ? "Matching Stock Available" : "Low Stock Watch"}
                </div>
                {matchingStoreItems.map((s) => (
                  <div key={s.id} className="rounded-lg border border-border/70 px-3 py-2 flex justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-foreground truncate">{s.name}</div>
                      <div className="text-[10px] text-muted-foreground">{s.storeName}</div>
                    </div>
                    <span className={`font-bold tabular-nums shrink-0 ${s.qtyOnHand <= s.reorderLevel ? "text-destructive" : "text-success"}`}>
                      {s.qtyOnHand} {s.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-2.5 text-xs">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Recent {defaultReqType.replace(/_/g, " ")} Requests
              </div>
              {recentSameType.length === 0 ? (
                <div className="text-muted-foreground">No prior requests of this type yet.</div>
              ) : (
                recentSameType.map((r) => (
                  <div key={r.id} className="rounded-lg border border-border/60 px-3 py-2 space-y-0.5">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold text-primary text-[11px]">{r.reqNo}</span>
                      <span className="text-[10px] font-bold text-muted-foreground">{r.status}</span>
                    </div>
                    <div className="font-semibold text-foreground truncate">{r.itemSummary}</div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      ) : isCustody ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myCustodyAssets.map((a) => (
            <QrLabelCard
              key={a.id}
              code={a.assetCode}
              title={a.name}
              subtitle={`${a.locationRoom} • Custodian: ${a.custodianName}`}
              meta={[
                { label: "Book Value", value: `৳${a.netBookValueBdt.toLocaleString()}` },
                { label: "Status", value: a.condition },
              ]}
            />
          ))}
        </div>
      ) : isCommittee ? (
        <DataTable
          columns={[
            { key: "code", label: "Package", accessor: (p) => p.packageCode, render: (p) => <span className="font-mono font-bold text-primary text-xs">{p.packageCode}</span> },
            { key: "title", label: "Title", accessor: (p) => p.title, render: (p) => <span className="font-bold text-xs">{p.title}</span> },
            { key: "method", label: "Method", accessor: (p) => p.method, render: (p) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{p.method}</span> },
            { key: "stage", label: "Stage", accessor: (p) => p.stage, render: (p) => <span className="text-xs font-semibold text-primary">{p.stage.replace(/_/g, " ")}</span> },
          ]}
          data={committeePackages}
          exportFilename="proc-committee-packages"
          onRowClick={() => onNavigate("/procurement/tendering/evaluation")}
        />
      ) : isNotices ? (
        <div className="space-y-3">
          {[
            { ref: "BPPA-CIR-2025-09", title: "Implementation of Public Procurement Rules (PPR) 2025", date: "2025-09-28", body: "154 Rules, 21 Schedules effective nationwide. Minimum OTM advertisement windows enforced under Rule 78(4), ALT check replaces ±10% cap." },
            { ref: "NBR-VDS-2026-07", title: "SRO 182/2025 VDS Amendment — Registered Start-up Exemption", date: "2026-07-01", body: "Verified start-ups are eligible for 0% VDS withholding under Rule 5 with mandatory Mushak-6.6 tracking." },
          ].map((n) => (
            <div key={n.ref} className="rounded-2xl bg-card border border-border/80 p-4 space-y-1.5 shadow-xs">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-primary inline-flex items-center gap-1.5"><Megaphone className="size-3.5" /> {n.ref}</span>
                <span className="text-muted-foreground tabular-nums">{n.date}</span>
              </div>
              <div className="text-sm font-extrabold text-foreground">{n.title}</div>
              <p className="text-xs text-muted-foreground">{n.body}</p>
            </div>
          ))}
        </div>
      ) : isHelpdesk ? (
        <div className="rounded-2xl bg-card border border-border/80 p-5 space-y-3 shadow-xs text-xs">
          <div className="font-extrabold text-sm flex items-center gap-2 text-foreground">
            <HelpCircle className="size-4 text-primary" /> Procurement & PPR 2025 Helpdesk
          </div>
          <p className="text-muted-foreground">For e-GP support, Rule 78(4) waivers, or VDS Mushak-6.6 queries, contact Central Procurement Cell (Ext. 4120) or email procurement-help@gov360.gov.bd.</p>
        </div>
      ) : (
        <DataTable
          columns={reqCols}
          data={
            isApprovals
              ? db.requisitions.filter((r) => r.status === "SUBMITTED")
              : isReturned
                ? db.requisitions.filter((r) => r.status === "REJECTED")
                : db.requisitions
          }
          exportFilename="proc-my-desk-requisitions"
        />
      )}
    </div>
  );
}
