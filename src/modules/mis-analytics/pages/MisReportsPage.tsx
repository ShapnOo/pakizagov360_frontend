import { useMemo, useState } from "react";
import { Download, Eye, Plus, Printer, Save, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import {
  CLASSIFICATION_META,
  EXTERNAL_RECIPIENT_BODIES,
  type DataClassification,
} from "../constants/misConstants";
import { useMisDb } from "../hooks/useMisDb";
import {
  recordExportAudit,
  resolveHighestClassification,
  saveCustomReport,
} from "../services/misService";
import { appendMisAuditLog, updateMisDb } from "../services/mockMisDb";
import { formatKpiValue } from "../utils/statEngine";
import type { ChartType, ExternalSubmission, ReportDefinition, ScheduledReport } from "../types/report.types";

interface MisReportsPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisReportsPage({ currentPath, onNavigate }: MisReportsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useMisDb();
  const sub = currentPath.split("/").pop() || "catalogue";

  // Form #5: Custom Report Builder state
  const [rbTitle, setRbTitle] = useState("");
  const [rbPurpose, setRbPurpose] = useState("");
  const [rbKpiIds, setRbKpiIds] = useState<string[]>(["kpi-cs-01", "kpi-gr-01"]);
  const [rbChart, setRbChart] = useState<ChartType>("BAR");
  const [rbReqCls, setRbReqCls] = useState<DataClassification>("PUBLIC");

  const minRequiredCls = useMemo(
    () => resolveHighestClassification(rbKpiIds, db.kpis),
    [rbKpiIds, db.kpis],
  );

  // Form #6: Schedule Report modal
  const [schOpen, setSchOpen] = useState(false);
  const [schRptId, setSchRptId] = useState(db.reports[0]?.id || "");
  const [schFreq, setSchFreq] = useState<ScheduledReport["frequency"]>("MONTHLY");
  const [schTime, setSchTime] = useState("09:00");
  const [schFmt, setSchFmt] = useState<ScheduledReport["format"]>("BOTH");

  // Form #15: External Submission modal
  const [subOpen, setSubOpen] = useState(false);
  const [subTitle, setSubTitle] = useState("");
  const [subBody, setSubBody] = useState<string>(EXTERNAL_RECIPIENT_BODIES[0]);
  const [subDue, setSubDue] = useState(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));

  // Form #16: Controlled Export Request modal
  const [expTarget, setExpTarget] = useState<ReportDefinition | null>(null);
  const [expPurpose, setExpPurpose] = useState("");

  // Mark External Submission as Submitted modal
  const [markSubTarget, setMarkSubTarget] = useState<ExternalSubmission | null>(null);
  const [markSubMemo, setMarkSubMemo] = useState("");
  const [viewingRpt, setViewingRpt] = useState<ReportDefinition | null>(null);
  const [viewingSub, setViewingSub] = useState<ExternalSubmission | null>(null);

  const previewData = useMemo(
    () =>
      rbKpiIds.map((id) => {
        const k = db.kpis.find((x) => x.id === id);
        const s = db.snapshots.find((x) => x.kpiId === id);
        return {
          name: k?.kpiCode || id,
          value: s?.value ?? 0,
          target: k?.targetValue ?? 0,
        };
      }),
    [rbKpiIds, db.kpis, db.snapshots],
  );

  const rptCols: DataTableColumn<ReportDefinition>[] = [
    { key: "code", label: "Code", accessor: (r) => r.reportCode, render: (r) => <span className="font-mono font-bold text-primary text-xs">{r.reportCode}</span> },
    { key: "title", label: "Report", accessor: (r) => r.title, render: (r) => <div><div className="font-bold text-xs">{r.title}</div><div className="text-[10.5px] text-muted-foreground">{r.purpose}</div></div> },
    { key: "cls", label: "Classification", accessor: (r) => r.classification, render: (r) => <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${CLASSIFICATION_META[r.classification].className}`}>{r.classification}</span> },
    { key: "meta", label: "Chart / Period", accessor: (r) => r.chartType, render: (r) => <span className="text-xs font-semibold">{r.chartType} • {r.fiscalYear} {r.quarter}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setViewingRpt(r);
            }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> View
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (r.classification === "PUBLIC") {
                recordExportAudit(r.reportCode, "CSV", profile.nameEn, activeRole);
                toast.success(`Exported ${r.reportCode} (CSV) & logged to audit trail.`);
              } else {
                setExpTarget(r);
                setExpPurpose("");
              }
            }}
            className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="size-3" /> Export
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              recordExportAudit(r.reportCode, "PRINT", profile.nameEn, activeRole);
              window.print();
            }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Printer className="size-3" /> Print
          </button>
        </div>
      ),
    },
  ];

  const toggleKpi = (id: string) => {
    setRbKpiIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "প্রতিবেদন ও বিল্ডার" : "Reports & Builder" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "scheduled"
            ? { label: "Schedule Report (Form #6)", icon: Plus, onClick: () => setSchOpen(true) }
            : canWrite && sub === "submissions"
              ? { label: "Add Submission (Form #15)", icon: Plus, onClick: () => setSubOpen(true) }
              : undefined
        }
      />

      {sub === "builder" ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Left: KPI Picker */}
          <div className="xl:col-span-4 rounded-2xl bg-card border border-border/80 p-4 shadow-xs space-y-3 text-xs">
            <div className="font-extrabold text-sm">1. Select KPIs ({rbKpiIds.length})</div>
            <div className="max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
              {db.kpis.map((k) => {
                const checked = rbKpiIds.includes(k.id);
                return (
                  <label key={k.id} className={`flex items-start gap-2 rounded-lg border p-2 cursor-pointer ${checked ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleKpi(k.id)} className="mt-0.5 size-4 accent-primary" />
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-primary text-[10.5px]">{k.kpiCode} • {k.classification}</div>
                      <div className="font-semibold text-foreground truncate">{k.nameEn}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Center: Live Preview */}
          <div className="xl:col-span-5 rounded-2xl bg-card border border-border/80 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-sm flex items-center gap-1.5"><Eye className="size-4 text-primary" /> 2. Live Preview</div>
              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${CLASSIFICATION_META[minRequiredCls].className}`}>
                Min Class: {minRequiredCls}
              </span>
            </div>
            {rbChart !== "TABLE" && (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {rbChart === "LINE" ? (
                    <LineChart data={previewData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="name" tick={{ fontSize: 10.5 }} />
                      <YAxis tick={{ fontSize: 10.5 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="value" name="Actual" stroke="#0f766e" strokeWidth={2.5} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="target" name="Target" stroke="#94a3b8" strokeWidth={2} strokeDasharray="4 4" />
                    </LineChart>
                  ) : rbChart === "AREA" ? (
                    <AreaChart data={previewData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="name" tick={{ fontSize: 10.5 }} />
                      <YAxis tick={{ fontSize: 10.5 }} />
                      <Tooltip />
                      <Area type="monotone" dataKey="value" name="Actual" stroke="#0f766e" fill="#0f766e" fillOpacity={0.2} />
                      <Area type="monotone" dataKey="target" name="Target" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.1} />
                    </AreaChart>
                  ) : rbChart === "DONUT" ? (
                    <PieChart>
                      <Tooltip />
                      <Pie data={previewData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                        {previewData.map((entry, idx) => (
                          <Cell key={entry.name} fill={["#0f766e", "#2563eb", "#f59e0b", "#7c3aed", "#dc2626", "#059669"][idx % 6]} />
                        ))}
                      </Pie>
                    </PieChart>
                  ) : (
                    <BarChart data={previewData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="name" tick={{ fontSize: 10.5 }} />
                      <YAxis tick={{ fontSize: 10.5 }} />
                      <Tooltip />
                      <Bar dataKey="value" name="Actual" fill="#0f766e" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="target" name="Target" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
            <div className="rounded-lg border border-border overflow-hidden text-xs">
              <table className="w-full border-collapse">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-3 py-1.5 text-left font-bold">KPI</th>
                    <th className="px-3 py-1.5 text-left font-bold">Value</th>
                    <th className="px-3 py-1.5 text-left font-bold">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {rbKpiIds.map((id) => {
                    const k = db.kpis.find((x) => x.id === id);
                    const s = db.snapshots.find((x) => x.kpiId === id);
                    if (!k) return null;
                    return (
                      <tr key={id}>
                        <td className="px-3 py-1.5 font-mono font-bold text-primary">{k.kpiCode}</td>
                        <td className="px-3 py-1.5 tabular-nums font-bold">{formatKpiValue(s?.value ?? null, k.unit)}</td>
                        <td className="px-3 py-1.5 tabular-nums">{formatKpiValue(k.targetValue, k.unit)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Save Form #5 */}
          <div className="xl:col-span-3 rounded-2xl bg-card border border-border/80 p-4 shadow-xs space-y-3 text-xs">
            <div className="font-extrabold text-sm">3. Save Report (Form #5)</div>
            <FormInput label="Report Title *" value={rbTitle} onChange={(e) => setRbTitle(e.target.value)} placeholder="e.g. Q2 Service & GRS Summary" />
            <FormTextarea label="Purpose *" value={rbPurpose} onChange={(e) => setRbPurpose(e.target.value)} />
            <FormSelect label="Chart Type" value={rbChart} onChange={(e) => setRbChart(e.target.value as ChartType)} options={[{ value: "BAR", label: "Bar Chart" }, { value: "LINE", label: "Line Chart" }, { value: "AREA", label: "Area Chart" }, { value: "DONUT", label: "Donut" }, { value: "TABLE", label: "Table" }]} />
            <FormSelect label="Classification" value={rbReqCls} onChange={(e) => setRbReqCls(e.target.value as DataClassification)} options={[{ value: "PUBLIC", label: "PUBLIC" }, { value: "INTERNAL", label: "INTERNAL" }, { value: "CONFIDENTIAL", label: "CONFIDENTIAL" }]} />
            {minRequiredCls !== "PUBLIC" && rbReqCls === "PUBLIC" && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-2 text-[11px] font-bold text-destructive flex items-center gap-1.5">
                <ShieldAlert className="size-4 shrink-0" />
                Cannot set PUBLIC when {minRequiredCls} KPIs are selected!
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                if (!rbTitle.trim()) { toast.error("Report title is required."); return; }
                const res = saveCustomReport(
                  {
                    title: rbTitle,
                    purpose: rbPurpose || "Custom analytical report",
                    selectedKpiIds: rbKpiIds,
                    dimensions: ["Division"],
                    fiscalYear: db.settings.defaultFiscalYear,
                    quarter: db.settings.defaultQuarter,
                    chartType: rbChart,
                    comparisonMode: "TARGET",
                    viewerRoles: [activeRole],
                    createdBy: profile.nameEn,
                    requestedClassification: rbReqCls,
                  },
                  profile.nameEn,
                  activeRole,
                );
                if (!res.ok || !res.data) { toast.error(res.error); return; }
                toast.success(`Saved ${res.data.reportCode}!`);
                setRbTitle("");
                setRbPurpose("");
              }}
              className="w-full h-9 rounded-lg bg-primary text-primary-foreground font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="size-3.5" /> Save to Catalogue
            </button>
          </div>
        </div>
      ) : sub === "scheduled" ? (
        <DataTable
          columns={[
            { key: "rpt", label: "Report", accessor: (s) => s.reportId, render: (s) => <span className="font-bold text-xs">{db.reports.find((r) => r.id === s.reportId)?.title || s.reportId}</span> },
            { key: "freq", label: "Schedule", accessor: (s) => s.frequency, render: (s) => <span className="text-xs font-semibold">{s.frequency} @ {s.deliveryTimeBst} BST</span> },
            { key: "fmt", label: "Format", accessor: (s) => s.format, render: (s) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{s.format}</span> },
            { key: "trig", label: "Trigger", accessor: (s) => s.triggerCondition, render: (s) => <span className="text-xs">{s.triggerCondition}</span> },
            { key: "act", label: "Active", accessor: (s) => (s.active ? "YES" : "NO"), render: (s) => (
              <div className="inline-flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.active ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>{s.active ? "Active" : "Paused"}</span>
                {canWrite && (
                  <button
                    type="button"
                    onClick={async (e) => {
                      e.stopPropagation();
                      const ok = await confirm({ title: `${s.active ? "Pause" : "Resume"} scheduled report?`, confirmLabel: s.active ? "Yes, Pause" : "Yes, Resume" });
                      if (!ok) return;
                      updateMisDb((curr) =>
                        appendMisAuditLog(
                          { ...curr, scheduledReports: curr.scheduledReports.map((x) => (x.id === s.id ? { ...x, active: !x.active } : x)) },
                          { actorName: profile.nameEn, actorRole: activeRole, action: "SCHEDULE_TOGGLED", category: "EXPORT", entityRef: s.reportId, summary: `${!s.active ? "Resumed" : "Paused"} scheduled report.` },
                        ),
                      );
                      toast.success(`Schedule ${!s.active ? "resumed" : "paused"}.`);
                    }}
                    className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold cursor-pointer"
                  >
                    {s.active ? "Pause" : "Resume"}
                  </button>
                )}
              </div>
            ) },
          ]}
          data={db.scheduledReports}
          exportFilename="mis-scheduled-reports"
        />
      ) : sub === "submissions" ? (
        <DataTable
          columns={[
            { key: "title", label: "Submission", accessor: (s) => s.submissionTitle, render: (s) => <span className="font-bold text-xs">{s.submissionTitle}</span> },
            { key: "body", label: "Recipient Body", accessor: (s) => s.recipientBody, render: (s) => <span className="text-xs">{s.recipientBody}</span> },
            { key: "due", label: "Due Date", accessor: (s) => s.dueDate, render: (s) => <span className="tabular-nums text-xs">{s.dueDate}</span> },
            { key: "ref", label: "Memo Ref", accessor: (s) => s.memoRefNo || "—", render: (s) => <span className="font-mono text-xs">{s.memoRefNo || "—"}</span> },
            { key: "status", label: "Status / Action", accessor: (s) => s.status, render: (s) => (
              <div className="inline-flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.status === "SUBMITTED" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-800"}`}>{s.status}</span>
                <button type="button" onClick={(e) => { e.stopPropagation(); setViewingSub(s); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Eye className="size-3" /> View
                </button>
                {canWrite && s.status !== "SUBMITTED" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMarkSubTarget(s);
                      setMarkSubMemo("");
                    }}
                    className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                  >
                    Mark Submitted
                  </button>
                )}
              </div>
            ) },
          ]}
          data={db.submissions}
          exportFilename="mis-external-submissions"
        />
      ) : (
        <DataTable columns={rptCols} data={db.reports} exportFilename="mis-report-catalogue" />
      )}

      {/* Form #6: Schedule Report Modal */}
      <ViewModal open={schOpen} onOpenChange={(o) => !o && setSchOpen(false)} title="Schedule Automated Report (Form #6)">
        <div className="space-y-3 text-xs">
          <FormSelect label="Report *" value={schRptId} onChange={(e) => setSchRptId(e.target.value)} options={db.reports.map((r) => ({ value: r.id, label: `${r.reportCode} — ${r.title}` }))} />
          <div className="grid grid-cols-3 gap-2">
            <FormSelect label="Frequency" value={schFreq} onChange={(e) => setSchFreq(e.target.value as ScheduledReport["frequency"])} options={[{ value: "DAILY", label: "Daily" }, { value: "WEEKLY", label: "Weekly" }, { value: "MONTHLY", label: "Monthly" }, { value: "QUARTERLY", label: "Quarterly" }]} />
            <FormInput label="Time (BST)" type="time" value={schTime} onChange={(e) => setSchTime(e.target.value)} />
            <FormSelect label="Format" value={schFmt} onChange={(e) => setSchFmt(e.target.value as ScheduledReport["format"])} options={[{ value: "PDF", label: "PDF" }, { value: "CSV", label: "CSV" }, { value: "BOTH", label: "Both" }]} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSchOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const entry: ScheduledReport = { id: `sc-${Date.now()}`, reportId: schRptId, frequency: schFreq, deliveryTimeBst: schTime, recipients: ["Secretary Office"], format: schFmt, triggerCondition: "ALWAYS", active: true };
                updateMisDb((curr) => appendMisAuditLog({ ...curr, scheduledReports: [entry, ...curr.scheduledReports] }, { actorName: profile.nameEn, actorRole: activeRole, action: "REPORT_SCHEDULED", category: "EXPORT", entityRef: schRptId, summary: `Scheduled ${schFreq} delivery at ${schTime} BST.` }));
                toast.success("Report scheduled.");
                setSchOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Schedule
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #15: External Submission Modal */}
      <ViewModal open={subOpen} onOpenChange={(o) => !o && setSubOpen(false)} title="Add External Submission (Form #15)">
        <div className="space-y-3 text-xs">
          <FormInput label="Submission Title *" value={subTitle} onChange={(e) => setSubTitle(e.target.value)} />
          <FormSelect label="Recipient Body *" value={subBody} onChange={(e) => setSubBody(e.target.value)} options={EXTERNAL_RECIPIENT_BODIES.map((b) => ({ value: b, label: b }))} />
          <FormInput label="Due Date *" type="date" value={subDue} onChange={(e) => setSubDue(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!subTitle.trim()) { toast.error("Title is required."); return; }
                const entry: ExternalSubmission = { id: `sub-${Date.now()}`, submissionTitle: subTitle.trim(), recipientBody: subBody, dueDate: subDue, status: "PENDING" };
                updateMisDb((curr) => appendMisAuditLog({ ...curr, submissions: [entry, ...curr.submissions] }, { actorName: profile.nameEn, actorRole: activeRole, action: "SUBMISSION_TRACKED", category: "GOVERNANCE", entityRef: subBody, summary: `Added submission "${entry.submissionTitle}" due ${subDue}.` }));
                toast.success("Submission added.");
                setSubOpen(false);
                setSubTitle("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #16: Controlled Export Request Modal */}
      <ViewModal open={Boolean(expTarget)} onOpenChange={(o) => !o && setExpTarget(null)} title={expTarget ? `Controlled Export — ${expTarget.reportCode}` : "Export Request"} subtitle={expTarget ? `Classification: ${expTarget.classification} • Purpose logged to Audit Trail` : undefined}>
        <div className="space-y-3 text-xs">
          <FormTextarea label="Export Purpose (required for Internal/Confidential) *" value={expPurpose} onChange={(e) => setExpPurpose(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!expTarget || !expPurpose.trim()) { toast.error("Purpose is required for controlled export."); return; }
                recordExportAudit(expTarget.reportCode, "CSV", profile.nameEn, activeRole);
                toast.success(`Exported ${expTarget.reportCode} with audit log.`);
                setExpTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Confirm &amp; Export
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Mark External Submission as Submitted Modal */}
      <ViewModal open={Boolean(markSubTarget)} onOpenChange={(o) => !o && setMarkSubTarget(null)} title="Mark External Submission Submitted">
        <div className="space-y-3 text-xs">
          <FormInput label="Official Memo / Dispatch Ref No *" value={markSubMemo} onChange={(e) => setMarkSubMemo(e.target.value)} placeholder="e.g. CAB-GPMS-2026-402" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMarkSubTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={async () => {
                if (!markSubTarget || !markSubMemo.trim()) { toast.error("Memo reference number is required."); return; }
                const ok = await confirm({ title: `Mark "${markSubTarget.submissionTitle}" as submitted?`, confirmLabel: "Yes, Confirm Submitted" });
                if (!ok) return;
                updateMisDb((curr) =>
                  appendMisAuditLog(
                    { ...curr, submissions: curr.submissions.map((x) => (x.id === markSubTarget.id ? { ...x, status: "SUBMITTED", memoRefNo: markSubMemo.trim(), submittedDate: new Date().toISOString().slice(0, 10) } : x)) },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "SUBMISSION_COMPLETED", category: "GOVERNANCE", entityRef: markSubMemo.trim(), summary: `Marked "${markSubTarget.submissionTitle}" submitted.` },
                  ),
                );
                toast.success("Submission marked as submitted.");
                setMarkSubTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Confirm Submitted
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Official Report Catalogue View */}
      <GovRecordViewModal
        open={Boolean(viewingRpt)}
        onClose={() => setViewingRpt(null)}
        title={viewingRpt ? `${viewingRpt.reportCode} — Official Report Sheet` : "Report"}
        formTitle="প্রতিবেদন বিবরণী / Official MIS Report Catalogue Entry"
        refNo={viewingRpt?.reportCode || "—"}
        date={viewingRpt?.createdAt}
        classification={viewingRpt?.classification || "INTERNAL"}
        sections={
          viewingRpt
            ? [
                {
                  title: "Report Specification",
                  fields: [
                    { label: "Title", value: viewingRpt.title, fullWidth: true },
                    { label: "Period", value: `FY ${viewingRpt.fiscalYear} • ${viewingRpt.quarter}` },
                    { label: "Chart Type", value: viewingRpt.chartType },
                    { label: "Comparison Mode", value: viewingRpt.comparisonMode },
                    { label: "Dimensions", value: viewingRpt.dimensions.join(", ") },
                    { label: "Included KPIs", value: viewingRpt.selectedKpiIds.join(", "), fullWidth: true, mono: true },
                  ],
                },
              ]
            : []
        }
        notesTitle="Official Purpose"
        notes={viewingRpt?.purpose}
        preparedBy={viewingRpt?.createdBy || profile.nameEn}
      />

      {/* Official External Submission Receipt View */}
      <GovRecordViewModal
        open={Boolean(viewingSub)}
        onClose={() => setViewingSub(null)}
        title="Official External Submission Record"
        formTitle="বাহ্যিক জমা বিবরণী / External Statutory Return (Form #15)"
        refNo={viewingSub?.memoRefNo || "PENDING-DISPATCH"}
        date={viewingSub?.submittedDate || viewingSub?.dueDate}
        classification="INTERNAL"
        sections={
          viewingSub
            ? [
                {
                  title: "Submission Tracking",
                  fields: [
                    { label: "Submission Title", value: viewingSub.submissionTitle, fullWidth: true },
                    { label: "Recipient Body", value: viewingSub.recipientBody },
                    { label: "Status", value: viewingSub.status },
                    { label: "Due Date", value: viewingSub.dueDate },
                    { label: "Submitted Date", value: viewingSub.submittedDate || "Not yet submitted" },
                    { label: "Proof File", value: viewingSub.proofFileName || "Pending upload", mono: true },
                  ],
                },
              ]
            : []
        }
      />
    </div>
  );
}
