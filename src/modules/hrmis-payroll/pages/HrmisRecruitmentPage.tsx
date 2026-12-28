import { useMemo, useState } from "react";
import { CheckCircle2, Plus, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { NPS_2015_BASE_PAY } from "../constants/hrmisConstants";
import { useHrmisDb } from "../hooks/useHrmisDb";
import {
  confirmEmployeeService,
  saveCandidateRecord,
  saveEmployeePds,
  saveRecruitmentCircular,
  updateCandidateStatus,
} from "../services/hrmisService";
import type {
  CandidateRecord,
  EmployeeRecord,
  RecruitmentCircular,
  SanctionedPost,
} from "../types";

export type RecruitmentSection = "requisitions" | "circulars" | "candidates" | "joining";

const META: Record<RecruitmentSection, { en: string; bn: string }> = {
  requisitions: { en: "Vacancy Requisitions", bn: "শূন্যপদ চাহিদা" },
  circulars: { en: "Job Circulars", bn: "নিয়োগ বিজ্ঞপ্তি" },
  candidates: { en: "Candidate Pipeline & Merit", bn: "প্রার্থী ও মেধা তালিকা" },
  joining: { en: "Appointment, Joining & Conf.", bn: "নিয়োগ, যোগদান ও স্থায়ীকরণ" },
};

const DEFAULT_QUOTA_SUMMARY = "93% Merit / 5% FF Children / 1% Ethnic / 1% Challenged & Third Gender";

export function HrmisRecruitmentPage({ section }: { section: RecruitmentSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  // Modals
  const [circularOpen, setCircularOpen] = useState(false);
  const [candidateOpen, setCandidateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  // Form #4: Circular
  const [circPostId, setCircPostId] = useState(db.posts[0]?.id ?? "");
  const [circAuthority, setCircAuthority] = useState<RecruitmentCircular["recruitmentAuthority"]>("MINISTRY_COMMITTEE");
  const [circVacancies, setCircVacancies] = useState("2");
  const [circClosingDate, setCircClosingDate] = useState("2027-02-15");
  const [circQuota, setCircQuota] = useState(DEFAULT_QUOTA_SUMMARY);

  // Form #5: Candidate
  const [candCircId, setCandCircId] = useState(db.circulars[0]?.id ?? "");
  const [candName, setCandName] = useState("");
  const [candNid, setCandNid] = useState("");
  const [candMobile, setCandMobile] = useState("");
  const [candDob, setCandDob] = useState("1997-05-10");
  const [candQuota, setCandQuota] = useState<CandidateRecord["quotaCode"]>("MERIT");
  const [candWritten, setCandWritten] = useState("65");
  const [candViva, setCandViva] = useState("22");

  // Form #6: Direct Joining
  const [joinNameEn, setJoinNameEn] = useState("");
  const [joinNameBn, setJoinNameBn] = useState("");
  const [joinNid, setJoinNid] = useState("");
  const [joinMobile, setJoinMobile] = useState("");
  const [joinDob, setJoinDob] = useState("1996-03-12");
  const [joinGrade, setJoinGrade] = useState("9");
  const [joinOfficeId, setJoinOfficeId] = useState(db.offices[0]?.id ?? "OFF-HQ-01");

  const vacantPosts = useMemo(
    () => db.posts.filter((p) => p.sanctionedCount - p.filledCount > 0),
    [db.posts],
  );

  const probationEmployees = useMemo(
    () => db.employees.filter((e) => !e.confirmed && e.status === "ACTIVE"),
    [db.employees],
  );

  const handleOpenCircularFromPost = (p: SanctionedPost) => {
    setCircPostId(p.id);
    setCircVacancies(String(Math.max(1, p.sanctionedCount - p.filledCount)));
    setCircularOpen(true);
  };

  const handlePublishCircular = async () => {
    const post = db.posts.find((p) => p.id === circPostId) ?? db.posts[0];
    if (!post) {
      toast.error("Select a sanctioned post.");
      return;
    }
    const vacancies = Math.max(1, Number(circVacancies) || 1);
    const ok = await confirm({
      title: `Publish recruitment circular for "${post.titleEn}"?`,
      description: `${vacancies} vacancy(ies) • ${circAuthority} • Quota: ${circQuota}`,
      confirmLabel: "Yes, Publish Circular",
    });
    if (!ok) return;
    const res = saveRecruitmentCircular({
      circularNo: `CIR-2026-${String(db.circulars.length + 1).padStart(3, "0")}`,
      postId: post.id,
      postTitle: post.titleEn,
      grade: post.grade,
      vacancies,
      recruitmentAuthority: circAuthority,
      publishDate: new Date().toISOString().slice(0, 10),
      closingDate: circClosingDate,
      quotaSplitSummary: circQuota.trim() || DEFAULT_QUOTA_SUMMARY,
      applicantsCount: 0,
      status: "PUBLISHED",
    });
    if (res.ok) {
      toast.success("Job circular published.");
      setCircularOpen(false);
    } else {
      toast.error(res.error ?? "Failed to publish circular.");
    }
  };

  const handleAddCandidate = async () => {
    if (!candName.trim() || !candNid.trim() || !candMobile.trim()) {
      toast.error("Candidate name, NID, and mobile are required.");
      return;
    }
    const ok = await confirm({
      title: `Add candidate "${candName}" to merit pipeline?`,
      description: `Quota: ${candQuota} • Total marks: ${(Number(candWritten) || 0) + (Number(candViva) || 0)}`,
      confirmLabel: "Yes, Add Candidate",
    });
    if (!ok) return;
    const res = saveCandidateRecord({
      circularId: candCircId || db.circulars[0]?.id || "cir-1",
      rollNo: `R-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      name: candName.trim(),
      nid: candNid.trim(),
      dob: candDob,
      mobile: candMobile.trim(),
      quotaCode: candQuota,
      writtenMarks: Number(candWritten) || 0,
      vivaMarks: Number(candViva) || 0,
      policeVerification: "PENDING",
      medicalFit: "PENDING",
      status: "SHORTLISTED",
    });
    if (res.ok) {
      toast.success("Candidate added to merit list.");
      setCandidateOpen(false);
      setCandName("");
      setCandNid("");
      setCandMobile("");
    } else {
      toast.error(res.error ?? "Failed to add candidate.");
    }
  };

  const handleCandidateTransition = async (c: CandidateRecord, status: CandidateRecord["status"]) => {
    const ok = await confirm({
      title: `Mark candidate "${c.name}" as ${status}?`,
      description: `Roll: ${c.rollNo} • Marks: ${c.totalMarks}`,
      confirmLabel: `Yes, Mark ${status}`,
    });
    if (!ok) return;
    const res = updateCandidateStatus(c.id, status);
    if (res.ok) toast.success(`${c.name} marked ${status}.`);
    else toast.error(res.error ?? "Update failed.");
  };

  const handleDirectJoining = async () => {
    if (!joinNameEn.trim() || !joinNid.trim() || !joinMobile.trim()) {
      toast.error("Name, NID, and Mobile are required.");
      return;
    }
    const ok = await confirm({
      title: `Record new hire joining for "${joinNameEn}"?`,
      description: "EC-08 duplicate NID guard will run automatically.",
      confirmLabel: "Yes, Record Joining",
    });
    if (!ok) return;
    const g = Number(joinGrade) || 9;
    const emp: EmployeeRecord = {
      id: `emp-${Date.now().toString(36)}`,
      employeeCode: `GOV-2026-${String(db.employees.length + 1).padStart(4, "0")}`,
      gemsId: `GEMS-${10000 + db.employees.length + 1}`,
      fullNameEn: joinNameEn.trim(),
      fullNameBn: joinNameBn.trim() || joinNameEn.trim(),
      gender: "MALE",
      religion: "ISLAM",
      dob: joinDob,
      isFreedomFighter: false,
      retirementDate: "",
      nid: joinNid.trim(),
      mobile: joinMobile.trim(),
      presentAddress: "Dhaka",
      permanentAddress: "Dhaka",
      currentOfficeId: joinOfficeId,
      currentPostId: vacantPosts[0]?.id ?? "pst-06",
      designationEn: g <= 9 ? "Assistant Secretary" : "Administrative Officer",
      designationBn: g <= 9 ? "সহকারী সচিব" : "প্রশাসনিক কর্মকর্তা",
      grade: g,
      step: 1,
      basicPay: NPS_2015_BASE_PAY[g]?.min ?? 22000,
      cadreType: g <= 9 ? "CADRE" : "NON_CADRE",
      budgetType: "REVENUE",
      houseRentTier: "DHAKA_METRO",
      status: "ACTIVE",
      joiningDate: new Date().toISOString().slice(0, 10),
      confirmed: false,
      ftcCompleted: false,
      deptExamPassed: false,
      lpcStatus: "CLEAR",
      gpfAccountNo: `GPF-DHK-${40000 + db.employees.length + 1}`,
      gpfSubscriptionPct: 10,
      gpfBalance: 0,
      earnedLeaveFullDays: 0,
      earnedLeaveHalfDays: 0,
      casualLeaveUsedThisYear: 0,
      childrenCount: 0,
      psrSubmitted: false,
      nominees: [{ id: `nom-${Date.now()}`, name: "Primary Nominee", relation: "Spouse", sharePct: 100 }],
      education: [],
      bankAccount: { bankName: "Sonali Bank PLC", branchName: "Secretariat Branch", accountNo: "000263488888", routingNo: "200271934" },
      updatedAt: new Date().toISOString(),
    };
    const res = saveEmployeePds(emp, true);
    if (res.ok) {
      toast.success(`New hire onboarded: ${emp.employeeCode}`);
      setJoinOpen(false);
      setJoinNameEn("");
      setJoinNameBn("");
      setJoinNid("");
      setJoinMobile("");
    } else {
      toast.error(res.error ?? "Joining blocked.");
    }
  };

  const handleConfirmService = async (emp: EmployeeRecord) => {
    const ok = await confirm({
      title: `Confirm service of ${emp.fullNameEn} (${emp.employeeCode})?`,
      description: "Requires completed FTC and passed Departmental Exam.",
      confirmLabel: "Yes, Confirm Service",
    });
    if (!ok) return;
    const res = confirmEmployeeService(emp.id, "");
    if (res.ok) toast.success(`Service confirmed for ${emp.employeeCode}.`);
    else toast.error(res.error ?? "Confirmation blocked.");
  };

  const reqCols: DataTableColumn<SanctionedPost>[] = [
    { key: "postCode", label: "Post Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.postCode}</span> },
    { key: "titleEn", label: "Post Title", render: (r) => <span className="text-xs font-bold">{isBn ? r.titleBn : r.titleEn}</span> },
    { key: "grade", label: "Grade", render: (r) => <GradeBadge grade={r.grade} compact /> },
    {
      key: "vacant",
      label: "Sanctioned / Filled / Vacant",
      render: (r) => (
        <span className="font-mono text-xs">
          {r.sanctionedCount} / {r.filledCount} / <strong className="text-rose-700">{r.sanctionedCount - r.filledCount}</strong>
        </span>
      ),
    },
    { key: "recruitmentMode", label: "Mode", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.recruitmentMode}</span> },
    {
      key: "actions",
      label: "Action",
      render: (r) => (
        <button
          type="button"
          onClick={() => handleOpenCircularFromPost(r)}
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-bold text-primary-foreground cursor-pointer"
        >
          <Plus className="size-3" /> Circular
        </button>
      ),
    },
  ];

  const circCols: DataTableColumn<RecruitmentCircular>[] = [
    { key: "circularNo", label: "Circular No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.circularNo}</span> },
    { key: "postTitle", label: "Post", render: (r) => <span className="text-xs font-bold">{r.postTitle}</span> },
    { key: "grade", label: "Grade", render: (r) => <GradeBadge grade={r.grade} compact /> },
    { key: "vacancies", label: "Vacancies", render: (r) => <span className="font-mono text-xs font-bold">{r.vacancies}</span> },
    { key: "quotaSplitSummary", label: "Quota Split (93/5/1/1)", render: (r) => <span className="text-[11px]">{r.quotaSplitSummary}</span> },
    { key: "closingDate", label: "Closing", render: (r) => <span className="font-mono text-xs">{r.closingDate}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.status}</span> },
  ];

  const candCols: DataTableColumn<CandidateRecord>[] = [
    { key: "rollNo", label: "Roll", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.rollNo}</span> },
    { key: "name", label: "Candidate", render: (r) => <span className="text-xs font-bold">{r.name}</span> },
    { key: "quotaCode", label: "Quota", render: (r) => <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{r.quotaCode}</span> },
    { key: "totalMarks", label: "Marks (W+V)", render: (r) => <span className="font-mono text-xs font-bold">{r.writtenMarks} + {r.vivaMarks} = {r.totalMarks}</span> },
    { key: "policeVerification", label: "Police / Med", render: (r) => <span className="text-[11px]">{r.policeVerification} / {r.medicalFit}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) =>
        r.status === "SHORTLISTED" ? (
          <div className="flex gap-1.5">
            <button type="button" onClick={() => handleCandidateTransition(r, "SELECTED")} className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-700 px-2 text-[10.5px] font-bold text-white cursor-pointer">
              <CheckCircle2 className="size-3" /> Select
            </button>
            <button type="button" onClick={() => handleCandidateTransition(r, "REJECTED")} className="inline-flex h-7 items-center rounded-lg border border-rose-200 bg-rose-50 px-2 text-[10.5px] font-bold text-rose-700 cursor-pointer">
              Reject
            </button>
          </div>
        ) : (
          <span className="text-[10.5px] text-muted-foreground">—</span>
        ),
    },
  ];

  const joinCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "employeeCode", label: "Emp ID", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.employeeCode}</span> },
    { key: "fullNameEn", label: "Employee", render: (r) => <span className="text-xs font-bold">{isBn ? r.fullNameBn : r.fullNameEn}</span> },
    { key: "grade", label: "Grade", render: (r) => <GradeBadge grade={r.grade} cadreType={r.cadreType} compact /> },
    { key: "joiningDate", label: "Joined", render: (r) => <span className="font-mono text-xs">{r.joiningDate}</span> },
    {
      key: "ftcCompleted",
      label: "FTC / Dept Exam",
      render: (r) => (
        <span className="text-[11px] font-semibold">
          {r.ftcCompleted ? "FTC ✓" : "FTC Pending"} • {r.deptExamPassed ? "Exam ✓" : "Exam Pending"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Confirmation",
      render: (r) => (
        <button
          type="button"
          onClick={() => handleConfirmService(r)}
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[10.5px] font-bold text-white cursor-pointer"
        >
          <UserCheck className="size-3" /> Confirm
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "নিয়োগ" : "Recruitment" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          {
            label: "Records",
            value:
              section === "requisitions"
                ? vacantPosts.length
                : section === "circulars"
                  ? db.circulars.length
                  : section === "candidates"
                    ? db.candidates.length
                    : probationEmployees.length,
            tone: "primary",
          },
        ]}
        primaryAction={
          section === "circulars"
            ? { label: "Publish Circular (Form #4)", icon: Plus, onClick: () => setCircularOpen(true) }
            : section === "candidates"
              ? { label: "Add Candidate (Form #5)", icon: Plus, onClick: () => setCandidateOpen(true) }
              : section === "joining"
                ? { label: "Record Joining (Form #6)", icon: Plus, onClick: () => setJoinOpen(true) }
                : undefined
        }
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "requisitions" && <DataTable data={vacantPosts} columns={reqCols} exportFilename="hrmis-vacancy-requisitions" />}
        {section === "circulars" && <DataTable data={db.circulars} columns={circCols} exportFilename="hrmis-job-circulars" />}
        {section === "candidates" && <DataTable data={db.candidates} columns={candCols} exportFilename="hrmis-candidate-merit" />}
        {section === "joining" && <DataTable data={probationEmployees} columns={joinCols} exportFilename="hrmis-probation-confirmation" />}
      </div>

      {/* Form #4: Job Circular */}
      <ViewModal
        open={circularOpen}
        onOpenChange={setCircularOpen}
        title="Publish Job Circular (Form #4)"
        subtitle="Default quota pre-seeded to 93% Merit / 5% FF Children / 1% Ethnic / 1% Challenged & Third Gender"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setCircularOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handlePublishCircular} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Publish Circular</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect
            label="Sanctioned Post"
            value={circPostId}
            onChange={(e) => setCircPostId(e.target.value)}
            options={db.posts.map((p) => ({ value: p.id, label: `${p.postCode} — ${p.titleEn} (G-${p.grade})` }))}
          />
          <div className="grid grid-cols-3 gap-3">
            <FormSelect
              label="Authority"
              value={circAuthority}
              onChange={(e) => setCircAuthority(e.target.value as RecruitmentCircular["recruitmentAuthority"])}
              options={[
                { value: "PSC", label: "BPSC" },
                { value: "MINISTRY_COMMITTEE", label: "Ministry Committee" },
                { value: "INTERNAL", label: "Internal" },
              ]}
            />
            <FormInput label="Vacancies" type="number" value={circVacancies} onChange={(e) => setCircVacancies(e.target.value)} />
            <FormInput label="Closing Date" type="date" value={circClosingDate} onChange={(e) => setCircClosingDate(e.target.value)} />
          </div>
          <FormInput label="Quota Breakdown" value={circQuota} onChange={(e) => setCircQuota(e.target.value)} />
        </div>
      </ViewModal>

      {/* Form #5: Candidate */}
      <ViewModal
        open={candidateOpen}
        onOpenChange={setCandidateOpen}
        title="Add Candidate to Merit Pipeline (Form #5)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setCandidateOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleAddCandidate} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Candidate</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect
            label="Circular"
            value={candCircId}
            onChange={(e) => setCandCircId(e.target.value)}
            options={db.circulars.map((c) => ({ value: c.id, label: `${c.circularNo} — ${c.postTitle}` }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Candidate Name *" value={candName} onChange={(e) => setCandName(e.target.value)} />
            <FormInput label="NID *" value={candNid} onChange={(e) => setCandNid(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="Mobile *" value={candMobile} onChange={(e) => setCandMobile(e.target.value)} />
            <FormInput label="Date of Birth" type="date" value={candDob} onChange={(e) => setCandDob(e.target.value)} />
            <FormSelect
              label="Quota"
              value={candQuota}
              onChange={(e) => setCandQuota(e.target.value as CandidateRecord["quotaCode"])}
              options={[
                { value: "MERIT", label: "Merit (93%)" },
                { value: "FF_CHILDREN", label: "FF Children (5%)" },
                { value: "ETHNIC_MINORITY", label: "Ethnic Minority (1%)" },
                { value: "DISABLED_THIRD_GENDER", label: "Challenged / 3rd Gender (1%)" },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Written Marks" type="number" value={candWritten} onChange={(e) => setCandWritten(e.target.value)} />
            <FormInput label="Viva Marks" type="number" value={candViva} onChange={(e) => setCandViva(e.target.value)} />
          </div>
        </div>
      </ViewModal>

      {/* Form #6: Direct Joining */}
      <ViewModal
        open={joinOpen}
        onOpenChange={setJoinOpen}
        title="Record Appointment & Joining (Form #6)"
        subtitle="Runs EC-08 duplicate NID guard automatically"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setJoinOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleDirectJoining} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Record Joining</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Full Name (EN) *" value={joinNameEn} onChange={(e) => setJoinNameEn(e.target.value)} />
            <FormInput label="Full Name (BN)" value={joinNameBn} onChange={(e) => setJoinNameBn(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="NID *" value={joinNid} onChange={(e) => setJoinNid(e.target.value)} />
            <FormInput label="Mobile *" value={joinMobile} onChange={(e) => setJoinMobile(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="Date of Birth" type="date" value={joinDob} onChange={(e) => setJoinDob(e.target.value)} />
            <FormSelect
              label="Grade"
              value={joinGrade}
              onChange={(e) => setJoinGrade(e.target.value)}
              options={Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1}` }))}
            />
            <FormSelect
              label="Office"
              value={joinOfficeId}
              onChange={(e) => setJoinOfficeId(e.target.value)}
              options={db.offices.map((o) => ({ value: o.id, label: o.code }))}
            />
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
