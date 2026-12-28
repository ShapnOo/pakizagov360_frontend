import { useState } from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  HeartHandshake,
  MapPin,
  Plus,
  Printer,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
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

function KvRow({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/50 py-1.5 last:border-b-0">
      <dt className="shrink-0 text-[11px] font-medium text-muted-foreground">{label}</dt>
      <dd className={`text-right text-[11.5px] font-semibold text-foreground ${mono ? "font-mono" : ""}`}>
        {value || "—"}
      </dd>
    </div>
  );
}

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
  const office = db.offices.find((o) => o.id === live.currentOfficeId);
  const canSeeSensitive = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN" || activeRole === "LEGAL" || activeRole === "SO";
  const gpfProj = computeGpfSlabProfit(live.gpfBalance, db.institution.gpfProfitSlabs);
  const retireYearsLeft = Math.max(0, Number(live.retirementDate.slice(0, 4)) - new Date().getFullYear());
  const serviceYears = Math.max(0, new Date().getFullYear() - Number(live.joiningDate.slice(0, 4)));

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
      fatherName: live.fatherNameEn,
      motherName: live.motherNameEn,
      bloodGroup: live.bloodGroup,
      grade: live.grade,
      cadreType: live.cadreType,
      batch: live.batchLabel,
      homeDistrict: live.homeDistrict,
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
        subtitle={`${live.designationEn} • ${office?.nameEn ?? live.currentOfficeId} • GEMS: ${live.gemsId ?? "—"}`}
        size="2xl"
        fixedHeight
        badge={<GradeBadge grade={live.grade} cadreType={live.cadreType} showClass compact />}
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <EmployeeStatusBadge status={live.status} />
              <LpcLockBadge status={live.lpcStatus} />
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleExportGems} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold hover:bg-muted cursor-pointer">
                <Download className="size-3.5" /> GEMS JSON
              </button>
              <button type="button" onClick={() => setGemsPrintOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold hover:bg-muted cursor-pointer">
                <FileText className="size-3.5" /> GEMS A4
              </button>
              <button type="button" onClick={() => setPrintOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer">
                <Printer className="size-3.5" /> Service Book A4
              </button>
              <button type="button" onClick={onClose} className="h-9 rounded-lg border border-border px-3.5 text-xs font-bold hover:bg-muted cursor-pointer">Close</button>
            </div>
          </div>
        }
      >
        <div className="flex h-full flex-col gap-3">
          {/* Executive Hero Profile Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-gradient-to-r from-[#043b2a] via-[#06523a] to-[#0b3a4a] p-4 text-white">
            <div className="flex items-center gap-3.5 min-w-[240px]">
              {live.photoUrl ? (
                <img src={live.photoUrl} alt={live.fullNameEn} className="size-14 rounded-xl object-cover ring-2 ring-white/30" />
              ) : (
                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-white/15 text-lg font-extrabold tracking-tight ring-2 ring-white/25">
                  {live.fullNameEn.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold leading-tight">{live.fullNameEn}</h3>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold">{live.gemsId}</span>
                </div>
                <p className="text-xs text-emerald-100/90">{live.fullNameBn} • {live.designationEn}</p>
                <p className="mt-0.5 text-[11px] text-emerald-200/80">
                  {office?.nameEn ?? live.currentOfficeId} {live.batchLabel ? `• ${live.batchLabel}` : ""} • Joined {live.joiningDate}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-lg bg-white/10 px-3 py-2 backdrop-blur-xs">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-200">Basic Pay</p>
                <p className="font-mono text-sm font-extrabold">৳{live.basicPay.toLocaleString("en-IN")}</p>
              </div>
              <div className="rounded-lg bg-white/10 px-3 py-2 backdrop-blur-xs">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-200">GPF Corpus</p>
                <p className="font-mono text-sm font-extrabold">৳{(live.gpfBalance / 100000).toFixed(2)}L</p>
              </div>
              <div className="rounded-lg bg-white/10 px-3 py-2 backdrop-blur-xs">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-200">Service</p>
                <p className="font-mono text-sm font-extrabold">{serviceYears} yrs</p>
              </div>
              <div className="rounded-lg bg-white/10 px-3 py-2 backdrop-blur-xs">
                <p className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-200">Retires In</p>
                <p className="font-mono text-sm font-extrabold">{retireYearsLeft} yrs</p>
              </div>
            </div>
          </div>

          {/* Tab Bar */}
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8 rounded-lg px-3 text-[11px] font-bold cursor-pointer transition-colors ${
                  tab === t.id ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted/60 text-muted-foreground hover:bg-muted"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto pr-1 space-y-3">
            {tab === "overview" && (
              <div className="space-y-3">
                {/* Structured 2-column Official Dossier Grid */}
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {/* Personal & Identity */}
                  <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
                    <h4 className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                      <User className="size-3.5" /> Personal & Statutory Identity
                    </h4>
                    <dl>
                      <KvRow label="NID Number" value={<MaskedPiiField value={live.nid} maskText="[MASKED NID]" canReveal={canSeeSensitive} onReveal={() => logHrmisPiiReveal(live.id, live.employeeCode, "nid")} />} />
                      <KvRow label="Mobile Number" value={<MaskedPiiField value={live.mobile} maskText="[MASKED MOBILE]" canReveal={canSeeSensitive} onReveal={() => logHrmisPiiReveal(live.id, live.employeeCode, "mobile")} />} />
                      <KvRow label="Bank A/C (EFT)" value={<MaskedPiiField value={live.bankAccount.accountNo} maskText="[MASKED BANK A/C]" canReveal={canSeeSensitive} onReveal={() => logHrmisPiiReveal(live.id, live.employeeCode, "bankAccount")} />} />
                      <KvRow label="Official Email" value={live.email} />
                      <KvRow label="Blood Group / Gender" value={`${live.bloodGroup ?? "—"} • ${live.gender} • ${live.religion}`} />
                      <KvRow label="Date of Birth → Retire" value={`${live.dob} → ${live.retirementDate}${live.isFreedomFighter ? " (FF 60)" : ""}`} mono />
                      <KvRow label="TIN / Birth Reg. No" value={`${live.tin ?? "—"} / ${live.birthRegNo ?? "—"}`} mono />
                      <KvRow label="Passport / Expiry" value={live.passportNo ? `${live.passportNo} (Exp: ${live.passportExpiry ?? "—"})` : "—"} mono />
                      <KvRow label="Recruitment Quota" value={live.recruitmentQuota ?? "MERIT"} />
                    </dl>
                  </div>

                  {/* Parents, Spouse, Address & Emergency */}
                  <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
                    <h4 className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                      <MapPin className="size-3.5" /> Parents, Spouse, Address & Emergency
                    </h4>
                    <dl>
                      <KvRow label="Father's Name" value={`${live.fatherNameEn ?? "—"}${live.fatherNameBn ? ` (${live.fatherNameBn})` : ""}`} />
                      <KvRow label="Mother's Name" value={`${live.motherNameEn ?? "—"}${live.motherNameBn ? ` (${live.motherNameBn})` : ""}`} />
                      <KvRow label="Marital Status / Spouse" value={`${live.maritalStatus ?? "—"}${live.spouseNameEn ? ` • ${live.spouseNameEn}` : ""}`} />
                      <KvRow label="Spouse Occupation" value={live.spouseOccupation} />
                      <KvRow label="Home District / Upazila" value={`${live.homeDistrict ?? "—"}${live.homeUpazila ? `, ${live.homeUpazila}` : ""}`} />
                      <KvRow label="Present Address" value={`${live.presentAddress}${live.presentDistrict ? `, ${live.presentDistrict}` : ""}${live.presentPostCode ? `-${live.presentPostCode}` : ""}`} />
                      <KvRow label="Permanent Address" value={`${live.permanentAddress}${live.permanentDistrict ? `, ${live.permanentDistrict}` : ""}${live.permanentPostCode ? `-${live.permanentPostCode}` : ""}`} />
                      <KvRow label="Emergency Contact" value={live.emergencyContactName ? `${live.emergencyContactName} (${live.emergencyContactRelation ?? "Family"}) • ${live.emergencyContactPhone ?? ""}` : "—"} />
                      <KvRow label="FTC / Dept Exam" value={<span className="text-emerald-700">{live.ftcCompleted ? `FTC ✓ (${live.ftcBatch ?? "Done"})` : "FTC Pending"} • {live.deptExamPassed ? "Exam ✓" : "Exam Pending"}</span>} />
                    </dl>
                  </div>
                </div>

                {/* Bottom Row: Nominees + Children + Academic Qualifications */}
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                  <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                        <HeartHandshake className="size-3.5" /> Nominees & Children
                      </h4>
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {live.nominees.reduce((s, n) => s + n.sharePct, 0)}% Total ✓
                      </span>
                    </div>
                    {live.nominees.map((n) => (
                      <div key={n.id} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-xs">
                        <div>
                          <p className="font-bold">{n.name}</p>
                          <p className="text-[10.5px] text-muted-foreground">{n.relation}{n.nid ? ` • NID: ${n.nid}` : ""}</p>
                        </div>
                        <span className="font-mono text-xs font-extrabold text-emerald-700">{n.sharePct}%</span>
                      </div>
                    ))}
                    {live.childrenDetails && live.childrenDetails.length > 0 && (
                      <div className="pt-2 border-t border-border/60 space-y-1">
                        <p className="text-[10px] font-extrabold uppercase text-muted-foreground">Children ({live.childrenDetails.length})</p>
                        {live.childrenDetails.map((c) => (
                          <div key={c.id} className="flex justify-between text-[11px]">
                            <span className="font-semibold">{c.name} ({c.gender})</span>
                            <span className="font-mono text-muted-foreground">{c.dob}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-2 rounded-xl border border-border bg-card p-4 shadow-2xs space-y-2.5">
                    <h4 className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                      <GraduationCap className="size-3.5" /> Academic Qualifications ({live.education.length})
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-border text-left text-[10.5px] uppercase text-muted-foreground">
                            <th className="py-1.5 pr-3 font-bold">Degree / Exam</th>
                            <th className="py-1.5 pr-3 font-bold">Institution / Board</th>
                            <th className="py-1.5 pr-3 font-bold">Subject / Group</th>
                            <th className="py-1.5 pr-3 font-bold text-center">Year</th>
                            <th className="py-1.5 font-bold text-right">Result</th>
                          </tr>
                        </thead>
                        <tbody>
                          {live.education.map((ed) => (
                            <tr key={ed.id} className="border-b border-border/50 last:border-b-0">
                              <td className="py-2 pr-3 font-bold">{ed.examTitle}</td>
                              <td className="py-2 pr-3">{ed.institution}</td>
                              <td className="py-2 pr-3 text-muted-foreground">{ed.subject}</td>
                              <td className="py-2 pr-3 text-center font-mono">{ed.passingYear}</td>
                              <td className="py-2 text-right font-mono font-bold text-primary">{ed.resultGpa}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "service-book" && (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5">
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
                  <div key={s.id} className="rounded-xl border border-border bg-card p-3.5">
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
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
                  <p className="mt-1 text-2xl font-extrabold text-amber-950">{live.casualLeaveUsedThisYear} / {live.isChtPosted ? 15 : 20}d</p>
                </div>
              </div>
            )}

            {tab === "acr" && (
              <div className="space-y-2 text-xs">
                {db.acrRecords.filter((a) => a.employeeId === live.id).map((a) => (
                  <div key={a.id} className="rounded-xl border border-border bg-card p-3 flex justify-between">
                    <div>
                      <p className="font-bold">ACR {a.assessmentYear} — {a.overallGrade} ({a.scoreNumeric}/100)</p>
                      <p className="text-muted-foreground">RO: {a.reportingOfficerName} • CS: {a.countersigningOfficerName}</p>
                    </div>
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
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-border bg-card p-4">
                  <dl>
                    <KvRow label="Basic Pay (NPS 2015)" value={`৳${live.basicPay.toLocaleString("en-IN")} (Grade ${live.grade}, Step ${live.step})`} mono />
                    <KvRow label="House Rent Tier" value={live.houseRentTier} />
                    <KvRow label="Bank & Branch" value={`${live.bankAccount.bankName} — ${live.bankAccount.branchName}`} />
                    <KvRow label="Routing No" value={live.bankAccount.routingNo} mono />
                    <KvRow
                      label="PSR Tax Return (Sec 264)"
                      value={
                        <span className={live.psrSubmitted ? "text-emerald-700" : "text-rose-700"}>
                          {live.psrSubmitted ? `Submitted (${live.psrAckNo ?? "ACK"} • FY ${live.psrFiscalYear ?? "2025-26"})` : "Pending"}
                        </span>
                      }
                    />
                  </dl>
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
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
              <div className="space-y-2 text-xs">
                {!canSeeSensitive ? (
                  <p className="text-muted-foreground italic">Disciplinary history is restricted to HR, Legal, and Approving roles.</p>
                ) : db.proceedings.filter((p) => p.employeeId === live.id).length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 font-bold text-emerald-800">
                    <ShieldCheck className="size-4" /> Clean service record — no active or past departmental proceedings.
                  </div>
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
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 text-xs">
                <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-primary">Service Dossier Documents</h4>
                  {(live.documentRefs ?? []).map((d) => (
                    <div key={d.id} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
                      <div>
                        <p className="font-bold">{d.title}</p>
                        <p className="font-mono text-[10.5px] text-muted-foreground">{d.refNo || "—"} • {d.uploadedAt || "—"}</p>
                      </div>
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${d.verified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                        {d.verified && <CheckCircle2 className="size-3" />} {d.verified ? "Verified" : "Pending"}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                  <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-primary">Audit Trail & PII Access Log</h4>
                  {db.auditLogs.filter((a) => a.entityRef === live.employeeCode).map((a) => (
                    <div key={a.id} className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                      <p className="font-bold">{a.action} — <span className="font-mono text-[10px] text-muted-foreground">{a.timestamp.slice(0, 16).replace("T", " ")}</span></p>
                      <p className="text-muted-foreground">{a.details}</p>
                    </div>
                  ))}
                </div>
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
                { label: "Father / Mother", value: `${live.fatherNameEn ?? "—"} / ${live.motherNameEn ?? "—"}` },
                { label: "Employee ID / GEMS", value: `${live.employeeCode} / ${live.gemsId ?? "—"}`, mono: true },
                { label: "Grade & Cadre", value: `Grade ${live.grade} (${live.cadreType})` },
                { label: "Joining / Retirement", value: `${live.joiningDate} → ${live.retirementDate}`, mono: true },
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
