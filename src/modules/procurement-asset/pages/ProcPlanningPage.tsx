import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  Printer,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { PACKAGE_STAGE_META, PROCUREMENT_METHODS, type ProcurementMethod } from "../constants/procConstants";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, updateProcDb } from "../services/mockProcDb";
import { createAppPackage, recordSealedEstimateAccess } from "../services/procService";
import { getDofpApprovingTier } from "../utils/pprRulesEngine";
import type { AppPackage, PackageCategory, PurchaseRequisition } from "../types/procurement.types";

interface ProcPlanningPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcPlanningPage({ currentPath, onNavigate }: ProcPlanningPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();

  const sub = currentPath.split("/").pop() || "app";
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  // Form #1: Create / Edit APP Package Modal
  const [openModal, setOpenModal] = useState(false);
  const [editingPkg, setEditingPkg] = useState<AppPackage | null>(null);
  const [pkgCode, setPkgCode] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<PackageCategory>("GOODS");
  const [method, setMethod] = useState<ProcurementMethod>("OTM");
  const [estCost, setEstCost] = useState("5000000");
  const [budgetHead, setBudgetHead] = useState("4112201-ICT");
  const [fundSource, setFundSource] = useState<AppPackage["fundSource"]>("ADP_GOB");
  const [strategy, setStrategy] = useState("");
  const [validityDays, setValidityDays] = useState("90");
  const [isAdvance, setIsAdvance] = useState(false);
  const [budgetConfirmed, setBudgetConfirmed] = useState(true);

  // Requisition Quick View Modal
  const [viewingReq, setViewingReq] = useState<PurchaseRequisition | null>(null);

  // Form #3: Specification, BOQ & Official Cost Estimate modal
  const [boqOpen, setBoqOpen] = useState(false);
  const [boqPkgId, setBoqPkgId] = useState(db.packages[0]?.id || "");
  const [boqDesc, setBoqDesc] = useState("");
  const [boqQty, setBoqQty] = useState("10");
  const [boqRate, setBoqRate] = useState("50000");
  const [boqBasis, setBoqBasis] = useState("MARKET_SURVEY");
  const [boqVat, setBoqVat] = useState("10");
  const [boqAit, setBoqAit] = useState("5");
  const [boqEco, setBoqEco] = useState("");
  const boqSubtotal = Math.max(0, (Number(boqQty) || 0) * (Number(boqRate) || 0));
  const boqTotalIncl = Math.round(boqSubtotal * (1 + (Number(boqVat) || 0) / 100));
  const boqBrandHit = ["hp ", "dell", "apple", "cisco", "canon", "samsung", "toyota", "epson"].some(
    (kw) => boqDesc.toLowerCase().includes(kw) && !boqDesc.toLowerCase().includes("equivalent"),
  );

  const openCreateModal = () => {
    setEditingPkg(null);
    setPkgCode(`GD-2026-${String(db.packages.length + 1).padStart(3, "0")}`);
    setTitle("");
    setCategory("GOODS");
    setMethod("OTM");
    setEstCost("5000000");
    setBudgetHead("4112201-ICT");
    setFundSource("ADP_GOB");
    setStrategy("");
    setValidityDays("90");
    setIsAdvance(false);
    setBudgetConfirmed(true);
    setOpenModal(true);
  };

  const openEditModal = (p: AppPackage) => {
    setEditingPkg(p);
    setPkgCode(p.packageCode);
    setTitle(p.title);
    setCategory(p.category);
    setMethod(p.method);
    setEstCost(String(p.estimatedCostExclVat));
    setBudgetHead(p.budgetHeadCode);
    setFundSource(p.fundSource);
    setStrategy(p.strategyNoteRule24);
    setValidityDays(String(p.tenderValidityDays));
    setIsAdvance(p.isAdvanceProcurement);
    setBudgetConfirmed(p.budgetConfirmed);
    setOpenModal(true);
  };

  const splittingCount = useMemo(
    () => db.packages.filter((p) => p.splittingAlertFlag).length + db.requisitions.filter((r) => r.splittingWarning).length,
    [db.packages, db.requisitions],
  );

  const handleConfirmBudget = async (p: AppPackage) => {
    const ok = await confirm({ title: `Confirm budget for ${p.packageCode}?`, description: "Unlocks the Advance NOA gate for this procurement package.", confirmLabel: "Yes, Confirm Budget" });
    if (!ok) return;
    updateProcDb((curr) =>
      appendProcAuditLog(
        {
          ...curr,
          packages: curr.packages.map((x) => (x.id === p.id ? { ...x, budgetConfirmed: true } : x)),
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "BUDGET_CONFIRMED",
          category: "GENERAL",
          entityRef: p.packageCode,
          summary: `Confirmed budget availability for ${p.packageCode} (Advance NOA gate unlocked).`,
        },
      ),
    );
    toast.success(`Budget confirmed for ${p.packageCode} — NOA gate unlocked!`);
  };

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
    {
      key: "actions",
      label: "Actions",
      render: (p) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(`/procurement/tendering/packages/${p.id}`);
            }}
            className="h-7 px-2.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
          >
            <Eye className="size-3" /> View
          </button>
          {canWrite && sub !== "budget-check" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openEditModal(p);
              }}
              className="h-7 px-2.5 rounded-lg border border-border hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <Pencil className="size-3" /> Edit
            </button>
          )}
          {canWrite && sub === "budget-check" && !p.budgetConfirmed && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleConfirmBudget(p);
              }}
              className="h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Wallet className="size-3" /> Confirm
            </button>
          )}
        </div>
      ),
    },
  ];

  const reqCols: DataTableColumn<PurchaseRequisition>[] = [
    { key: "reqNo", label: "Req No", sortable: true, accessor: (r) => r.reqNo, render: (r) => <span className="font-mono font-bold text-primary text-xs">{r.reqNo}</span> },
    { key: "item", label: "Item & Unit", accessor: (r) => r.itemSummary, render: (r) => <div><div className="font-bold text-xs">{r.itemSummary}</div><div className="text-[10.5px] text-muted-foreground">{r.requestingUnit} • {r.requestedBy}</div></div> },
    { key: "amt", label: "Est. Amount", sortable: true, accessor: (r) => r.estimatedAmountBdt, render: (r) => <span className="tabular-nums text-xs font-semibold">৳{r.estimatedAmountBdt.toLocaleString()}</span> },
    {
      key: "stock",
      label: sub === "consolidation" ? "Store Stock Check" : "Splitting Check",
      accessor: (r) => (r.splittingWarning ? "FLAGGED" : "OK"),
      render: (r) => {
        if (sub === "consolidation") {
          const match = db.stockItems.find((s) =>
            r.itemSummary.toLowerCase().includes(s.name.toLowerCase().split(" ")[0]),
          );
          return match ? (
            <span className="text-[10.5px] font-bold text-success">{match.qtyOnHand} {match.unit} in stock</span>
          ) : (
            <span className="text-[10.5px] text-muted-foreground">No stock match</span>
          );
        }
        return r.splittingWarning ? (
          <span className="px-2 py-0.5 rounded-full bg-warning/15 text-amber-800 text-[10px] font-bold">Split Warning</span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Clear</span>
        );
      },
    },
    { key: "status", label: "Status", accessor: (r) => r.status, render: (r) => <span className="text-xs font-semibold">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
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
          {canWrite && r.status === "SUBMITTED" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    {
                      ...curr,
                      requisitions: curr.requisitions.map((x) =>
                        x.id === r.id ? { ...x, status: sub === "consolidation" ? "CONSOLIDATED" : "APPROVED" } : x,
                      ),
                    },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: sub === "consolidation" ? "REQ_CONSOLIDATED" : "REQ_APPROVED",
                      category: "GENERAL",
                      entityRef: r.reqNo,
                      summary: `${sub === "consolidation" ? "Consolidated" : "Approved"} ${r.reqNo}.`,
                    },
                  ),
                );
                toast.success(`${r.reqNo} updated.`);
              }}
              className="h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="size-3" /> {sub === "consolidation" ? "Consolidate" : "Approve"}
            </button>
          )}
        </div>
      ),
    },
  ];

  const handleSavePkg = () => {
    if (!title.trim() || !strategy.trim()) {
      toast.error("Package title and Rule 24 Strategy note are required.");
      return;
    }
    const costNum = Math.max(0, Number(estCost) || 0);
    const valDays = Number(validityDays) || 90;

    if (editingPkg) {
      const nextTier = getDofpApprovingTier(costNum);
      updateProcDb((curr) =>
        appendProcAuditLog(
          {
            ...curr,
            packages: curr.packages.map((p) =>
              p.id === editingPkg.id
                ? {
                    ...p,
                    title: title.trim(),
                    category,
                    method,
                    estimatedCostExclVat: costNum,
                    budgetHeadCode: budgetHead,
                    fundSource,
                    strategyNoteRule24: strategy.trim(),
                    tenderValidityDays: valDays,
                    isAdvanceProcurement: isAdvance,
                    budgetConfirmed,
                    approvingTier: nextTier,
                  }
                : p,
            ),
          },
          {
            actorName: profile.nameEn,
            actorRole: activeRole,
            action: "APP_PACKAGE_UPDATED",
            category: "GENERAL",
            entityRef: editingPkg.packageCode,
            summary: `Updated "${title.trim()}" (৳${costNum.toLocaleString()}, tier ${nextTier}).`,
          },
        ),
      );
      toast.success(`Updated APP Package ${editingPkg.packageCode}.`);
      setOpenModal(false);
      return;
    }

    const res = createAppPackage(
      {
        packageCode: pkgCode,
        fiscalYear: db.settings.fiscalYear,
        pprRegime: db.settings.activePprRegime,
        title,
        category,
        method,
        strategyNoteRule24: strategy,
        estimatedCostExclVat: costNum,
        budgetHeadCode: budgetHead,
        fundSource,
        budgetConfirmed: !isAdvance,
        isAdvanceProcurement: isAdvance,
        tenderValidityDays: valDays,
      },
      profile.nameEn,
      activeRole,
    );
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Created APP Package ${pkgCode}.`);
    setOpenModal(false);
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
            ? { label: "New APP Package (Form #1)", icon: Plus, onClick: openCreateModal }
            : canWrite && sub === "estimate"
              ? { label: "BOQ & Cost Estimate (Form #3)", icon: Plus, onClick: () => setBoqOpen(true) }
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
        <DataTable columns={reqCols} data={db.requisitions} exportFilename={`proc-${sub}`} onRowClick={(r) => setViewingReq(r)} />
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

      {/* Form #1: Create / Edit APP Package Modal */}
      <ViewModal
        open={openModal}
        onOpenChange={(o) => !o && setOpenModal(false)}
        title={editingPkg ? `Edit APP Package — ${editingPkg.packageCode}` : "Create APP Package & Rule 24 Strategy (Form #1)"}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenModal(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSavePkg} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
              {editingPkg ? "Save Changes" : "Create Package"}
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Package Code *" value={pkgCode} disabled={Boolean(editingPkg)} onChange={(e) => setPkgCode(e.target.value)} />
            <FormInput label="Package Title *" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Network Switches & Firewall" />
            <FormSelect label="Category" value={category} onChange={(e) => setCategory(e.target.value as PackageCategory)} options={[{ value: "GOODS", label: "Goods" }, { value: "WORKS", label: "Works" }, { value: "PHYSICAL_SERVICES", label: "Physical Services" }, { value: "CONSULTANT", label: "Consultant" }]} />
            <FormSelect label="Method" value={method} onChange={(e) => setMethod(e.target.value as ProcurementMethod)} options={PROCUREMENT_METHODS.map((m) => ({ value: m, label: m }))} />
            <FormInput label="Est. Cost (BDT, Excl. VAT) *" type="number" value={estCost} onChange={(e) => setEstCost(e.target.value)} />
            <FormInput label="Budget Head Code" value={budgetHead} onChange={(e) => setBudgetHead(e.target.value)} />
            <FormSelect label="Fund Source" value={fundSource} onChange={(e) => setFundSource(e.target.value as AppPackage["fundSource"])} options={[{ value: "ADP_GOB", label: "ADP (GoB)" }, { value: "REVENUE", label: "Revenue Budget" }, { value: "PROJECT_AID", label: "Project Aid" }, { value: "OWN", label: "Own Fund" }]} />
            <FormInput label="Tender Validity (60–150d)" type="number" value={validityDays} onChange={(e) => setValidityDays(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-5 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={isAdvance} onChange={(e) => setIsAdvance(e.target.checked)} className="size-4 accent-primary" />
              <span>Advance Procurement (blocks NOA until budget confirmed)</span>
            </label>
            {editingPkg && (
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input type="checkbox" checked={budgetConfirmed} onChange={(e) => setBudgetConfirmed(e.target.checked)} className="size-4 accent-emerald-600" />
                <span>Budget Confirmed</span>
              </label>
            )}
          </div>
          <FormTextarea label="PPR 2025 Rule 24 Procurement Strategy Note *" value={strategy} onChange={(e) => setStrategy(e.target.value)} placeholder="Explain packaging, market approach, sustainability (SPP), and risk mitigation..." />
        </div>
      </ViewModal>

      {/* Official BD Govt Printable Requisition View */}
      <ViewModal
        open={Boolean(viewingReq)}
        onOpenChange={(o) => !o && setViewingReq(null)}
        title={viewingReq ? `Official Requisition — ${viewingReq.reqNo}` : "Requisition"}
        size="lg"
        footer={
          <button type="button" onClick={() => window.print()} className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer print:hidden">
            <Printer className="size-3.5" /> Print Slip
          </button>
        }
      >
        {viewingReq && (
          <div className="rounded-xl border-2 border-slate-300 bg-white text-slate-900 p-5 space-y-4 text-xs">
            <div className="text-center border-b-2 border-slate-800 pb-3">
              <div className="text-sm font-extrabold">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</div>
              <div className="text-[11px] font-bold text-slate-700">Government of the People&apos;s Republic of Bangladesh</div>
              <div className="text-[10.5px] font-extrabold uppercase mt-1 tracking-wider">Official Requisition Form (Form #2)</div>
            </div>
            <table className="w-full border-collapse border border-slate-400 text-[11.5px]">
              <tbody>
                <tr><td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold w-1/3">Req No</td><td className="border border-slate-400 px-3 py-2 font-mono font-bold text-blue-800">{viewingReq.reqNo}</td></tr>
                <tr><td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">Requesting Unit</td><td className="border border-slate-400 px-3 py-2 font-semibold">{viewingReq.requestingUnit}</td></tr>
                <tr><td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">Requested By</td><td className="border border-slate-400 px-3 py-2">{viewingReq.requestedBy}</td></tr>
                <tr><td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">Item Summary</td><td className="border border-slate-400 px-3 py-2 font-semibold">{viewingReq.itemSummary}</td></tr>
                <tr><td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">Est. Amount</td><td className="border border-slate-400 px-3 py-2 font-extrabold tabular-nums">৳{viewingReq.estimatedAmountBdt.toLocaleString()}</td></tr>
                <tr><td className="border border-slate-400 bg-slate-100 px-3 py-2 font-bold">Status</td><td className="border border-slate-400 px-3 py-2 font-bold">{viewingReq.status}</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </ViewModal>

      {/* Form #3: Specification, BOQ & Sealed Official Cost Estimate */}
      <ViewModal
        open={boqOpen}
        onOpenChange={(o) => !o && setBoqOpen(false)}
        title="Specification, BOQ & Official Cost Estimate (Form #3)"
        subtitle="Sealed estimate updates package baseline and logs an immutable BID_ACCESS entry"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBoqOpen(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!boqDesc.trim() || boqSubtotal <= 0) {
                  toast.error("BOQ description, quantity, and rate (> 0) are required.");
                  return;
                }
                const targetPkg = db.packages.find((p) => p.id === boqPkgId);
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    {
                      ...curr,
                      packages: curr.packages.map((p) =>
                        p.id === boqPkgId
                          ? {
                              ...p,
                              estimatedCostExclVat: boqSubtotal,
                              approvingTier: getDofpApprovingTier(boqSubtotal),
                              stage: p.stage === "APP_PLANNED" ? "DOCUMENT_READY" : p.stage,
                            }
                          : p,
                      ),
                    },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "BOQ_ESTIMATE_SEALED",
                      category: "BID_ACCESS",
                      entityRef: targetPkg?.packageCode || boqPkgId,
                      summary: `Sealed BOQ estimate (${boqBasis}): ৳${boqSubtotal.toLocaleString()} excl. VAT (incl. VAT ৳${boqTotalIncl.toLocaleString()}).`,
                    },
                  ),
                );
                toast.success(`Sealed cost estimate saved for ${targetPkg?.packageCode || "package"}.`);
                setBoqOpen(false);
                setBoqDesc("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Seal &amp; Save Estimate
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Target Package *"
              value={boqPkgId}
              onChange={(e) => setBoqPkgId(e.target.value)}
              options={db.packages.map((p) => ({ value: p.id, label: `${p.packageCode} — ${p.title}` }))}
            />
            <FormSelect
              label="Rate Basis *"
              value={boqBasis}
              onChange={(e) => setBoqBasis(e.target.value)}
              options={[
                { value: "MARKET_SURVEY", label: "Market Survey (3+ Quotations)" },
                { value: "PRIOR_CONTRACT", label: "Prior Contract Rate" },
                { value: "PWD_SCHEDULE", label: "PWD / RHD Rate Schedule" },
              ]}
            />
          </div>
          <FormInput
            label="BOQ Item Description / Technical Spec *"
            value={boqDesc}
            onChange={(e) => setBoqDesc(e.target.value)}
            placeholder="e.g. Core i7 Business Laptop or equivalent, 16GB RAM, 512GB SSD"
          />
          {boqBrandHit && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-800 font-semibold flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              Brand name detected — PPR 2025 requires adding &quot;or equivalent&quot; for neutral competition.
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormInput label="Qty *" type="number" min="1" value={boqQty} onChange={(e) => setBoqQty(e.target.value)} />
            <FormInput label="Unit Rate (BDT) *" type="number" min="0" value={boqRate} onChange={(e) => setBoqRate(e.target.value)} />
            <FormInput label="VAT (%)" type="number" min="0" value={boqVat} onChange={(e) => setBoqVat(e.target.value)} />
            <FormInput label="AIT (%)" type="number" min="0" value={boqAit} onChange={(e) => setBoqAit(e.target.value)} />
          </div>
          <FormInput label="SPP / Eco-Criteria (Optional)" value={boqEco} onChange={(e) => setBoqEco(e.target.value)} placeholder="e.g. Energy Star certified, recyclable packaging" />
          <div className="rounded-xl bg-primary/5 border border-primary/25 p-3 grid grid-cols-3 gap-2">
            <div><span className="text-[10px] text-muted-foreground block">Excl. VAT</span><strong>৳{boqSubtotal.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Incl. VAT ({boqVat}%)</span><strong className="text-primary">৳{boqTotalIncl.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">DOFP Tier</span><strong>{getDofpApprovingTier(boqSubtotal)}</strong></div>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
