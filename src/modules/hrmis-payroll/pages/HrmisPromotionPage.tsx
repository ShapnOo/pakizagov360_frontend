import { useMemo, useState } from "react";
import { Award, Plus, Printer, TrendingUp } from "lucide-react";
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
import { useHrmisDb } from "../hooks/useHrmisDb";
import { applyAnnualIncrementBatch, savePromotionProposal } from "../services/hrmisService";
import type { EmployeeRecord, PromotionProposal } from "../types";

export type PromotionSection = "gradation" | "proposals" | "orders" | "increment";

const META: Record<PromotionSection, { en: string; bn: string }> = {
  gradation: { en: "Gradation List (Seniority)", bn: "জ্যেষ্ঠতা তালিকা" },
  proposals: { en: "Promotion Proposals & DPC", bn: "পদোন্নতি প্রস্তাব ও ডিপিসি" },
  orders: { en: "Promotion Orders", bn: "পদোন্নতি আদেশ" },
  increment: { en: "Annual Increment & Time Scale", bn: "বার্ষিক ইনক্রিমেন্ট ও টাইম স্কেল" },
};

export function HrmisPromotionPage({ section }: { section: PromotionSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [propOpen, setPropOpen] = useState(false);
  const [printOrder, setPrintOrder] = useState<PromotionProposal | null>(null);

  // Form #14: Promotion Proposal
  const [empId, setEmpId] = useState(db.employees[0]?.id ?? "");
  const [toGrade, setToGrade] = useState("5");
  const [targetPost, setTargetPost] = useState("Deputy Secretary");
  const [dpcDate, setDpcDate] = useState("2027-02-10");
  const [rec, setRec] = useState<PromotionProposal["recommendation"]>("RECOMMENDED");

  const gradation = useMemo(
    () =>
      [...db.employees]
        .filter((e) => e.status !== "RETIRED" && e.status !== "SEPARATED")
        .sort((a, b) => a.grade - b.grade || a.joiningDate.localeCompare(b.joiningDate)),
    [db.employees],
  );

  const orders = useMemo(
    () => db.promotions.filter((p) => p.status === "APPROVED" || p.status === "ORDERED"),
    [db.promotions],
  );

  const handleSaveProposal = async () => {
    const emp = db.employees.find((e) => e.id === empId) ?? db.employees[0];
    if (!emp || !targetPost.trim()) {
      toast.error("Select employee and target post title.");
      return;
    }
    const ok = await confirm({
      title: `Submit Promotion Proposal for ${emp.fullNameEn}?`,
      description: `Grade ${emp.grade} → Grade ${toGrade} (${targetPost}) • DPC: ${dpcDate}`,
      confirmLabel: "Yes, Submit Proposal",
    });
    if (!ok) return;
    const hasMajor = db.proceedings.some(
      (dp) => dp.employeeId === emp.id && dp.penaltyCategory === "MAJOR" && dp.status !== "CLOSED",
    );
    const res = savePromotionProposal({
      proposalNo: `DPC-2026-${String(db.promotions.length + 1).padStart(3, "0")}`,
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullNameEn,
      fromGrade: emp.grade,
      toGrade: Number(toGrade) || Math.max(1, emp.grade - 1),
      targetPostTitle: targetPost.trim(),
      serviceYears: Math.max(1, new Date().getFullYear() - Number(emp.joiningDate.slice(0, 4))),
      ftcPassed: emp.ftcCompleted,
      acrThresholdMet: true,
      noActiveMajorProceeding: !hasMajor,
      dpcMeetingDate: dpcDate,
      recommendation: rec,
      memoNo: rec === "RECOMMENDED" ? `PRO-GO-2026-${Math.floor(100 + Math.random() * 899)}` : undefined,
      status: rec === "RECOMMENDED" ? "APPROVED" : "DPC_PENDING",
    });
    if (res.ok) {
      toast.success("Promotion proposal saved.");
      setPropOpen(false);
    }
  };

  const handleBatchIncrement = async () => {
    const eligible = db.employees.filter((e) => e.status === "ACTIVE" && e.grade > 1).length;
    const ok = await confirm({
      title: "Apply 5% Annual Increment (NPS 2015 — July 1 Batch)?",
      description: `Will advance basic pay & step for ${eligible} active employees (Grade 2–20).`,
      confirmLabel: "Yes, Apply Increment",
    });
    if (!ok) return;
    const res = applyAnnualIncrementBatch(5);
    if (res.ok) toast.success(`5% annual increment applied to ${res.data} officers/staff.`);
  };

  const gradCols: DataTableColumn<EmployeeRecord>[] = [
    {
      key: "rank",
      label: "Seniority #",
      render: (r) => <span className="font-mono text-xs font-extrabold text-primary">#{gradation.findIndex((x) => x.id === r.id) + 1}</span>,
    },
    { key: "fullNameEn", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{isBn ? r.fullNameBn : r.fullNameEn}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode} • {r.designationEn}</p></div> },
    { key: "grade", label: "Grade & Cadre", render: (r) => <GradeBadge grade={r.grade} cadreType={r.cadreType} compact /> },
    { key: "joiningDate", label: "Joining Date", render: (r) => <span className="font-mono text-xs">{r.joiningDate}</span> },
    { key: "ftcCompleted", label: "FTC / Dept Exam", render: (r) => <span className="text-[11px] font-semibold">{r.ftcCompleted ? "FTC ✓" : "—"} • {r.deptExamPassed ? "Exam ✓" : "—"}</span> },
    { key: "retirementDate", label: "Retirement", render: (r) => <span className="font-mono text-xs text-muted-foreground">{r.retirementDate}</span> },
  ];

  const propCols: DataTableColumn<PromotionProposal>[] = [
    { key: "proposalNo", label: "Proposal No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.proposalNo}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <span className="text-xs font-bold">{r.employeeName}</span> },
    { key: "fromGrade", label: "Grade Transition", render: (r) => <span className="font-mono text-xs font-bold">G-{r.fromGrade} → G-{r.toGrade}</span> },
    { key: "dpcMeetingDate", label: "DPC Date", render: (r) => <span className="font-mono text-xs">{r.dpcMeetingDate}</span> },
    { key: "recommendation", label: "Recommendation", render: (r) => <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.recommendation}</span> },
    {
      key: "actions",
      label: "GO Print",
      render: (r) => (
        <button type="button" onClick={() => setPrintOrder(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-blue-50 px-2 text-[10.5px] font-bold text-blue-700 cursor-pointer">
          <Printer className="size-3" /> Order GO
        </button>
      ),
    },
  ];

  const incCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "employeeCode", label: "Emp ID", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.employeeCode}</span> },
    { key: "fullNameEn", label: "Officer", render: (r) => <span className="text-xs font-bold">{r.fullNameEn}</span> },
    { key: "grade", label: "Grade / Step", render: (r) => <span className="font-mono text-xs">G-{r.grade} / Step {r.step}</span> },
    { key: "basicPay", label: "Current Basic", render: (r) => <span className="font-mono text-xs font-bold">৳{r.basicPay.toLocaleString("en-IN")}</span> },
    {
      key: "projected",
      label: "Projected (+5%)",
      render: (r) => (
        <span className="font-mono text-xs font-extrabold text-emerald-700">
          ৳{(r.grade === 1 ? r.basicPay : Math.round((r.basicPay * 1.05) / 10) * 10).toLocaleString("en-IN")}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "পদোন্নতি ও জ্যেষ্ঠতা" : "Promotion & Seniority" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          {
            label: "Records",
            value:
              section === "gradation" || section === "increment"
                ? gradation.length
                : section === "orders"
                  ? orders.length
                  : db.promotions.length,
            tone: "primary",
          },
        ]}
        primaryAction={
          section === "proposals"
            ? { label: "New DPC Proposal (Form #14)", icon: Plus, onClick: () => setPropOpen(true) }
            : section === "increment"
              ? { label: "Apply 5% Batch Increment (Form #15)", icon: TrendingUp, onClick: handleBatchIncrement }
              : undefined
        }
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "gradation" && <DataTable data={gradation} columns={gradCols} exportFilename="hrmis-gradation-list" />}
        {section === "proposals" && <DataTable data={db.promotions} columns={propCols} exportFilename="hrmis-promotion-proposals" />}
        {section === "orders" && <DataTable data={orders} columns={propCols} exportFilename="hrmis-promotion-orders" />}
        {section === "increment" && <DataTable data={gradation} columns={incCols} exportFilename="hrmis-annual-increment" />}
      </div>

      {/* Form #14: Promotion Proposal */}
      <ViewModal
        open={propOpen}
        onOpenChange={setPropOpen}
        title="New Promotion Proposal & DPC Record (Form #14)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setPropOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveProposal} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">
              <Award className="size-3.5" /> Save Proposal
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Officer" value={empId} onChange={(e) => setEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn} (G-${e.grade})` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Target Grade" value={toGrade} onChange={(e) => setToGrade(e.target.value)} options={Array.from({ length: 19 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1}` }))} />
            <FormInput label="Target Post Title *" value={targetPost} onChange={(e) => setTargetPost(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="DPC Meeting Date" type="date" value={dpcDate} onChange={(e) => setDpcDate(e.target.value)} />
            <FormSelect
              label="DPC Recommendation"
              value={rec}
              onChange={(e) => setRec(e.target.value as PromotionProposal["recommendation"])}
              options={[
                { value: "RECOMMENDED", label: "Recommended" },
                { value: "DEFERRED", label: "Deferred" },
                { value: "NOT_RECOMMENDED", label: "Not Recommended" },
              ]}
            />
          </div>
        </div>
      </ViewModal>

      {printOrder && (
        <GovRecordViewModal
          open={Boolean(printOrder)}
          onClose={() => setPrintOrder(null)}
          title={`Promotion Order — ${printOrder.memoNo ?? printOrder.proposalNo}`}
          formTitle="PROMOTION / CONFIRMATION GOVERNMENT ORDER (পদোন্নতি আদেশ)"
          refNo={printOrder.memoNo ?? printOrder.proposalNo}
          date={printOrder.dpcMeetingDate}
          wingName="Establishment & DPC Wing • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Order Particulars",
              fields: [
                { label: "Officer Name", value: printOrder.employeeName },
                { label: "Employee ID", value: printOrder.employeeCode, mono: true },
                { label: "Grade Transition", value: `Grade ${printOrder.fromGrade} → Grade ${printOrder.toGrade}` },
                { label: "Target Post", value: printOrder.targetPostTitle },
                { label: "DPC Meeting Date", value: printOrder.dpcMeetingDate, mono: true },
                { label: "FTC / Major Proceeding Clear", value: `${printOrder.ftcPassed ? "FTC ✓" : "Pending"} • ${printOrder.noActiveMajorProceeding ? "Clear ✓" : "Proceeding Active"}` },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
