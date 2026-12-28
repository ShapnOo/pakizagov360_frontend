import { useState } from "react";
import { Download, FileText, Plus, Printer, Save } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { MaskedPiiField } from "@/components/shared/forms/MaskedPiiField";
import { useAppStore } from "@/stores/useAppStore";
import { EmployeeStatusBadge, LpcLockBadge } from "./EmployeeStatusBadge";
import { useHrmisDb } from "../hooks/useHrmisDb";
import {
  addServiceBookEntry,
  logHrmisPiiReveal,
  updateEmployeePsr,
} from "../services/hrmisService";
import { computeGpfSlabProfit } from "../services/payrollEngine";
import type { EmployeeRecord, ServiceBookEntry } from "../types";

type TabId = "overview" | "service-book" | "leave" | "acr" | "payroll" | "gpf" | "disciplinary" | "audit";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "service-book", label: "Service Book" },
  { id: "leave", label: "Leave & Att." },
  { id: "acr", label: "ACR & Assets" },
  { id: "payroll", label: "Payroll & PSR" },
  { id: "gpf", label: "GPF & Pension" },
  { id: "disciplinary", label: "Disciplinary" },
  { id: "audit", label: "Docs & Audit" },
];

const SERVICE_BOOK_TYPES: Array<{ value: ServiceBookEntry["entryType"]; label: string }> = [
  { value: "APPOINTMENT", label: "Appointment" },
  { value: "CONFIRMATION", label: "Confirmation" },
  { value: "POSTING", label: "Posting / Transfer" },
  { value: "PROMOTION", label: "Promotion" },
  { value: "INCREMENT", label: "Annual Increment" },
  { value: "LEAVE", label: "Leave Record" },
  { value: "AWARD", label: "Award / Commendation" },
  { value: "PENALTY", label: "Penalty / Disciplinary" },
  { value: "PRL", label: "PRL / Retirement" },
];

