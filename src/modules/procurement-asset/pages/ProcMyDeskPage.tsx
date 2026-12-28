import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  ClipboardList,
  Eye,
  FilePlus2,
  HelpCircle,
  Megaphone,
  Package,
  Pencil,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  Wrench,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { QrLabelCard } from "@/components/shared/data-display/QrLabelCard";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, updateProcDb } from "../services/mockProcDb";
import { createRequisition } from "../services/procService";
import { getDofpApprovingTier } from "../utils/pprRulesEngine";
import type { PurchaseRequisition } from "../types/procurement.types";

const MINISTRY_UNITS = [
  "Cabinet Oversight & Central IT",
  "ICT & e-Governance Cell",
  "Administration Wing",
  "Accounts & Finance Section",
  "Estate & Land Section",
  "Transport & Fleet Cell",
  "Library & Archive",
  "Inspection & Audit Wing",
  "Procurement Cell",
  "Human Resource Wing",
  "Legal & Litigation Cell",
  "Regional Office — Chattogram",
  "Regional Office — Rajshahi",
];

const IBAS_BUDGET_HEADS = [
  { value: "4112201-ICT", label: "4112201 — Computer & ICT Equipment" },
  { value: "4112202-SW", label: "4112202 — Software & Licensing" },
  { value: "4112314-FURN", label: "4112314 — Office Furniture & Fixtures" },
  { value: "4112101-VEHC", label: "4112101 — Motor Vehicles" },
  { value: "3255101-STAT", label: "3255101 — Printing & Stationery" },
  { value: "3256102-SECU", label: "3256102 — Security & Outsourcing" },
  { value: "3257101-CONS", label: "3257101 — Consultancy Services" },
  { value: "3258101-REPR", label: "3258101 — Repair & Maintenance" },
];

const ROOM_LOCATIONS = [
  "Bldg 4 — Central Store (Ground)",
  "Bldg 4 — Floor 3, ICT Cell",
  "Bldg 4 — Floor 2, Admin Wing",
  "Bldg 4 — Floor 4, Accounts Section",
  "Bldg 4 — Conference Room",
  "Estate Wing — Dhaka HQ",
  "Regional Office — Chattogram",
  "Regional Office — Rajshahi",
];

const UNIT_OPTIONS = ["Nos", "Set", "Lot", "Ream", "Box", "Bottle", "Can", "Packet", "Unit", "Meter"];

const OFFICER_DIRECTORY = [
  "Tahmid Afsar Shapno",
  "Farhana Yasmin",
  "Kamrul Islam",
  "Salma Akter",
  "Mahmudul Hasan",
  "Ruhul Amin",
  "Nadia Sultana",
  "Dr. Farzana Karim",
];

const BRAND_KEYWORDS = ["hp ", "dell", "apple", "macbook", "cisco", "canon", "samsung", "toyota", "epson", "lenovo"];

interface ReqLineItem {
  id: string;
  catalogId: string; // stockItem.id or "CUSTOM"
  itemName: string;
  qty: number;
  unit: string;
  unitRate: number;
}

const REQ_META: Record<
  PurchaseRequisition["reqType"],
  { title: string; subtitle: string; sla: string; icon: typeof FilePlus2 }
