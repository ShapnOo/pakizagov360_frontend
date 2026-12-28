import { useMemo, useState } from "react";
import { Calculator, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { PensionFormulaModal } from "../components/HrmisOfficialPrintModals";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { createPensionCase, submitGpfAdvance } from "../services/hrmisService";
import { completedAgeYears } from "../services/leaveEngine";
import { computeGpfSlabProfit } from "../services/payrollEngine";
import type { EmployeeRecord, GpfAdvanceRequest, PensionCase } from "../types";

export type RetirementSection = "gpf-accounts" | "gpf-advances" | "prl-forecast" | "pension-cases";

const META: Record<RetirementSection, { en: string; bn: string }> = {
  "gpf-accounts": { en: "GPF Accounts & Ledger", bn: "জিপিএফ হিসাব ও লেজার" },
  "gpf-advances": { en: "GPF Advance & Withdrawal", bn: "জিপিএফ অগ্রিম ও উত্তোলন" },
  "prl-forecast": { en: "PRL & Retirement Forecast", bn: "পিআরএল ও অবসর পূর্বাভাস" },
  "pension-cases": { en: "Pension, Lump Grant & Family", bn: "পেনশন, লাম্প গ্রান্ট ও পারিবারিক" },
};

export function HrmisRetirementPage({ section }: { section: RetirementSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [advOpen, setAdvOpen] = useState(false);
  const [penOpen, setPenOpen] = useState(false);
  const [printPen, setPrintPen] = useState<PensionCase | null>(null);

  // Form #19: GPF Advance / Withdrawal
  const [gpfEmpId, setGpfEmpId] = useState(db.employees[0]?.id ?? "");
  const [gpfType, setGpfType] = useState<GpfAdvanceRequest["withdrawalType"]>("REFUNDABLE");
  const [gpfPurpose, setGpfPurpose] = useState<GpfAdvanceRequest["purpose"]>("HOUSE_BUILDING");
  const [gpfAmount, setGpfAmount] = useState("250000");
  const [gpfInst, setGpfInst] = useState("36");

  // Form #21: Pension Case
  const [penEmpId, setPenEmpId] = useState(db.employees[0]?.id ?? "");
  const [penType, setPenType] = useState<PensionCase["caseType"]>("REGULAR_RETIREMENT");
  const [penYears, setPenYears] = useState("25");
  const [penImmGrant, setPenImmGrant] = useState("800000");

  const prlList = useMemo(
    () => [...db.employees].sort((a, b) => a.retirementDate.localeCompare(b.retirementDate)),
    [db.employees],
  );

  const handleSubmitGpf = async () => {
    const emp = db.employees.find((e) => e.id === gpfEmpId) ?? db.employees[0];
    if (!emp) return;
    const amt = Math.max(1000, Number(gpfAmount) || 0);
    const ok = await confirm({
      title: `Submit ${gpfType} GPF request for ${emp.fullNameEn}?`,
      description: `Amount: ৳${amt.toLocaleString("en-IN")} • Purpose: ${gpfPurpose} • Age: ${completedAgeYears(emp.dob)} yrs`,
      confirmLabel: "Yes, Submit Request",
    });
    if (!ok) return;
    const res = submitGpfAdvance({
      employeeId: emp.id,
      withdrawalType: gpfType,
      purpose: gpfPurpose,
      requestedAmountBdt: amt,
      installments: Number(gpfInst) || 24,
    });
    if (res.ok) {
      toast.success(`GPF request ${res.data?.refNo} submitted.`);
      setAdvOpen(false);
    } else {
      toast.error(res.error ?? "GPF rule check failed.");
    }
  };

  const handleCreatePension = async () => {
    const emp = db.employees.find((e) => e.id === penEmpId) ?? db.employees[0];
    if (!emp) return;
    const ok = await confirm({
      title: `Initiate Pension / Settlement Case for ${emp.fullNameEn}?`,
      description: `Type: ${penType} • Qualifying service: ${penYears} yrs (Auto-computes Gratuity & 18m Lump Grant)`,
      confirmLabel: "Yes, Create Case",
    });
    if (!ok) return;
    const res = createPensionCase({
      employeeId: emp.id,
      caseType: penType,
      qualifyingServiceYears: Math.max(1, Number(penYears) || 25),
      immediateGrantBdt: penType === "FAMILY_PENSION_DEATH" ? Number(penImmGrant) || 800000 : 0,
    });
    if (res.ok && res.data) {
      toast.success(`Pension case ${res.data.caseNo} created.`);
      setPenOpen(false);
      setPrintPen(res.data);
    } else {
      toast.error(res.error ?? "Failed to create pension case.");
    }
  };

  const gpfCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "gpfAccountNo", label: "GPF Account", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.gpfAccountNo}</span> },
    { key: "fullNameEn", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.fullNameEn}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode} • Age {completedAgeYears(r.dob)}</p></div> },
    { key: "gpfBalance", label: "Balance (BDT)", render: (r) => <span className="font-mono text-xs font-extrabold">৳{r.gpfBalance.toLocaleString("en-IN")}</span> },
    {
      key: "profit",
      label: "Est. Slab Profit (13/12/11%)",
      render: (r) => {
        const p = computeGpfSlabProfit(r.gpfBalance, db.institution.gpfProfitSlabs);
        return <span className="font-mono text-xs font-bold text-emerald-700">৳{p.totalProfitBdt.toLocaleString("en-IN")} ({p.effectiveRatePct}%)</span>;
      },
    },
    { key: "gpfSubscriptionPct", label: "Sub %", render: (r) => <span className="font-mono text-xs">{r.gpfSubscriptionPct}%</span> },
  ];

  const advCols: DataTableColumn<GpfAdvanceRequest>[] = [
    { key: "refNo", label: "Ref No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.refNo}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">Age {r.completedAgeYears} yrs</p></div> },
    { key: "withdrawalType", label: "Type / Purpose", render: (r) => <span className="text-xs">{r.withdrawalType} • {r.purpose}</span> },
    { key: "requestedAmountBdt", label: "Amount", render: (r) => <span className="font-mono text-xs font-extrabold">৳{r.requestedAmountBdt.toLocaleString("en-IN")}</span> },
    { key: "monthlyRecoveryBdt", label: "Recovery / mo", render: (r) => <span className="font-mono text-xs">{r.monthlyRecoveryBdt > 0 ? `৳${r.monthlyRecoveryBdt.toLocaleString("en-IN")} (${r.installments}x)` : "Non-Refundable"}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
  ];

  const prlCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "retirementDate", label: "Retirement Date", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.retirementDate}</span> },
    { key: "fullNameEn", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.fullNameEn}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    { key: "grade", label: "Grade", render: (r) => <GradeBadge grade={r.grade} compact /> },
    { key: "dob", label: "DOB / Age", render: (r) => <span className="font-mono text-xs">{r.dob} ({completedAgeYears(r.dob)}y)</span> },
    {
      key: "isFreedomFighter",
      label: "Retirement Age",
      render: (r) => (
        <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${r.isFreedomFighter ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}`}>
          {r.isFreedomFighter ? "60 yrs (FF)" : "59 yrs"}
        </span>
      ),
    },
    { key: "earnedLeaveFullDays", label: "EL (Lump Cap 18m)", render: (r) => <span className="font-mono text-xs">{r.earnedLeaveFullDays}d</span> },
  ];

  const penCols: DataTableColumn<PensionCase>[] = [
    { key: "caseNo", label: "Case No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.caseNo}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    { key: "caseType", label: "Type", render: (r) => <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{r.caseType.replace(/_/g, " ")}</span> },
    { key: "lumpGrantBdt", label: "Lump Grant / Gratuity", render: (r) => <span className="font-mono text-[11px]">৳{r.lumpGrantBdt.toLocaleString("en-IN")} / ৳{r.gratuityBdt.toLocaleString("en-IN")}</span> },
    { key: "netMonthlyPensionBdt", label: "Net Pension / mo", render: (r) => <span className="font-mono text-xs font-extrabold text-emerald-700">৳{r.netMonthlyPensionBdt.toLocaleString("en-IN")}</span> },
    {
      key: "actions",
      label: "PPO Sheet",
      render: (r) => (
        <button type="button" onClick={() => setPrintPen(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[10.5px] font-bold text-white cursor-pointer">
          <Printer className="size-3" /> PPO
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "জিপিএফ, পিআরএল ও পেনশন" : "GPF, PRL & Pension" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          {
            label: "Records",
            value:
              section === "gpf-advances"
                ? db.gpfAdvances.length
                : section === "pension-cases"
                  ? db.pensionCases.length
                  : db.employees.length,
            tone: "primary",
          },
        ]}
        primaryAction={
          section === "gpf-advances"
            ? { label: "New GPF Request (Form #19)", icon: Plus, onClick: () => setAdvOpen(true) }
            : section === "pension-cases"
              ? { label: "Initiate Pension Case (Form #21)", icon: Calculator, onClick: () => setPenOpen(true) }
              : undefined
        }
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "gpf-accounts" && <DataTable data={db.employees} columns={gpfCols} exportFilename="hrmis-gpf-accounts" />}
        {section === "gpf-advances" && <DataTable data={db.gpfAdvances} columns={advCols} exportFilename="hrmis-gpf-advances" />}
        {section === "prl-forecast" && <DataTable data={prlList} columns={prlCols} exportFilename="hrmis-prl-forecast" />}
        {section === "pension-cases" && <DataTable data={db.pensionCases} columns={penCols} exportFilename="hrmis-pension-cases" />}
      </div>

      {/* Form #19: GPF Advance / Withdrawal */}
      <ViewModal
        open={advOpen}
        onOpenChange={setAdvOpen}
        title="GPF Advance / Withdrawal Request (Form #19)"
        subtitle="BR-08 Guard: Non-refundable withdrawal requires completed age 52+"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setAdvOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSubmitGpf} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Submit Request</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Employee" value={gpfEmpId} onChange={(e) => setGpfEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn} (Age ${completedAgeYears(e.dob)})` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Withdrawal Type"
              value={gpfType}
              onChange={(e) => setGpfType(e.target.value as GpfAdvanceRequest["withdrawalType"])}
              options={[
                { value: "REFUNDABLE", label: "Refundable Advance (Max 75%)" },
                { value: "NON_REFUNDABLE", label: "Non-Refundable (Age 52+)" },
              ]}
            />
            <FormSelect
              label="Purpose"
              value={gpfPurpose}
              onChange={(e) => setGpfPurpose(e.target.value as GpfAdvanceRequest["purpose"])}
              options={[
                { value: "HOUSE_BUILDING", label: "House Building (80% cap)" },
                { value: "MEDICAL", label: "Medical Treatment" },
                { value: "EDUCATION", label: "Children Education" },
                { value: "MARRIAGE", label: "Marriage" },
                { value: "RELIGIOUS_TRAVEL", label: "Religious Travel (Hajj/etc.)" },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Requested Amount (BDT)" type="number" value={gpfAmount} onChange={(e) => setGpfAmount(e.target.value)} />
            <FormInput label="Installments (12–48)" type="number" value={gpfInst} onChange={(e) => setGpfInst(e.target.value)} />
          </div>
        </div>
      </ViewModal>

      {/* Form #21: Pension Case */}
      <ViewModal
        open={penOpen}
        onOpenChange={setPenOpen}
        title="Initiate Pension / Lump Grant Case (Form #21)"
        subtitle="BR-09: Compulsory Retirement Penalty blocks 18m Lump Grant"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setPenOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleCreatePension} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Calculate & Save</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Employee" value={penEmpId} onChange={(e) => setPenEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Case Type"
              value={penType}
              onChange={(e) => setPenType(e.target.value as PensionCase["caseType"])}
              options={[
                { value: "REGULAR_RETIREMENT", label: "PRL / Normal Retirement" },
                { value: "VOLUNTARY_25YR", label: "Voluntary (25+ Years)" },
                { value: "FAMILY_PENSION_DEATH", label: "Family Pension (Death in Service)" },
                { value: "COMPULSORY_RETIREMENT_PENALTY", label: "Compulsory Retirement (Penalty)" },
              ]}
            />
            <FormInput label="Qualifying Service (Years)" type="number" value={penYears} onChange={(e) => setPenYears(e.target.value)} />
          </div>
          {penType === "FAMILY_PENSION_DEATH" && (
            <FormInput label="Immediate Funeral / Welfare Grant (BDT)" type="number" value={penImmGrant} onChange={(e) => setPenImmGrant(e.target.value)} />
          )}
        </div>
      </ViewModal>

      <PensionFormulaModal item={printPen} open={Boolean(printPen)} onClose={() => setPrintPen(null)} />
    </div>
  );
}
