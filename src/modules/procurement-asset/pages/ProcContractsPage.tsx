import { useMemo, useState } from "react";
import { CheckCircle2, Eye, Pencil, Plus, Printer, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { NBR_VDS_SCHEDULE, type VdsCategoryCode } from "../constants/procConstants";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, updateProcDb } from "../services/mockProcDb";
import { approveVendorBill, createContract, submitVendorBill } from "../services/procService";
import { calculateVendorBillBreakdown } from "../utils/vdsAitCalc";
import type { Contract, ContractVariation, VendorBill } from "../types/contract.types";

interface ProcContractsPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcContractsPage({ currentPath, onNavigate }: ProcContractsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "active";

  // Form #11: New Contract modal
  const [cntOpen, setCntOpen] = useState(false);
  const [cntNo, setCntNo] = useState(`CNT-2026-00${db.contracts.length + 1}`);
  const [cntPkgId, setCntPkgId] = useState(db.packages[0]?.id || "");
  const [cntVendorId, setCntVendorId] = useState(db.vendors[0]?.id || "");
  const [cntTitle, setCntTitle] = useState("");
  const [cntValue, setCntValue] = useState("5000000");
  const [cntStart, setCntStart] = useState(new Date().toISOString().slice(0, 10));
  const [cntEnd, setCntEnd] = useState(new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10));

  // Form #13: Vendor Bill w/ 3-Way Match & VDS/AIT calculator
  const [billOpen, setBillOpen] = useState(false);
  const [billCntId, setBillCntId] = useState(db.contracts[0]?.id || "");
  const [billType, setBillType] = useState<VendorBill["billType"]>("RUNNING");
  const [grnRef, setGrnRef] = useState("GRN-2026-001");
  const [gross, setGross] = useState("1000000");
  const [qtyRatio, setQtyRatio] = useState("0.5");
  const [daysLate, setDaysLate] = useState("0");
  const [vdsCat, setVdsCat] = useState<VdsCategoryCode>("PROCUREMENT_10");
  const [aitPct, setAitPct] = useState("5");

  // Mushak-6.6 printable certificate modal
  const [mushakBill, setMushakBill] = useState<VendorBill | null>(null);
  const [viewingVar, setViewingVar] = useState<ContractVariation | null>(null);

  // Form #12: New Variation / Measurement / Time Extension modal
  const [varOpen, setVarOpen] = useState(false);
  const [varCntId, setVarCntId] = useState(db.contracts[0]?.id || "");
  const [varType, setVarType] = useState<ContractVariation["entryType"]>("VARIATION");
  const [varDesc, setVarDesc] = useState("");
  const [varDelta, setVarDelta] = useState("0");
  const [varExtDate, setVarExtDate] = useState("");

  // View & Edit Contract modals
  const [viewingCnt, setViewingCnt] = useState<Contract | null>(null);
  const [editingCnt, setEditingCnt] = useState<Contract | null>(null);
  const [eTitle, setETitle] = useState("");
  const [eEnd, setEEnd] = useState("");
  const [eSecExp, setESecExp] = useState("");
  const [eRetPct, setERetPct] = useState("5");
  const [eStatus, setEStatus] = useState<Contract["status"]>("ACTIVE");

  const openEditCnt = (c: Contract) => {
    setEditingCnt(c);
    setETitle(c.title);
    setEEnd(c.completionDate);
    setESecExp(c.perfSecurityExpiry);
    setERetPct(String(c.retentionPct));
    setEStatus(c.status);
  };

  const selCnt = db.contracts.find((c) => c.id === billCntId);
  const selVendor = selCnt ? db.vendors.find((v) => v.id === selCnt.vendorId) : null;
  const liveBreakdown = useMemo(
    () =>
      calculateVendorBillBreakdown({
        grossAmountBdt: Number(gross) || 0,
        daysDelayed: Number(daysLate) || 0,
        ldDailyRatePct: selCnt?.ldDailyRatePct ?? 0.05,
        ldMaxPct: selCnt?.ldMaxPct ?? 10,
        retentionPct: selCnt?.retentionPct ?? 5,
        vdsCategory: vdsCat,
        aitRatePct: Number(aitPct) || 0,
        isRegisteredStartup: selVendor?.isRegisteredStartup,
      }),
    [gross, daysLate, selCnt, vdsCat, aitPct, selVendor],
  );

  const cntCols: DataTableColumn<Contract>[] = [
    { key: "no", label: "Contract No", sortable: true, accessor: (c) => c.contractNo, render: (c) => <span className="font-mono font-bold text-primary text-xs">{c.contractNo}</span> },
    {
      key: "title",
      label: "Title & Vendor",
      accessor: (c) => `${c.title} ${db.vendors.find((v) => v.id === c.vendorId)?.vendorName || ""}`,
      render: (c) => (
        <div>
          <div className="font-bold text-xs">{c.title}</div>
          <div className="text-[10.5px] text-muted-foreground">{db.vendors.find((v) => v.id === c.vendorId)?.vendorName || c.vendorId}</div>
        </div>
      ),
    },
    { key: "val", label: "Value", sortable: true, accessor: (c) => c.contractValueBdt, render: (c) => <span className="tabular-nums font-bold text-xs">৳{c.contractValueBdt.toLocaleString()}</span> },
    {
      key: "sec",
      label: sub === "securities" ? "Perf. Security & Expiry" : "Accepted %",
      accessor: (c) => (sub === "securities" ? c.perfSecurityExpiry : c.acceptedQtyRatio),
      render: (c) =>
        sub === "securities" ? (
          <div className="text-xs">
            <div className="font-bold">৳{c.perfSecurityAmountBdt.toLocaleString()}</div>
            <div className="text-[10px] text-muted-foreground">Exp: {c.perfSecurityExpiry}</div>
          </div>
        ) : (
          <span className="text-xs font-bold tabular-nums">{Math.round(c.acceptedQtyRatio * 100)}%</span>
        ),
    },
    {
      key: "status",
      label: "Status",
      accessor: (c) => c.status,
      render: (c) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.status === "DELAYED" ? "bg-destructive/15 text-destructive" : c.status === "COMPLETED" ? "bg-success/15 text-success" : "bg-primary/10 text-primary"}`}>
          {c.status}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (c) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setViewingCnt(c); }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> View
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); openEditCnt(c); }}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="size-3" /> Edit
            </button>
          )}
        </div>
      ),
    },
  ];

  const billCols: DataTableColumn<VendorBill>[] = [
    { key: "no", label: "Bill No", accessor: (b) => b.billNo, render: (b) => <span className="font-mono font-bold text-primary text-xs">{b.billNo}</span> },
    { key: "cnt", label: "Contract / GRN", accessor: (b) => `${b.contractId} ${b.linkedGrnRef}`, render: (b) => <div className="text-xs"><div className="font-bold">{db.contracts.find((c) => c.id === b.contractId)?.contractNo || b.contractId}</div><div className="text-[10px] text-muted-foreground">{b.linkedGrnRef}</div></div> },
    { key: "gross", label: "Gross", accessor: (b) => b.breakdown.grossAmountBdt, render: (b) => <span className="tabular-nums text-xs">৳{b.breakdown.grossAmountBdt.toLocaleString()}</span> },
    { key: "vds", label: "VDS / AIT", accessor: (b) => b.breakdown.vdsAmountBdt, render: (b) => <div className="text-[10.5px] tabular-nums">VDS {b.breakdown.vdsRatePct}%: <strong>৳{b.breakdown.vdsAmountBdt.toLocaleString()}</strong><br />AIT: ৳{b.breakdown.aitAmountBdt.toLocaleString()}</div> },
    { key: "net", label: "Net Payable", accessor: (b) => b.breakdown.netPayableBdt, render: (b) => <span className="font-extrabold tabular-nums text-xs text-emerald-700 dark:text-emerald-400">৳{b.breakdown.netPayableBdt.toLocaleString()}</span> },
    {
      key: "actions",
      label: "Status / Action",
      render: (b) => (
        <div className="inline-flex items-center gap-1.5">
          {b.status === "PAID" || b.status === "APPROVED" ? (
            <button type="button" onClick={(e) => { e.stopPropagation(); setMushakBill(b); }} className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
              <Printer className="size-3" /> Mushak-6.6
            </button>
          ) : canWrite ? (
            <button type="button" onClick={async (e) => { e.stopPropagation(); const ok = await confirm({ title: `Approve & pay vendor bill ${b.billNo}?`, description: "Marks this bill APPROVED & PAID and issues Mushak-6.6.", confirmLabel: "Yes, Approve & Pay" }); if (!ok) return; approveVendorBill(b.id, profile.nameEn, activeRole); toast.success(`Bill ${b.billNo} approved & marked PAID.`); }} className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
              <CheckCircle2 className="size-3" /> Approve & Pay
            </button>
          ) : (
            <span className="text-[10px] font-bold">{b.status}</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "চুক্তি ব্যবস্থাপনা" : "Contract Management" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "bills"
            ? { label: "Process Bill (3-Way Match)", icon: ReceiptText, onClick: () => setBillOpen(true) }
            : canWrite && sub === "variations"
              ? { label: "Log Variation (Form #12)", icon: Plus, onClick: () => setVarOpen(true) }
              : canWrite && sub === "active"
                ? { label: "Register Contract (Form #11)", icon: Plus, onClick: () => setCntOpen(true) }
                : undefined
        }
      />

      {sub === "bills" ? (
        <DataTable columns={billCols} data={db.bills} exportFilename="proc-vendor-bills-vds" />
      ) : sub === "variations" ? (
        <DataTable
          columns={[
            { key: "cnt", label: "Contract", accessor: (v) => v.contractId, render: (v) => <span className="font-mono font-bold text-primary text-xs">{db.contracts.find((c) => c.id === v.contractId)?.contractNo || v.contractId}</span> },
            { key: "type", label: "Type", accessor: (v) => v.entryType, render: (v) => <span className="text-xs font-bold">{v.entryType}</span> },
            { key: "desc", label: "Justification", accessor: (v) => v.description, render: (v) => <span className="text-xs">{v.description}</span> },
            { key: "ext", label: "Extended Date", accessor: (v) => v.extendedDate || "—", render: (v) => <span className="tabular-nums text-xs">{v.extendedDate || "—"}</span> },
            { key: "status", label: "Status", accessor: (v) => v.status, render: (v) => <span className="px-2 py-0.5 rounded-full bg-warning/15 text-amber-800 text-[10px] font-bold">{v.status}</span> },
            {
              key: "view",
              label: "Action",
              render: (v) => (
                <button type="button" onClick={(e) => { e.stopPropagation(); setViewingVar(v); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Eye className="size-3" /> View
                </button>
              ),
            },
          ]}
          data={db.variations}
          exportFilename="proc-variations"
          onRowClick={(v) => setViewingVar(v)}
        />
      ) : (
        <DataTable
          columns={cntCols}
          data={sub === "closeout" ? db.contracts.filter((c) => c.status === "COMPLETED" || c.status === "CLOSED") : db.contracts}
          exportFilename={`proc-contracts-${sub}`}
        />
      )}

      {/* Form #11: New Contract */}
      <ViewModal open={cntOpen} onOpenChange={(o) => !o && setCntOpen(false)} title="Register Contract & Security (Form #11)">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Contract No *" value={cntNo} onChange={(e) => setCntNo(e.target.value)} />
            <FormSelect label="Package" value={cntPkgId} onChange={(e) => setCntPkgId(e.target.value)} options={db.packages.map((p) => ({ value: p.id, label: p.packageCode }))} />
            <FormSelect label="Vendor" value={cntVendorId} onChange={(e) => setCntVendorId(e.target.value)} options={db.vendors.map((v) => ({ value: v.id, label: v.vendorName }))} />
            <FormInput label="Contract Value (BDT)" type="number" value={cntValue} onChange={(e) => setCntValue(e.target.value)} />
            <FormInput label="Signing Date" type="date" value={cntStart} onChange={(e) => setCntStart(e.target.value)} />
            <FormInput label="Completion Date" type="date" value={cntEnd} onChange={(e) => setCntEnd(e.target.value)} />
          </div>
          <FormInput label="Contract Title *" value={cntTitle} onChange={(e) => setCntTitle(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCntOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const val = Math.max(0, Number(cntValue) || 0);
                const res = createContract({
                  contractNo: cntNo,
                  packageId: cntPkgId,
                  vendorId: cntVendorId,
                  title: cntTitle || "New Contract",
                  contractValueBdt: val,
                  signingDate: cntStart,
                  completionDate: cntEnd,
                  perfSecurityType: "BANK_GUARANTEE",
                  perfSecurityAmountBdt: Math.round(val * 0.1),
                  perfSecurityExpiry: cntEnd,
                  retentionPct: 5,
                  ldDailyRatePct: 0.05,
                  ldMaxPct: 10,
                  defectLiabilityMonths: 12,
                }, profile.nameEn, activeRole);
                if (!res.ok) { toast.error(res.error); return; }
                toast.success(`Registered contract ${cntNo}.`);
                setCntOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Contract
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #13: 3-Way Match & VDS/AIT */}
      <ViewModal open={billOpen} onOpenChange={(o) => !o && setBillOpen(false)} title="Three-Way Match & NBR VDS/AIT Calculator (Form #13)" size="lg">
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect label="Contract" value={billCntId} onChange={(e) => setBillCntId(e.target.value)} options={db.contracts.map((c) => ({ value: c.id, label: `${c.contractNo} — ${c.title}` }))} />
            <FormSelect label="Bill Type" value={billType} onChange={(e) => setBillType(e.target.value as VendorBill["billType"])} options={[{ value: "RUNNING", label: "Running Bill" }, { value: "FINAL", label: "Final Bill" }, { value: "RETENTION_RELEASE", label: "Retention Release" }]} />
            <FormInput label="Linked GRN / Measurement Ref" value={grnRef} onChange={(e) => setGrnRef(e.target.value)} />
            <FormInput label={`Billed Qty Ratio (Max ${selCnt ? Math.round(selCnt.acceptedQtyRatio * 100) : 100}%)`} type="number" step="0.1" value={qtyRatio} onChange={(e) => setQtyRatio(e.target.value)} />
            <FormInput label="Gross Claimed (BDT)" type="number" value={gross} onChange={(e) => setGross(e.target.value)} />
            <FormInput label="Days Delayed (LD)" type="number" value={daysLate} onChange={(e) => setDaysLate(e.target.value)} />
            <FormSelect label="NBR VDS Category (SRO 182/2025)" value={vdsCat} onChange={(e) => setVdsCat(e.target.value as VdsCategoryCode)} options={NBR_VDS_SCHEDULE.map((s) => ({ value: s.code, label: s.label }))} />
            <FormInput label="AIT Rate (%)" type="number" value={aitPct} onChange={(e) => setAitPct(e.target.value)} />
          </div>
          {selVendor?.isRegisteredStartup && (
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-xs font-bold text-emerald-700">
              Registered Start-up detected — 0% VDS exemption applied (Jul 2026 Rule 5).
            </div>
          )}
          <div className="rounded-xl bg-primary/5 border border-primary/25 p-3 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            <div><span className="text-muted-foreground block text-[10px]">LD</span><strong>-৳{liveBreakdown.ldDeductionBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">Retention</span><strong>-৳{liveBreakdown.retentionDeductionBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">VDS ({liveBreakdown.vdsRatePct}%)</span><strong>-৳{liveBreakdown.vdsAmountBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">AIT ({liveBreakdown.aitRatePct}%)</span><strong>-৳{liveBreakdown.aitAmountBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">Net Payable</span><strong className="text-primary">৳{liveBreakdown.netPayableBdt.toLocaleString()}</strong></div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBillOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const res = submitVendorBill({
                  contractId: billCntId,
                  billType,
                  linkedGrnRef: grnRef,
                  grossAmountBdt: Number(gross) || 0,
                  billedQtyRatio: Number(qtyRatio) || 0,
                  daysDelayed: Number(daysLate) || 0,
                  vdsCategory: vdsCat,
                  aitRatePct: Number(aitPct) || 0,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success(`3-Way Match passed! Bill ${res.data?.billNo} created.`);
                setBillOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Submit Matched Bill
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Printable Mushak-6.6 VDS Certificate */}
      <ViewModal open={Boolean(mushakBill)} onOpenChange={(o) => !o && setMushakBill(null)} title="Mushak-6.6 — VDS Deduction Certificate" size="md">
        {mushakBill && (
          <div className="space-y-3 text-xs border border-border rounded-xl p-4 bg-white text-slate-900">
            <div className="text-center border-b pb-2">
              <div className="font-extrabold text-sm">Government of the People&apos;s Republic of Bangladesh</div>
              <div className="font-bold">NBR Mushak-6.6 (VAT Deduction at Source Certificate)</div>
              <div className="font-mono text-[11px]">Certificate No: {mushakBill.mushak66No || "M66-PENDING"}</div>
            </div>
            <div className="space-y-1">
              <div><strong>Bill No:</strong> {mushakBill.billNo}</div>
              <div><strong>Vendor:</strong> {db.vendors.find((v) => v.id === mushakBill.vendorId)?.vendorName}</div>
              <div><strong>Gross Claimed:</strong> ৳{mushakBill.breakdown.grossAmountBdt.toLocaleString()}</div>
              <div><strong>VDS Deducted ({mushakBill.breakdown.vdsRatePct}%):</strong> ৳{mushakBill.breakdown.vdsAmountBdt.toLocaleString()}</div>
              <div><strong>AIT Deducted ({mushakBill.breakdown.aitRatePct}%):</strong> ৳{mushakBill.breakdown.aitAmountBdt.toLocaleString()}</div>
              <div className="pt-1 border-t font-extrabold text-emerald-700">Net Paid: ৳{mushakBill.breakdown.netPayableBdt.toLocaleString()}</div>
            </div>
            <div className="flex justify-end pt-2 print:hidden">
              <button type="button" onClick={() => window.print()} className="h-8 px-3 rounded-lg bg-slate-900 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                <Printer className="size-3.5" /> Print Mushak-6.6
              </button>
            </div>
          </div>
        )}
      </ViewModal>

      {/* View Contract Detail Modal */}
      <ViewModal open={Boolean(viewingCnt)} onOpenChange={(o) => !o && setViewingCnt(null)} title={viewingCnt ? `${viewingCnt.contractNo} — Contract Profile` : "Contract Profile"} size="lg">
        {viewingCnt && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
              <div><span className="text-[10px] text-muted-foreground block">Contract No</span><strong className="font-mono text-primary">{viewingCnt.contractNo}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Status</span><span className="font-bold">{viewingCnt.status}</span></div>
              <div><span className="text-[10px] text-muted-foreground block">Contract Value</span><strong className="tabular-nums">৳{viewingCnt.contractValueBdt.toLocaleString()}</strong></div>
              <div className="col-span-2 sm:col-span-3"><span className="text-[10px] text-muted-foreground block">Title</span><strong>{viewingCnt.title}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Vendor</span><strong>{db.vendors.find((v) => v.id === viewingCnt.vendorId)?.vendorName || viewingCnt.vendorId}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Package</span><strong className="font-mono">{db.packages.find((p) => p.id === viewingCnt.packageId)?.packageCode || viewingCnt.packageId}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Accepted Progress</span><strong className="tabular-nums">{Math.round(viewingCnt.acceptedQtyRatio * 100)}%</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Signing Date</span><span className="tabular-nums font-semibold">{viewingCnt.signingDate}</span></div>
              <div><span className="text-[10px] text-muted-foreground block">Completion Date</span><span className="tabular-nums font-semibold">{viewingCnt.completionDate}</span></div>
              <div><span className="text-[10px] text-muted-foreground block">Defect Liability</span><span className="font-semibold">{viewingCnt.defectLiabilityMonths} months</span></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-border p-3 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Performance Security</div>
                <div>Type: <strong>{viewingCnt.perfSecurityType.replace(/_/g, " ")}</strong></div>
                <div>Amount: <strong className="tabular-nums">৳{viewingCnt.perfSecurityAmountBdt.toLocaleString()}</strong></div>
                <div>Expiry: <strong className="tabular-nums">{viewingCnt.perfSecurityExpiry}</strong></div>
              </div>
              <div className="rounded-xl border border-border p-3 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">LD &amp; Retention Terms</div>
                <div>Retention Deduction: <strong className="tabular-nums">{viewingCnt.retentionPct}%</strong></div>
                <div>LD Daily Rate: <strong className="tabular-nums">{viewingCnt.ldDailyRatePct}% / day</strong></div>
                <div>LD Maximum Cap: <strong className="tabular-nums">{viewingCnt.ldMaxPct}%</strong></div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingCnt;
                    setViewingCnt(null);
                    openEditCnt(target);
                  }}
                  className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="size-3" /> Edit Contract
                </button>
              )}
              <button type="button" onClick={() => setViewingCnt(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Form #12: New Variation / Time Extension / Measurement Modal */}
      <ViewModal open={varOpen} onOpenChange={(o) => !o && setVarOpen(false)} title="Progress, Measurement & Variation (Form #12)">
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect label="Contract *" value={varCntId} onChange={(e) => setVarCntId(e.target.value)} options={db.contracts.map((c) => ({ value: c.id, label: `${c.contractNo} — ${c.title}` }))} />
            <FormSelect label="Entry Type *" value={varType} onChange={(e) => setVarType(e.target.value as ContractVariation["entryType"])} options={[{ value: "VARIATION", label: "Variation Order" }, { value: "TIME_EXTENSION", label: "Time Extension" }, { value: "MEASUREMENT", label: "Work Measurement" }]} />
            <FormInput label="Value Delta (BDT)" type="number" value={varDelta} onChange={(e) => setVarDelta(e.target.value)} />
            <FormInput label="Extended Completion Date" type="date" value={varExtDate} onChange={(e) => setVarExtDate(e.target.value)} />
          </div>
          <FormInput label="Justification & Proof *" value={varDesc} onChange={(e) => setVarDesc(e.target.value)} placeholder="Explain variation scope, site measurement, or delay justification..." />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVarOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!varDesc.trim()) { toast.error("Justification description is required."); return; }
                const entry: ContractVariation = {
                  id: `var-${Date.now()}`,
                  contractId: varCntId,
                  entryType: varType,
                  description: varDesc.trim(),
                  valueDeltaBdt: Number(varDelta) || 0,
                  extendedDate: varExtDate || undefined,
                  status: "PENDING",
                  createdAt: new Date().toISOString().slice(0, 10),
                };
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    { ...curr, variations: [entry, ...curr.variations] },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "CONTRACT_VARIATION_LOGGED",
                      category: "GENERAL",
                      entityRef: db.contracts.find((c) => c.id === varCntId)?.contractNo || varCntId,
                      summary: `Logged ${varType}: ${entry.description}.`,
                    },
                  ),
                );
                toast.success(`${varType} entry saved.`);
                setVarOpen(false);
                setVarDesc("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Entry
            </button>
          </div>
        </div>
      </ViewModal>

      {/* View Variation / Time Extension Modal */}
      <ViewModal open={Boolean(viewingVar)} onOpenChange={(o) => !o && setViewingVar(null)} title="Contract Variation / Time Extension" size="md">
        {viewingVar && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
              <div><span className="text-[10px] text-muted-foreground block">Contract</span><strong className="font-mono text-primary">{db.contracts.find((c) => c.id === viewingVar.contractId)?.contractNo || viewingVar.contractId}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Type</span><strong>{viewingVar.entryType}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Status</span><strong>{viewingVar.status}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Extended Date</span><strong className="tabular-nums">{viewingVar.extendedDate || "—"}</strong></div>
              <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Justification</span><p className="text-foreground leading-relaxed">{viewingVar.description}</p></div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setViewingVar(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Edit Contract Modal */}
      <ViewModal open={Boolean(editingCnt)} onOpenChange={(o) => !o && setEditingCnt(null)} title={editingCnt ? `Edit Contract — ${editingCnt.contractNo}` : "Edit Contract"}>
        {editingCnt && (
          <div className="space-y-3">
            <FormInput label="Contract Title *" value={eTitle} onChange={(e) => setETitle(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <FormInput label="Completion Date" type="date" value={eEnd} onChange={(e) => setEEnd(e.target.value)} />
              <FormInput label="Perf. Security Expiry" type="date" value={eSecExp} onChange={(e) => setESecExp(e.target.value)} />
              <FormInput label="Retention (%)" type="number" step="0.5" value={eRetPct} onChange={(e) => setERetPct(e.target.value)} />
              <FormSelect
                label="Status"
                value={eStatus}
                onChange={(e) => setEStatus(e.target.value as Contract["status"])}
                options={[
                  { value: "ACTIVE", label: "ACTIVE" },
                  { value: "DELAYED", label: "DELAYED" },
                  { value: "COMPLETED", label: "COMPLETED" },
                  { value: "CLOSED", label: "CLOSED" },
                  { value: "TERMINATED", label: "TERMINATED" },
                ]}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingCnt(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  updateProcDb((d) => {
                    const next = {
                      ...d,
                      contracts: d.contracts.map((c) =>
                        c.id === editingCnt.id
                          ? {
                              ...c,
                              title: eTitle.trim() || c.title,
                              completionDate: eEnd,
                              perfSecurityExpiry: eSecExp,
                              retentionPct: Math.max(0, Number(eRetPct) || 0),
                              status: eStatus,
                            }
                          : c,
                      ),
                    };
                    return appendProcAuditLog(next, {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "CONTRACT_UPDATED",
                      category: "GENERAL",
                      entityRef: editingCnt.contractNo,
                      summary: `Updated contract ${editingCnt.contractNo} (${eStatus})`,
                    });
                  });
                  toast.success(`Updated contract ${editingCnt.contractNo}.`);
                  setEditingCnt(null);
                }}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        )}
      </ViewModal>
    </div>
  );
}
