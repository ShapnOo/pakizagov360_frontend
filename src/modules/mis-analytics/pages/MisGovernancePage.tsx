import { useState } from "react";
import { Eye, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { DataFreshnessPill } from "@/components/shared/feedback/DataFreshnessPill";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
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
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useMisDb();
  const sub = currentPath.split("/").pop() || "kpi-catalogue";

  const [inspectKpi, setInspectKpi] = useState<KpiDefinition | null>(null);

  // Form #1: KPI Dictionary modal
  const [kpiOpen, setKpiOpen] = useState(false);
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
    { key: "view", label: "View", render: (k) => <button type="button" onClick={(e) => { e.stopPropagation(); setInspectKpi(k); }} className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"><Eye className="size-3" /> Def</button> },
  ];

  const srcCols: DataTableColumn<DataSourceRecord>[] = [
    { key: "name", label: "Data Source", accessor: (s) => s.sourceName, render: (s) => <div><div className="font-bold text-xs">{s.sourceName}</div><div className="text-[10.5px] text-muted-foreground">{s.sourceType} • {s.stewardOfficer}</div></div> },
    { key: "cad", label: "Cadence / SLA", accessor: (s) => s.slaStaleHours, render: (s) => <span className="text-xs">{s.expectedCadence} ({s.slaStaleHours}h)</span> },
    { key: "comp", label: "Completeness", accessor: (s) => s.completenessPct, render: (s) => <span className="tabular-nums font-bold text-xs">{s.completenessPct}%</span> },
    { key: "fresh", label: "Health", accessor: (s) => s.freshness, render: (s) => <DataFreshnessPill state={s.freshness} language={language} /> },
  ];

  const qiCols: DataTableColumn<DataQualityIssue>[] = [
    { key: "no", label: "Issue No", accessor: (q) => q.issueNo, render: (q) => <span className="font-mono font-bold text-primary text-xs">{q.issueNo}</span> },
    { key: "type", label: "Type / Office", accessor: (q) => `${q.issueType} ${q.affectedOffice}`, render: (q) => <div><div className="font-bold text-xs">{q.issueType.replace(/_/g, " ")}</div><div className="text-[10.5px] text-muted-foreground">{q.affectedOffice}</div></div> },
    { key: "desc", label: "Description", accessor: (q) => q.description, render: (q) => <span className="text-xs">{q.description}</span> },
    { key: "status", label: "Status", accessor: (q) => q.status, render: (q) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${q.status === "RESOLVED" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-800"}`}>{q.status}</span> },
  ];

  const recCols: DataTableColumn<ReconciliationItem>[] = [
    { key: "sys", label: "External System", accessor: (r) => r.externalSystem, render: (r) => <div><div className="font-bold text-xs">{r.externalSystem}</div><div className="text-[10.5px] text-muted-foreground">{r.gov360Source}</div></div> },
    { key: "metric", label: "Metric", accessor: (r) => r.metricName, render: (r) => <span className="text-xs font-semibold">{r.metricName}</span> },
    { key: "vals", label: "Gov360 vs Ext", accessor: (r) => r.gov360Value, render: (r) => <span className="tabular-nums text-xs"><strong>{r.gov360Value}</strong> vs {r.externalValue}</span> },
    { key: "var", label: "Variance", accessor: (r) => r.variance, render: (r) => <span className={`tabular-nums font-bold text-xs ${r.variance !== 0 ? "text-amber-700" : "text-success"}`}>{r.variance} ({r.variancePct}%)</span> },
    { key: "status", label: "Status", accessor: (r) => r.status, render: (r) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === "MATCHED" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-800"}`}>{r.status.replace(/_/g, " ")}</span> },
  ];

  const audCols: DataTableColumn<MisAuditLog>[] = [
    { key: "ts", label: "Timestamp", sortable: true, accessor: (a) => a.timestamp, render: (a) => <span className="tabular-nums text-[11px] text-muted-foreground">{a.timestamp.slice(0, 19).replace("T", " ")}</span> },
    { key: "actor", label: "Actor", accessor: (a) => `${a.actorName} ${a.actorRole}`, render: (a) => <div className="text-xs"><strong>{a.actorName}</strong> ({a.actorRole})</div> },
    { key: "cat", label: "Category", accessor: (a) => a.category, render: (a) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{a.category}</span> },
    { key: "act", label: "Action / Ref", accessor: (a) => `${a.action} ${a.entityRef}`, render: (a) => <span className="font-mono font-bold text-primary text-[11px]">{a.action} • {a.entityRef}</span> },
    { key: "sum", label: "Summary", accessor: (a) => a.summary, render: (a) => <span className="text-xs text-muted-foreground">{a.summary}</span> },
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
        <div className="rounded-2xl bg-card border border-border/80 p-5 text-xs space-y-2">
          <div className="font-extrabold text-sm">Data Submission &amp; Import Status</div>
          <p className="text-muted-foreground">60 of 64 District offices reported complete Q2 FY 2026–27 data. Use Data Quality Issues to follow up with Bandarban, Panchagarh, and Netrokona.</p>
        </div>
      ) : sub === "period-close-restatement" ? (
        <div className="rounded-2xl bg-card border border-border/80 p-5 text-xs space-y-2">
          <div className="font-extrabold text-sm">Period Close &amp; Restatement Ledger</div>
          <p className="text-muted-foreground">FY 2026–27 Q1 is <strong>LOCKED</strong> (closed 2026-10-18). Q2 is currently <strong>OPEN</strong> for steward reconciliation prior to Secretary sign-off.</p>
        </div>
      ) : (
        <DataTable columns={kpiCols} data={db.kpis} exportFilename="mis-kpi-dictionary" onRowClick={(k) => setInspectKpi(k)} />
      )}

      <KpiDefinitionModal kpi={inspectKpi} snapshot={inspectKpi ? db.snapshots.find((s) => s.kpiId === inspectKpi.id) : null} onClose={() => setInspectKpi(null)} />

      {/* Form #1: KPI Definition */}
      <ViewModal open={kpiOpen} onOpenChange={(o) => !o && setKpiOpen(false)} title="Add KPI Dictionary Entry (Form #1)" size="lg">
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
    </div>
  );
}
