import { useState } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Download,
  FileText,
  GraduationCap,
  HeartHandshake,
  History,
  Laptop,
  MapPin,
  Pencil,
  Printer,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { MaskedPiiField } from "@/components/shared/forms/MaskedPiiField";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { EmployeeStatusBadge, LpcLockBadge } from "../components/EmployeeStatusBadge";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { logHrmisPiiReveal } from "../services/hrmisService";
import { computeGpfSlabProfit, computePayBillLine } from "../services/payrollEngine";

type ProfileTab = "personal" | "posting" | "qualifications" | "family" | "timeline" | "verification";

const TABS: Array<{ id: ProfileTab; label: string; icon: typeof User }> = [
  { id: "personal", label: "Personal & Identity", icon: User },
  { id: "posting", label: "Posting, Pay & GPF", icon: DollarSign },
  { id: "qualifications", label: "Qualifications & Exp.", icon: GraduationCap },
  { id: "family", label: "Family & Nominees", icon: HeartHandshake },
  { id: "timeline", label: "Career Timeline & SB", icon: History },
  { id: "verification", label: "Verification, Assets & Docs", icon: ShieldCheck },
];

function Row({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/50 py-2 last:border-b-0">
      <dt className="shrink-0 text-[11.5px] font-medium text-muted-foreground">{label}</dt>
      <dd className={`text-right text-xs font-semibold text-foreground ${mono ? "font-mono" : ""}`}>{value || "—"}</dd>
    </div>
  );
}