export function EmployeeProfile360Modal({
  employee,
  open,
  onClose,
}: {
  employee: EmployeeRecord | null;
  open: boolean;
  onClose: () => void;
}) {
  const db = useHrmisDb();
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const [tab, setTab] = useState<TabId>("overview");
  const [printOpen, setPrintOpen] = useState(false);
  const [gemsPrintOpen, setGemsPrintOpen] = useState(false);

  // Form #3: Digital Service Book Entry
  const [sbType, setSbType] = useState<ServiceBookEntry["entryType"]>("INCREMENT");
  const [sbDate, setSbDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sbMemo, setSbMemo] = useState("");
  const [sbDesc, setSbDesc] = useState("");

  // PSR Tax Return (Income Tax Act 2023 Sec 264)
  const [psrFy, setPsrFy] = useState("2025-26");
  const [psrAck, setPsrAck] = useState("");

  if (!employee) return null;
  const live = db.employees.find((e) => e.id === employee.id) ?? employee;
  const canSeeSensitive = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN" || activeRole === "LEGAL" || activeRole === "SO";
  const gpfProj = computeGpfSlabProfit(live.gpfBalance, db.institution.gpfProfitSlabs);

  const handleAddServiceBook = async () => {
    if (!sbMemo.trim() || !sbDesc.trim()) {
      toast.error("Memo No and description are required.");
      return;
    }
    const ok = await confirm({
      title: `Record ${sbType} in Service Book for ${live.employeeCode}?`,
      description: `${sbMemo.trim()} — ${sbDesc.trim()}`,
      confirmLabel: "Yes, Save Entry",
    });
    if (!ok) return;
    const res = addServiceBookEntry(
      {
        employeeId: live.id,
        entryDate: sbDate,
        entryType: sbType,
        memoNo: sbMemo,
        descriptionEn: sbDesc,
        verifiedBy: "Tahmid Afsar Shapno",
      },
      live.employeeCode,
    );
    if (res.ok) {
      toast.success("Service Book entry recorded.");
      setSbMemo("");
      setSbDesc("");
    } else {
      toast.error(res.error ?? "Failed to record Service Book entry.");
    }
  };

  const handleUpdatePsr = async () => {
    const ack = psrAck.trim() || live.psrAckNo || "";
    const ok = await confirm({
      title: `Mark PSR Tax Return as Submitted for ${live.employeeCode}?`,
      description: `FY ${psrFy} • Ack No: ${ack || "N/A"} (Income Tax Act 2023 Sec 264)`,
      confirmLabel: "Yes, Update PSR",
    });
    if (!ok) return;
    const res = updateEmployeePsr(live.id, true, psrFy, ack);
    if (res.ok) {
      toast.success("PSR submission status updated.");
      setPsrAck("");
    } else {
      toast.error(res.error ?? "Failed to update PSR status.");
    }
  };

  const handleExportGems = () => {
    const payload = {
      schema: "gems.gov.bd/pds/v2",
      gemsId: live.gemsId,
      employeeCode: live.employeeCode,
      nameEn: live.fullNameEn,
      nameBn: live.fullNameBn,
      grade: live.grade,
      cadreType: live.cadreType,
      batch: live.batchLabel,
      officeId: live.currentOfficeId,
      joiningDate: live.joiningDate,
      retirementDate: live.retirementDate,
      ftcCompleted: live.ftcCompleted,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${live.gemsId ?? live.employeeCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("GEMS PDS JSON exported.");
  };

  return (
    <>
      <ViewModal
        open={open}
        onOpenChange={(o) => !o && onClose()}
        title={`${language === "bn" ? live.fullNameBn : live.fullNameEn} — ${live.employeeCode}`}
        subtitle={`${live.designationEn} • ${live.currentOfficeId} • GEMS: ${live.gemsId ?? "—"}`}
        size="xl"
        fixedHeight
        badge={<GradeBadge grade={live.grade} cadreType={live.cadreType} showClass compact />}
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <EmployeeStatusBadge status={live.status} />
              <LpcLockBadge status={live.lpcStatus} />
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleExportGems} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold cursor-pointer">
                <Download className="size-3.5" /> GEMS JSON
              </button>
              <button type="button" onClick={() => setGemsPrintOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold cursor-pointer">
                <FileText className="size-3.5" /> GEMS A4
              </button>
              <button type="button" onClick={() => setPrintOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-bold text-white cursor-pointer">
                <Printer className="size-3.5" /> Service Book A4
              </button>
              <button type="button" onClick={onClose} className="h-9 rounded-lg border border-border px-3.5 text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        }
      >
        <div className="flex h-full flex-col gap-3">
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8 rounded-lg px-2.5 text-[11px] font-bold cursor-pointer ${
                  tab === t.id ? "bg-primary text-primary-foreground" : "bg-muted/60 text-muted-foreground hover:bg-muted"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto pr-1 space-y-3 text-xs">
            {tab === "overview" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-1.5">
                    <div className="flex items-center gap-3 pb-2 border-b border-border/60">
                      {live.photoUrl ? (
                        <img src={live.photoUrl} alt={live.fullNameEn} className="size-14 rounded-xl object-cover border border-border" />
                      ) : (
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-base font-extrabold text-primary">
                          {live.fullNameEn.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-extrabold">{live.fullNameEn}</p>
                        <p className="text-[11px] text-muted-foreground">{live.fullNameBn}</p>
                        <p className="font-mono text-[10px] text-primary">{live.gemsId ?? live.employeeCode}</p>
                      </div>
                    </div>
                    <h4 className="text-[10.5px] font-extrabold uppercase text-muted-foreground pt-1">Identity & Personal</h4>
                    <div><span className="text-muted-foreground">NID: </span><MaskedPiiField value={live.nid} maskText="[MASKED NID]" canReveal={canSeeSensitive} onReveal={() => logHrmisPiiReveal(live.id, live.employeeCode, "nid")} /></div>
                    <div><span className="text-muted-foreground">Mobile: </span><MaskedPiiField value={live.mobile} maskText="[MASKED MOBILE]" canReveal={canSeeSensitive} onReveal={() => logHrmisPiiReveal(live.id, live.employeeCode, "mobile")} /></div>
                    <div><span className="text-muted-foreground">Bank A/C: </span><MaskedPiiField value={live.bankAccount.accountNo} maskText="[MASKED BANK A/C]" canReveal={canSeeSensitive} onReveal={() => logHrmisPiiReveal(live.id, live.employeeCode, "bankAccount")} /></div>
                    <p><span className="text-muted-foreground">Blood / Gender / Religion:</span> <strong>{live.bloodGroup ?? "—"}</strong> • {live.gender} • {live.religion}</p>
                    <p><span className="text-muted-foreground">TIN / Birth Reg:</span> <span className="font-mono">{live.tin ?? "—"} / {live.birthRegNo ?? "—"}</span></p>
                    <p><span className="text-muted-foreground">Passport:</span> <span className="font-mono">{live.passportNo ?? "—"}</span> {live.passportExpiry ? `(Exp: ${live.passportExpiry})` : ""}</p>
                    <p><span className="text-muted-foreground">Quota:</span> <strong>{live.recruitmentQuota ?? "MERIT"}</strong></p>
                    <p><span className="text-muted-foreground">DOB → Retire:</span> <strong>{live.dob}</strong> → <strong className="text-primary">{live.retirementDate}</strong> {live.isFreedomFighter ? "(FF 60)" : ""}</p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-1.5">
                    <h4 className="text-[10.5px] font-extrabold uppercase text-muted-foreground">Parents, Spouse & Address</h4>
                    <p><span className="text-muted-foreground">Father:</span> <strong>{live.fatherNameEn ?? "—"}</strong> {live.fatherNameBn ? `(${live.fatherNameBn})` : ""}</p>
                    <p><span className="text-muted-foreground">Mother:</span> <strong>{live.motherNameEn ?? "—"}</strong> {live.motherNameBn ? `(${live.motherNameBn})` : ""}</p>
                    <p><span className="text-muted-foreground">Marital / Spouse:</span> <strong>{live.maritalStatus ?? "—"}</strong> {live.spouseNameEn ? `• ${live.spouseNameEn}` : ""}</p>
                    {live.spouseOccupation && <p><span className="text-muted-foreground">Spouse Occupation:</span> {live.spouseOccupation}</p>}
                    <p><span className="text-muted-foreground">Home District:</span> <strong>{live.homeDistrict ?? "—"}</strong> {live.homeUpazila ? `(${live.homeUpazila})` : ""}</p>
                    <p><span className="text-muted-foreground">Present:</span> {live.presentAddress} {live.presentDistrict ? `• ${live.presentDistrict}` : ""}</p>
                    <p><span className="text-muted-foreground">Permanent:</span> {live.permanentAddress} {live.permanentDistrict ? `• ${live.permanentDistrict}` : ""}</p>
                    <p><span className="text-muted-foreground">Emergency Contact:</span> <strong>{live.emergencyContactName ?? "—"}</strong> {live.emergencyContactPhone ? `(${live.emergencyContactPhone})` : ""}</p>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2">
                    <h4 className="text-[10.5px] font-extrabold uppercase text-muted-foreground">Nominees (Must Sum 100%)</h4>
                    {live.nominees.map((n) => (
                      <div key={n.id} className="flex justify-between rounded-lg bg-card px-3 py-1.5 border border-border/60">
                        <span className="font-bold">{n.name} ({n.relation})</span>
                        <span className="font-mono font-extrabold text-emerald-700">{n.sharePct}%</span>
                      </div>
                    ))}
                    <p className="text-[10.5px] font-bold text-emerald-700">Total Share: {live.nominees.reduce((s, n) => s + n.sharePct, 0)}% ✓</p>
                    {live.childrenDetails && live.childrenDetails.length > 0 && (
                      <div className="pt-2 border-t border-border/60 space-y-1">
                        <h4 className="text-[10.5px] font-extrabold uppercase text-muted-foreground">Children ({live.childrenDetails.length})</h4>
                        {live.childrenDetails.map((c) => (
                          <p key={c.id} className="text-[11px]">{c.name} • {c.dob} ({c.gender}){c.isDisabled ? " • Disabled" : ""}</p>
                        ))}
                      </div>
                    )}
                    <p className="pt-1 border-t border-border/60"><span className="text-muted-foreground">FTC / Dept Exam:</span> <strong>{live.ftcCompleted ? `FTC ✓ (${live.ftcBatch ?? "Done"})` : "Pending"}</strong> • {live.deptExamPassed ? "Exam ✓" : "Pending"}</p>
                  </div>
                </div>

                {live.education.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
                    <h4 className="text-[10.5px] font-extrabold uppercase text-muted-foreground">Academic Qualifications</h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {live.education.map((ed) => (
                        <div key={ed.id} className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                          <p className="font-bold">{ed.examTitle} ({ed.passingYear})</p>
                          <p className="text-muted-foreground">{ed.institution} • {ed.subject}</p>
                          <p className="font-mono text-[11px] font-bold text-primary">Result: {ed.resultGpa}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === "service-book" && (
              <div className="space-y-3">
                <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2.5">
                  <h4 className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-muted-foreground">
                    <Plus className="size-3.5 text-primary" /> Record Service Book Entry (Form #3)
                  </h4>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <FormSelect
                      label="Event Type"
                      value={sbType}
                      onChange={(e) => setSbType(e.target.value as ServiceBookEntry["entryType"])}
                      options={SERVICE_BOOK_TYPES}
                    />
                    <FormInput label="Entry Date" type="date" value={sbDate} onChange={(e) => setSbDate(e.target.value)} />
                    <FormInput label="Memo / GO No *" value={sbMemo} onChange={(e) => setSbMemo(e.target.value)} placeholder="EST-2026-445" />
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <FormInput label="Description *" value={sbDesc} onChange={(e) => setSbDesc(e.target.value)} placeholder="e.g., Annual increment granted under NPS 2015" />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddServiceBook}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground cursor-pointer"
                    >
                      <Save className="size-3.5" /> Add Entry
                    </button>
                  </div>
                </div>

                {db.serviceBook.filter((s) => s.employeeId === live.id).map((s) => (
                  <div key={s.id} className="rounded-xl border border-border bg-card p-3">
                    <div className="flex justify-between">
                      <span className="font-bold text-primary">{s.entryType} • {s.memoNo}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">{s.entryDate}</span>
                    </div>
                    <p className="mt-1">{s.descriptionEn}</p>
                    <p className="mt-1 text-[10.5px] text-muted-foreground">Verified by: {s.verifiedBy}</p>
                  </div>
                ))}
                {db.serviceBook.filter((s) => s.employeeId === live.id).length === 0 && (
                  <p className="text-muted-foreground">Initial joining recorded on {live.joiningDate}.</p>
                )}
              </div>
            )}

            {tab === "leave" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-[10.5px] font-bold uppercase text-emerald-800">Full Avg Pay EL (1/11)</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-950">{live.earnedLeaveFullDays}d</p>
                </div>
                <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
                  <p className="text-[10.5px] font-bold uppercase text-sky-800">Half Avg Pay EL (1/12)</p>
                  <p className="mt-1 text-2xl font-extrabold text-sky-950">{live.earnedLeaveHalfDays}d</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-[10.5px] font-bold uppercase text-amber-800">Casual Leave Used</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-950">{live.casualLeaveUsedThisYear} / 20d</p>
                </div>
              </div>
            )}

            {tab === "acr" && (
              <div className="space-y-2">
                {db.acrRecords.filter((a) => a.employeeId === live.id).map((a) => (
                  <div key={a.id} className="rounded-xl border border-border bg-card p-3 flex justify-between">
                    <div><p className="font-bold">ACR {a.assessmentYear} — {a.overallGrade} ({a.scoreNumeric}/100)</p><p className="text-muted-foreground">RO: {a.reportingOfficerName} • CS: {a.countersigningOfficerName}</p></div>
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 h-fit">{a.status}</span>
                  </div>
                ))}
                {db.assetDeclarations.filter((ad) => ad.employeeId === live.id).map((ad) => (
                  <div key={ad.id} className="rounded-xl border border-amber-200 bg-amber-50/40 p-3">
                    <p className="font-bold">Asset Declaration FY {ad.fiscalYear} — {ad.status}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === "payroll" && (
              <div className="space-y-3">
                <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                  <p><span className="text-muted-foreground">Basic Pay:</span> <strong className="font-mono">৳{live.basicPay.toLocaleString("en-IN")}</strong> (Grade {live.grade}, Step {live.step})</p>
                  <p><span className="text-muted-foreground">House Rent Tier:</span> <strong>{live.houseRentTier}</strong></p>
                  <p><span className="text-muted-foreground">Bank:</span> {live.bankAccount.bankName} — {live.bankAccount.branchName} (Routing: {live.bankAccount.routingNo})</p>
                  <p><span className="text-muted-foreground">PSR Tax Return (Sec 264):</span> <strong className={live.psrSubmitted ? "text-emerald-700" : "text-rose-700"}>{live.psrSubmitted ? `Submitted (${live.psrAckNo ?? "ACK"} • FY ${live.psrFiscalYear ?? "2025-26"})` : "Pending"}</strong></p>
                </div>
                {!live.psrSubmitted && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-2">
                    <p className="text-[11px] font-extrabold uppercase text-amber-900">Record PSR Submission (Income Tax Act 2023 Sec 264)</p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                      <FormInput label="Fiscal Year" value={psrFy} onChange={(e) => setPsrFy(e.target.value)} />
                      <FormInput label="Acknowledgement No" value={psrAck} onChange={(e) => setPsrAck(e.target.value)} placeholder="PSR-2026-9981" />
                      <button
                        type="button"
                        onClick={handleUpdatePsr}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Save className="size-3.5" /> Mark Submitted
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === "gpf" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 space-y-1">
                  <p className="text-[10.5px] font-bold uppercase text-indigo-800">GPF Account & Balance</p>
                  <p className="font-mono text-2xl font-extrabold text-indigo-950">৳{live.gpfBalance.toLocaleString("en-IN")}</p>
                  <p className="text-[11px] text-indigo-900">{live.gpfAccountNo} • Sub: {live.gpfSubscriptionPct}%</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-1">
                  <p className="text-[10.5px] font-bold uppercase text-emerald-800">Projected Annual Slab Profit</p>
                  <p className="font-mono text-2xl font-extrabold text-emerald-950">৳{gpfProj.totalProfitBdt.toLocaleString("en-IN")}</p>
                  <p className="text-[11px] text-emerald-900">Effective rate: {gpfProj.effectiveRatePct}% (13/12/11%)</p>
                </div>
              </div>
            )}

            {tab === "disciplinary" && (
              <div className="space-y-2">
                {!canSeeSensitive ? (
                  <p className="text-muted-foreground italic">Disciplinary history is restricted to HR, Legal, and Approving roles.</p>
                ) : db.proceedings.filter((p) => p.employeeId === live.id).length === 0 ? (
                  <p className="text-emerald-700 font-bold">Clean record — no active or past proceedings.</p>
                ) : (
                  db.proceedings.filter((p) => p.employeeId === live.id).map((p) => (
                    <div key={p.id} className="rounded-xl border border-rose-200 bg-rose-50/40 p-3">
                      <p className="font-bold text-rose-900">{p.caseNo} — {p.allegationGround} ({p.status})</p>
                      <p className="text-rose-800">{p.isSuspended ? `Suspended • Subsistence: ৳${p.subsistenceAllowanceMonthlyBdt}/mo` : p.specificPenalty ?? "In Progress"}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "audit" && (
              <div className="space-y-2">
                {db.auditLogs.filter((a) => a.entityRef === live.employeeCode).map((a) => (
                  <div key={a.id} className="rounded-xl border border-border bg-card p-3">
                    <p className="font-bold">{a.action} — <span className="font-mono text-[10px] text-muted-foreground">{a.timestamp.slice(0, 16).replace("T", " ")}</span></p>
                    <p className="text-muted-foreground">{a.details}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </ViewModal>

      {printOpen && (
        <GovRecordViewModal
          open={printOpen}
          onClose={() => setPrintOpen(false)}
          title={`Digital Service Book — ${live.employeeCode}`}
          formTitle="DIGITAL SERVICE BOOK EXTRACT (FORM B)"
          refNo={live.employeeCode}
          date={new Date().toISOString().slice(0, 10)}
          wingName="Establishment & Record Wing • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Officer Summary",
              fields: [
                { label: "Name (EN)", value: live.fullNameEn },
                { label: "Name (BN)", value: live.fullNameBn },
                { label: "Employee ID / GEMS", value: `${live.employeeCode} / ${live.gemsId ?? "—"}`, mono: true },
                { label: "Grade & Cadre", value: `Grade ${live.grade} (${live.cadreType})` },
                { label: "Joining Date", value: live.joiningDate, mono: true },
                { label: "Retirement Date", value: live.retirementDate, mono: true },
                { label: "FTC / Dept Exam", value: `${live.ftcCompleted ? "FTC Completed" : "FTC Pending"} • ${live.deptExamPassed ? "Exam Passed" : "Exam Pending"}` },
                { label: "Nominees", value: live.nominees.map((n) => `${n.name} (${n.sharePct}%)`).join(", ") || "—" },
              ],
            },
            {
              title: "Chronological Service Book Ledger",
              fields: db.serviceBook
                .filter((s) => s.employeeId === live.id)
                .map((s) => ({
                  label: `${s.entryDate} • ${s.entryType}`,
                  value: `${s.memoNo} — ${s.descriptionEn}`,
                })),
            },
          ]}
        />
      )}

      {gemsPrintOpen && (
        <GovRecordViewModal
          open={gemsPrintOpen}
          onClose={() => setGemsPrintOpen(false)}
          title={`GEMS PDS Profile — ${live.gemsId ?? live.employeeCode}`}
          formTitle="GEMS PDS PROFILE SHEET (gems.gov.bd COMPATIBLE)"
          refNo={live.gemsId ?? live.employeeCode}
          date={new Date().toISOString().slice(0, 10)}
          wingName="Personal Data Sheet (PDS) • Ministry of Public Infrastructure & Estates"
          sections={[
              {
                title: "Core Identification & Family",
                fields: [
                  { label: "GEMS ID", value: live.gemsId ?? "—", mono: true },
                  { label: "Employee Code", value: live.employeeCode, mono: true },
                  { label: "Full Name (EN / BN)", value: `${live.fullNameEn} / ${live.fullNameBn}` },
                  { label: "Father / Mother", value: `${live.fatherNameEn ?? "—"} / ${live.motherNameEn ?? "—"}` },
                  { label: "Blood Group / Quota", value: `${live.bloodGroup ?? "—"} / ${live.recruitmentQuota ?? "MERIT"}` },
                  { label: "Home District / Upazila", value: `${live.homeDistrict ?? "—"} ${live.homeUpazila ? `(${live.homeUpazila})` : ""}` },
                  { label: "Designation", value: `${live.designationEn} (${live.designationBn})` },
                  { label: "Grade / Cadre / Batch", value: `Grade ${live.grade} • ${live.cadreType} ${live.batchLabel ? `• ${live.batchLabel}` : ""}` },
                  { label: "Current Office", value: live.currentOfficeId, mono: true },
                  { label: "Joining / Retirement", value: `${live.joiningDate} → ${live.retirementDate}`, mono: true },
                  { label: "Emergency Contact", value: `${live.emergencyContactName ?? "—"} ${live.emergencyContactPhone ? `(${live.emergencyContactPhone})` : ""}` },
                  { label: "PSR Status (Sec 264)", value: live.psrSubmitted ? `Submitted (${live.psrAckNo ?? "ACK"})` : "Pending" },
                ],
              },
          ]}
        />
      )}
    </>
  );
}