> = {
  PURCHASE: {
    title: "Purchase Requisition",
    subtitle: "Select products from catalog or add custom lines — live stock & anti-splitting checks run automatically.",
    sla: "3–5 working days",
    icon: FilePlus2,
  },
  STORE_ISSUE: {
    title: "Store Issue Requisition",
    subtitle: "Draw multiple consumable items directly from available Central / Wing Store stock.",
    sla: "Same day / 24h",
    icon: Package,
  },
  ASSET_EQUIPMENT: {
    title: "Asset / Equipment Requisition",
    subtitle: "Request capital equipment (IT, furniture, machinery) subject to the ৳25,000 capitalization threshold.",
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
    subtitle: "Transfer an assigned asset to another officer or return it to Store with optional HRMIS LPC.",
    sla: "1–2 working days",
    icon: ShieldCheck,
  },
  FRAMEWORK_CALL_OFF: {
    title: "Framework Call-Off Request",
    subtitle: "Place a multi-item call-off order under an active approved Framework Agreement.",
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
  const confirm = useConfirm();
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

  // Shared fields (dropdown-driven!)
  const [unit, setUnit] = useState(MINISTRY_UNITS[0]);
  const [neededBy, setNeededBy] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [priority, setPriority] = useState("NORMAL");
  const [budgetHead, setBudgetHead] = useState(IBAS_BUDGET_HEADS[0].value);
  const [locationRoom, setLocationRoom] = useState(ROOM_LOCATIONS[0]);
  const [justification, setJustification] = useState("");
  const [declared, setDeclared] = useState(false);
  const [viewingReq, setViewingReq] = useState<PurchaseRequisition | null>(null);

  // Edit DRAFT / SUBMITTED Requisition modal
  const [editingReq, setEditingReq] = useState<PurchaseRequisition | null>(null);
  const [eReqUnit, setEReqUnit] = useState(MINISTRY_UNITS[0]);
  const [eReqNeededBy, setEReqNeededBy] = useState("");
  const [eReqSummary, setEReqSummary] = useState("");
  const [eReqAmount, setEReqAmount] = useState("0");
  const [eReqStatus, setEReqStatus] = useState<PurchaseRequisition["status"]>("DRAFT");

  const openEditReq = (r: PurchaseRequisition) => {
    setEditingReq(r);
    setEReqUnit(r.requestingUnit);
    setEReqNeededBy(r.neededByDate);
    setEReqSummary(r.itemSummary);
    setEReqAmount(String(r.estimatedAmountBdt));
    setEReqStatus(r.status);
  };

  // Multi-line Product Picker (used by PURCHASE, STORE_ISSUE, ASSET_EQUIPMENT, FRAMEWORK_CALL_OFF)
  const usesLines =
    defaultReqType === "PURCHASE" ||
    defaultReqType === "STORE_ISSUE" ||
    defaultReqType === "ASSET_EQUIPMENT" ||
    defaultReqType === "FRAMEWORK_CALL_OFF";

  const [lines, setLines] = useState<ReqLineItem[]>([
    {
      id: "ln-1",
      catalogId: db.stockItems[0]?.id || "CUSTOM",
      itemName: db.stockItems[0]?.name || "",
      qty: 2,
      unit: db.stockItems[0]?.unit || "Nos",
      unitRate: db.stockItems[0]?.unitCostBdt || 520,
    },
  ]);

  // ASSET_EQUIPMENT extra
  const [assetClass, setAssetClass] = useState("IT_EQUIPMENT");

  // VEHICLE fields
  const [destination, setDestination] = useState("");
  const [returnDate, setReturnDate] = useState(new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10));
  const [passengers, setPassengers] = useState("3");
  const [vehicleClass, setVehicleClass] = useState("ADMIN_POOL");

  // MAINTENANCE_REPAIR fields
  const [repairAssetId, setRepairAssetId] = useState(db.assets[0]?.id || "");
  const [issueText, setIssueText] = useState("");
  const [repairEstCost, setRepairEstCost] = useState("15000");

  // CUSTODY_TRANSFER fields
  const [custodyAssetId, setCustodyAssetId] = useState(db.assets[0]?.id || "");
  const [transferAction, setTransferAction] = useState("HANDOVER");
  const [newCustodian, setNewCustodian] = useState(OFFICER_DIRECTORY[1]);
  const [hrmisRef, setHrmisRef] = useState("");
  const selectedCustodyAsset = db.assets.find((a) => a.id === custodyAssetId);

  // FRAMEWORK_CALL_OFF extra
  const [frameworkCntId, setFrameworkCntId] = useState(db.contracts[0]?.id || "");

  const isCustody = currentPath.includes("/my-desk/my-custody/");
  const isCommittee = currentPath.includes("/my-desk/committees");
  const isNotices = currentPath.includes("/notices-help/notices");
  const isHelpdesk = currentPath.includes("/notices-help/helpdesk");
  const isApprovals = currentPath.endsWith("/approvals");
  const isReturned = currentPath.endsWith("/returned");
  const isAssigned = currentPath.endsWith("/assigned");

  const custodySub = currentPath.includes("/my-custody/store-items")
    ? "STORE_ITEMS"
    : currentPath.includes("/my-custody/handover-return")
      ? "HANDOVER"
      : currentPath.includes("/my-custody/verification-due")
        ? "VERIFICATION"
        : "ASSETS";

  const pageLabel = isNewReq
    ? reqMeta.title
    : isCustody
      ? custodySub === "STORE_ITEMS"
        ? "Store Items Issued to Me"
        : custodySub === "HANDOVER"
          ? "Custody Handover / Return"
          : custodySub === "VERIFICATION"
            ? "Asset Verification Due"
            : "Assets in My Custody"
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

  // Product options dropdown (combining real catalog + custom option)
  const productOptions = useMemo(() => {
    const base = db.stockItems.map((s) => ({
      value: s.id,
      label: `${s.sku} — ${s.name} (${s.qtyOnHand} ${s.unit} in stock • ৳${s.unitCostBdt.toLocaleString()})`,
    }));
    if (defaultReqType === "STORE_ISSUE") return base;
    return [{ value: "CUSTOM", label: "➕ Custom / New Unlisted Item" }, ...base];
  }, [db.stockItems, defaultReqType]);

  const updateLine = (id: string, patch: Partial<ReqLineItem>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleSelectCatalog = (lineId: string, catalogId: string) => {
    if (catalogId === "CUSTOM") {
      updateLine(lineId, { catalogId, itemName: "", unitRate: 0, unit: "Nos" });
      return;
    }
    const found = db.stockItems.find((s) => s.id === catalogId);
    if (found) {
      updateLine(lineId, {
        catalogId,
        itemName: found.name,
        unit: found.unit,
        unitRate: found.unitCostBdt,
      });
    }
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `ln-${Date.now()}`,
        catalogId: defaultReqType === "STORE_ISSUE" ? (db.stockItems[0]?.id || "CUSTOM") : "CUSTOM",
        itemName: defaultReqType === "STORE_ISSUE" ? (db.stockItems[0]?.name || "") : "",
        qty: 1,
        unit: "Nos",
        unitRate: defaultReqType === "STORE_ISSUE" ? (db.stockItems[0]?.unitCostBdt || 0) : 0,
      },
    ]);
  };

  const removeLine = (id: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  };

  const totalLineAmount = useMemo(
    () => lines.reduce((sum, l) => sum + Math.max(0, l.qty) * Math.max(0, l.unitRate), 0),
    [lines],
  );

  // PPR 2025 brand-neutral spec check
  const brandWarning = useMemo(() => {
    if (defaultReqType !== "PURCHASE" && defaultReqType !== "ASSET_EQUIPMENT") return null;
    const hit = lines.find((l) => {
      const lower = l.itemName.toLowerCase();
      return (
        BRAND_KEYWORDS.some((kw) => lower.includes(kw)) &&
        !lower.includes("equivalent")
      );
    });
    return hit ? `"${hit.itemName}" names a brand. Under PPR 2025, add "or equivalent" for neutral competition.` : null;
  }, [lines, defaultReqType]);

  // Stock-available nudge when creating a PURCHASE request
  const storeAvailableHint = useMemo(() => {
    if (defaultReqType !== "PURCHASE") return [];
    return lines
      .map((l) => db.stockItems.find((s) => s.id === l.catalogId && s.qtyOnHand > 0))
      .filter(Boolean);
  }, [lines, db.stockItems, defaultReqType]);

  const computedAmount = useMemo(() => {
    if (usesLines) return Math.round(totalLineAmount);
    if (defaultReqType === "MAINTENANCE_REPAIR") return Math.max(0, Number(repairEstCost) || 0);
    return 0;
  }, [usesLines, totalLineAmount, defaultReqType, repairEstCost]);

  const dofpTier = useMemo(() => getDofpApprovingTier(computedAmount), [computedAmount]);

  const computedSummaryText = useMemo(() => {
    if (usesLines) {
      const names = lines.filter((l) => l.itemName.trim()).map((l) => `${l.itemName} × ${l.qty} ${l.unit}`);
      return names.join(", ");
    }
    if (defaultReqType === "VEHICLE") {
      return destination.trim() ? `Vehicle (${vehicleClass}) → ${destination.trim()} (${passengers} pax)` : "";
    }
    if (defaultReqType === "CUSTODY_TRANSFER") {
      return selectedCustodyAsset
        ? `${transferAction}: ${selectedCustodyAsset.assetCode} → ${transferAction === "RETURN_TO_STORE" ? "Central Store" : newCustodian}`
        : "";
    }
    const a = db.assets.find((x) => x.id === repairAssetId);
    const v = db.vehicles.find((x) => x.id === repairAssetId);
    return `${a?.assetCode || v?.regNo || repairAssetId} — ${issueText.trim() || "Repair request"}`;
  }, [usesLines, lines, defaultReqType, destination, vehicleClass, passengers, selectedCustodyAsset, transferAction, newCustodian, db.assets, db.vehicles, repairAssetId, issueText]);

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
    {
      key: "view",
      label: "Actions",
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setViewingReq(r);
            }}
            className="h-7 px-2.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
          >
            <Eye className="size-3" /> View
          </button>
          {activeRole !== "AUD" && (r.status === "DRAFT" || r.status === "SUBMITTED") && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openEditReq(r);
              }}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="size-3" /> Edit
            </button>
          )}
        </div>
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

  const handleSubmitReq = (e: React.FormEvent) => {
    e.preventDefault();
    if (usesLines) {
      const invalidLine = lines.find((l) => !l.itemName.trim() || l.qty <= 0);
      if (invalidLine) {
        toast.error("Please select or enter a valid product and quantity (> 0) for every row.");
        return;
      }
      if (defaultReqType === "STORE_ISSUE") {
        const over = lines.find((l) => {
          const stk = db.stockItems.find((s) => s.id === l.catalogId);
          return stk && l.qty > stk.qtyOnHand;
        });
        if (over) {
          toast.error(`Requested quantity for "${over.itemName}" exceeds available store stock.`);
          return;
        }
      }
    }
    if (defaultReqType === "VEHICLE" && !destination.trim()) {
      toast.error("Please enter destination / route.");
      return;
    }
    if (!declared) {
      toast.error("Please confirm the accuracy declaration before submitting.");
      return;
    }

    const res = createRequisition(
      {
        reqType: defaultReqType,
        requestingUnit: unit,
        requestedBy: profile.nameEn,
        itemSummary: computedSummaryText || reqMeta.title,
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
      toast.warning(`${res.data.reqNo} submitted with Package Splitting Alert!`);
    } else {
      toast.success(`Requisition ${res.data.reqNo} submitted successfully!`);
    }
    setDeclared(false);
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

            {/* Common Header Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
              <FormSelect
                label="Requesting Unit *"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                options={MINISTRY_UNITS.map((u) => ({ value: u, label: u }))}
              />
              <FormInput label={defaultReqType === "VEHICLE" ? "Departure Date *" : "Needed By Date *"} type="date" value={neededBy} onChange={(e) => setNeededBy(e.target.value)} />
              <FormSelect
                label="Priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                options={[
                  { value: "NORMAL", label: "Normal" },
                  { value: "URGENT", label: "Urgent" },
                  { value: "TOP_PRIORITY", label: "Top Priority" },
                ]}
              />
            </div>

            {/* Multi-line Product / Item Picker (Dropdown!) */}
            {usesLines && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Products / Line Items ({lines.length})
                  </span>
                  <button
                    type="button"
                    onClick={addLine}
                    className="h-7 px-2.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <Plus className="size-3" /> Add Product Row
                  </button>
                </div>

                <div className="space-y-2.5">
                  {lines.map((line, idx) => {
                    const stk = db.stockItems.find((s) => s.id === line.catalogId);
                    const overStock = defaultReqType === "STORE_ISSUE" && stk && line.qty > stk.qtyOnHand;
                    return (
                      <div key={line.id} className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-2.5">
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                          <div className="md:col-span-5">
                            <FormSelect
                              label={`#${idx + 1} Select Product *`}
                              value={line.catalogId}
                              onChange={(e) => handleSelectCatalog(line.id, e.target.value)}
                              options={productOptions}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <FormInput
                              label="Qty *"
                              type="number"
                              min="1"
                              value={String(line.qty)}
                              onChange={(e) => updateLine(line.id, { qty: Math.max(0, Number(e.target.value) || 0) })}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <FormSelect
                              label="Unit"
                              value={line.unit}
                              onChange={(e) => updateLine(line.id, { unit: e.target.value })}
                              options={UNIT_OPTIONS.map((u) => ({ value: u, label: u }))}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <FormInput
                              label="Unit Rate (৳)"
                              type="number"
                              min="0"
                              value={String(line.unitRate)}
                              disabled={defaultReqType === "STORE_ISSUE" && Boolean(stk)}
                              onChange={(e) => updateLine(line.id, { unitRate: Math.max(0, Number(e.target.value) || 0) })}
                            />
                          </div>
                          <div className="md:col-span-1 flex justify-end">
                            <button
                              type="button"
                              disabled={lines.length <= 1}
                              onClick={() => removeLine(line.id)}
                              className="h-10 w-10 rounded-xl border border-border hover:bg-destructive/10 hover:text-destructive flex items-center justify-center cursor-pointer disabled:opacity-35"
                              title="Remove row"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>

                        {line.catalogId === "CUSTOM" && (
                          <FormInput
                            label="Custom Product / Specification *"
                            value={line.itemName}
                            onChange={(e) => updateLine(line.id, { itemName: e.target.value })}
                            placeholder="e.g. Core i7 Business Laptop or equivalent"
                          />
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                          <div className="text-muted-foreground">
                            {stk ? (
                              <>
                                Store: <strong className="text-foreground">{stk.storeName}</strong> • Available:{" "}
                                <strong className={stk.qtyOnHand <= stk.reorderLevel ? "text-destructive" : "text-success"}>
                                  {stk.qtyOnHand} {stk.unit}
                                </strong>
                                {overStock && <span className="ml-2 font-bold text-destructive">⚠ Exceeds stock!</span>}
                              </>
                            ) : (
                              "Unlisted / custom item — requires Market Survey rate basis."
                            )}
                          </div>
                          <div className="font-bold text-foreground tabular-nums">
                            Line Total: ৳{(line.qty * line.unitRate).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Extra Dropdowns per type */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {defaultReqType === "PURCHASE" && (
                    <FormSelect label="iBAS++ Budget Head" value={budgetHead} onChange={(e) => setBudgetHead(e.target.value)} options={IBAS_BUDGET_HEADS} />
                  )}
                  {defaultReqType === "ASSET_EQUIPMENT" && (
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
                  {defaultReqType === "FRAMEWORK_CALL_OFF" && (
                    <FormSelect
                      label="Active Framework Contract"
                      value={frameworkCntId}
                      onChange={(e) => setFrameworkCntId(e.target.value)}
                      options={db.contracts.map((c) => ({ value: c.id, label: `${c.contractNo} — ${c.title}` }))}
                    />
                  )}
                  <FormSelect
                    label="Delivery / Room Location"
                    value={locationRoom}
                    onChange={(e) => setLocationRoom(e.target.value)}
                    options={ROOM_LOCATIONS.map((r) => ({ value: r, label: r }))}
                  />
                </div>
              </div>
            )}

            {/* Brand-neutral & Stock-available Warnings */}
            {brandWarning && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-warning font-semibold flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{brandWarning}</span>
              </div>
            )}
            {storeAvailableHint.length > 0 && (
              <div className="rounded-xl border border-info/30 bg-info/10 px-3.5 py-2.5 text-xs text-info font-semibold flex items-center gap-2">
                <Package className="size-4 shrink-0" />
                <span>
                  Store check: <strong>{storeAvailableHint.length}</strong> selected product(s) are already in stock — consider using <strong>Store Issue</strong> first!
                </span>
              </div>
            )}

            {defaultReqType === "VEHICLE" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <FormInput label="Destination / Route *" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. Bangladesh Secretariat → Rajshahi DC Office" />
                </div>
                <FormInput label="Return Date" type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
                <FormInput label="Passengers" type="number" min="1" value={passengers} onChange={(e) => setPassengers(e.target.value)} />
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
                <FormInput label="Estimated Repair Cost (BDT)" type="number" value={repairEstCost} onChange={(e) => setRepairEstCost(e.target.value)} />
                <div className="sm:col-span-2">
                  <FormInput label="Fault / Issue Summary *" value={issueText} onChange={(e) => setIssueText(e.target.value)} placeholder="e.g. AC compressor noise / vehicle brake pad replacement" />
                </div>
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
                  label="Transfer Action"
                  value={transferAction}
                  onChange={(e) => setTransferAction(e.target.value)}
                  options={[
                    { value: "HANDOVER", label: "Handover to Officer" },
                    { value: "RETURN_TO_STORE", label: "Return to Central Store" },
                  ]}
                />
                {transferAction === "HANDOVER" && (
                  <FormSelect
                    label="Receiving Officer *"
                    value={newCustodian}
                    onChange={(e) => setNewCustodian(e.target.value)}
                    options={OFFICER_DIRECTORY.map((o) => ({ value: o, label: o }))}
                  />
                )}
                <FormInput label="HRMIS Transfer LPC Ref" value={hrmisRef} onChange={(e) => setHrmisRef(e.target.value)} placeholder="e.g. HR-LPC-2026-44" />
              </div>
            )}

            <FormTextarea
              label="Official Justification / Remarks"
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Explain operational need, urgency, or delivery instructions..."
            />

            <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
              <input type="checkbox" checked={declared} onChange={(e) => setDeclared(e.target.checked)} className="mt-0.5 size-4 accent-primary" />
              <span>I certify that this request is for genuine official use and complies with PPR 2025 / government austerity rules.</span>
            </label>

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

          {/* RIGHT: Live Summary, DOFP Tier & Recent */}
          <aside className="xl:col-span-4 space-y-4">
            <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3 text-xs">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary">
                Live Request Summary
              </div>
              <div className="space-y-1.5 rounded-xl bg-muted/35 border border-border/60 p-3">
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Type</span><strong className="text-right">{reqMeta.title}</strong></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Unit</span><strong className="text-right truncate max-w-[180px]">{unit}</strong></div>
                <div className="flex justify-between gap-2"><span className="text-muted-foreground">Priority</span><strong className={priority === "TOP_PRIORITY" ? "text-destructive" : "text-foreground"}>{priority}</strong></div>
                {usesLines && <div className="flex justify-between gap-2"><span className="text-muted-foreground">Line Items</span><strong>{lines.length} product(s)</strong></div>}
                {computedAmount > 0 && (
                  <>
                    <div className="flex justify-between gap-2 pt-1.5 border-t border-border/60">
                      <span className="text-muted-foreground">Grand Total</span>
                      <strong className="text-primary tabular-nums text-sm">৳{computedAmount.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">DOFP Approving Tier</span>
                      <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-extrabold">{dofpTier}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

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
        custodySub === "STORE_ITEMS" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-card border border-border/80 px-4 py-3 text-xs">
              <span className="font-semibold text-muted-foreground">
                Consumable store items issued under vouchers to your section / custody.
              </span>
              <button
                type="button"
                onClick={() => onNavigate("/procurement/my-desk/new-requisition/store-issue")}
                className="h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold cursor-pointer"
              >
                + Request Store Issue
              </button>
            </div>
            <DataTable
              columns={[
                { key: "no", label: "Voucher No", accessor: (v) => v.voucherNo, render: (v) => <span className="font-mono font-bold text-primary text-xs">{v.voucherNo}</span> },
                { key: "type", label: "Type", accessor: (v) => v.voucherType, render: (v) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{v.voucherType}</span> },
                { key: "item", label: "Item Issued", accessor: (v) => v.itemName, render: (v) => <span className="font-bold text-xs">{v.itemName}</span> },
                { key: "qty", label: "Qty", accessor: (v) => v.qty, render: (v) => <span className="tabular-nums font-bold text-xs">{v.qty}</span> },
                { key: "unit", label: "Issued To", accessor: (v) => v.targetUnit, render: (v) => <span className="text-xs">{v.targetUnit}</span> },
                { key: "date", label: "Issued On", accessor: (v) => v.issuedAt, render: (v) => <span className="tabular-nums text-xs text-muted-foreground">{v.issuedAt}</span> },
              ]}
              data={db.vouchers}
              exportFilename="my-issued-store-items"
            />
          </div>
        ) : custodySub === "HANDOVER" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-card border border-border/80 px-4 py-3 text-xs">
              <span className="font-semibold text-muted-foreground">
                Asset handover & return history with HRMIS transfer clearance references.
              </span>
              <button
                type="button"
                onClick={() => onNavigate("/procurement/my-desk/new-requisition/custody-transfer-return")}
                className="h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold cursor-pointer"
              >
                + Start Handover / Return
              </button>
            </div>
            <DataTable
              columns={[
                { key: "code", label: "Asset Code", accessor: (c) => c.assetCode, render: (c) => <span className="font-mono font-bold text-primary text-xs">{c.assetCode}</span> },
                { key: "flow", label: "From → To", accessor: (c) => `${c.fromCustodian} ${c.toCustodian}`, render: (c) => <span className="text-xs font-semibold">{c.fromCustodian} → <strong>{c.toCustodian}</strong></span> },
                { key: "cond", label: "Condition", accessor: (c) => c.condition, render: (c) => <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">{c.condition}</span> },
                { key: "date", label: "Handover Date", accessor: (c) => c.handoverDate, render: (c) => <span className="tabular-nums text-xs">{c.handoverDate}</span> },
                { key: "hrmis", label: "HRMIS LPC Ref", accessor: (c) => c.hrmisTransferClearanceRef || "—", render: (c) => <span className="font-mono text-xs">{c.hrmisTransferClearanceRef || "—"}</span> },
              ]}
              data={db.custodyTransfers}
              exportFilename="my-custody-handovers"
            />
          </div>
        ) : custodySub === "VERIFICATION" ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-warning font-semibold flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              <span>Annual Physical Verification — confirm each assigned asset is present and serviceable.</span>
            </div>
            <DataTable
              columns={[
                { key: "code", label: "Asset Code", accessor: (a) => a.assetCode, render: (a) => <span className="font-mono font-bold text-primary text-xs">{a.assetCode}</span> },
                { key: "name", label: "Asset & Room", accessor: (a) => `${a.name} ${a.locationRoom}`, render: (a) => <div><div className="font-bold text-xs">{a.name}</div><div className="text-[10.5px] text-muted-foreground">{a.locationRoom}</div></div> },
                { key: "cond", label: "Current Condition", accessor: (a) => a.condition, render: (a) => <span className="text-xs font-semibold">{a.condition}</span> },
                {
                  key: "verify",
                  label: "Self-Verification Action",
                  render: (a) => {
                    const verified = db.assetLogs.some((l) => l.assetId === a.id && l.actionType === "VERIFICATION");
                    return verified ? (
                      <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Verified Present</span>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateProcDb((curr) =>
                              appendProcAuditLog(
                                {
                                  ...curr,
                                  assetLogs: [
                                    {
                                      id: `al-${Date.now()}`,
                                      assetId: a.id,
                                      assetCode: a.assetCode,
                                      actionType: "VERIFICATION",
                                      physicalStatus: "FOUND_GOOD",
                                      costBdt: 0,
                                      notes: "Self-verified present & serviceable by custodian.",
                                      loggedAt: new Date().toISOString().slice(0, 10),
                                    },
                                    ...curr.assetLogs,
                                  ],
                                },
                                {
                                  actorName: profile.nameEn,
                                  actorRole: activeRole,
                                  action: "ASSET_SELF_VERIFIED",
                                  category: "GENERAL",
                                  entityRef: a.assetCode,
                                  summary: `Custodian verified ${a.assetCode} present (GOOD).`,
                                },
                              ),
                            );
                            toast.success(`${a.assetCode} verified present!`);
                          }}
                          className="h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold cursor-pointer"
                        >
                          ✓ Verify Good
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate("/procurement/my-desk/new-requisition/maintenance-repair");
                          }}
                          className="h-7 px-2.5 rounded-lg border border-border hover:bg-muted text-[10.5px] font-bold cursor-pointer"
                        >
                          Report Issue
                        </button>
                      </div>
                    );
                  },
                },
              ]}
              data={myCustodyAssets}
              exportFilename="my-asset-verification-due"
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-card border border-border/80 p-4">
                <div className="text-[10.5px] font-bold uppercase text-muted-foreground">Assigned Assets</div>
                <div className="text-xl font-extrabold text-foreground mt-0.5">{myCustodyAssets.length}</div>
              </div>
              <div className="rounded-xl bg-card border border-border/80 p-4">
                <div className="text-[10.5px] font-bold uppercase text-muted-foreground">Total Book Value (NBV)</div>
                <div className="text-xl font-extrabold text-primary mt-0.5 tabular-nums">
                  ৳{myCustodyAssets.reduce((s, a) => s + a.netBookValueBdt, 0).toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-card border border-border/80 p-4">
                <div className="text-[10.5px] font-bold uppercase text-muted-foreground">Needs Repair / Flagged</div>
                <div className="text-xl font-extrabold text-amber-600 mt-0.5">
                  {myCustodyAssets.filter((a) => a.condition !== "GOOD").length}
                </div>
              </div>
            </div>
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
          </div>
        )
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
          onRowClick={(r) => setViewingReq(r)}
        />
      )}

      {/* Official Bangladesh Government Printable Requisition View */}
      <ViewModal
        open={Boolean(viewingReq)}
        onOpenChange={(o) => !o && setViewingReq(null)}
        title={viewingReq ? `Official Requisition — ${viewingReq.reqNo}` : "Requisition"}
        subtitle="Government of the People's Republic of Bangladesh • Form #2"
        size="lg"
        footer={
          viewingReq ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full print:hidden">
              <div className="flex items-center gap-2">
                {activeRole !== "AUD" && (viewingReq.status === "DRAFT" || viewingReq.status === "SUBMITTED") && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingReq;
                      setViewingReq(null);
                      openEditReq(target);
                    }}
                    className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="size-3.5" /> Edit
                  </button>
                )}
                {viewingReq.status === "SUBMITTED" && activeRole !== "AUD" && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({ title: `Approve requisition ${viewingReq.reqNo}?`, description: `Approves ${viewingReq.itemSummary}.`, confirmLabel: "Yes, Approve" });
                        if (!ok) return;
                        updateProcDb((curr) =>
                          appendProcAuditLog(
                            {
                              ...curr,
                              requisitions: curr.requisitions.map((x) =>
                                x.id === viewingReq.id ? { ...x, status: "APPROVED" } : x,
                              ),
                            },
                            {
                              actorName: profile.nameEn,
                              actorRole: activeRole,
                              action: "REQUISITION_APPROVED",
                              category: "GENERAL",
                              entityRef: viewingReq.reqNo,
                              summary: `Approved ${viewingReq.reqNo} (${viewingReq.itemSummary}).`,
                            },
                          ),
                        );
                        toast.success(`Approved ${viewingReq.reqNo}!`);
                        setViewingReq({ ...viewingReq, status: "APPROVED" });
                      }}
                      className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await confirm({ title: `Return/Reject requisition ${viewingReq.reqNo}?`, confirmLabel: "Yes, Return", variant: "destructive" });
                        if (!ok) return;
                        updateProcDb((curr) =>
                          appendProcAuditLog(
                            {
                              ...curr,
                              requisitions: curr.requisitions.map((x) =>
                                x.id === viewingReq.id ? { ...x, status: "REJECTED" } : x,
                              ),
                            },
                            {
                              actorName: profile.nameEn,
                              actorRole: activeRole,
                              action: "REQUISITION_REJECTED",
                              category: "GENERAL",
                              entityRef: viewingReq.reqNo,
                              summary: `Returned/Rejected ${viewingReq.reqNo}.`,
                            },
                          ),
                        );
                        toast.warning(`Returned ${viewingReq.reqNo}.`);
                        setViewingReq({ ...viewingReq, status: "REJECTED" });
                      }}
                      className="h-9 px-4 rounded-lg border border-destructive/40 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="size-3.5" /> Return / Reject
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5" /> Print Official Slip
              </button>
            </div>
          ) : null
        }
      >
        {viewingReq && (
          <div className="rounded-xl border-2 border-slate-300 bg-white text-slate-900 p-6 space-y-5 text-xs">
            {/* Official Govt Letterhead */}
            <div className="text-center border-b-2 border-slate-800 pb-4 space-y-1">
              <div className="mx-auto size-11 rounded-full bg-emerald-700 text-white font-black text-sm flex items-center justify-center ring-4 ring-emerald-700/15">
                BD
              </div>
              <div className="text-base font-extrabold tracking-tight pt-1">
                গণপ্রজাতন্ত্রী বাংলাদেশ সরকার
              </div>
              <div className="text-xs font-bold text-slate-700">
                Government of the People&apos;s Republic of Bangladesh
              </div>
              <div className="text-[11px] text-slate-600">
                Ministry of Public Infrastructure & Estates • Central Procurement & Asset Cell
              </div>
              <div className="inline-block mt-2 px-4 py-1 border border-slate-800 font-extrabold uppercase tracking-wider text-[11px]">
                ক্রয় ও সেবা চাহিদাপত্র / Official Requisition Form (Form #2)
              </div>
            </div>

            {/* Memo & Date Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-semibold">
              <div>স্মারক নং (Memo / Req No): <span className="font-mono font-extrabold text-blue-800">{viewingReq.reqNo}</span></div>
              <div>তারিখ (Date): <span className="tabular-nums font-bold">{viewingReq.createdAt}</span></div>
            </div>

            {/* Anti-Splitting Warning (if triggered) */}
            {viewingReq.splittingWarning && (
              <div className="rounded-lg border border-amber-500 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900 flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                <span>PPR 2025 Anti-Splitting Alert: Similar FY items cross threshold. Consolidate before tendering or record HOPE justification.</span>
              </div>
            )}

            {/* Formal Bordered Details Grid */}
            <table className="w-full border-collapse border border-slate-400 text-[11.5px]">
              <tbody>
                <tr>
                  <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold w-1/3">চাহিদাকারী দপ্তর / Requesting Unit</td>
                  <td className="border border-slate-400 px-3 py-2 font-semibold">{viewingReq.requestingUnit}</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">প্রস্তাবকারী কর্মকর্তা / Requested By</td>
                  <td className="border border-slate-400 px-3 py-2 font-semibold">{viewingReq.requestedBy}</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">চাহিদার ধরন / Requisition Type</td>
                  <td className="border border-slate-400 px-3 py-2 font-semibold">{viewingReq.reqType.replace(/_/g, " ")}</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">প্রয়োজনীয় তারিখ / Needed By Date</td>
                  <td className="border border-slate-400 px-3 py-2 tabular-nums font-semibold">{viewingReq.neededByDate}</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">প্রাক্কলিত মূল্য / Estimated Value</td>
                  <td className="border border-slate-400 px-3 py-2 font-extrabold text-emerald-800 tabular-nums">
                    {viewingReq.estimatedAmountBdt > 0
                      ? `৳${viewingReq.estimatedAmountBdt.toLocaleString()} (Excl. VAT/Tax)`
                      : "N/A (Non-monetary / Store / Vehicle)"}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">অনুমোদন স্তর / DOFP Approving Tier</td>
                  <td className="border border-slate-400 px-3 py-2 font-bold">{getDofpApprovingTier(viewingReq.estimatedAmountBdt)}</td>
                </tr>
                <tr>
                  <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">বর্তমান অবস্থা / Current Status</td>
                  <td className="border border-slate-400 px-3 py-2">
                    <span
                      className={`px-2 py-0.5 rounded border text-[10.5px] font-extrabold uppercase ${
                        viewingReq.status === "APPROVED"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-400"
                          : viewingReq.status === "REJECTED"
                            ? "bg-red-50 text-red-800 border-red-400"
                            : "bg-blue-50 text-blue-800 border-blue-400"
                      }`}
                    >
                      {viewingReq.status}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold align-top">পণ্য / সেবার বিবরণ / Item Details</td>
                  <td className="border border-slate-400 px-3 py-2.5 font-semibold leading-relaxed">{viewingReq.itemSummary}</td>
                </tr>
              </tbody>
            </table>

            {/* Official 3-Column Signature Block */}
            <div className="grid grid-cols-3 gap-6 pt-10 text-center text-[10.5px]">
              <div className="border-t border-slate-700 pt-1.5">
                <div className="font-bold">{viewingReq.requestedBy}</div>
                <div className="text-slate-600">প্রস্তাবকারী / Requested By</div>
              </div>
              <div className="border-t border-slate-700 pt-1.5">
                <div className="font-bold">Store Officer</div>
                <div className="text-slate-600">মজুত যাচাই / Stock Check</div>
              </div>
              <div className="border-t border-slate-700 pt-1.5">
                <div className="font-bold">{viewingReq.status === "APPROVED" ? profile.nameEn : "Pending"}</div>
                <div className="text-slate-600">অনুমোদনকারী / Approving Authority</div>
              </div>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Edit DRAFT / SUBMITTED Requisition Modal */}
      <ViewModal
        open={Boolean(editingReq)}
        onOpenChange={(o) => !o && setEditingReq(null)}
        title={editingReq ? `Edit Requisition — ${editingReq.reqNo}` : "Edit Requisition"}
        subtitle={editingReq ? `${editingReq.reqType.replace(/_/g, " ")} • Only DRAFT / SUBMITTED requisitions can be modified` : undefined}
        size="md"
        footer={
          editingReq ? (
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setEditingReq(null)}
                className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!eReqSummary.trim()) {
                    toast.error("Item / service summary is required.");
                    return;
                  }
                  const nextAmt = Math.max(0, Number(eReqAmount) || 0);
                  updateProcDb((curr) =>
                    appendProcAuditLog(
                      {
                        ...curr,
                        requisitions: curr.requisitions.map((x) =>
                          x.id === editingReq.id
                            ? {
                                ...x,
                                requestingUnit: eReqUnit,
                                neededByDate: eReqNeededBy,
                                itemSummary: eReqSummary.trim(),
                                estimatedAmountBdt: nextAmt,
                                status: eReqStatus,
                              }
                            : x,
                        ),
                      },
                      {
                        actorName: profile.nameEn,
                        actorRole: activeRole,
                        action: "REQUISITION_UPDATED",
                        category: "GENERAL",
                        entityRef: editingReq.reqNo,
                        summary: `Updated ${editingReq.reqNo} (${eReqStatus}, ৳${nextAmt.toLocaleString()}).`,
                      },
                    ),
                  );
                  toast.success(`Updated requisition ${editingReq.reqNo}.`);
                  setEditingReq(null);
                }}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          ) : null
        }
      >
        {editingReq && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormSelect
                label="Requesting Unit *"
                value={eReqUnit}
                onChange={(e) => setEReqUnit(e.target.value)}
                options={
                  MINISTRY_UNITS.includes(eReqUnit)
                    ? MINISTRY_UNITS.map((u) => ({ value: u, label: u }))
                    : [{ value: eReqUnit, label: eReqUnit }, ...MINISTRY_UNITS.map((u) => ({ value: u, label: u }))]
                }
              />
              <FormInput
                label="Needed By Date *"
                type="date"
                value={eReqNeededBy}
                onChange={(e) => setEReqNeededBy(e.target.value)}
              />
              <FormInput
                label="Estimated Amount (BDT)"
                type="number"
                min="0"
                value={eReqAmount}
                onChange={(e) => setEReqAmount(e.target.value)}
              />
              <FormSelect
                label="Status"
                value={eReqStatus}
                onChange={(e) => setEReqStatus(e.target.value as PurchaseRequisition["status"])}
                options={[
                  { value: "DRAFT", label: "DRAFT" },
                  { value: "SUBMITTED", label: "SUBMITTED" },
                ]}
              />
            </div>
            <FormTextarea
              label="Item / Service Summary *"
              value={eReqSummary}
              onChange={(e) => setEReqSummary(e.target.value)}
            />
            <div className="rounded-xl bg-primary/5 border border-primary/20 px-3 py-2 flex items-center justify-between">
              <span className="text-muted-foreground font-semibold">Live DOFP Approving Tier</span>
              <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10.5px] font-extrabold">
                {getDofpApprovingTier(Math.max(0, Number(eReqAmount) || 0))}
              </span>
            </div>
          </div>
        )}
      </ViewModal>
    </div>
  );
}
