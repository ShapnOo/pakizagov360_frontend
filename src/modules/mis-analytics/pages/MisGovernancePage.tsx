import { useState } from "react";
import { CheckCircle2, Eye, Lock, Pencil, Plus, Unlock } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { DataFreshnessPill } from "@/components/shared/feedback/DataFreshnessPill";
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
  EXTERNAL_SYSTEMS,
  MIS_SOURCE_MODULES,
  type DataClassification,
  type MisSourceModule,
} from "../constants/misConstants";
import { KpiDefinitionModal } from "../components/KpiDefinitionModal";
import { useMisDb } from "../hooks/useMisDb";
import { saveReconciliation } from "../services/misService";
import { appendMisAuditLog, updateMisDb } from "../services/mockMisDb";
import type { DataQualityIssue, DataSourceRecord, MisAuditLog, ReconciliationItem } from "../types/governance.types";
import type { KpiDefinition } from "../types/kpi.types";

interface MisGovernancePageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisGovernancePage({ currentPath, onNavigate }: MisGovernancePageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useMisDb();
  const sub = currentPath.split("/").pop() || "kpi-catalogue";

  const [inspectKpi, setInspectKpi] = useState<KpiDefinition | null>(null);
  const [viewingRec, setViewingRec] = useState<ReconciliationItem | null>(null);
  const [viewingSrc, setViewingSrc] = useState<DataSourceRecord | null>(null);
  const [viewingQi, setViewingQi] = useState<DataQualityIssue | null>(null);
  const [viewingAudit, setViewingAudit] = useState<MisAuditLog | null>(null);
  const [q2Locked, setQ2Locked] = useState(false);

  // Form #1: KPI Dictionary Add / Edit modal (edit auto-bumps version!)
  const [kpiOpen, setKpiOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState<KpiDefinition | null>(null);
  const [kCode, setKCode] = useState(`KPI-NEW-${db.kpis.length + 1}`);
  const [kNameEn, setKNameEn] = useState("");
  const [kNameBn, setKNameBn] = useState("");
  const [kDef, setKDef] = useState("");
  const [kFormula, setKFormula] = useState("");
  const [kUnit, setKUnit] = useState<KpiDefinition["unit"]>("PERCENT");
  const [kSource, setKSource] = useState<MisSourceModule>("CITIZEN_PORTAL");
  const [kCls, setKCls] = useState<DataClassification>("PUBLIC");
  const [kTarget, setKTarget] = useState("90");

  // Form #11: Data Source modal
  const [srcOpen, setSrcOpen] = useState(false);
  const [sName, setSName] = useState("");
  const [sType, setSType] = useState<DataSourceRecord["sourceType"]>("GOV360_MODULE");
  const [sSteward, setSSteward] = useState(profile.nameEn);
  const [sSla, setSSla] = useState("24");

  // Form #12: Quality Issue modal
  const [qiOpen, setQiOpen] = useState(false);
  const [qType, setQType] = useState<DataQualityIssue["issueType"]>("MISSING_OFFICE");
  const [qOffice, setQOffice] = useState("");
  const [qDesc, setQDesc] = useState("");

  // Form #13: Cross-System Reconciliation modal
  const [recOpen, setRecOpen] = useState(false);
  const [rExt, setRExt] = useState<string>(EXTERNAL_SYSTEMS[0]);
  const [rMetric, setRMetric] = useState("");
  const [rGov, setRGov] = useState("0");
  const [rExtVal, setRExtVal] = useState("0");
  const [rNote, setRNote] = useState("");

  const kpiCols: DataTableColumn<KpiDefinition>[] = [
    { key: "code", label: "KPI Code", sortable: true, accessor: (k) => k.kpiCode, render: (k) => <div><div className="font-mono font-bold text-primary text-xs">{k.kpiCode}</div><div className="text-[10px] text-muted-foreground">v{k.version} • {k.effectiveFrom}</div></div> },
    { key: "name", label: "Indicator", accessor: (k) => `${k.nameEn} ${k.sourceModule}`, render: (k) => <div><div className="font-bold text-xs">{isBn ? k.nameBn : k.nameEn}</div><div className="text-[10.5px] text-muted-foreground">{k.sourceModule} • {k.ownerUnit}</div></div> },
    { key: "target", label: "Target", accessor: (k) => k.targetValue, render: (k) => <span className="tabular-nums font-bold text-xs">{k.targetValue} ({k.unit})</span> },
    { key: "cls", label: "Classification", accessor: (k) => k.classification, render: (k) => <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${CLASSIFICATION_META[k.classification].className}`}>{k.classification}</span> },
    { key: "view", label: "Actions", render: (k) => (
      <div className="inline-flex items-center gap-1">
        <button type="button" onClick={(e) => { e.stopPropagation(); setInspectKpi(k); }} className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"><Eye className="size-3" /> Def</button>
        {canWrite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setEditingKpi(k);
              setKCode(k.kpiCode);
              setKNameEn(k.nameEn);
              setKNameBn(k.nameBn);
              setKDef(k.definition);
              setKFormula(k.formulaExpression);
              setKUnit(k.unit);
              setKSource(k.sourceModule);
              setKCls(k.classification);
              setKTarget(String(k.targetValue));
              setKpiOpen(true);
            }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Pencil className="size-3" /> Edit
          </button>
        )}
      </div>
    ) },
  ];

  const srcCols: DataTableColumn<DataSourceRecord>[] = [
    { key: "name", label: "Data Source", accessor: (s) => s.sourceName, render: (s) => <div><div className="font-bold text-xs">{s.sourceName}</div><div className="text-[10.5px] text-muted-foreground">{s.sourceType} • {s.stewardOfficer}</div></div> },
    { key: "cad", label: "Cadence / SLA", accessor: (s) => s.slaStaleHours, render: (s) => <span className="text-xs">{s.expectedCadence} ({s.slaStaleHours}h)</span> },
    { key: "comp", label: "Completeness", accessor: (s) => s.completenessPct, render: (s) => <span className="tabular-nums font-bold text-xs">{s.completenessPct}%</span> },
    { key: "fresh", label: "Health / View", accessor: (s) => s.freshness, render: (s) => (
      <div className="inline-flex items-center gap-1.5">
        <DataFreshnessPill state={s.freshness} language={language} />
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewingSrc(s); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
      </div>
    ) },
  ];

  const qiCols: DataTableColumn<DataQualityIssue>[] = [
    { key: "no", label: "Issue No", accessor: (q) => q.issueNo, render: (q) => <span className="font-mono font-bold text-primary text-xs">{q.issueNo}</span> },
    { key: "type", label: "Type / Office", accessor: (q) => `${q.issueType} ${q.affectedOffice}`, render: (q) => <div><div className="font-bold text-xs">{q.issueType.replace(/_/g, " ")}</div><div className="text-[10.5px] text-muted-foreground">{q.affectedOffice}</div></div> },
    { key: "desc", label: "Description", accessor: (q) => q.description, render: (q) => <span className="text-xs">{q.description}</span> },
    { key: "status", label: "Status / Action", accessor: (q) => q.status, render: (q) => (
      <div className="inline-flex items-center gap-1.5">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${q.status === "RESOLVED" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-800"}`}>{q.status}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewingQi(q); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
        {canWrite && q.status !== "RESOLVED" && (
          <button
            type="button"
            onClick={async (e) => {
              e.stopPropagation();
              const ok = await confirm({ title: `Resolve quality issue ${q.issueNo}?`, confirmLabel: "Yes, Resolve" });
              if (!ok) return;
              updateMisDb((curr) =>
                appendMisAuditLog(
                  { ...curr, qualityIssues: curr.qualityIssues.map((x) => (x.id === q.id ? { ...x, status: "RESOLVED", resolutionNote: `Resolved by ${profile.nameEn}` } : x)) },
                  { actorName: profile.nameEn, actorRole: activeRole, action: "QUALITY_ISSUE_RESOLVED", category: "GOVERNANCE", entityRef: q.issueNo, summary: `Resolved ${q.issueNo} (${q.affectedOffice}).` },
                ),
              );
              toast.success(`Resolved ${q.issueNo}.`);
            }}
            className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <CheckCircle2 className="size-3" /> Resolve
          </button>
        )}
      </div>
    ) },
  ];

  const recCols: DataTableColumn<ReconciliationItem>[] = [
    { key: "sys", label: "External System", accessor: (r) => r.externalSystem, render: (r) => <div><div className="font-bold text-xs">{r.externalSystem}</div><div className="text-[10.5px] text-muted-foreground">{r.gov360Source}</div></div> },
    { key: "metric", label: "Metric", accessor: (r) => r.metricName, render: (r) => <span className="text-xs font-semibold">{r.metricName}</span> },
    { key: "vals", label: "Gov360 vs Ext", accessor: (r) => r.gov360Value, render: (r) => <span className="tabular-nums text-xs"><strong>{r.gov360Value}</strong> vs {r.externalValue}</span> },
    { key: "var", label: "Variance", accessor: (r) => r.variance, render: (r) => <span className={`tabular-nums font-bold text-xs ${r.variance !== 0 ? "text-amber-700" : "text-success"}`}>{r.variance} ({r.variancePct}%)</span> },
    { key: "status", label: "Status / View", accessor: (r) => r.status, render: (r) => (
      <div className="inline-flex items-center gap-1.5">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === "MATCHED" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-800"}`}>{r.status.replace(/_/g, " ")}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewingRec(r); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
      </div>
    ) },
  ];

  const audCols: DataTableColumn<MisAuditLog>[] = [
    { key: "ts", label: "Timestamp", sortable: true, accessor: (a) => a.timestamp, render: (a) => <span className="tabular-nums text-[11px] text-muted-foreground">{a.timestamp.slice(0, 19).replace("T", " ")}</span> },
    { key: "actor", label: "Actor", accessor: (a) => `${a.actorName} ${a.actorRole}`, render: (a) => <div className="text-xs"><strong>{a.actorName}</strong> ({a.actorRole})</div> },
    { key: "cat", label: "Category", accessor: (a) => a.category, render: (a) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{a.category}</span> },
    { key: "act", label: "Action / Ref", accessor: (a) => `${a.action} ${a.entityRef}`, render: (a) => <span className="font-mono font-bold text-primary text-[11px]">{a.action} • {a.entityRef}</span> },
    { key: "sum", label: "Summary / View", accessor: (a) => a.summary, render: (a) => (
      <div className="inline-flex items-center justify-between gap-2 w-full">
        <span className="text-xs text-muted-foreground truncate max-w-xs">{a.summary}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewingAudit(a); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0">
          <Eye className="size-3" /> View
        </button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "কেপিআই ও ডেটা শাসন" : "KPI & Data Governance" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "kpi-catalogue"
            ? { label: "Add KPI Definition (Form #1)", icon: Plus, onClick: () => setKpiOpen(true) }
            : canWrite && sub === "sources"
              ? { label: "Register Source (Form #11)", icon: Plus, onClick: () => setSrcOpen(true) }
              : canWrite && sub === "quality"
                ? { label: "Log Quality Issue (Form #12)", icon: Plus, onClick: () => setQiOpen(true) }
                : canWrite && sub === "reconciliation"
                  ? { label: "New Reconciliation (Form #13)", icon: Plus, onClick: () => setRecOpen(true) }
                  : undefined
        }
      />

      {sub === "sources" ? (
        <DataTable columns={srcCols} data={db.sources} exportFilename="mis-data-sources" />
      ) : sub === "quality" ? (
        <DataTable columns={qiCols} data={db.qualityIssues} exportFilename="mis-quality-issues" />
      ) : sub === "reconciliation" ? (
        <DataTable columns={recCols} data={db.reconciliations} exportFilename="mis-reconciliations" />
      ) : sub === "audit" ? (
        <DataTable columns={audCols} data={db.auditLogs} exportFilename="mis-audit-trail" />
      ) : sub === "data-submission-import" ? (
        <div className="space-y-3">
          {canWrite && (
            <div className="rounded-xl bg-card border border-border/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">Upload external CSV batch summary (iBAS++ / e-GP / GEMS / Field Excel) — logged to immutable audit trail.</span>
              <label className="h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Plus className="size-3.5" /> Import CSV Batch
                <input
                  type="file"
                  accept=".csv,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    updateMisDb((curr) =>
                      appendMisAuditLog(curr, {
                        actorName: profile.nameEn,
                        actorRole: activeRole,
                        action: "CSV_BATCH_IMPORTED",
                        category: "GOVERNANCE",
                        entityRef: f.name,
                        summary: `Imported batch file ${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB).`,
                      }),
                    );
                    toast.success(`Imported ${f.name} and logged to audit trail.`);
                  }}
                />
              </label>
            </div>
          )}
          <DataTable
            columns={[
              { key: "name", label: "Division / District", accessor: (r) => r.nameEn, render: (r) => <div><div className="font-bold text-xs">{r.nameEn}</div><div className="text-[10px] text-muted-foreground font-mono">BBS {r.bbsGeoCode}</div></div> },
              { key: "off", label: "Offices Reported", accessor: (r) => r.reportedOffices, render: (r) => <span className="tabular-nums font-bold text-xs">{r.reportedOffices} / {r.totalOffices}</span> },
              { key: "n", label: "Records (n)", accessor: (r) => r.denominator, render: (r) => <span className="tabular-nums text-xs">{r.denominator.toLocaleString("en-IN")}</span> },
              { key: "fresh", label: "Submission Health", accessor: (r) => r.freshness, render: (r) => <DataFreshnessPill state={r.freshness} language={language} /> },
            ]}
            data={db.gisRegions}
            exportFilename="mis-data-submissions"
          />
        </div>
      ) : sub === "period-close-restatement" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl bg-card border border-border/80 p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <strong className="text-sm">FY 2026–27 Q1 (Jul–Sep 2026)</strong>
              <span className="px-2 py-0.5 rounded-full bg-slate-500/15 text-slate-700 font-bold text-[10px] inline-flex items-center gap-1"><Lock className="size-3" /> LOCKED</span>
            </div>
            <p className="text-muted-foreground">Closed on 2026-10-18 after iBAS++ &amp; D-Nothi reconciliation.</p>
          </div>
          <div className="rounded-2xl bg-card border border-border/80 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <strong className="text-sm">FY 2026–27 Q2 (Oct–Dec 2026)</strong>
              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center gap-1 ${q2Locked ? "bg-slate-500/15 text-slate-700" : "bg-emerald-500/15 text-emerald-700"}`}>
                {q2Locked ? <Lock className="size-3" /> : <Unlock className="size-3" />} {q2Locked ? "LOCKED" : "OPEN"}
              </span>
            </div>
            <p className="text-muted-foreground">Reconcile remaining variances before locking Q2 for Secretary sign-off.</p>
            {canWrite && (
              <button
                type="button"
                onClick={async () => {
                  const next = !q2Locked;
                  const ok = await confirm({
                    title: next ? "Lock FY 2026–27 Q2 reporting period?" : "Reopen FY 2026–27 Q2 reporting period?",
                    confirmLabel: next ? "Yes, Lock Period" : "Yes, Reopen",
                    variant: next ? "destructive" : "default",
                  });
                  if (!ok) return;
                  setQ2Locked(next);
                  updateMisDb((curr) =>
                    appendMisAuditLog(curr, { actorName: profile.nameEn, actorRole: activeRole, action: next ? "PERIOD_LOCKED" : "PERIOD_REOPENED", category: "GOVERNANCE", entityRef: "FY2026-27-Q2", summary: `${next ? "Locked" : "Reopened"} FY 2026-27 Q2 reporting period.` }),
                  );
                  toast.success(`FY 2026–27 Q2 ${next ? "locked" : "reopened"}.`);
                }}
                className="h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {q2Locked ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />}
                {q2Locked ? "Reopen Q2 Period" : "Lock Q2 Period"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <DataTable columns={kpiCols} data={db.kpis} exportFilename="mis-kpi-dictionary" onRowClick={(k) => setInspectKpi(k)} />
      )}

      <KpiDefinitionModal kpi={inspectKpi} snapshot={inspectKpi ? db.snapshots.find((s) => s.kpiId === inspectKpi.id) : null} onClose={() => setInspectKpi(null)} />

      {/* Form #1: KPI Definition (Add or Edit with auto version bump) */}
      <ViewModal open={kpiOpen} onOpenChange={(o) => { if (!o) { setKpiOpen(false); setEditingKpi(null); } }} title={editingKpi ? `Edit KPI ${editingKpi.kpiCode} (bumps v${editingKpi.version} → v${editingKpi.version + 1})` : "Add KPI Dictionary Entry (Form #1)"} size="lg">
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="KPI Code *" value={kCode} onChange={(e) => setKCode(e.target.value)} />
            <FormSelect label="Source Module" value={kSource} onChange={(e) => setKSource(e.target.value as MisSourceModule)} options={MIS_SOURCE_MODULES.map((m) => ({ value: m.code, label: m.labelEn }))} />
            <FormInput label="Name (English) *" value={kNameEn} onChange={(e) => setKNameEn(e.target.value)} />
            <FormInput label="Name (Bangla)" value={kNameBn} onChange={(e) => setKNameBn(e.target.value)} />
            <FormSelect label="Unit" value={kUnit} onChange={(e) => setKUnit(e.target.value as KpiDefinition["unit"])} options={[{ value: "PERCENT", label: "Percent" }, { value: "COUNT", label: "Count" }, { value: "DAYS", label: "Days" }, { value: "BDT", label: "BDT" }, { value: "SCORE", label: "Score" }]} />
            <FormSelect label="Classification" value={kCls} onChange={(e) => setKCls(e.target.value as DataClassification)} options={[{ value: "PUBLIC", label: "PUBLIC" }, { value: "INTERNAL", label: "INTERNAL" }, { value: "CONFIDENTIAL", label: "CONFIDENTIAL" }]} />
            <FormInput label="Target Value" type="number" value={kTarget} onChange={(e) => setKTarget(e.target.value)} />
            <FormInput label="Formula Expression *" value={kFormula} onChange={(e) => setKFormula(e.target.value)} placeholder="e.g. (OnTime / Total) * 100" />
          </div>
          <FormTextarea label="Definition (min 15 chars) *" value={kDef} onChange={(e) => setKDef(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setKpiOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!kNameEn.trim() || !kFormula.trim() || kDef.trim().length < 15) { toast.error("Name, formula, and definition (min 15 chars) are required."); return; }
                const target = Number(kTarget) || 0;
                if (editingKpi) {
                  const nextVer = editingKpi.version + 1;
                  updateMisDb((curr) =>
                    appendMisAuditLog(
                      {
                        ...curr,
                        kpis: curr.kpis.map((x) =>
                          x.id === editingKpi.id
                            ? { ...x, version: nextVer, nameEn: kNameEn.trim(), nameBn: kNameBn.trim() || kNameEn.trim(), definition: kDef.trim(), formulaExpression: kFormula.trim(), unit: kUnit, sourceModule: kSource, classification: kCls, targetValue: target, amberThreshold: Math.round(target * 0.9), redThreshold: Math.round(target * 0.75) }
                            : x,
                        ),
                      },
                      { actorName: profile.nameEn, actorRole: activeRole, action: "KPI_DEFINITION_VERSIONED", category: "DEFINITION", entityRef: `${editingKpi.kpiCode} v${nextVer}`, summary: `Edited definition & bumped ${editingKpi.kpiCode} to v${nextVer}.` },
                    ),
                  );
                  toast.success(`Updated ${editingKpi.kpiCode} to v${nextVer}.`);
                  setEditingKpi(null);
                  setKpiOpen(false);
                  return;
                }
                const kpi: KpiDefinition = {
                  id: `kpi-${Date.now()}`, kpiCode: kCode.trim(), version: 1, nameEn: kNameEn.trim(), nameBn: kNameBn.trim() || kNameEn.trim(),
                  definition: kDef.trim(), formulaExpression: kFormula.trim(), unit: kUnit, statMethod: "RATIO", sourceModule: kSource,
                  refreshFrequency: "MONTHLY", ownerUnit: "MIS & Data Steward Cell", polarity: "HIGHER_BETTER", targetValue: target,
                  amberThreshold: Math.round(target * 0.9), redThreshold: Math.round(target * 0.75), dimensions: ["Division"],
                  classification: kCls, effectiveFrom: new Date().toISOString().slice(0, 10),
                };
                updateMisDb((curr) => appendMisAuditLog({ ...curr, kpis: [kpi, ...curr.kpis] }, { actorName: profile.nameEn, actorRole: activeRole, action: "KPI_CREATED", category: "DEFINITION", entityRef: kpi.kpiCode, summary: `Created KPI ${kpi.kpiCode} v1 (${kCls}).` }));
                toast.success(`Added ${kpi.kpiCode}.`);
                setKpiOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save KPI
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #11: Data Source */}
      <ViewModal open={srcOpen} onOpenChange={(o) => !o && setSrcOpen(false)} title="Register Data Source (Form #11)">
        <div className="space-y-3 text-xs">
          <FormInput label="Source Name *" value={sName} onChange={(e) => setSName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Type" value={sType} onChange={(e) => setSType(e.target.value as DataSourceRecord["sourceType"])} options={[{ value: "GOV360_MODULE", label: "Gov360 Module" }, { value: "NATIONAL_SYSTEM", label: "National System" }, { value: "MANUAL_UPLOAD", label: "Manual Upload" }, { value: "SURVEY", label: "Survey" }]} />
            <FormInput label="Stale SLA (Hours)" type="number" value={sSla} onChange={(e) => setSSla(e.target.value)} />
          </div>
          <FormInput label="Steward Officer *" value={sSteward} onChange={(e) => setSSteward(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSrcOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!sName.trim()) { toast.error("Source name is required."); return; }
                const entry: DataSourceRecord = { id: `src-${Date.now()}`, sourceName: sName.trim(), sourceType: sType, sourceModule: "EXTERNAL", stewardOfficer: sSteward.trim(), expectedCadence: "Daily", slaStaleHours: Math.max(1, Number(sSla) || 24), freshness: "FRESH", lastSyncAt: new Date().toISOString(), completenessPct: 100, linkedKpiIds: [] };
                updateMisDb((curr) => appendMisAuditLog({ ...curr, sources: [entry, ...curr.sources] }, { actorName: profile.nameEn, actorRole: activeRole, action: "SOURCE_REGISTERED", category: "GOVERNANCE", entityRef: entry.sourceName, summary: `Registered data source ${entry.sourceName}.` }));
                toast.success("Data source registered.");
                setSrcOpen(false);
                setSName("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Register
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #12: Quality Issue */}
      <ViewModal open={qiOpen} onOpenChange={(o) => !o && setQiOpen(false)} title="Log Data Quality Issue (Form #12)">
        <div className="space-y-3 text-xs">
          <FormSelect label="Issue Type" value={qType} onChange={(e) => setQType(e.target.value as DataQualityIssue["issueType"])} options={[{ value: "MISSING_OFFICE", label: "Missing Office Data" }, { value: "STALE_FEED", label: "Stale Feed" }, { value: "SUM_MISMATCH", label: "Sum Mismatch" }, { value: "SUDDEN_SPIKE", label: "Sudden Spike" }, { value: "SCHEMA_ERROR", label: "Schema Error" }]} />
          <FormInput label="Affected Office *" value={qOffice} onChange={(e) => setQOffice(e.target.value)} />
          <FormTextarea label="Description *" value={qDesc} onChange={(e) => setQDesc(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setQiOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!qOffice.trim() || !qDesc.trim()) { toast.error("Office and description are required."); return; }
                const issueNo = `DQ-${new Date().getFullYear()}-${String(db.qualityIssues.length + 1).padStart(3, "0")}`;
                const entry: DataQualityIssue = { id: `qi-${Date.now()}`, issueNo, issueType: qType, sourceId: db.sources[0]?.id || "src-1", affectedOffice: qOffice.trim(), description: qDesc.trim(), impactedKpiIds: [], assignedTo: profile.nameEn, dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), status: "OPEN", createdAt: new Date().toISOString().slice(0, 10) };
                updateMisDb((curr) => appendMisAuditLog({ ...curr, qualityIssues: [entry, ...curr.qualityIssues] }, { actorName: profile.nameEn, actorRole: activeRole, action: "QUALITY_ISSUE_LOGGED", category: "GOVERNANCE", entityRef: issueNo, summary: `Logged ${qType} at ${qOffice}.` }));
                toast.success(`Logged ${issueNo}.`);
                setQiOpen(false);
                setQDesc("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Log Issue
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #13: Reconciliation */}
      <ViewModal open={recOpen} onOpenChange={(o) => !o && setRecOpen(false)} title="Cross-System Reconciliation (Form #13)">
        <div className="space-y-3 text-xs">
          <FormSelect label="External System" value={rExt} onChange={(e) => setRExt(e.target.value)} options={EXTERNAL_SYSTEMS.map((s) => ({ value: s, label: s }))} />
          <FormInput label="Metric Name *" value={rMetric} onChange={(e) => setRMetric(e.target.value)} placeholder="e.g. Total Active Posts" />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Gov360 Value" type="number" value={rGov} onChange={(e) => setRGov(e.target.value)} />
            <FormInput label="External System Value" type="number" value={rExtVal} onChange={(e) => setRExtVal(e.target.value)} />
          </div>
          <FormTextarea label="Variance Explanation (required if variance ≠ 0)" value={rNote} onChange={(e) => setRNote(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRecOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!rMetric.trim()) { toast.error("Metric name is required."); return; }
                const res = saveReconciliation({ gov360Source: "Gov360 ERP", externalSystem: rExt, period: `FY ${db.settings.defaultFiscalYear} ${db.settings.defaultQuarter}`, metricName: rMetric.trim(), gov360Value: Number(rGov) || 0, externalValue: Number(rExtVal) || 0, varianceExplanation: rNote.trim() || undefined, authoritativeFigure: "GOV360" }, profile.nameEn, activeRole);
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Reconciliation saved.");
                setRecOpen(false);
                setRMetric("");
                setRNote("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Reconciliation
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Official Printable Reconciliation Sheet */}
      <GovRecordViewModal
        open={Boolean(viewingRec)}
        onClose={() => setViewingRec(null)}
        title={viewingRec ? `${viewingRec.externalSystem} — Reconciliation Statement` : "Reconciliation"}
        formTitle="ক্রস-সিস্টেম মিলকরণ বিবরণী / Reconciliation Sheet (Form #13)"
        refNo={viewingRec ? `REC-${viewingRec.externalSystem.replace(/[^A-Z0-9]/gi, "")}` : "—"}
        date={viewingRec?.period}
        classification="INTERNAL"
        sections={
          viewingRec
            ? [
                {
                  title: "System Comparison",
                  fields: [
                    { label: "Gov360 Source", value: viewingRec.gov360Source },
                    { label: "External National System", value: viewingRec.externalSystem },
                    { label: "Metric Name", value: viewingRec.metricName, fullWidth: true },
                    { label: "Gov360 Value", value: String(viewingRec.gov360Value), mono: true },
                    { label: "External Value", value: String(viewingRec.externalValue), mono: true },
                    { label: "Variance", value: `${viewingRec.variance} (${viewingRec.variancePct}%)` },
                    { label: "Authoritative Figure", value: viewingRec.authoritativeFigure },
                    { label: "Status", value: viewingRec.status.replace(/_/g, " ") },
                    { label: "Approved By", value: viewingRec.approvedBy || "Pending Review" },
                  ],
                },
              ]
            : []
        }
        notesTitle="Variance Explanation"
        notes={viewingRec?.varianceExplanation}
        extraFooter={
          canWrite && viewingRec?.status === "PENDING_REVIEW" ? (
            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({ title: `Approve reconciliation for ${viewingRec.metricName}?`, confirmLabel: "Yes, Approve" });
                if (!ok) return;
                updateMisDb((curr) =>
                  appendMisAuditLog(
                    { ...curr, reconciliations: curr.reconciliations.map((x) => (x.id === viewingRec.id ? { ...x, status: "VARIANCE_EXPLAINED", approvedBy: profile.nameEn } : x)) },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "RECONCILIATION_APPROVED", category: "GOVERNANCE", entityRef: viewingRec.externalSystem, summary: `Approved reconciliation for ${viewingRec.metricName}.` },
                  ),
                );
                toast.success("Reconciliation approved.");
                setViewingRec(null);
              }}
              className="h-9 px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="size-3.5" /> Approve Reconciliation
            </button>
          ) : undefined
        }
      />

      {/* Official Data Source Register Sheet */}
      <GovRecordViewModal
        open={Boolean(viewingSrc)}
        onClose={() => setViewingSrc(null)}
        title={viewingSrc ? `${viewingSrc.sourceName} — Source Profile` : "Data Source"}
        formTitle="ডেটা উৎস নিবন্ধনপত্র / Data Source Register Sheet (Form #11)"
        refNo={viewingSrc?.id.toUpperCase() || "—"}
        date={viewingSrc?.lastSyncAt.slice(0, 10)}
        classification="INTERNAL"
        sections={
          viewingSrc
            ? [
                {
                  title: "Source Metadata & SLA",
                  fields: [
                    { label: "Source Name", value: viewingSrc.sourceName, fullWidth: true },
                    { label: "Source Type", value: viewingSrc.sourceType },
                    { label: "Module", value: viewingSrc.sourceModule },
                    { label: "Steward Officer", value: viewingSrc.stewardOfficer },
                    { label: "Refresh Cadence", value: `${viewingSrc.expectedCadence} (SLA ${viewingSrc.slaStaleHours}h)` },
                    { label: "Health / Completeness", value: `${viewingSrc.freshness} • ${viewingSrc.completenessPct}%` },
                    { label: "Linked KPIs", value: viewingSrc.linkedKpiIds.join(", ") || "None", mono: true },
                  ],
                },
              ]
            : []
        }
        notesTitle="Known Limitations"
        notes={viewingSrc?.knownLimitations}
        preparedBy={viewingSrc?.stewardOfficer || profile.nameEn}
      />

      {/* Official Data Quality Issue Sheet */}
      <GovRecordViewModal
        open={Boolean(viewingQi)}
        onClose={() => setViewingQi(null)}
        title={viewingQi ? `${viewingQi.issueNo} — Quality Issue Report` : "Quality Issue"}
        formTitle="ডেটা মান সমস্যা প্রতিবেদন / Data Quality Issue Log (Form #12)"
        refNo={viewingQi?.issueNo || "—"}
        date={viewingQi?.createdAt}
        classification="INTERNAL"
        sections={
          viewingQi
            ? [
                {
                  title: "Issue Details",
                  fields: [
                    { label: "Issue Type", value: viewingQi.issueType.replace(/_/g, " ") },
                    { label: "Status", value: viewingQi.status },
                    { label: "Affected Office", value: viewingQi.affectedOffice },
                    { label: "Assigned To", value: viewingQi.assignedTo },
                    { label: "Due Date", value: viewingQi.dueDate },
                    { label: "Impacted KPIs", value: viewingQi.impactedKpiIds.join(", ") || "None", mono: true },
                    { label: "Resolution Note", value: viewingQi.resolutionNote || "Pending resolution", fullWidth: true },
                  ],
                },
              ]
            : []
        }
        notesTitle="Detailed Description"
        notes={viewingQi?.description}
      />

      {/* Official Immutable Audit Log Entry Sheet */}
      <GovRecordViewModal
        open={Boolean(viewingAudit)}
        onClose={() => setViewingAudit(null)}
        title="Immutable Audit Log Record"
        formTitle="অপরিবর্তনীয় অডিট রেকর্ড / Official Audit Trail Entry"
        refNo={viewingAudit?.entityRef || "—"}
        date={viewingAudit?.timestamp.slice(0, 19).replace("T", " ")}
        classification="CONFIDENTIAL"
        sections={
          viewingAudit
            ? [
                {
                  title: "Audit Event Verification",
                  fields: [
                    { label: "Event ID", value: viewingAudit.id, mono: true },
                    { label: "Category", value: viewingAudit.category },
                    { label: "Actor Name", value: viewingAudit.actorName },
                    { label: "Actor Role", value: viewingAudit.actorRole },
                    { label: "Action Code", value: viewingAudit.action, mono: true },
                    { label: "Entity Reference", value: viewingAudit.entityRef, mono: true },
                  ],
                },
              ]
            : []
        }
        notesTitle="Audit Event Summary"
        notes={viewingAudit?.summary}
      />
    </div>
  );
}