export function HrmisEmployeeProfilePage({
  employeeId,
  onBack,
  onEdit,
}: {
  employeeId: string;
  onBack: () => void;
  onEdit: (id: string) => void;
}) {
  const db = useHrmisDb();
  const { activeRole } = useAppStore();
  const [tab, setTab] = useState<ProfileTab>("personal");
  const [printMode, setPrintMode] = useState<null | "sb" | "gems" | "idcard">(null);

  const emp = db.employees.find((e) => e.id === employeeId) ?? db.employees[0];
  if (!emp) return null;

  const office = db.offices.find((o) => o.id === emp.currentOfficeId);
  const ro = db.employees.find((e) => e.id === emp.reportingOfficerId);
  const cs = db.employees.find((e) => e.id === emp.countersigningOfficerId);
  const canReveal = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN" || activeRole === "LEGAL" || activeRole === "SO";
  const gpfProj = computeGpfSlabProfit(emp.gpfBalance, db.institution.gpfProfitSlabs);
  const payLine = computePayBillLine(emp, new Date().getMonth() + 1, new Date().getFullYear(), 0, 0);
  const serviceYears = Math.max(0, new Date().getFullYear() - Number(emp.joiningDate.slice(0, 4)));
  const retiresIn = Math.max(0, Number(emp.retirementDate.slice(0, 4)) - new Date().getFullYear());
  const sbEntries = db.serviceBook.filter((s) => s.employeeId === emp.id);

  const exportGemsJson = () => {
    const blob = new Blob([JSON.stringify({ schema: "gems.gov.bd/pds/v2", ...emp }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${emp.gemsId ?? emp.employeeCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("GEMS PDS JSON exported.");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: "HRMIS & Payroll" },
          { label: "Employee Register", onClick: onBack },
          { label: emp.employeeCode },
        ]}
        primaryAction={{ label: "Edit Full PDS", icon: Pencil, onClick: () => onEdit(emp.id) }}
      />

      {/* Clean White + Deep Blue Executive Profile Card */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-[260px]">
            {emp.photoUrl ? (
              <img src={emp.photoUrl} alt={emp.fullNameEn} className="size-16 rounded-2xl object-cover border-2 border-primary/20" />
            ) : (
              <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-extrabold text-primary-foreground shadow-sm">
                {emp.fullNameEn.split(" ").map((w) => w[0]).slice(0, 2).join("")}
              </div>
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-extrabold text-foreground">{emp.fullNameEn}</h1>
                <GradeBadge grade={emp.grade} cadreType={emp.cadreType} showClass compact />
                <EmployeeStatusBadge status={emp.status} />
                <LpcLockBadge status={emp.lpcStatus} />
              </div>
              <p className="text-xs font-medium text-muted-foreground">
                {emp.fullNameBn} • <strong className="text-foreground">{emp.designationEn}</strong> • {office?.nameEn ?? emp.currentOfficeId}
              </p>
              <p className="font-mono text-[11px] text-primary font-semibold">
                {emp.employeeCode} • GEMS: {emp.gemsId ?? "—"} {emp.batchLabel ? `• ${emp.batchLabel}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onBack} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold hover:bg-muted cursor-pointer"><ArrowLeft className="size-3.5" /> List</button>
            <button type="button" onClick={exportGemsJson} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold hover:bg-muted cursor-pointer"><Download className="size-3.5" /> JSON</button>
            <button type="button" onClick={() => setPrintMode("idcard")} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold hover:bg-muted cursor-pointer"><CreditCard className="size-3.5" /> ID Card</button>
            <button type="button" onClick={() => setPrintMode("gems")} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold hover:bg-muted cursor-pointer"><FileText className="size-3.5" /> GEMS A4</button>
            <button type="button" onClick={() => setPrintMode("sb")} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground cursor-pointer"><Printer className="size-3.5" /> Service Book</button>
          </div>
        </div>

        {/* 4 Semantic Tinted KPI Chips */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-primary/15 bg-primary/5 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Basic Pay (Grade {emp.grade})</p>
            <p className="mt-0.5 font-mono text-lg font-extrabold text-foreground">৳{emp.basicPay.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">GPF Corpus</p>
            <p className="mt-0.5 font-mono text-lg font-extrabold text-emerald-950">৳{(emp.gpfBalance / 100000).toFixed(2)} Lakh</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700">Active Service</p>
            <p className="mt-0.5 font-mono text-lg font-extrabold text-sky-950">{serviceYears} yrs • {emp.earnedLeaveFullDays}d EL</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Retirement Date</p>
            <p className="mt-0.5 font-mono text-lg font-extrabold text-amber-950">{emp.retirementDate} ({retiresIn}y)</p>
          </div>
        </div>

        {/* Desktop Pill Tabs */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-border/60 bg-muted/40 p-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold cursor-pointer transition-all ${
                  active ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:bg-card hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PERSONAL & IDENTITY */}
      {tab === "personal" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
            <h3 className="mb-2 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary"><User className="size-3.5" /> Statutory Identity & Contacts</h3>
            <dl>
              <Row label="NID Number" value={<MaskedPiiField value={emp.nid} maskText="[MASKED NID]" canReveal={canReveal} onReveal={() => logHrmisPiiReveal(emp.id, emp.employeeCode, "nid")} />} />
              <Row label="Personal Mobile" value={<MaskedPiiField value={emp.mobile} maskText="[MASKED MOBILE]" canReveal={canReveal} onReveal={() => logHrmisPiiReveal(emp.id, emp.employeeCode, "mobile")} />} />
              <Row label="Official Mobile / Ext" value={`${emp.officialMobile ?? "—"} (Ext: ${emp.officialPhoneExt ?? "—"})`} mono />
              <Row label="Official Email" value={emp.officialEmail ?? emp.email} />
              <Row label="Birth Reg. / TIN" value={`${emp.birthRegNo ?? "—"} / ${emp.tin ?? "—"}`} mono />
              <Row label="Passport / Expiry" value={emp.passportNo ? `${emp.passportNo} (${emp.passportExpiry ?? "—"})` : "—"} mono />
              <Row label="Driving License / Prof. Reg." value={`${emp.drivingLicenseNo ?? "—"} / ${emp.professionalRegNo ?? "—"}`} mono />
              <Row label="Blood Group / Gender / Religion" value={`${emp.bloodGroup ?? "—"} • ${emp.gender} • ${emp.religion}`} />
              <Row label="Quota / Freedom Fighter" value={`${emp.recruitmentQuota ?? "MERIT"} • ${emp.isFreedomFighter ? "Yes (Age 60)" : "No (Age 59)"}`} />
            </dl>
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <h3 className="mb-2 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary"><MapPin className="size-3.5" /> Parents, Address & Emergency</h3>
              <dl>
                <Row label="Father's Name" value={`${emp.fatherNameEn ?? "—"} ${emp.fatherNameBn ? `(${emp.fatherNameBn})` : ""}`} />
                <Row label="Mother's Name" value={`${emp.motherNameEn ?? "—"} ${emp.motherNameBn ? `(${emp.motherNameBn})` : ""}`} />
                <Row label="Marital / Spouse" value={`${emp.maritalStatus ?? "—"} • ${emp.spouseNameEn ?? "—"}`} />
                <Row label="Spouse Govt Emp?" value={emp.spouseIsGovtEmp ? "Yes (Couple Posting Eligible)" : "No"} />
                <Row label="Present Address" value={`${emp.presentAddress}, ${emp.presentUpazila ?? ""}, ${emp.presentDistrict ?? ""} ${emp.presentPostCode ? `-${emp.presentPostCode}` : ""}`} />
                <Row label="Permanent / Home" value={`${emp.permanentAddress}, ${emp.homeUpazila ?? ""}, ${emp.homeDistrict ?? ""}`} />
                <Row label="Emergency Contact" value={`${emp.emergencyContactName ?? "—"} (${emp.emergencyContactRelation ?? "Family"}) • ${emp.emergencyContactPhone ?? ""}`} />
              </dl>
            </div>
            {(emp.references ?? []).length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Gazetted / Academic References</h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(emp.references ?? []).map((r, i) => (
                    <div key={i} className="rounded-lg border border-border/60 bg-muted/20 p-3 text-xs">
                      <p className="font-bold">{r.name}</p>
                      <p className="text-muted-foreground">{r.designation}, {r.organization}</p>
                      <p className="font-mono text-[11px] text-primary mt-0.5">{r.contact}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: POSTING, PAY & GPF */}
      {tab === "posting" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Monthly NPS 2015 Earnings vs Deductions</h3>
            <dl>
              <Row label="Basic Pay" value={`৳${payLine.basicPay.toLocaleString("en-IN")}`} mono />
              <Row label="House Rent Allowance" value={`৳${payLine.houseRentBdt.toLocaleString("en-IN")}`} mono />
              <Row label="Medical + Education Allowance" value={`৳${(payLine.medicalBdt + payLine.educationBdt).toLocaleString("en-IN")}`} mono />
              <Row label="Gross Monthly Pay" value={<span className="text-primary">৳{payLine.grossPayBdt.toLocaleString("en-IN")}</span>} mono />
              <Row label="GPF + Welfare + Group Ins + AIT" value={<span className="text-rose-700">−৳{payLine.totalDeductionBdt.toLocaleString("en-IN")}</span>} mono />
              <Row label="Net Monthly Payable (EFT)" value={<span className="text-emerald-700 text-sm">৳{payLine.netPayBdt.toLocaleString("en-IN")}</span>} mono />
            </dl>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs flex justify-between items-center">
              <span className="font-bold text-indigo-900">Projected GPF Annual Slab Profit (13/12/11%)</span>
              <span className="font-mono font-extrabold text-indigo-950">৳{gpfProj.totalProfitBdt.toLocaleString("en-IN")} ({gpfProj.effectiveRatePct}%)</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-primary">Reporting Line, Bank EFT & PSR Tax</h3>
              <dl>
                <Row label="Wing / Section" value={`${emp.wingOrBranch ?? "—"} • ${emp.sectionName ?? "—"}`} />
                <Row label="Reporting Officer (RO)" value={ro?.fullNameEn ?? "—"} />
                <Row label="Countersigning Officer (CS)" value={cs?.fullNameEn ?? "—"} />
                <Row label="Bank & Branch" value={`${emp.bankAccount.bankName} — ${emp.bankAccount.branchName}`} />
                <Row label="Account No (Masked)" value={<MaskedPiiField value={emp.bankAccount.accountNo} maskText="[MASKED BANK A/C]" canReveal={canReveal} onReveal={() => logHrmisPiiReveal(emp.id, emp.employeeCode, "bankAccount")} />} />
                <Row label="9-Digit Routing No" value={emp.bankAccount.routingNo} mono />
                <Row label="PSR Return (Sec 264)" value={emp.psrSubmitted ? <span className="text-emerald-700">Submitted ({emp.psrAckNo})</span> : <span className="text-rose-700">Pending</span>} />
              </dl>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2 text-xs">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Charter of Duties & Key Deliverables</h3>
              <p className="text-foreground leading-relaxed">{emp.jobDescription ?? "No job description recorded."}</p>
              {emp.keyDeliverables && <p className="text-muted-foreground border-t border-border/50 pt-2"><strong>Deliverables:</strong> {emp.keyDeliverables}</p>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: QUALIFICATIONS & EXPERIENCE */}
      {tab === "qualifications" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Academic Qualifications ({emp.education.length})</h3>
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-left text-[10.5px] uppercase text-muted-foreground"><th className="py-1.5">Degree</th><th>Institution</th><th>Subject</th><th>Year</th><th className="text-right">Result</th></tr></thead>
              <tbody>{emp.education.map((e) => <tr key={e.id} className="border-b border-border/40 last:border-b-0"><td className="py-2 font-bold">{e.examTitle}</td><td>{e.institution}</td><td className="text-muted-foreground">{e.subject}</td><td className="font-mono">{e.passingYear}</td><td className="text-right font-mono font-bold text-primary">{e.resultGpa}</td></tr>)}</tbody>
            </table>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2 text-xs">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Prior Experience</h3>
              {(emp.priorExperience ?? []).length === 0 ? <p className="text-muted-foreground">No prior employment recorded.</p> : (emp.priorExperience ?? []).map((x) => (
                <div key={x.id} className="rounded-lg border border-border/60 bg-muted/20 p-3">
                  <p className="font-bold">{x.designation} — {x.organization}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">{x.fromDate} → {x.toDate}</p>
                  {x.leavingReason && <p className="text-muted-foreground mt-0.5">{x.leavingReason}</p>}
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2 text-xs">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary"><Award className="size-3.5" /> Certifications & Committees</h3>
              {(emp.certifications ?? []).map((c) => (
                <div key={c.id} className="rounded-lg border border-border/60 bg-muted/20 p-3"><p className="font-bold">{c.certificateName}</p><p className="text-muted-foreground">{c.organization} • {c.issueDate}</p></div>
              ))}
              {(emp.involvements ?? []).map((iv) => (
                <div key={iv.id} className="rounded-lg border border-primary/20 bg-primary/5 p-3"><p className="font-bold text-primary">{iv.activityName} ({iv.role})</p><p className="text-muted-foreground">{iv.duration} — {iv.description}</p></div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FAMILY & NOMINEES */}
      {tab === "family" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">GPF & Pension Nominees</h3>
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">100% Allocated ✓</span>
            </div>
            {emp.nominees.map((n) => (
              <div key={n.id} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3 text-xs">
                <div><p className="font-bold">{n.name}</p><p className="text-muted-foreground">{n.relation} • NID: {n.nid ?? "—"}</p></div>
                <span className="font-mono text-sm font-extrabold text-emerald-700">{n.sharePct}%</span>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Children & Dependents ({emp.childrenDetails?.length ?? 0})</h3>
            {(emp.childrenDetails ?? []).length === 0 ? <p className="text-xs text-muted-foreground">No children recorded.</p> : (emp.childrenDetails ?? []).map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-3 text-xs">
                <div><p className="font-bold">{c.name}</p><p className="text-muted-foreground">{c.gender} • {c.isStudent ? "Student" : "Dependent"}</p></div>
                <span className="font-mono text-xs text-primary">{c.dob}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: CAREER TIMELINE & SERVICE BOOK */}
      {tab === "timeline" && (
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Vertical Career & Service Book Timeline</h3>
          <div className="relative border-l-2 border-primary/25 pl-5 space-y-4">
            <div className="relative">
              <span className="absolute -left-[27px] top-1 size-3.5 rounded-full bg-primary ring-4 ring-primary/15" />
              <p className="font-mono text-[11px] font-bold text-primary">CURRENT • {emp.joiningDate} → Present</p>
              <p className="text-sm font-extrabold">{emp.designationEn} (Grade {emp.grade})</p>
              <p className="text-xs text-muted-foreground">{office?.nameEn ?? emp.currentOfficeId} • Confirmed: {emp.confirmationDate ?? (emp.confirmed ? "Yes" : "Probation")}</p>
            </div>
            {sbEntries.map((s) => (
              <div key={s.id} className="relative">
                <span className="absolute -left-[26px] top-1 size-3 rounded-full bg-emerald-600 ring-4 ring-emerald-100" />
                <p className="font-mono text-[11px] font-bold text-muted-foreground">{s.entryDate} • {s.entryType} • {s.memoNo}</p>
                <p className="text-xs font-semibold">{s.descriptionEn}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: VERIFICATION, ASSETS & DOCS */}
      {tab === "verification" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2 text-xs">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Clearance & Verification</h3>
            <dl>
              <Row label="Police Verification (SB)" value={<span className="text-emerald-700">{emp.policeVerificationStatus ?? "PENDING"} ({emp.policeVerificationRef ?? "—"})</span>} />
              <Row label="Medical Fitness (CS)" value={<span className="text-emerald-700">{emp.medicalFitnessStatus ?? "PENDING"} ({emp.medicalFitnessRef ?? "—"})</span>} />
              <Row label="BPATC FTC" value={emp.ftcCompleted ? `Completed (${emp.ftcBatch ?? "✓"})` : "Pending"} />
              <Row label="Departmental Exam" value={emp.deptExamPassed ? "Passed ✓" : "Pending"} />
            </dl>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2 text-xs">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary"><Laptop className="size-3.5" /> Issued Govt Assets</h3>
            {(emp.issuedAssets ?? []).map((a) => (
              <div key={a.id} className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                <p className="font-bold">{a.brandOrLabel}</p>
                <p className="font-mono text-[10.5px] text-primary">{a.assetType} • {a.assetId} ({a.issuedDate})</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2 text-xs">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Verified Dossier Documents</h3>
            {(emp.documentRefs ?? []).map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/20 p-2.5">
                <div><p className="font-bold">{d.title}</p><p className="font-mono text-[10px] text-muted-foreground">{d.refNo || d.fileName || "—"}</p></div>
                {d.verified && <CheckCircle2 className="size-4 text-emerald-600" />}
              </div>
            ))}
          </div>
        </div>
      )}

      {printMode && (
        <GovRecordViewModal
          open={Boolean(printMode)}
          onClose={() => setPrintMode(null)}
          title={printMode === "idcard" ? `Official ID Card — ${emp.employeeCode}` : printMode === "gems" ? `GEMS PDS — ${emp.gemsId}` : `Service Book — ${emp.employeeCode}`}
          formTitle={printMode === "idcard" ? "OFFICIAL GOVERNMENT IDENTITY CARD (QR VERIFIED)" : printMode === "gems" ? "GEMS PDS PROFILE SHEET (gems.gov.bd)" : "DIGITAL SERVICE BOOK EXTRACT (FORM B)"}
          refNo={emp.employeeCode}
          date={new Date().toISOString().slice(0, 10)}
          wingName="Ministry of Public Infrastructure & Estates • Establishment Wing"
          sections={[
            {
              title: "Officer Particulars",
              fields: [
                { label: "Name (EN / BN)", value: `${emp.fullNameEn} / ${emp.fullNameBn}` },
                { label: "Employee ID / GEMS", value: `${emp.employeeCode} / ${emp.gemsId ?? "—"}`, mono: true },
                { label: "Father / Mother", value: `${emp.fatherNameEn ?? "—"} / ${emp.motherNameEn ?? "—"}` },
                { label: "Designation", value: `${emp.designationEn} (Grade ${emp.grade})` },
                { label: "Blood Group", value: emp.bloodGroup ?? "—" },
                { label: "Home District", value: emp.homeDistrict ?? "—" },
                { label: "Joining / Retirement", value: `${emp.joiningDate} → ${emp.retirementDate}`, mono: true },
                { label: "Emergency Contact", value: `${emp.emergencyContactName ?? "—"} (${emp.emergencyContactPhone ?? ""})` },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
