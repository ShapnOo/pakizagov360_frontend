import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FilePlus2, HelpCircle, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { QrLabelCard } from "@/components/shared/data-display/QrLabelCard";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { createRequisition } from "../services/procService";
import type { PurchaseRequisition } from "../types/procurement.types";

interface ProcMyDeskPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcMyDeskPage({ currentPath, onNavigate }: ProcMyDeskPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useProcDb();

  // New Requisition Form #2 state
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

  const [unit, setUnit] = useState(profile.sectionEn || "ICT Cell");
  const [itemSummary, setItemSummary] = useState("");
  const [estAmount, setEstAmount] = useState("250000");
  const [neededBy, setNeededBy] = useState(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));

  const isCustody = currentPath.includes("/my-desk/my-custody/");
  const isCommittee = currentPath.includes("/my-desk/committees");
  const isNotices = currentPath.includes("/notices-help/notices");
  const isHelpdesk = currentPath.includes("/notices-help/helpdesk");
  const isApprovals = currentPath.endsWith("/approvals");
  const isReturned = currentPath.endsWith("/returned");
  const isAssigned = currentPath.endsWith("/assigned");

  const pageLabel = isNewReq
    ? `New ${defaultReqType.replace(/_/g, " ")} Requisition`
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

  const handleSubmitReq = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createRequisition(
      {
        reqType: defaultReqType,
        requestingUnit: unit,
        requestedBy: profile.nameEn,
        itemSummary,
        estimatedAmountBdt: Math.max(0, Number(estAmount) || 0),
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
      toast.success(`Requisition ${res.data.reqNo} submitted!`);
    }
    setItemSummary("");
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
        <form onSubmit={handleSubmitReq} className="max-w-2xl rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-extrabold text-foreground">{pageLabel} (Form #2)</h2>
            <p className="text-xs text-muted-foreground">
              Automatically checks Store availability and flags repeated similar items under the anti-splitting rule.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Requesting Unit *" value={unit} onChange={(e) => setUnit(e.target.value)} />
            <FormInput label="Needed By Date *" type="date" value={neededBy} onChange={(e) => setNeededBy(e.target.value)} />
            <div className="sm:col-span-2">
              <FormInput label="Item / Service Description *" value={itemSummary} onChange={(e) => setItemSummary(e.target.value)} placeholder="e.g. Office Laptops Batch C or A4 Paper" />
            </div>
            <FormInput label="Estimated Value (BDT, Excl. VAT)" type="number" value={estAmount} onChange={(e) => setEstAmount(e.target.value)} />
            <FormSelect
              label="Requisition Category"
              value={defaultReqType}
              onChange={(e) => onNavigate(`/procurement/my-desk/new-requisition/${e.target.value.toLowerCase().replace(/_/g, "-")}`)}
              options={[
                { value: "PURCHASE", label: "Purchase Requisition" },
                { value: "STORE_ISSUE", label: "Store Issue" },
                { value: "ASSET_EQUIPMENT", label: "Asset / Equipment" },
                { value: "VEHICLE", label: "Vehicle Requisition" },
                { value: "MAINTENANCE_REPAIR", label: "Maintenance / Repair" },
                { value: "CUSTODY_TRANSFER", label: "Custody Transfer" },
                { value: "FRAMEWORK_CALL_OFF", label: "Framework Call-Off" },
              ]}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => onNavigate("/procurement/my-desk/my-requisitions")} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <CheckCircle2 className="size-3.5" /> Submit Requisition
            </button>
          </div>
        </form>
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
