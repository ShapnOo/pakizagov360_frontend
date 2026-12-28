import { Download } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { computeGpfSlabProfit } from "../services/payrollEngine";
import type {
  EmployeeRecord,
  HrmisAuditEntry,
  MonthlyPayBill,
  SanctionedPost,
} from "../types";

export type ReportsSection = "manpower" | "leave-acr" | "payroll" | "retirement" | "audit-trail";

const META: Record<ReportsSection, { en: string; bn: string }> = {
  manpower: { en: "Manpower & Vacancy Report", bn: "জনবল ও শূন্যপদ প্রতিবেদন" },
  "leave-acr": { en: "Leave, Attendance & ACR", bn: "ছুটি, উপস্থিতি ও এসিআর" },
  payroll: { en: "Payroll, Tax & iBAS++ Recon", bn: "বেতন, কর ও আইবাস++ মিলকরণ" },
  retirement: { en: "GPF & Retirement Forecast", bn: "জিপিএফ ও অবসর পূর্বাভাস" },
  "audit-trail": { en: "Audit Trail & Access Log", bn: "অডিট ট্রেইল ও অ্যাক্সেস লগ" },
};

export function HrmisReportsPage({ section }: { section: ReportsSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const isBn = language === "bn";

  const totalSanctioned = db.posts.reduce((s, p) => s + p.sanctionedCount, 0);
  const totalFilled = db.posts.reduce((s, p) => s + p.filledCount, 0);
  const totalGpf = db.employees.reduce((s, e) => s + e.gpfBalance, 0);
  const totalNetPay = db.payBills.reduce((s, b) => s + b.totalNetBdt, 0);

  const postCols: DataTableColumn<SanctionedPost>[] = [
    { key: "postCode", label: "Post Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.postCode}</span> },
    { key: "titleEn", label: "Post Title", render: (r) => <span className="text-xs font-bold">{r.titleEn}</span> },
    { key: "grade", label: "Grade", render: (r) => <GradeBadge grade={r.grade} compact /> },
    { key: "sanctionedCount", label: "Sanctioned", render: (r) => <span className="font-mono text-xs">{r.sanctionedCount}</span> },
    { key: "filledCount", label: "Filled", render: (r) => <span className="font-mono text-xs text-emerald-700 font-bold">{r.filledCount}</span> },
    { key: "vacant", label: "Vacant", render: (r) => <span className="font-mono text-xs text-rose-700 font-bold">{r.sanctionedCount - r.filledCount}</span> },
  ];

  const leaveAcrCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "employeeCode", label: "Emp ID", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.employeeCode}</span> },
    { key: "fullNameEn", label: "Officer", render: (r) => <span className="text-xs font-bold">{r.fullNameEn}</span> },
    { key: "earnedLeaveFullDays", label: "Full EL / Half EL", render: (r) => <span className="font-mono text-xs">{r.earnedLeaveFullDays}d / {r.earnedLeaveHalfDays}d</span> },
    { key: "casualLeaveUsedThisYear", label: "CL Used", render: (r) => <span className="font-mono text-xs">{r.casualLeaveUsedThisYear}d</span> },
    {
      key: "acr",
      label: "Latest ACR",
      render: (r) => {
        const latest = db.acrRecords.find((a) => a.employeeId === r.id);
        return <span className="text-xs font-semibold">{latest ? `${latest.scoreNumeric}/100 (${latest.overallGrade})` : "Pending"}</span>;
      },
    },
  ];

  const payCols: DataTableColumn<MonthlyPayBill>[] = [
    { key: "billNo", label: "Bill No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.billNo}</span> },
    { key: "officeName", label: "Office", render: (r) => <span className="text-xs">{r.officeName}</span> },
    { key: "totalGrossBdt", label: "Gross (BDT)", render: (r) => <span className="font-mono text-xs">৳{r.totalGrossBdt.toLocaleString("en-IN")}</span> },
    { key: "totalDeductionBdt", label: "Deduction (BDT)", render: (r) => <span className="font-mono text-xs text-rose-700">৳{r.totalDeductionBdt.toLocaleString("en-IN")}</span> },
    { key: "totalNetBdt", label: "Net Disbursed", render: (r) => <span className="font-mono text-xs font-extrabold text-emerald-700">৳{r.totalNetBdt.toLocaleString("en-IN")}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
  ];

  const retCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "retirementDate", label: "Retirement Date", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.retirementDate}</span> },
    { key: "fullNameEn", label: "Officer", render: (r) => <span className="text-xs font-bold">{r.fullNameEn}</span> },
    { key: "gpfBalance", label: "GPF Balance", render: (r) => <span className="font-mono text-xs">৳{r.gpfBalance.toLocaleString("en-IN")}</span> },
    {
      key: "profit",
      label: "Annual Slab Profit",
      render: (r) => {
        const p = computeGpfSlabProfit(r.gpfBalance, db.institution.gpfProfitSlabs);
        return <span className="font-mono text-xs font-bold text-emerald-700">৳{p.totalProfitBdt.toLocaleString("en-IN")}</span>;
      },
    },
    { key: "psrSubmitted", label: "PSR (Sec 264)", render: (r) => <span className={`text-xs font-bold ${r.psrSubmitted ? "text-emerald-700" : "text-rose-700"}`}>{r.psrSubmitted ? "✓ Submitted" : "Pending"}</span> },
  ];

  const audCols: DataTableColumn<HrmisAuditEntry>[] = [
    { key: "timestamp", label: "Timestamp", render: (r) => <span className="font-mono text-[11px]">{r.timestamp.slice(0, 16).replace("T", " ")}</span> },
    { key: "actorName", label: "Actor / Role", render: (r) => <span className="text-xs font-bold">{r.actorName} <span className="text-[10px] font-normal text-muted-foreground">({r.actorRole})</span></span> },
    { key: "category", label: "Category", render: (r) => <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${r.category === "PII_REVEAL" ? "bg-amber-100 text-amber-800" : "bg-blue-50 text-blue-700"}`}>{r.category}</span> },
    { key: "action", label: "Action", render: (r) => <span className="font-mono text-[11px] font-bold">{r.action}</span> },
    { key: "entityRef", label: "Ref", render: (r) => <span className="font-mono text-[11px] text-primary">{r.entityRef}</span> },
    { key: "details", label: "Details", render: (r) => <span className="text-xs">{r.details}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "প্রতিবেদনসমূহ" : "Reports" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          { label: "Occupancy", value: `${totalSanctioned > 0 ? Math.round((totalFilled / totalSanctioned) * 100) : 0}%`, tone: "primary" },
          { label: "Audit Entries", value: db.auditLogs.length, tone: "default" },
        ]}
        primaryAction={{
          label: "Export CSV",
          icon: Download,
          onClick: () => window.print(),
        }}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-3.5">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Sanctioned / Filled</p>
          <p className="mt-1 font-mono text-xl font-extrabold">{totalSanctioned} / {totalFilled}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Active Employees</p>
          <p className="mt-1 font-mono text-xl font-extrabold">{db.employees.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Total GPF Corpus</p>
          <p className="mt-1 font-mono text-xl font-extrabold text-indigo-700">৳{(totalGpf / 1_000_000).toFixed(2)}M</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Cumulative Net Payroll</p>
          <p className="mt-1 font-mono text-xl font-extrabold text-emerald-700">৳{(totalNetPay / 1_000_000).toFixed(2)}M</p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "manpower" && <DataTable data={db.posts} columns={postCols} exportFilename="hrmis-manpower-report" />}
        {section === "leave-acr" && <DataTable data={db.employees} columns={leaveAcrCols} exportFilename="hrmis-leave-acr-report" />}
        {section === "payroll" && <DataTable data={db.payBills} columns={payCols} exportFilename="hrmis-payroll-recon" />}
        {section === "retirement" && <DataTable data={db.employees} columns={retCols} exportFilename="hrmis-retirement-forecast" />}
        {section === "audit-trail" && <DataTable data={db.auditLogs} columns={audCols} exportFilename="hrmis-audit-trail" />}
      </div>
    </div>
  );
}
