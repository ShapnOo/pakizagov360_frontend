import { useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  ClipboardCheck,
  FileText,
  Home,
  PiggyBank,
  Printer,
  Send,
  ShieldCheck,
  User,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { MaskedPiiField } from "@/components/shared/forms/MaskedPiiField";
import { PaySlipPrintModal } from "../components/HrmisOfficialPrintModals";
import { useHrmisDb } from "../hooks/useHrmisDb";
import {
  createPassportNoc,
  logHrmisPiiReveal,
  saveAssetDeclaration,
  submitGpfAdvance,
  submitLeaveApplication,
} from "../services/hrmisService";
import { computeGpfSlabProfit } from "../services/payrollEngine";
import type { LeaveType, PayBillLine } from "../types";

export type EssRoute =
  | "dashboard"
  | "profile"
  | "attendance"
  | "leave"
  | "pay-slips"
  | "gpf"
  | "acr"
  | "requests";

const ESS_NAV: Array<{ id: EssRoute; label: string; icon: typeof Home }> = [
  { id: "dashboard", label: "Home", icon: Home },
  { id: "profile", label: "My Profile", icon: User },
  { id: "attendance", label: "Attendance", icon: CalendarClock },
  { id: "leave", label: "Leave & NOC", icon: Send },
  { id: "pay-slips", label: "Pay Slips", icon: Wallet },
  { id: "gpf", label: "GPF", icon: PiggyBank },
  { id: "acr", label: "Assets & ACR", icon: ClipboardCheck },
  { id: "requests", label: "My Requests", icon: FileText },
];

export function HrmisEssPortalPage({
  initialTab = "dashboard",
  onExitToErp,
}: {
  initialTab?: EssRoute;
  onExitToErp?: () => void;
}) {
  const db = useHrmisDb();
  const confirm = useConfirm();
  const [tab, setTab] = useState<EssRoute>(initialTab);
  const [slipOpen, setSlipOpen] = useState<{ line: PayBillLine; period: string } | null>(null);

  // Active self-service employee (defaults to first employee)
  const me = db.employees[0];
  const myProfit = computeGpfSlabProfit(me?.gpfBalance ?? 0, db.institution.gpfProfitSlabs);

  // Quick Leave
  const [lvType, setLvType] = useState<LeaveType>("CASUAL");
  const [lvFrom, setLvFrom] = useState("2027-01-12");
  const [lvTo, setLvTo] = useState("2027-01-13");
  const [lvReason, setLvReason] = useState("");

  // Quick Passport NOC
  const [nocFather, setNocFather] = useState("");
  const [nocMother, setNocMother] = useState("");

  // Quick GPF Request
  const [gpfAmt, setGpfAmt] = useState("150000");

  // Quick Asset Decl
  const [adImmov, setAdImmov] = useState("3500000");
  const [adMov, setAdMov] = useState("900000");
  const [adLiab, setAdLiab] = useState("200000");

  if (!me) return null;

  const myLeaves = db.leaveApps.filter((l) => l.employeeId === me.id);
  const myNocs = db.passportNocs.filter((n) => n.employeeId === me.id);
  const myGpfReqs = db.gpfAdvances.filter((g) => g.employeeId === me.id);
  const myAttendance = db.attendance.filter((a) => a.employeeId === me.id);
  const mySlips = db.payBills.flatMap((b) =>
    b.lines
      .filter((l) => l.employeeId === me.id)
      .map((l) => ({ line: l, period: `${String(b.billMonth).padStart(2, "0")}/${b.billYear}` })),
  );

  const handleLeaveSubmit = async () => {
    const ok = await confirm({
      title: `Submit ${lvType} leave request?`,
      description: `${lvFrom} → ${lvTo}`,
      confirmLabel: "Yes, Submit",
    });
    if (!ok) return;
    const res = submitLeaveApplication({
      employeeId: me.id,
      leaveType: lvType,
      fromDate: lvFrom,
      toDate: lvTo,
      isExBangladesh: false,
      goConditionsAccepted: true,
      convertHalfToFullMedical: false,
      reason: lvReason.trim() || "Personal",
      initiatedBy: me.fullNameEn,
    });
    if (res.ok) {
      toast.success("Leave request submitted.");
      setLvReason("");
    } else toast.error(res.error ?? "Leave validation failed.");
  };

  const handleNocSubmit = async () => {
    if (!nocFather.trim() || !nocMother.trim()) {
      toast.error("Father's and Mother's names are required.");
      return;
    }
    const ok = await confirm({ title: "Submit Passport NOC request (Form #23)?", confirmLabel: "Yes, Request NOC" });
    if (!ok) return;
    const res = createPassportNoc({
      employeeId: me.id,
      employeeCode: me.employeeCode,
      employeeName: me.fullNameEn,
      fatherName: nocFather.trim(),
      motherName: nocMother.trim(),
      nocPurpose: "PERSONAL",
      passportType: "ORDINARY",
    });
    if (res.ok) {
      toast.success(`Passport NOC ${res.data?.memoNo} issued.`);
      setNocFather("");
      setNocMother("");
    }
  };

  const handleGpfSubmit = async () => {
    const ok = await confirm({
      title: `Request GPF Advance of ৳${Number(gpfAmt || 0).toLocaleString("en-IN")}?`,
      confirmLabel: "Yes, Submit",
    });
    if (!ok) return;
    const res = submitGpfAdvance({
      employeeId: me.id,
      withdrawalType: "REFUNDABLE",
      purpose: "MEDICAL",
      requestedAmountBdt: Number(gpfAmt) || 100000,
      installments: 24,
    });
    if (res.ok) toast.success("GPF advance request submitted.");
    else toast.error(res.error ?? "GPF rule check failed.");
  };

  const handleAssetSubmit = async () => {
    const ok = await confirm({ title: "Submit FY 2025-26 Asset Declaration?", confirmLabel: "Yes, Submit" });
    if (!ok) return;
    saveAssetDeclaration({
      employeeId: me.id,
      employeeCode: me.employeeCode,
      employeeName: me.fullNameEn,
      fiscalYear: "2025-26",
      immovableValueBdt: Number(adImmov) || 0,
      movableValueBdt: Number(adMov) || 0,
      liabilitiesBdt: Number(adLiab) || 0,
      submittedAt: new Date().toISOString().slice(0, 10),
      status: "SUBMITTED",
    });
    toast.success("Asset declaration submitted.");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Standalone ESS Topbar (Zero ERP Sidebar Leaks) */}
      <header className="sticky top-0 z-30 border-b border-emerald-900/15 bg-gradient-to-r from-[#043b2a] via-[#06523a] to-[#0a3642] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200/90">
              গণপ্রজাতন্ত্রী বাংলাদেশ সরকার • Employee Self-Service Portal
            </p>
            <h1 className="text-sm font-extrabold">
              {me.fullNameEn} <span className="font-mono text-xs font-normal text-emerald-100">({me.employeeCode})</span>
            </h1>
          </div>
          {onExitToErp && (
            <button
              type="button"
              onClick={onExitToErp}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              <ArrowLeft className="size-3.5" /> Back to ERP
            </button>
          )}
        </div>
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {ESS_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  tab === item.id ? "bg-white text-emerald-950" : "text-emerald-100 hover:bg-white/10"
                }`}
              >
                <Icon className="size-3.5" /> {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        {tab === "dashboard" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-emerald-200 bg-white p-4">
                <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Earned Leave (Full)</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700">{me.earnedLeaveFullDays}d</p>
              </div>
              <div className="rounded-xl border border-sky-200 bg-white p-4">
                <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Casual Leave Used</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-sky-700">{me.casualLeaveUsedThisYear} / 20d</p>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-white p-4">
                <p className="text-[10.5px] font-bold uppercase text-muted-foreground">GPF Balance</p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-indigo-700">৳{me.gpfBalance.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-[10.5px] font-bold uppercase text-muted-foreground">Basic Pay (Grade {me.grade})</p>
                <p className="mt-1 font-mono text-2xl font-extrabold">৳{me.basicPay.toLocaleString("en-IN")}</p>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold">{me.designationEn} • {me.currentOfficeId}</p>
                <p className="text-xs text-muted-foreground">Retirement Date: <strong className="font-mono">{me.retirementDate}</strong> • GEMS: <strong className="font-mono">{me.gemsId ?? "—"}</strong></p>
              </div>
              <GradeBadge grade={me.grade} cadreType={me.cadreType} showClass />
            </div>
          </div>
        )}

        {tab === "profile" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
            <h2 className="text-sm font-extrabold">Personal Data Sheet (Protected View)</h2>
            <p><strong>Name:</strong> {me.fullNameEn} ({me.fullNameBn})</p>
            <div><strong>NID: </strong><MaskedPiiField value={me.nid} maskText="[MASKED NID]" canReveal onReveal={() => logHrmisPiiReveal(me.id, me.employeeCode, "nid")} /></div>
            <div><strong>Mobile: </strong><MaskedPiiField value={me.mobile} maskText="[MASKED MOBILE]" canReveal onReveal={() => logHrmisPiiReveal(me.id, me.employeeCode, "mobile")} /></div>
            <div><strong>Bank A/C: </strong><MaskedPiiField value={me.bankAccount.accountNo} maskText="[MASKED BANK A/C]" canReveal onReveal={() => logHrmisPiiReveal(me.id, me.employeeCode, "bankAccount")} /></div>
            <p><strong>PSR Status (Sec 264):</strong> {me.psrSubmitted ? `Submitted (${me.psrAckNo})` : "Pending"}</p>
          </div>
        )}

        {tab === "attendance" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-xs">
            <h2 className="text-sm font-extrabold">My Attendance Log</h2>
            {myAttendance.length === 0 ? (
              <p className="text-muted-foreground">No attendance anomalies recorded.</p>
            ) : (
              myAttendance.map((a) => (
                <div key={a.id} className="flex justify-between rounded-lg border border-slate-100 p-2.5">
                  <span className="font-mono font-bold">{a.date}</span>
                  <span className="font-mono">{a.checkIn ?? "—"} / {a.checkOut ?? "—"}</span>
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{a.status}</span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "leave" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-extrabold">Apply for Leave (Form #11)</h2>
              <FormSelect
                label="Leave Type"
                value={lvType}
                onChange={(e) => setLvType(e.target.value as LeaveType)}
                options={[
                  { value: "CASUAL", label: "Casual Leave (CL)" },
                  { value: "EARNED_FULL", label: "Earned Leave (Full)" },
                  { value: "RECREATION", label: "Rest & Recreation (15d / 3yr)" },
                  { value: "MEDICAL", label: "Medical Leave" },
                ]}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormInput label="From" type="date" value={lvFrom} onChange={(e) => setLvFrom(e.target.value)} />
                <FormInput label="To" type="date" value={lvTo} onChange={(e) => setLvTo(e.target.value)} />
              </div>
              <FormInput label="Reason" value={lvReason} onChange={(e) => setLvReason(e.target.value)} />
              <button type="button" onClick={handleLeaveSubmit} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-xs font-bold text-white cursor-pointer">
                <Send className="size-3.5" /> Submit Leave
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-extrabold">Request Passport NOC (Form #23)</h2>
              <FormInput label="Father's Name *" value={nocFather} onChange={(e) => setNocFather(e.target.value)} />
              <FormInput label="Mother's Name *" value={nocMother} onChange={(e) => setNocMother(e.target.value)} />
              <button type="button" onClick={handleNocSubmit} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white cursor-pointer">
                <ShieldCheck className="size-3.5" /> Request NOC
              </button>
            </div>
          </div>
        )}

        {tab === "pay-slips" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-xs">
            <h2 className="text-sm font-extrabold">My Monthly Pay Slips</h2>
            {mySlips.length === 0 ? (
              <p className="text-muted-foreground">No pay slips generated yet.</p>
            ) : (
              mySlips.map((s) => (
                <div key={s.period} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <div>
                    <p className="font-bold">Period {s.period}</p>
                    <p className="font-mono text-emerald-700 font-bold">Net: ৳{s.line.netPayBdt.toLocaleString("en-IN")}</p>
                  </div>
                  <button type="button" onClick={() => setSlipOpen(s)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white cursor-pointer">
                    <Printer className="size-3.5" /> Print Pay Slip
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "gpf" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-indigo-200 bg-white p-5 space-y-2">
              <h2 className="text-sm font-extrabold">GPF Account & Slab Profit</h2>
              <p className="font-mono text-2xl font-extrabold text-indigo-900">৳{me.gpfBalance.toLocaleString("en-IN")}</p>
              <p className="text-xs text-muted-foreground">{me.gpfAccountNo} • Sub: {me.gpfSubscriptionPct}%</p>
              <p className="text-xs font-bold text-emerald-700">Est. Annual Profit: ৳{myProfit.totalProfitBdt.toLocaleString("en-IN")} ({myProfit.effectiveRatePct}%)</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-extrabold">Apply for GPF Advance (Form #19)</h2>
              <FormInput label="Requested Amount (BDT)" type="number" value={gpfAmt} onChange={(e) => setGpfAmt(e.target.value)} />
              <button type="button" onClick={handleGpfSubmit} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-700 px-4 text-xs font-bold text-white cursor-pointer">
                <PiggyBank className="size-3.5" /> Submit Request
              </button>
            </div>
          </div>
        )}

        {tab === "acr" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 max-w-xl">
            <h2 className="text-sm font-extrabold">Annual Asset Declaration (সম্পদ বিবরণী — Form #13)</h2>
            <div className="grid grid-cols-3 gap-3">
              <FormInput label="Immovable (BDT)" type="number" value={adImmov} onChange={(e) => setAdImmov(e.target.value)} />
              <FormInput label="Movable (BDT)" type="number" value={adMov} onChange={(e) => setAdMov(e.target.value)} />
              <FormInput label="Liabilities (BDT)" type="number" value={adLiab} onChange={(e) => setAdLiab(e.target.value)} />
            </div>
            <button type="button" onClick={handleAssetSubmit} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-xs font-bold text-white cursor-pointer">
              <ClipboardCheck className="size-3.5" /> Submit Asset Declaration
            </button>
          </div>
        )}

        {tab === "requests" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-xs">
            <h2 className="text-sm font-extrabold">My Submitted Requests</h2>
            {myLeaves.map((l) => (
              <div key={l.id} className="flex justify-between rounded-lg border border-slate-100 p-2.5">
                <span className="font-bold">Leave: {l.appNo} ({l.leaveType}, {l.totalDays}d)</span>
                <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{l.status}</span>
              </div>
            ))}
            {myNocs.map((n) => (
              <div key={n.id} className="flex justify-between rounded-lg border border-slate-100 p-2.5">
                <span className="font-bold">Passport NOC: {n.memoNo}</span>
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{n.status}</span>
              </div>
            ))}
            {myGpfReqs.map((g) => (
              <div key={g.id} className="flex justify-between rounded-lg border border-slate-100 p-2.5">
                <span className="font-bold">GPF: {g.refNo} (৳{g.requestedAmountBdt.toLocaleString("en-IN")})</span>
                <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{g.status}</span>
              </div>
            ))}
          </div>
        )}
      </main>

      <PaySlipPrintModal
        line={slipOpen?.line ?? null}
        periodLabel={slipOpen?.period ?? ""}
        open={Boolean(slipOpen)}
        onClose={() => setSlipOpen(null)}
      />
    </div>
  );
}
