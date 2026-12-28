import { useMemo, useState } from "react";
import { CheckCircle2, Download, FileSpreadsheet, Lock, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { PaySlipPrintModal } from "../components/HrmisOfficialPrintModals";
import { useHrmisDb } from "../hooks/useHrmisDb";
import {
  addPayAdjustment,
  advancePayBillStatus,
  generateMonthlyPayBill,
  savePayFixation,
} from "../services/hrmisService";
import type {
  EmployeeRecord,
  MonthlyPayBill,
  PayBillLine,
  PayComponentAdjustment,
  PayFixationRecord,
} from "../types";

export type PayrollSection = "fixation" | "pay-bill" | "components" | "arrears-bonus" | "pay-slips";

const META: Record<PayrollSection, { en: string; bn: string }> = {
  fixation: { en: "Pay Fixation (iBAS++ Ready)", bn: "বেতন নির্ধারণ" },
  "pay-bill": { en: "Monthly Pay Bill & EFT", bn: "মাসিক বেতন বিল ও ইএফটি" },
  components: { en: "Allowances & Deductions", bn: "ভাতা ও কর্তন" },
  "arrears-bonus": { en: "Arrears, Festival & Boishakhi", bn: "বকেয়া, উৎসব ও বৈশাখী ভাতা" },
  "pay-slips": { en: "Pay Slips & Tax Certificates", bn: "পে-স্লিপ ও কর সনদ" },
};

export function HrmisPayrollPage({ section }: { section: PayrollSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [genOpen, setGenOpen] = useState(false);
  const [adjOpen, setAdjOpen] = useState(false);
  const [fixOpen, setFixOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<MonthlyPayBill | null>(null);
  const [slipLine, setSlipLine] = useState<{ line: PayBillLine; period: string } | null>(null);
  const [taxEmp, setTaxEmp] = useState<EmployeeRecord | null>(null);

  // Pay Fixation Form (#16)
  const [fxEmpId, setFxEmpId] = useState(db.employees[0]?.id ?? "");
  const [fxReason, setFxReason] = useState<PayFixationRecord["reason"]>("PROMOTION");
  const [fxGrade, setFxGrade] = useState("5");
  const [fxStep, setFxStep] = useState("4");
  const [fxBasic, setFxBasic] = useState("49450");
  const [fxEffDate, setFxEffDate] = useState("2026-07-01");
  const [fxCrossFy, setFxCrossFy] = useState(false);
  const [fxArrear, setFxArrear] = useState("0");
  const [fxIbasRef, setFxIbasRef] = useState("");

  const handleSaveFixation = async () => {
    const emp = db.employees.find((e) => e.id === fxEmpId) ?? db.employees[0];
    if (!emp) return;
    const newBasic = Math.max(8250, Number(fxBasic) || emp.basicPay);
    const ok = await confirm({
      title: `Save Pay Fixation (Form #16) for ${emp.fullNameEn}?`,
      description: `৳${emp.basicPay.toLocaleString("en-IN")} → ৳${newBasic.toLocaleString("en-IN")} (Grade ${fxGrade}, Step ${fxStep})${fxCrossFy ? " • Cross-FY Arrear Flagged" : ""}`,
      confirmLabel: "Yes, Save Fixation",
    });
    if (!ok) return;
    savePayFixation({
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullNameEn,
      reason: fxReason,
      payScaleName: db.institution.activePayScaleName,
      grade: Number(fxGrade) || emp.grade,
      step: Number(fxStep) || emp.step,
      previousBasicPay: emp.basicPay,
      newBasicPay: newBasic,
      effectiveDate: fxEffDate,
      crossFyArrear: fxCrossFy,
      arrearAmountBdt: Number(fxArrear) || 0,
      ibasFixationRefNo: fxIbasRef.trim() || undefined,
      status: "APPROVED",
    });
    toast.success(`Pay fixation updated for ${emp.employeeCode}.`);
    setFixOpen(false);
  };

  // Generate Pay Bill Form (#17)
  const [pbOfficeId, setPbOfficeId] = useState(db.offices[0]?.id ?? "OFF-HQ-01");
  const [pbMonth, setPbMonth] = useState("12");
  const [pbYear, setPbYear] = useState("2026");

  // Adjustment Form (#18)
  const [adjEmpId, setAdjEmpId] = useState(db.employees[0]?.id ?? "");
  const [adjType, setAdjType] = useState<PayComponentAdjustment["entryType"]>("ALLOWANCE");
  const [adjLabel, setAdjLabel] = useState("Arrear Pay Adjustment");
  const [adjAmount, setAdjAmount] = useState("2500");

  const latestBill = db.payBills[0] ?? null;

  const allSlipLines = useMemo(() => {
    const out: Array<PayBillLine & { id: string; periodLabel: string; billNo: string }> = [];
    for (const b of db.payBills) {
      const periodLabel = `${String(b.billMonth).padStart(2, "0")}/${b.billYear}`;
      for (const l of b.lines) {
        out.push({ ...l, id: `${b.id}-${l.employeeId}`, periodLabel, billNo: b.billNo });
      }
    }
    return out;
  }, [db.payBills]);

  const handleGenerateBill = async () => {
    const ok = await confirm({
      title: `Generate Monthly Pay Bill for ${pbMonth}/${pbYear}?`,
      description: "Computes NPS 2015 earnings/deductions, applies BR-02 LPC lock, and rounds per iBAS++.",
      confirmLabel: "Yes, Generate Bill",
    });
    if (!ok) return;
    const res = generateMonthlyPayBill(pbOfficeId, Number(pbMonth) || 12, Number(pbYear) || 2026);
    if (res.ok && res.data) {
      toast.success(`Generated ${res.data.billNo} (${res.data.lines.length} lines).`);
      setGenOpen(false);
    } else {
      toast.error(res.error ?? "Failed to generate bill.");
    }
  };

  const handleAdvanceBill = async (bill: MonthlyPayBill, next: "VERIFIED" | "APPROVED" | "DISBURSED") => {
    const ok = await confirm({
      title: `Move ${bill.billNo} to ${next}?`,
      description:
        next === "DISBURSED"
          ? "BR-12 Guard: Disbursed Pay Bills become permanently immutable. Adjustments require a supplementary bill."
          : `Net payable: ৳${bill.totalNetBdt.toLocaleString("en-IN")}`,
      confirmLabel: `Yes, Mark ${next}`,
    });
    if (!ok) return;
    const res = advancePayBillStatus(bill.id, next);
    if (res.ok) toast.success(`${bill.billNo} → ${next}`);
    else toast.error(res.error ?? "Transition blocked.");
  };

  const handleExportEftCsv = (bill: MonthlyPayBill) => {
    const header = "EmployeeCode,EmployeeName,Grade,GrossBDT,DeductionBDT,NetPayableBDT,StatusFlag";
    const rows = bill.lines.map((l) =>
      [l.employeeCode, `"${l.employeeName}"`, l.grade, l.grossPayBdt, l.totalDeductionBdt, l.netPayBdt, l.blockedReason ?? l.prlSplitNote ?? "OK"].join(","),
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${bill.billNo}-ibas-eft.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${bill.billNo}-ibas-eft.csv`);
  };

  const handleAddAdjustment = async () => {
    const emp = db.employees.find((e) => e.id === adjEmpId) ?? db.employees[0];
    if (!emp || !adjLabel.trim()) {
      toast.error("Employee and label are required.");
      return;
    }
    const amt = Math.max(1, Math.round(Number(adjAmount) || 0));
    const ok = await confirm({
      title: `Add ${adjType} of ৳${amt.toLocaleString("en-IN")} for ${emp.fullNameEn}?`,
      description: adjLabel,
      confirmLabel: "Yes, Save Adjustment",
    });
    if (!ok) return;
    const res = addPayAdjustment({
      employeeId: emp.id,
      employeeName: emp.fullNameEn,
      componentName: adjLabel.trim(),
      entryType: adjType,
      amountBdt: amt,
      frequency: "ONE_TIME",
      startMonth: `${pbYear}-${String(pbMonth).padStart(2, "0")}`,
      orderMemoNo: `ADJ-2026-${Math.floor(100 + Math.random() * 899)}`,
      remarks: adjLabel.trim(),
      status: "ACTIVE",
    });
    if (res.ok) {
      toast.success("Pay component adjustment saved.");
      setAdjOpen(false);
    }
  };

  const fixCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "employeeCode", label: "Emp ID", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.employeeCode}</span> },
    { key: "fullNameEn", label: "Officer", render: (r) => <span className="text-xs font-bold">{r.fullNameEn}</span> },
    { key: "grade", label: "Grade / Step", render: (r) => <GradeBadge grade={r.grade} cadreType={r.cadreType} compact /> },
    { key: "basicPay", label: "Basic Pay", render: (r) => <span className="font-mono text-xs font-extrabold">৳{r.basicPay.toLocaleString("en-IN")}</span> },
    { key: "houseRentTier", label: "HR Tier", render: (r) => <span className="text-[11px]">{r.houseRentTier}</span> },
    {
      key: "psrSubmitted",
      label: "PSR (Sec 264)",
      render: (r) => (
        <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${r.psrSubmitted ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          {r.psrSubmitted ? "Submitted" : "Pending"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Tax Cert",
      render: (r) => (
        <button type="button" onClick={() => setTaxEmp(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-blue-50 px-2 text-[10.5px] font-bold text-blue-700 cursor-pointer">
          <Printer className="size-3" /> AIT Cert
        </button>
      ),
    },
  ];

  const billCols: DataTableColumn<MonthlyPayBill>[] = [
    { key: "billNo", label: "Bill No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.billNo}</span> },
    { key: "officeName", label: "Office", render: (r) => <span className="text-xs font-medium">{r.officeName}</span> },
    { key: "totalGrossBdt", label: "Gross / Ded / Net", render: (r) => <span className="font-mono text-[11px]">৳{r.totalGrossBdt.toLocaleString("en-IN")} / ৳{r.totalDeductionBdt.toLocaleString("en-IN")} / <strong className="text-emerald-700">৳{r.totalNetBdt.toLocaleString("en-IN")}</strong></span> },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${r.status === "DISBURSED" ? "bg-emerald-100 text-emerald-800" : "bg-blue-50 text-blue-700"}`}>
          {r.status === "DISBURSED" && <Lock className="size-2.5" />} {r.status}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" onClick={() => setSelectedBill(r)} className="inline-flex h-7 items-center rounded-lg bg-blue-50 px-2 text-[10px] font-bold text-blue-700 cursor-pointer">Lines</button>
          <button type="button" onClick={() => handleExportEftCsv(r)} className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-card px-2 text-[10px] font-bold cursor-pointer">
            <Download className="size-3" /> EFT CSV
          </button>
          {r.status === "DRAFT" && (
            <button type="button" onClick={() => handleAdvanceBill(r, "VERIFIED")} className="inline-flex h-7 items-center gap-1 rounded-lg bg-amber-600 px-2 text-[10px] font-bold text-white cursor-pointer">Verify</button>
          )}
          {r.status === "VERIFIED" && (
            <button type="button" onClick={() => handleAdvanceBill(r, "APPROVED")} className="inline-flex h-7 items-center gap-1 rounded-lg bg-indigo-700 px-2 text-[10px] font-bold text-white cursor-pointer">Approve</button>
          )}
          {r.status === "APPROVED" && (
            <button type="button" onClick={() => handleAdvanceBill(r, "DISBURSED")} className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-700 px-2 text-[10px] font-bold text-white cursor-pointer">
              <CheckCircle2 className="size-3" /> Disburse
            </button>
          )}
          {r.status === "DISBURSED" && (
            <button type="button" onClick={() => setAdjOpen(true)} className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 text-[10px] font-bold text-amber-800 cursor-pointer">
              Adjust (Form #18)
            </button>
          )}
        </div>
      ),
    },
  ];

  const compCols: DataTableColumn<PayComponentAdjustment>[] = [
    { key: "orderMemoNo", label: "Memo No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.orderMemoNo}</span> },
    { key: "employeeName", label: "Employee", render: (r) => <span className="text-xs font-bold">{r.employeeName}</span> },
    { key: "entryType", label: "Type", render: (r) => <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${r.entryType === "ALLOWANCE" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{r.entryType}</span> },
    { key: "componentName", label: "Component", render: (r) => <span className="text-xs">{r.componentName}</span> },
    { key: "amountBdt", label: "Amount (BDT)", render: (r) => <span className="font-mono text-xs font-bold">৳{r.amountBdt.toLocaleString("en-IN")}</span> },
    { key: "startMonth", label: "Month", render: (r) => <span className="font-mono text-xs">{r.startMonth}</span> },
  ];

  const slipCols: DataTableColumn<PayBillLine & { id: string; periodLabel: string; billNo: string }>[] = [
    { key: "periodLabel", label: "Period", render: (r) => <span className="font-mono text-xs font-bold">{r.periodLabel}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    { key: "grossPayBdt", label: "Gross", render: (r) => <span className="font-mono text-xs">৳{r.grossPayBdt.toLocaleString("en-IN")}</span> },
    { key: "netPayBdt", label: "Net Payable", render: (r) => <span className="font-mono text-xs font-extrabold text-emerald-700">৳{r.netPayBdt.toLocaleString("en-IN")}</span> },
    {
      key: "actions",
      label: "Print",
      render: (r) => (
        <button type="button" onClick={() => setSlipLine({ line: r, period: r.periodLabel })} className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[10.5px] font-bold text-white cursor-pointer">
          <Printer className="size-3" /> Pay Slip
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "বেতন-ভাতা ও আইবাস++" : "Payroll & iBAS++" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          {
            label: "Records",
            value:
              section === "pay-bill"
                ? db.payBills.length
                : section === "components"
                  ? db.payAdjustments.length
                  : section === "pay-slips"
                    ? allSlipLines.length
                    : db.employees.length,
            tone: "primary",
          },
        ]}
        primaryAction={
          section === "pay-bill"
            ? { label: "Generate Pay Bill (Form #17)", icon: FileSpreadsheet, onClick: () => setGenOpen(true) }
            : section === "fixation"
              ? { label: "New Pay Fixation (Form #16)", icon: Plus, onClick: () => setFixOpen(true) }
              : section === "components" || section === "arrears-bonus"
                ? { label: "Add Adjustment (Form #18)", icon: Plus, onClick: () => setAdjOpen(true) }
                : undefined
        }
      />

      {section === "pay-bill" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">6-Stage Official Pay Bill & iBAS++ Approval Pipeline</h3>
            {latestBill?.status === "DISBURSED" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 border border-emerald-200">
                <Lock className="size-3" /> Period Locked (Immutable)
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-6 text-[10.5px] font-bold">
            {["1. Prepare", "2. Verify (HR)", "3. Tax / AIT", "4. Pre-Audit", "5. Head Approve", "6. EFT Disbursed"].map((st, idx) => (
              <div key={st} className={`rounded-lg border px-2.5 py-2 text-center ${idx < 3 ? "border-primary/25 bg-primary/5 text-primary" : "border-border bg-muted/30 text-muted-foreground"}`}>
                {st}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-lg border border-border bg-muted/20 p-2.5"><span className="text-muted-foreground">Gross Total:</span> <strong className="font-mono">৳{(latestBill?.totalGrossBdt ?? 0).toLocaleString("en-IN")}</strong></div>
            <div className="rounded-lg border border-border bg-muted/20 p-2.5"><span className="text-muted-foreground">Deductions:</span> <strong className="font-mono text-rose-700">৳{(latestBill?.totalDeductionBdt ?? 0).toLocaleString("en-IN")}</strong></div>
            <div className="rounded-lg border border-border bg-muted/20 p-2.5"><span className="text-muted-foreground">Net Payable:</span> <strong className="font-mono text-emerald-700">৳{(latestBill?.totalNetBdt ?? 0).toLocaleString("en-IN")}</strong></div>
            <div className="rounded-lg border border-border bg-muted/20 p-2.5"><span className="text-muted-foreground">LPC Locked:</span> <strong className="font-mono text-amber-700">{(latestBill?.lines ?? []).filter((l) => Boolean(l.blockedReason)).length}</strong></div>
          </div>
        </div>
      )}

      {section === "arrears-bonus" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[10.5px] font-bold uppercase text-emerald-800">Festival Bonus (100% Basic)</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-950">
              ৳{db.employees.reduce((s, e) => s + e.basicPay, 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
            <p className="text-[10.5px] font-bold uppercase text-sky-800">Boishakhi Allowance (20% Basic)</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-sky-950">
              ৳{db.employees.reduce((s, e) => s + Math.round(e.basicPay * 0.2), 0).toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
            <p className="text-[10.5px] font-bold uppercase text-indigo-800">Latest Disbursed / Active Bill</p>
            <p className="mt-1 font-mono text-lg font-extrabold text-indigo-950">{latestBill?.billNo ?? "None"}</p>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "fixation" && <DataTable data={db.employees} columns={fixCols} exportFilename="hrmis-pay-fixation" />}
        {section === "pay-bill" && <DataTable data={db.payBills} columns={billCols} exportFilename="hrmis-monthly-pay-bills" />}
        {(section === "components" || section === "arrears-bonus") && (
          <DataTable data={db.payAdjustments} columns={compCols} exportFilename="hrmis-pay-adjustments" />
        )}
        {section === "pay-slips" && <DataTable data={allSlipLines} columns={slipCols} exportFilename="hrmis-pay-slips" />}
      </div>

      {/* Form #16: Pay Fixation */}
      <ViewModal
        open={fixOpen}
        onOpenChange={setFixOpen}
        title="Pay Fixation — iBAS++ Ready (Form #16)"
        subtitle="Updates employee Grade, Step & Basic Pay with Cross-FY Arrear flag (EC-09)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setFixOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveFixation} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Fixation</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Employee" value={fxEmpId} onChange={(e) => setFxEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Fixation Reason" value={fxReason} onChange={(e) => setFxReason(e.target.value as PayFixationRecord["reason"])} options={[{ value: "PROMOTION", label: "Promotion" }, { value: "NEW_PAY_SCALE", label: "New Pay Scale" }, { value: "HIGHER_GRADE", label: "Higher Grade / Time Scale" }, { value: "INITIAL_JOINING", label: "Initial Joining" }, { value: "CORRECTION", label: "Correction" }]} />
            <FormInput label="Effective Date" type="date" value={fxEffDate} onChange={(e) => setFxEffDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="New Grade" type="number" value={fxGrade} onChange={(e) => setFxGrade(e.target.value)} />
            <FormInput label="New Step" type="number" value={fxStep} onChange={(e) => setFxStep(e.target.value)} />
            <FormInput label="New Basic (BDT)" type="number" value={fxBasic} onChange={(e) => setFxBasic(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Arrear Amount (BDT)" type="number" value={fxArrear} onChange={(e) => setFxArrear(e.target.value)} />
            <FormInput label="iBAS++ Fixation Ref No" value={fxIbasRef} onChange={(e) => setFxIbasRef(e.target.value)} placeholder="iBAS-FIX-2026-88" />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={fxCrossFy} onChange={(e) => setFxCrossFy(e.target.checked)} className="size-4 accent-primary" />
            Cross-Fiscal-Year Arrear (EC-09: Prior-year budget code verification required)
          </label>
        </div>
      </ViewModal>

      {/* Form #17: Generate Pay Bill */}
      <ViewModal
        open={genOpen}
        onOpenChange={setGenOpen}
        title="Generate Monthly Pay Bill (Form #17)"
        subtitle="iBAS++ rounding • Enforces BR-02 LPC Double-Salary Lock automatically"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setGenOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleGenerateBill} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Generate Bill</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Office" value={pbOfficeId} onChange={(e) => setPbOfficeId(e.target.value)} options={db.offices.map((o) => ({ value: o.id, label: o.nameEn }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Month (1–12)" type="number" value={pbMonth} onChange={(e) => setPbMonth(e.target.value)} />
            <FormInput label="Year" type="number" value={pbYear} onChange={(e) => setPbYear(e.target.value)} />
          </div>
        </div>
      </ViewModal>

      {/* Form #18: Pay Adjustment */}
      <ViewModal
        open={adjOpen}
        onOpenChange={setAdjOpen}
        title="Add Allowance / Deduction / Arrear (Form #18)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setAdjOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleAddAdjustment} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Adjustment</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Employee" value={adjEmpId} onChange={(e) => setAdjEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Type"
              value={adjType}
              onChange={(e) => setAdjType(e.target.value as PayComponentAdjustment["entryType"])}
              options={[
                { value: "ALLOWANCE", label: "Allowance / Arrear" },
                { value: "DEDUCTION", label: "Deduction / Recovery" },
              ]}
            />
            <FormInput label="Amount (BDT)" type="number" value={adjAmount} onChange={(e) => setAdjAmount(e.target.value)} />
          </div>
          <FormInput label="Component Label *" value={adjLabel} onChange={(e) => setAdjLabel(e.target.value)} />
        </div>
      </ViewModal>

      {/* Bill Lines Preview */}
      {selectedBill && (
        <ViewModal
          open={Boolean(selectedBill)}
          onOpenChange={(o) => !o && setSelectedBill(null)}
          title={`${selectedBill.billNo} — Pay Bill Lines`}
          subtitle={`${selectedBill.officeName} • ${selectedBill.lines.length} employees • Status: ${selectedBill.status}`}
          size="xl"
          fixedHeight
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" onClick={() => handleExportEftCsv(selectedBill)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-bold text-white cursor-pointer">
                <Download className="size-3.5" /> Export iBAS++ EFT CSV
              </button>
              <button type="button" onClick={() => setSelectedBill(null)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Close</button>
            </div>
          }
        >
          <div className="overflow-y-auto h-full">
            <table className="w-full text-xs">
              <thead className="bg-muted/60 text-left">
                <tr>
                  <th className="p-2 font-bold">Employee</th>
                  <th className="p-2 font-bold">Grade</th>
                  <th className="p-2 font-bold text-right">Basic</th>
                  <th className="p-2 font-bold text-right">Gross</th>
                  <th className="p-2 font-bold text-right">Deduction</th>
                  <th className="p-2 font-bold text-right">Net Payable</th>
                  <th className="p-2 font-bold">Flags</th>
                </tr>
              </thead>
              <tbody>
                {selectedBill.lines.map((l) => (
                  <tr key={l.employeeId} className="border-t border-border/60">
                    <td className="p-2 font-semibold">{l.employeeName} <span className="font-mono text-[10px] text-muted-foreground">({l.employeeCode})</span></td>
                    <td className="p-2">G-{l.grade}</td>
                    <td className="p-2 text-right font-mono">৳{l.basicPay.toLocaleString("en-IN")}</td>
                    <td className="p-2 text-right font-mono">৳{l.grossPayBdt.toLocaleString("en-IN")}</td>
                    <td className="p-2 text-right font-mono text-rose-700">৳{l.totalDeductionBdt.toLocaleString("en-IN")}</td>
                    <td className="p-2 text-right font-mono font-extrabold text-emerald-700">৳{l.netPayBdt.toLocaleString("en-IN")}</td>
                    <td className="p-2 text-[10px] font-bold">
                      {l.blockedReason ? <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">{l.blockedReason}</span> : l.prlSplitNote ? <span className="rounded bg-sky-100 px-1.5 py-0.5 text-sky-800">PRL SPLIT</span> : l.suspensionSplitNote ? <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-800">SUSPENDED 50%</span> : "OK"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ViewModal>
      )}

      <PaySlipPrintModal
        line={slipLine?.line ?? null}
        periodLabel={slipLine?.period ?? ""}
        open={Boolean(slipLine)}
        onClose={() => setSlipLine(null)}
      />

      {taxEmp && (
        <GovRecordViewModal
          open={Boolean(taxEmp)}
          onClose={() => setTaxEmp(null)}
          title={`AIT Tax Certificate — ${taxEmp.employeeCode}`}
          formTitle="ANNUAL INCOME TAX (AIT) SALARY CERTIFICATE (INCOME TAX ACT 2023)"
          refNo={`AIT-2025-26-${taxEmp.employeeCode}`}
          date={new Date().toISOString().slice(0, 10)}
          wingName="Accounts & Payroll Cell • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Taxpayer & PSR Summary",
              fields: [
                { label: "Employee Name", value: taxEmp.fullNameEn },
                { label: "Employee ID", value: taxEmp.employeeCode, mono: true },
                { label: "PSR Status (Sec 264)", value: taxEmp.psrSubmitted ? `Submitted (${taxEmp.psrAckNo ?? "ACK"})` : "Pending" },
                { label: "Est. Annual Basic", value: `৳${(taxEmp.basicPay * 12).toLocaleString("en-IN")}`, mono: true },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
