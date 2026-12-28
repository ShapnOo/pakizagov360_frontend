import { useMemo, useState } from "react";
import { CalendarDays, Check, Clock, Plane, Plus, Printer, RotateCcw, ShieldCheck, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { EX_BD_GO_CONDITIONS } from "../constants/hrmisConstants";
import { useHrmisDb } from "../hooks/useHrmisDb";
import {
  createPassportNoc,
  decideLeaveApplication,
  runMonthlyEarnedLeaveAccrual,
  saveHrmisHoliday,
  saveManualAttendance,
  submitLeaveApplication,
} from "../services/hrmisService";
import type {
  AttendanceRecord,
  EmployeeRecord,
  HrmisHoliday,
  LeaveApplication,
  LeaveType,
  PassportNocRequest,
} from "../types";

export type AttendanceSection = "daily" | "leave-apps" | "leave-balance" | "holidays";

const META: Record<AttendanceSection, { en: string; bn: string }> = {
  daily: { en: "Daily Attendance & Roster", bn: "দৈনিক উপস্থিতি ও রোস্টার" },
  "leave-apps": { en: "Leave, Ex-BD GO & NOC", bn: "ছুটি, বহিঃবাংলাদেশ ও এনওসি" },
  "leave-balance": { en: "Leave Account & R&R", bn: "ছুটির হিসাব ও শ্রান্তি বিনোদন" },
  holidays: { en: "Holiday Calendar", bn: "ছুটির তালিকা" },
};

export function HrmisLeaveAttendancePage({ section }: { section: AttendanceSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [leaveOpen, setLeaveOpen] = useState(false);
  const [nocOpen, setNocOpen] = useState(false);
  const [manualAttOpen, setManualAttOpen] = useState(false);
  const [jobCardEmp, setJobCardEmp] = useState<EmployeeRecord | null>(null);
  const [holidayOpen, setHolidayOpen] = useState(false);
  const [printGo, setPrintGo] = useState<LeaveApplication | null>(null);
  const [printNoc, setPrintNoc] = useState<PassportNocRequest | null>(null);

  // Manual Attendance
  const [attEmpId, setAttEmpId] = useState(db.employees[0]?.id ?? "");
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attIn, setAttIn] = useState("09:00");
  const [attOut, setAttOut] = useState("17:00");
  const [attStatus, setAttStatus] = useState<AttendanceRecord["status"]>("PRESENT");
  const [attNote, setAttNote] = useState("");

  // Holiday
  const [holDate, setHolDate] = useState("2027-02-21");
  const [holEn, setHolEn] = useState("");
  const [holBn, setHolBn] = useState("");
  const [holType, setHolType] = useState<HrmisHoliday["type"]>("PUBLIC");

  const maternityApps = useMemo(() => db.leaveApps.filter((l) => l.leaveType === "MATERNITY"), [db.leaveApps]);

  const handleSaveManualAtt = async () => {
    const emp = db.employees.find((e) => e.id === attEmpId) ?? db.employees[0];
    if (!emp) return;
    const ok = await confirm({
      title: `Log Manual Attendance for ${emp.fullNameEn}?`,
      description: `${attDate} • ${attStatus} (${attIn}–${attOut})`,
      confirmLabel: "Yes, Save Attendance",
    });
    if (!ok) return;
    saveManualAttendance({
      employeeId: emp.id,
      employeeName: emp.fullNameEn,
      officeId: emp.currentOfficeId,
      date: attDate,
      checkIn: attIn,
      checkOut: attOut,
      status: attStatus,
      correctionRequested: false,
      correctionNote: attNote.trim() || undefined,
    });
    toast.success("Manual attendance logged.");
    setManualAttOpen(false);
    setAttNote("");
  };

  const handleSaveHoliday = async () => {
    if (!holEn.trim()) {
      toast.error("Holiday name is required.");
      return;
    }
    const ok = await confirm({ title: `Add Holiday "${holEn}" on ${holDate}?`, confirmLabel: "Yes, Add Holiday" });
    if (!ok) return;
    saveHrmisHoliday({ date: holDate, nameEn: holEn.trim(), nameBn: holBn.trim() || holEn.trim(), type: holType });
    toast.success("Holiday added to calendar.");
    setHolidayOpen(false);
    setHolEn("");
    setHolBn("");
  };

  const handleRunElAccrual = async () => {
    const ok = await confirm({
      title: "Run Monthly Earned Leave Accrual Batch?",
      description: "Credits +3 days Full Avg Pay EL (1/11) and +2 days Half Avg Pay EL (1/12) to all ACTIVE officers.",
      confirmLabel: "Yes, Run Accrual",
    });
    if (!ok) return;
    const res = runMonthlyEarnedLeaveAccrual(3, 2);
    if (res.ok) toast.success(`EL accrued for ${res.data} active officers.`);
  };

  const jobCardDays = useMemo(() => {
    if (!jobCardEmp) return [];
    return Array.from({ length: 30 }, (_, i) => {
      const day = i + 1;
      const dow = (day + 2) % 7;
      const isWeekend = dow === 5 || dow === 6;
      if (isWeekend) return { day, code: "W", label: "Weekend", cls: "bg-slate-100 text-slate-500", inTime: "—", outTime: "—" };
      if (day === 14) return { day, code: "L", label: "Late", cls: "bg-amber-50 text-amber-800 border-amber-200", inTime: "09:42", outTime: "17:15" };
      if (day === 21 || day === 22) return { day, code: "LV", label: "Leave", cls: "bg-sky-50 text-sky-700 border-sky-200", inTime: "—", outTime: "—" };
      return { day, code: "P", label: "Present", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", inTime: "08:56", outTime: "17:04" };
    });
  }, [jobCardEmp]);

  // Form #11: Leave Application
  const [lvEmpId, setLvEmpId] = useState(db.employees[0]?.id ?? "");
  const [lvType, setLvType] = useState<LeaveType>("EARNED_FULL");
  const [lvFrom, setLvFrom] = useState("2027-01-10");
  const [lvTo, setLvTo] = useState("2027-01-14");
  const [lvReason, setLvReason] = useState("");
  const [lvExBd, setLvExBd] = useState(false);
  const [lvCountry, setLvCountry] = useState("Thailand");
  const [lvPassport, setLvPassport] = useState("A09876543");
  const [lvPassExpiry, setLvPassExpiry] = useState("2030-12-31");
  const [lvGoAccepted, setLvGoAccepted] = useState(false);

  // Form #23: Standalone Passport NOC
  const [nocEmpId, setNocEmpId] = useState(db.employees[0]?.id ?? "");
  const [nocFather, setNocFather] = useState("");
  const [nocMother, setNocMother] = useState("");
  const [nocPurpose, setNocPurpose] = useState<PassportNocRequest["nocPurpose"]>("PERSONAL");
  const [nocPassType, setNocPassType] = useState<PassportNocRequest["passportType"]>("ORDINARY");
  const [nocDeclared, setNocDeclared] = useState(false);

  const handleSubmitLeave = async () => {
    const emp = db.employees.find((e) => e.id === lvEmpId) ?? db.employees[0];
    if (!emp) return;
    const ok = await confirm({
      title: `Submit ${lvType} leave for ${emp.fullNameEn}?`,
      description: `${lvFrom} → ${lvTo}${lvExBd ? ` • Ex-Bangladesh GO (${lvCountry})` : ""}`,
      confirmLabel: "Yes, Submit Leave",
    });
    if (!ok) return;
    const res = submitLeaveApplication({
      employeeId: emp.id,
      leaveType: lvType,
      fromDate: lvFrom,
      toDate: lvTo,
      isExBangladesh: lvExBd,
      destinationCountry: lvExBd ? lvCountry : undefined,
      passportNo: lvExBd ? lvPassport : undefined,
      passportExpiry: lvExBd ? lvPassExpiry : undefined,
      goConditionsAccepted: lvExBd ? lvGoAccepted : true,
      convertHalfToFullMedical: false,
      reason: lvReason.trim() || "Personal / official leave.",
      initiatedBy: emp.fullNameEn,
    });
    if (res.ok) {
      toast.success(`Leave application ${res.data?.appNo} submitted.`);
      setLeaveOpen(false);
      setLvReason("");
    } else {
      toast.error(res.error ?? "Leave validation failed.");
    }
  };

  const handleLeaveDecision = async (app: LeaveApplication, decision: "APPROVED" | "RETURNED" | "REJECTED") => {
    const ok = await confirm({
      title: `${decision === "APPROVED" ? "Approve" : decision === "RETURNED" ? "Return" : "Reject"} leave ${app.appNo}?`,
      description: `${app.employeeName} • ${app.leaveType} (${app.totalDays} days)`,
      confirmLabel: `Yes, ${decision}`,
    });
    if (!ok) return;
    const res = decideLeaveApplication(app.id, decision);
    if (res.ok) toast.success(`${app.appNo} marked ${decision}.`);
    else toast.error(res.error ?? "Action failed.");
  };

  const handleIssuePassportNoc = async () => {
    const emp = db.employees.find((e) => e.id === nocEmpId) ?? db.employees[0];
    if (!emp || !nocFather.trim() || !nocMother.trim()) {
      toast.error("Father name and Mother name are required.");
      return;
    }
    if (!nocDeclared) {
      toast.error("Confirm the declaration checkbox before issuing NOC.");
      return;
    }
    const ok = await confirm({
      title: `Issue Standalone Passport NOC (Form #23) for ${emp.fullNameEn}?`,
      description: `Purpose: ${nocPurpose} • Type: ${nocPassType} • Valid for 6 months.`,
      confirmLabel: "Yes, Issue NOC",
    });
    if (!ok) return;
    const res = createPassportNoc({
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullNameEn,
      fatherName: nocFather.trim(),
      motherName: nocMother.trim(),
      nocPurpose,
      passportType: nocPassType,
    });
    if (res.ok && res.data) {
      toast.success(`Passport NOC ${res.data.memoNo} issued.`);
      setNocOpen(false);
      setPrintNoc(res.data);
      setNocFather("");
      setNocMother("");
      setNocDeclared(false);
    } else {
      toast.error(res.error ?? "Failed to issue NOC.");
    }
  };

  const attCols: DataTableColumn<AttendanceRecord>[] = [
    { key: "date", label: "Date", render: (r) => <span className="font-mono text-xs">{r.date}</span> },
    { key: "employeeName", label: "Employee", render: (r) => <span className="text-xs font-bold">{r.employeeName}</span> },
    { key: "officeId", label: "Office", render: (r) => <span className="text-xs">{r.officeId}</span> },
    { key: "checkIn", label: "In / Out", render: (r) => <span className="font-mono text-xs">{r.checkIn ?? "—"} / {r.checkOut ?? "—"}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
  ];

  const leaveCols: DataTableColumn<LeaveApplication>[] = [
    { key: "appNo", label: "App No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.appNo}</span> },
    { key: "employeeName", label: "Employee", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    {
      key: "leaveType",
      label: "Type",
      render: (r) => (
        <div className="flex items-center gap-1">
          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{r.leaveType}</span>
          {r.isExBangladesh && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800">Ex-BD</span>}
        </div>
      ),
    },
    { key: "fromDate", label: "Dates (Days)", render: (r) => <span className="font-mono text-[11px]">{r.fromDate} → {r.toDate} ({r.totalDays}d)</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1">
          {r.isExBangladesh && (
            <button type="button" onClick={() => setPrintGo(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-amber-50 px-2 text-[10px] font-bold text-amber-800 cursor-pointer" title="Print Ex-Bangladesh GO">
              <Plane className="size-3" /> GO
            </button>
          )}
          {r.status === "PENDING" && (
            <>
              <button type="button" onClick={() => handleLeaveDecision(r, "APPROVED")} className="inline-flex size-7 items-center justify-center rounded-lg bg-emerald-600 text-white cursor-pointer" title="Approve">
                <Check className="size-3.5" />
              </button>
              <button type="button" onClick={() => handleLeaveDecision(r, "RETURNED")} className="inline-flex size-7 items-center justify-center rounded-lg bg-amber-500 text-white cursor-pointer" title="Return">
                <RotateCcw className="size-3.5" />
              </button>
              <button type="button" onClick={() => handleLeaveDecision(r, "REJECTED")} className="inline-flex size-7 items-center justify-center rounded-lg bg-rose-600 text-white cursor-pointer" title="Reject">
                <X className="size-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const nocCols: DataTableColumn<PassportNocRequest>[] = [
    { key: "memoNo", label: "Memo No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.memoNo}</span> },
    { key: "employeeName", label: "Employee", render: (r) => <span className="text-xs font-bold">{r.employeeName}</span> },
    { key: "nocPurpose", label: "Purpose / Type", render: (r) => <span className="text-xs">{r.nocPurpose} • {r.passportType}</span> },
    { key: "validUntil", label: "Valid Until", render: (r) => <span className="font-mono text-xs">{r.validUntil}</span> },
    {
      key: "actions",
      label: "Print",
      render: (r) => (
        <button type="button" onClick={() => setPrintNoc(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-blue-50 px-2 text-[10.5px] font-bold text-blue-700 cursor-pointer">
          <Printer className="size-3" /> NOC A4
        </button>
      ),
    },
  ];

  const balCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "employeeCode", label: "Emp ID", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.employeeCode}</span> },
    { key: "fullNameEn", label: "Employee", render: (r) => <span className="text-xs font-bold">{isBn ? r.fullNameBn : r.fullNameEn}</span> },
    { key: "earnedLeaveFullDays", label: "Full EL (1/11)", render: (r) => <span className="font-mono text-xs font-bold text-emerald-700">{r.earnedLeaveFullDays}d</span> },
    { key: "earnedLeaveHalfDays", label: "Half EL (1/12)", render: (r) => <span className="font-mono text-xs font-bold text-sky-700">{r.earnedLeaveHalfDays}d</span> },
    { key: "casualLeaveUsedThisYear", label: "CL Used", render: (r) => <span className="font-mono text-xs">{r.casualLeaveUsedThisYear} / {r.isChtPosted ? 15 : 20}d</span> },
    { key: "lastRecreationLeaveDate", label: "Last R&R Date", render: (r) => <span className="font-mono text-xs">{r.lastRecreationLeaveDate ?? "Eligible Now"}</span> },
  ];

  const holCols: DataTableColumn<HrmisHoliday>[] = [
    { key: "date", label: "Date", render: (r) => <span className="font-mono text-xs font-bold">{r.date}</span> },
    { key: "nameEn", label: "Holiday (EN)", render: (r) => <span className="text-xs font-bold">{r.nameEn}</span> },
    { key: "nameBn", label: "Holiday (BN)", render: (r) => <span className="text-xs">{r.nameBn}</span> },
    { key: "type", label: "Type", render: (r) => <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.type}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "উপস্থিতি ও ছুটি" : "Attendance & Leave" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          {
            label: "Records",
            value:
              section === "daily"
                ? db.attendance.length
                : section === "leave-apps"
                  ? db.leaveApps.length
                  : section === "leave-balance"
                    ? db.employees.length
                    : db.holidays.length,
            tone: "primary",
          },
        ]}
        primaryAction={
          section === "leave-apps"
            ? { label: "Apply Leave / Ex-BD (Form #11)", icon: Plus, onClick: () => setLeaveOpen(true) }
            : section === "daily"
              ? { label: "Manual Attendance Entry", icon: Clock, onClick: () => setManualAttOpen(true) }
              : section === "leave-balance"
                ? { label: "Run EL Accrual Batch", icon: Sparkles, onClick: handleRunElAccrual }
                : section === "holidays"
                  ? { label: "Add Holiday", icon: Plus, onClick: () => setHolidayOpen(true) }
                  : undefined
        }
      />

      {section === "leave-apps" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Leave & Ex-Bangladesh GO Applications</h3>
              <button
                type="button"
                onClick={() => setNocOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white cursor-pointer"
              >
                <ShieldCheck className="size-3.5" /> Issue Passport NOC (Form #23)
              </button>
            </div>
            <DataTable data={db.leaveApps} columns={leaveCols} exportFilename="hrmis-leave-applications" />
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Standalone Passport NOC Register (Form #23)</h3>
            <DataTable data={db.passportNocs} columns={nocCols} exportFilename="hrmis-passport-noc" />
          </div>
        </div>
      )}

      {section === "daily" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Employee Monthly Job Card</h3>
              <p className="text-xs text-muted-foreground">View full 30-day attendance matrix (Present, Late, Leave, Weekend) for any officer.</p>
            </div>
            <button
              type="button"
              onClick={() => setJobCardEmp(db.employees[0] ?? null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <CalendarDays className="size-3.5" /> Open Monthly Job Card
            </button>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
            <DataTable data={db.attendance} columns={attCols} exportFilename="hrmis-daily-attendance" />
          </div>
        </div>
      )}

      {section === "leave-apps" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Maternity Leave Verification Pipeline (6 Months)</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
            {["1. Medical Certificate", "2. HR Verification", "3. Authority Approval", "4. Pay Continuity"].map((st, idx) => (
              <div key={st} className={`rounded-lg border p-2.5 font-bold ${idx < 2 ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-border bg-muted/30 text-muted-foreground"}`}>
                {st} {idx < 2 ? "✓" : ""}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">Active Maternity Cases: <strong>{maternityApps.length}</strong></p>
        </div>
      )}

      {section === "leave-balance" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable data={db.employees} columns={balCols} exportFilename="hrmis-leave-balances" />
        </div>
      )}

      {section === "holidays" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable data={db.holidays} columns={holCols} exportFilename="hrmis-holidays" />
        </div>
      )}

      {/* Form #11: Leave & Ex-BD GO */}
      <ViewModal
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Apply for Leave / Ex-Bangladesh GO (Form #11)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setLeaveOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSubmitLeave} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Submit Application</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Employee"
              value={lvEmpId}
              onChange={(e) => setLvEmpId(e.target.value)}
              options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))}
            />
            <FormSelect
              label="Leave Type"
              value={lvType}
              onChange={(e) => setLvType(e.target.value as LeaveType)}
              options={[
                { value: "EARNED_FULL", label: "Earned Leave (Full Avg Pay)" },
                { value: "EARNED_HALF", label: "Earned Leave (Half Avg Pay)" },
                { value: "CASUAL", label: "Casual Leave (CL)" },
                { value: "RECREATION", label: "Rest & Recreation (R&R — 15d / 3yr)" },
                { value: "MATERNITY", label: "Maternity Leave (6 mo)" },
                { value: "MEDICAL", label: "Medical Leave" },
                { value: "STUDY", label: "Study Leave" },
                { value: "EOL_LWP", label: "Extraordinary Leave (LWP)" },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="From Date" type="date" value={lvFrom} onChange={(e) => setLvFrom(e.target.value)} />
            <FormInput label="To Date" type="date" value={lvTo} onChange={(e) => setLvTo(e.target.value)} />
          </div>
          <FormInput label="Reason" value={lvReason} onChange={(e) => setLvReason(e.target.value)} />
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={lvExBd} onChange={(e) => setLvExBd(e.target.checked)} className="size-4 accent-primary" />
            Ex-Bangladesh Leave GO (Foreign Travel)
          </label>
          {lvExBd && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-2.5">
              <div className="grid grid-cols-3 gap-2.5">
                <FormInput label="Country" value={lvCountry} onChange={(e) => setLvCountry(e.target.value)} />
                <FormInput label="Passport No" value={lvPassport} onChange={(e) => setLvPassport(e.target.value)} />
                <FormInput label="Passport Expiry" type="date" value={lvPassExpiry} onChange={(e) => setLvPassExpiry(e.target.value)} />
              </div>
              <ul className="list-disc pl-4 text-[10.5px] text-amber-950 space-y-0.5">
                {EX_BD_GO_CONDITIONS.map((c) => <li key={c}>{c}</li>)}
              </ul>
              <label className="inline-flex items-center gap-2 text-[11px] font-bold text-amber-950 cursor-pointer">
                <input type="checkbox" checked={lvGoAccepted} onChange={(e) => setLvGoAccepted(e.target.checked)} className="size-4 accent-amber-700" />
                I accept all 5 statutory Ex-Bangladesh GO conditions
              </label>
            </div>
          )}
        </div>
      </ViewModal>

      {/* Form #23: Standalone Passport NOC */}
      <ViewModal
        open={nocOpen}
        onOpenChange={setNocOpen}
        title="Standalone Passport NOC (Form #23)"
        subtitle="MoHA / Passport Dept Format • Valid for 6 months"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setNocOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleIssuePassportNoc} className="h-9 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white cursor-pointer">Issue NOC</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect
            label="Employee"
            value={nocEmpId}
            onChange={(e) => setNocEmpId(e.target.value)}
            options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Father's Name *" value={nocFather} onChange={(e) => setNocFather(e.target.value)} />
            <FormInput label="Mother's Name *" value={nocMother} onChange={(e) => setNocMother(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Purpose"
              value={nocPurpose}
              onChange={(e) => setNocPurpose(e.target.value as PassportNocRequest["nocPurpose"])}
              options={[
                { value: "OFFICIAL", label: "Official" },
                { value: "PERSONAL", label: "Personal" },
                { value: "MEDICAL", label: "Medical" },
                { value: "PILGRIMAGE", label: "Pilgrimage" },
              ]}
            />
            <FormSelect
              label="Passport Type"
              value={nocPassType}
              onChange={(e) => setNocPassType(e.target.value as PassportNocRequest["passportType"])}
              options={[
                { value: "ORDINARY", label: "Ordinary" },
                { value: "OFFICIAL", label: "Official" },
                { value: "DIPLOMATIC", label: "Diplomatic" },
              ]}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={nocDeclared} onChange={(e) => setNocDeclared(e.target.checked)} className="size-4 accent-primary" />
            Applicant has no pending departmental/anti-corruption proceeding barring passport issuance.
          </label>
        </div>
      </ViewModal>

      {printGo && (
        <GovRecordViewModal
          open={Boolean(printGo)}
          onClose={() => setPrintGo(null)}
          title={`Ex-Bangladesh Leave GO — ${printGo.memoNo ?? printGo.appNo}`}
          formTitle="EX-BANGLADESH LEAVE GOVERNMENT ORDER (বহিঃবাংলাদেশ ছুটি)"
          refNo={printGo.memoNo ?? printGo.appNo}
          date={printGo.createdAt}
          wingName="Establishment & Administration • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Leave & Travel Details",
              fields: [
                { label: "Officer", value: `${printGo.employeeName} (${printGo.employeeCode})` },
                { label: "Country", value: printGo.destinationCountry ?? "—" },
                { label: "Passport No / Expiry", value: `${printGo.passportNo ?? "—"} / ${printGo.passportExpiry ?? "—"}`, mono: true },
                { label: "Period", value: `${printGo.fromDate} → ${printGo.toDate} (${printGo.totalDays} days)` },
              ],
            },
            {
              title: "5 Mandatory Statutory Conditions",
              fields: EX_BD_GO_CONDITIONS.map((c, i) => ({ label: `Condition ${i + 1}`, value: c })),
            },
          ]}
        />
      )}

      {/* Manual Attendance Entry Modal */}
      <ViewModal
        open={manualAttOpen}
        onOpenChange={setManualAttOpen}
        title="Manual Attendance Entry & Correction"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setManualAttOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveManualAtt} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Attendance</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Employee" value={attEmpId} onChange={(e) => setAttEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))} />
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="Date" type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} />
            <FormInput label="Check-In" type="time" value={attIn} onChange={(e) => setAttIn(e.target.value)} />
            <FormInput label="Check-Out" type="time" value={attOut} onChange={(e) => setAttOut(e.target.value)} />
          </div>
          <FormSelect label="Status" value={attStatus} onChange={(e) => setAttStatus(e.target.value as AttendanceRecord["status"])} options={[{ value: "PRESENT", label: "Present" }, { value: "LATE", label: "Late" }, { value: "ON_LEAVE", label: "On Leave" }, { value: "ABSENT", label: "Absent" }, { value: "OFFICIAL_TOUR", label: "Official Tour" }]} />
          <FormInput label="Note / Justification" value={attNote} onChange={(e) => setAttNote(e.target.value)} />
        </div>
      </ViewModal>

      {/* Add Holiday Modal */}
      <ViewModal
        open={holidayOpen}
        onOpenChange={setHolidayOpen}
        title="Add Government Holiday"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setHolidayOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveHoliday} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Add Holiday</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormInput label="Date" type="date" value={holDate} onChange={(e) => setHolDate(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Holiday Name (EN) *" value={holEn} onChange={(e) => setHolEn(e.target.value)} />
            <FormInput label="Holiday Name (BN)" value={holBn} onChange={(e) => setHolBn(e.target.value)} />
          </div>
          <FormSelect label="Type" value={holType} onChange={(e) => setHolType(e.target.value as HrmisHoliday["type"])} options={[{ value: "PUBLIC", label: "Public Holiday" }, { value: "EXECUTIVE", label: "Executive Order" }, { value: "WEEKEND_OVERRIDE", label: "Weekend Override" }]} />
        </div>
      </ViewModal>

      {/* Employee Monthly Job Card Modal */}
      {jobCardEmp && (
        <ViewModal
          open={Boolean(jobCardEmp)}
          onOpenChange={(o) => !o && setJobCardEmp(null)}
          title={`Monthly Job Card — ${jobCardEmp.fullNameEn} (${jobCardEmp.employeeCode})`}
          subtitle="30-day attendance matrix • Present (P), Late (L), Leave (LV), Weekend (W)"
          size="xl"
          fixedHeight
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" onClick={() => window.print()} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer"><Printer className="size-3.5" /> Print Job Card</button>
              <button type="button" onClick={() => setJobCardEmp(null)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Close</button>
            </div>
          }
        >
          <div className="space-y-3 h-full overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5"><span className="text-emerald-700 font-bold">Present:</span> <strong className="font-mono">{jobCardDays.filter((d) => d.code === "P").length}d</strong></div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5"><span className="text-amber-800 font-bold">Late:</span> <strong className="font-mono">{jobCardDays.filter((d) => d.code === "L").length}d</strong></div>
              <div className="rounded-lg border border-sky-200 bg-sky-50 p-2.5"><span className="text-sky-700 font-bold">Leave:</span> <strong className="font-mono">{jobCardDays.filter((d) => d.code === "LV").length}d</strong></div>
              <div className="rounded-lg border border-slate-200 bg-slate-100 p-2.5"><span className="text-slate-600 font-bold">Weekend:</span> <strong className="font-mono">{jobCardDays.filter((d) => d.code === "W").length}d</strong></div>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {jobCardDays.map((d) => (
                <div key={d.day} className={`rounded-lg border p-2 text-center text-[11px] ${d.cls}`}>
                  <p className="font-mono font-extrabold">Day {d.day} • {d.code}</p>
                  <p className="font-mono text-[9.5px] opacity-80">{d.inTime}–{d.outTime}</p>
                </div>
              ))}
            </div>
          </div>
        </ViewModal>
      )}

      {printNoc && (
        <GovRecordViewModal
          open={Boolean(printNoc)}
          onClose={() => setPrintNoc(null)}
          title={`Passport NOC — ${printNoc.memoNo}`}
          formTitle="NO OBJECTION CERTIFICATE FOR PASSPORT (অনাপত্তি সনদ — MoHA FORMAT)"
          refNo={printNoc.memoNo}
          date={printNoc.createdAt}
          wingName="Ministry of Public Infrastructure & Estates • Authorized Seal Block"
          sections={[
            {
              title: "Applicant Particulars",
              fields: [
                { label: "Officer Name", value: printNoc.employeeName },
                { label: "Employee ID", value: printNoc.employeeCode, mono: true },
                { label: "Father's Name", value: printNoc.fatherName },
                { label: "Mother's Name", value: printNoc.motherName },
                { label: "Purpose / Passport Type", value: `${printNoc.nocPurpose} / ${printNoc.passportType}` },
                { label: "Valid Until (6 months)", value: printNoc.validUntil, mono: true },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
