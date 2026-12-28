import { useMemo, useState } from "react";
import { AlertTriangle, Eye, EyeOff, Lock, Plus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { PACKAGE_STAGE_META, PROCUREMENT_METHODS, type ProcurementMethod } from "../constants/procConstants";
import { useProcDb } from "../hooks/useProcDb";
import { createAppPackage, recordSealedEstimateAccess } from "../services/procService";
import type { AppPackage, PackageCategory, PurchaseRequisition } from "../types/procurement.types";

interface ProcPlanningPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcPlanningPage({ currentPath, onNavigate }: ProcPlanningPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();

  const sub = currentPath.split("/").pop() || "app";
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  // Form #1: New APP Package Modal
  const [openNew, setOpenNew] = useState(false);
  const [pkgCode, setPkgCode] = useState(`GD-2026-0${db.packages.length + 1}`);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<PackageCategory>("GOODS");
  const [method, setMethod] = useState<ProcurementMethod>("OTM");
  const [estCost, setEstCost] = useState("5000000");
  const [budgetHead, setBudgetHead] = useState("4112201-ICT");
  const [fundSource, setFundSource] = useState<AppPackage["fundSource"]>("ADP_GOB");
  const [strategy, setStrategy] = useState("");
  const [validityDays, setValidityDays] = useState("90");
  const [isAdvance, setIsAdvance] = useState(false);

  const splittingCount = useMemo(() => db.packages.filter((p) => p.splittingAlertFlag).length + db.requisitions.filter((r) => r.splittingWarning).length, [db.packages, db.requisitions]);

  const pkgCols: DataTableColumn<AppPackage>[] = [
    { key: "code", label: "Package", sortable: true, accessor: (p) => p.packageCode, render: (p) => <span className="font-mono font-bold text-primary text-xs">{p.packageCode}</span> },
    {
      key: "title",
      label: "Title & Rule 24 Strategy",
      accessor: (p) => `${p.title} ${p.method}`,
      render: (p) => (
        <div>
          <div className="font-bold text-xs text-foreground flex flex-wrap items-center gap-1.5">
            <span>{p.title}</span>
            {p.splittingAlertFlag && (
              <span className="px-1.5 py-0.5 rounded bg-warning/15 text-amber-800 text-[9px] font-extrabold">SPLIT ALERT</span>
            )}
            {p.isAdvanceProcurement && (
              <span className="px-1.5 py-0.5 rounded bg-violet/15 text-violet text-[9px] font-extrabold">ADVANCE</span>
            )}
          </div>
          <div className="text-[10.5px] text-muted-foreground truncate max-w-md">{p.strategyNoteRule24}</div>
        </div>
      ),
    },
    { key: "method", label: "Method / Tier", accessor: (p) => `${p.method} ${p.approvingTier}`, render: (p) => <span className="text-xs font-semibold">{p.method} • <strong className="text-primary">{p.approvingTier}</strong></span> },
    {
      key: "estimate",
      label: sub === "estimate" ? "Sealed Estimate" : "Est. Value",
      sortable: true,
      accessor: (p) => p.estimatedCostExclVat,
      render: (p) => {
        if (sub !== "estimate") {
          return <span className="tabular-nums text-xs font-semibold">৳{(p.estimatedCostExclVat / 100_000).toFixed(1)}L</span>;
        }
        const shown = revealedIds.has(p.id);
        return (
          <div className="inline-flex items-center gap-1.5">
            <span className={`font-mono text-xs font-bold ${shown ? "text-foreground" : "text-muted-foreground"}`}>
              {shown ? `৳${p.estimatedCostExclVat.toLocaleString()}` : "••••••••••"}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!shown) {
                  recordSealedEstimateAccess(p.packageCode, profile.nameEn, activeRole);
                  toast.info(`Estimate revealed & logged to BID_ACCESS audit for ${p.packageCode}.`);
                }
                setRevealedIds((prev) => {
                  const next = new Set(prev);
                  if (shown) next.delete(p.id);
                  else next.add(p.id);
                  return next;
                });
              }}
              className="h-6 px-1.5 rounded border border-border hover:bg-muted inline-flex items-center gap-0.5 text-[10px] font-bold cursor-pointer"
            >
              {shown ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
              {shown ? "Hide" : "Reveal"}
            </button>
          </div>
        );
      },
    },
    {
      key: "budget",
      label: sub === "budget-check" ? "Budget Gate" : "Stage",
      accessor: (p) => (sub === "budget-check" ? (p.budgetConfirmed ? "CONFIRMED" : "PENDING") : p.stage),
      render: (p) => {
        if (sub === "budget-check") {
          return p.budgetConfirmed ? (
            <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Confirmed</span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">NOA Blocked</span>
          );
        }
        const m = PACKAGE_STAGE_META[p.stage] || PACKAGE_STAGE_META.APP_PLANNED;
        return <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${m.className}`}>{isBn ? m.labelBn : m.labelEn}</span>;
      },
    },
  ];

  const reqCols: DataTableColumn<PurchaseRequisition>[] = [
    { key: "reqNo", label: "Req No", accessor: (r) => r.reqNo, render: (r) => <span className="font-mono font-bold text-primary text-xs">{r.reqNo}</span> },
    { key: "item", label: "Item & Unit", accessor: (r) => r.itemSummary, render: (r) => <div><div className="font-bold text-xs">{r.itemSummary}</div><div className="text-[10.5px] text-muted-foreground">{r.requestingUnit} • {r.requestedBy}</div></div> },
    { key: "amt", label: "Est. Amount", accessor: (r) => r.estimatedAmountBdt, render: (r) => <span className="tabular-nums text-xs font-semibold">৳{r.estimatedAmountBdt.toLocaleString()}</span> },
    { key: "split", label: "Splitting Check", accessor: (r) => (r.splittingWarning ? "FLAGGED" : "OK"), render: (r) => r.splittingWarning ? <span className="px-2 py-0.5 rounded-full bg-warning/15 text-amber-800 text-[10px] font-bold">Split Warning</span> : <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Clear</span> },
    { key: "status", label: "Status", accessor: (r) => r.status, render: (r) => <span className="text-xs font-semibold">{r.status}</span> },
  ];

  const handleSavePkg = () => {
    const res = createAppPackage(
      {
        packageCode: pkgCode,
        fiscalYear: db.settings.fiscalYear,
        pprRegime: db.settings.activePprRegime,
        title,
        category,
        method,
        strategyNoteRule24: strategy,
        estimatedCostExclVat: Math.max(0, Number(estCost) || 0),
        budgetHeadCode: budgetHead,
        fundSource,
        budgetConfirmed: !isAdvance,
        isAdvanceProcurement: isAdvance,
        tenderValidityDays: Number(validityDays) || 90,
      },
      profile.nameEn,
      activeRole,
    );
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Created APP Package ${pkgCode}.`);
    setOpenNew(false);
    setTitle("");
    setStrategy("");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "পরিকল্পনা ও চাহিদা" : "Planning & Requisition" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "app"
            ? { label: "+ New APP Package (Form #1)", icon: Plus, onClick: () => setOpenNew(true) }
            : undefined
        }
      />

      {splittingCount > 0 && (sub === "app" || sub === "requisitions" || sub === "consolidation") && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-warning font-semibold flex items-center gap-2">
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            Anti-Splitting Detector flagged <strong>{splittingCount}</strong> item(s) crossing RFQ/LTM thresholds. Consolidate before tendering or record HOPE justification.
          </span>
        </div>
      )}

      {sub === "estimate" && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5 text-xs text-primary font-semibold flex items-center gap-2">
          <Lock className="size-4 shrink-0" />
          <span>Official Cost Estimates are SEALED. Every click on "Reveal" writes an immutable BID_ACCESS event to the Audit Trail.</span>
        </div>
      )}

      {sub === "requisitions" || sub === "consolidation" ? (
        <DataTable columns={reqCols} data={db.requisitions} exportFilename={`proc-${sub}`} />
      ) : sub === "inclusion" ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Registered Start-up Vendors", val: db.vendors.filter((v) => v.isRegisteredStartup).length, note: "VDS Exempt (Jul 2026 Rule 5)" },
            { label: "Green / SPP Strategy Packages", val: db.packages.filter((p) => p.strategyNoteRule24.toLowerCase().includes("green") || p.strategyNoteRule24.toLowerCase().includes("spp")).length, note: "Sustainable Public Procurement" },
            { label: "LTM / SME Accessible Packages", val: db.packages.filter((p) => p.method === "LTM" || p.method === "RFQ").length, note: "Domestic SME inclusion" },
          ].map((c) => (
            <div key={c.label} className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-1">
              <div className="text-[11px] font-bold text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-primary" /> {c.label}
              </div>
              <div className="text-2xl font-extrabold text-foreground">{c.val}</div>
              <div className="text-[10.5px] text-primary font-semibold">{c.note}</div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          columns={pkgCols}
          data={db.packages}
          exportFilename={`proc-planning-${sub}`}
          onRowClick={(p) => onNavigate(`/procurement/tendering/packages/${p.id}`)}
        />
      )}

      {/* Form #1: New APP Package Modal */}
      <ViewModal
        open={openNew}
        onOpenChange={(o) => !o && setOpenNew(false)}
        title="Create APP Package & Rule 24 Strategy (Form #1)"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenNew(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSavePkg} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Create Package</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Package Code *" value={pkgCode} onChange={(e) => setPkgCode(e.target.value)} />
            <FormInput label="Package Title *" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Network Switches & Firewall" />
            <FormSelect label="Category" value={category} onChange={(e) => setCategory(e.target.value as PackageCategory)} options={[{ value: "GOODS", label: "Goods" }, { value: "WORKS", label: "Works" }, { value: "PHYSICAL_SERVICES", label: "Physical Services" }, { value: "CONSULTANT", label: "Consultant" }]} />
            <FormSelect label="Method" value={method} onChange={(e) => setMethod(e.target.value as ProcurementMethod)} options={PROCUREMENT_METHODS.map((m) => ({ value: m, label: m }))} />
            <FormInput label="Est. Cost (BDT, Excl. VAT) *" type="number" value={estCost} onChange={(e) => setEstCost(e.target.value)} />
            <FormInput label="Budget Head Code" value={budgetHead} onChange={(e) => setBudgetHead(e.target.value)} />
            <FormSelect label="Fund Source" value={fundSource} onChange={(e) => setFundSource(e.target.value as AppPackage["fundSource"])} options={[{ value: "ADP_GOB", label: "ADP (GoB)" }, { value: "REVENUE", label: "Revenue Budget" }, { value: "PROJECT_AID", label: "Project Aid" }, { value: "OWN", label: "Own Fund" }]} />
            <FormInput label="Tender Validity (60–150d)" type="number" value={validityDays} onChange={(e) => setValidityDays(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={isAdvance} onChange={(e) => setIsAdvance(e.target.checked)} className="size-4 accent-primary" />
            <span>Advance Procurement (allows tendering before budget confirmation; blocks NOA)</span>
          </label>
          <FormTextarea label="PPR 2025 Rule 24 Procurement Strategy Note *" value={strategy} onChange={(e) => setStrategy(e.target.value)} placeholder="Explain packaging, market approach, sustainability (SPP), and risk mitigation..." />
        </div>
      </ViewModal>
    </div>
  );
}
