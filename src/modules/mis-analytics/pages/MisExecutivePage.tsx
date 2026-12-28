import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  FileText,
  Globe2,
  MessageSquare,
  Plus,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { DataFreshnessPill } from "@/components/shared/feedback/DataFreshnessPill";
import { TrafficLightBadge } from "@/components/shared/feedback/TrafficLightBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import {
  MIS_FISCAL_YEARS,
  MIS_QUARTERS,
  ROOT_CAUSE_CATEGORIES,
} from "../constants/misConstants";
import { DrilldownRecordDrawer } from "../components/DrilldownRecordDrawer";
import { KpiDefinitionModal } from "../components/KpiDefinitionModal";
import { MeetingBriefPrintView } from "../components/MeetingBriefPrintView";
import { useMisDb } from "../hooks/useMisDb";
import {
  generateBriefPack,
  markExplanationReviewed,
  submitRedException,
} from "../services/misService";
import { formatKpiValue } from "../utils/statEngine";
import type { DrilldownRecord } from "../types/analytics.types";
import type { ExceptionExplanation, KpiDefinition, KpiSnapshot } from "../types/kpi.types";
import type { MeetingBriefPack } from "../types/report.types";

interface MisExecutivePageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisExecutivePage({ currentPath, onNavigate }: MisExecutivePageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useMisDb();

  const sub = currentPath.split("/").pop() || "overview";

  const [fy, setFy] = useState(db.settings.defaultFiscalYear);
  const [quarter, setQuarter] = useState(db.settings.defaultQuarter);
  const [bdtMode, setBdtMode] = useState<"LAKH_CRORE" | "NUMERIC">(db.settings.numberFormat);

  // Inspectors
  const [inspectKpi, setInspectKpi] = useState<KpiDefinition | null>(null);
  const [drillKpi, setDrillKpi] = useState<KpiDefinition | null>(null);
  const [previewPack, setPreviewPack] = useState<MeetingBriefPack | null>(null);

  // Form #4: Red-KPI Exception Explanation Modal
  const [expTarget, setExpTarget] = useState<KpiDefinition | null>(null);
  const [expCat, setExpCat] = useState<ExceptionExplanation["rootCauseCategory"]>("STAFF_SHORTAGE");
  const [expCause, setExpCause] = useState("");
  const [expAction, setExpAction] = useState("");
  const [expDate, setExpDate] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [expEscalation, setExpEscalation] = useState("");
  const [expSpawnAction, setExpSpawnAction] = useState(true);

  // Form #9: Meeting Brief Pack Generator Modal
  const [briefOpen, setBriefOpen] = useState(false);
  const [briefType, setBriefType] = useState<MeetingBriefPack["meetingType"]>("MONTHLY_COORDINATION");
  const [briefDate, setBriefDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [briefChair, setBriefChair] = useState(`${profile.nameEn} (Secretary)`);
  const [briefIncRed, setBriefIncRed] = useState(true);
  const [briefIncAct, setBriefIncAct] = useState(true);

  const topKpis = useMemo(
    () =>
      db.settings.topKpiIds
        .map((id) => ({
          kpi: db.kpis.find((k) => k.id === id),
          snap: db.snapshots.find((s) => s.kpiId === id),
        }))
        .filter((x): x is { kpi: KpiDefinition; snap: KpiSnapshot } => Boolean(x.kpi && x.snap)),
    [db.kpis, db.snapshots, db.settings.topKpiIds],
  );

  const freshSources = db.sources.filter((s) => s.freshness === "FRESH" || s.freshness === "LIVE").length;
  const staleSources = db.sources.length - freshSources;

  const redRows = useMemo(
    () =>
      db.snapshots
        .filter((s) => s.status === "RED" || s.status === "AMBER")
        .map((s) => ({
          id: s.id,
          snap: s,
          kpi: db.kpis.find((k) => k.id === s.kpiId)!,
          exp: db.explanations.find((e) => e.kpiId === s.kpiId),
        }))
        .filter((r) => Boolean(r.kpi))
        .sort((a, b) => (a.snap.status === "RED" ? -1 : 1) - (b.snap.status === "RED" ? -1 : 1)),
    [db.snapshots, db.kpis, db.explanations],
  );

  const divChartData = useMemo(
    () =>
      db.gisRegions
        .filter((r) => r.level === "DIVISION")
        .map((r) => ({
          name: r.nameEn,
          charter: r.charterCompliancePct ?? 0,
          grievance: r.grievanceDisposalPct ?? 0,
        })),
    [db.gisRegions],
  );

  const drillRecords = useMemo<DrilldownRecord[]>(() => {
    if (!drillKpi) return [];
    return [
      { id: "dr-1", refNo: `${drillKpi.sourceModule}-2026-104`, title: `${drillKpi.nameEn} — Dhaka Division Summary`, office: "Dhaka Division", sourceModule: drillKpi.sourceModule, metricValue: formatKpiValue(db.snapshots.find((s) => s.kpiId === drillKpi.id)?.value ?? null, drillKpi.unit, bdtMode), ageDays: 4, status: "ACTIVE", deepLink: "/mis/gis/map" },
      { id: "dr-2", refNo: `${drillKpi.sourceModule}-2026-109`, title: `${drillKpi.nameEn} — Chattogram Wing`, office: "Chattogram Division", sourceModule: drillKpi.sourceModule, metricValue: formatKpiValue(db.snapshots.find((s) => s.kpiId === drillKpi.id)?.priorPeriodValue ?? null, drillKpi.unit, bdtMode), ageDays: 9, status: "PENDING", deepLink: "/mis/gis/map" },
      { id: "dr-3", refNo: `${drillKpi.sourceModule}-2026-118`, title: `${drillKpi.nameEn} — Rajshahi District Office`, office: "Rajshahi District", sourceModule: drillKpi.sourceModule, metricValue: "Check Source", ageDays: 14, status: "REVIEW", deepLink: "/mis/gis/map" },
    ];
  }, [drillKpi, db.snapshots, bdtMode]);

  const excCols: DataTableColumn<(typeof redRows)[number]>[] = [
    {
      key: "kpi",
      label: "KPI",
      accessor: (r) => `${r.kpi.kpiCode} ${r.kpi.nameEn}`,
      render: (r) => (
        <div>
          <div className="font-mono font-bold text-primary text-xs">{r.kpi.kpiCode}</div>
          <div className="font-bold text-xs text-foreground">{isBn ? r.kpi.nameBn : r.kpi.nameEn}</div>
        </div>
      ),
    },
    {
      key: "val",
      label: "Actual / Target",
      accessor: (r) => r.snap.value ?? -1,
      render: (r) => (
        <div className="text-xs tabular-nums">
          <strong className={r.snap.status === "RED" ? "text-destructive" : "text-amber-700"}>
            {formatKpiValue(r.snap.value, r.kpi.unit, bdtMode)}
          </strong>{" "}
          / {formatKpiValue(r.kpi.targetValue, r.kpi.unit, bdtMode)}
          <div className="text-[10px] text-muted-foreground">n = {r.snap.denominator.toLocaleString("en-IN")}</div>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      accessor: (r) => r.snap.status,
      render: (r) => <TrafficLightBadge status={r.snap.status} language={language} compact />,
    },
    {
      key: "exp",
      label: "Explanation",
      accessor: (r) => (r.exp ? (r.exp.reviewed ? "REVIEWED" : "SUBMITTED") : "PENDING"),
      render: (r) =>
        r.exp ? (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.exp.reviewed ? "bg-success/15 text-success" : "bg-sky-500/15 text-sky-700"}`}>
            {r.exp.reviewed ? "Reviewed" : "Submitted"}
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-destructive/12 text-destructive text-[10px] font-bold">
            Required
          </span>
        ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setInspectKpi(r.kpi);
            }}
            className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> Inspect
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpTarget(r.kpi);
                setExpCause(r.exp?.detailedCause || "");
                setExpAction(r.exp?.correctiveAction || "");
              }}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <MessageSquare className="size-3" /> Explain
            </button>
          )}
          {canWrite && r.exp && !r.exp.reviewed && (
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                const ok = await confirm({ title: `Close red-KPI exception for ${r.kpi.kpiCode}?`, description: "Marks this exception reviewed and logs it to the audit trail.", confirmLabel: "Yes, Close" });
                if (!ok) return;
                const res = markExplanationReviewed(r.kpi.id, profile.nameEn, activeRole);
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Reviewed exception for ${r.kpi.kpiCode}.`);
              }}
              className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="size-3" /> Close
            </button>
          )}
        </div>
      ),
    },
  ];

  const publicKpis = useMemo(() => db.kpis.filter((k) => k.classification === "PUBLIC"), [db.kpis]);

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "নির্বাহী কমান্ড" : "Executive Command" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && (sub === "overview" || sub === "meeting-pack")
            ? { label: "Create Brief Pack (Form #9)", icon: Plus, onClick: () => setBriefOpen(true) }
            : undefined
        }
      />

      {sub === "exceptions" ? (
        <DataTable columns={excCols} data={redRows} exportFilename="mis-red-kpi-exceptions" />
      ) : sub === "meeting-pack" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {db.briefPacks.map((bp) => (
            <div key={bp.id} className="rounded-2xl bg-card border border-border/80 p-4 space-y-3 shadow-xs text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono font-bold text-primary">{bp.packNo}</div>
                  <div className="font-extrabold text-sm text-foreground">{bp.meetingType.replace(/_/g, " ")}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">{bp.period}</span>
              </div>
              <div className="space-y-1 text-muted-foreground">
                <div>Date: <strong className="text-foreground tabular-nums">{bp.meetingDate}</strong></div>
                <div>Chair: <strong className="text-foreground">{bp.chairperson}</strong></div>
                <div>Modules: <strong className="text-foreground">{bp.includedModules.length} included</strong></div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPack(bp)}
                className="w-full h-8 rounded-lg bg-primary text-primary-foreground font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5" /> Open A4 Print Pack
              </button>
            </div>
          ))}
        </div>
      ) : sub === "public-preview" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2 font-semibold">
            <span className="inline-flex items-center gap-2">
              <Globe2 className="size-4 shrink-0" />
              Only PUBLIC-classified KPIs appear here (small-cell &lt;5 suppressed, zero PII).
            </span>
            <button
              type="button"
              onClick={() => onNavigate("/public/mis/service-performance")}
              className="h-7 px-3 rounded-lg bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
            >
              Open Live Public Portal →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicKpis.map((k) => {
              const sn = db.snapshots.find((s) => s.kpiId === k.id);
              return (
                <div key={k.id} className="rounded-2xl bg-card border border-border/80 p-4 space-y-2 shadow-xs text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-primary text-[11px]">{k.kpiCode}</span>
                    {sn && <TrafficLightBadge status={sn.status} language={language} compact />}
                  </div>
                  <div className="font-bold text-sm text-foreground">{isBn ? k.nameBn : k.nameEn}</div>
                  <div className="text-xl font-extrabold text-primary tabular-nums">
                    {sn ? formatKpiValue(sn.value, k.unit, bdtMode) : "No Data"}
                  </div>
                  <div className="text-[10.5px] text-muted-foreground">
                    Target: {formatKpiValue(k.targetValue, k.unit, bdtMode)} • n = {sn?.denominator.toLocaleString("en-IN") ?? 0}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Top Control Strip */}
          <div className="rounded-2xl bg-card border border-border/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-36">
                <FormSelect label="" value={fy} onChange={(e) => setFy(e.target.value)} options={MIS_FISCAL_YEARS.map((y) => ({ value: y, label: `FY ${y}` }))} />
              </div>
              <div className="w-40">
                <FormSelect label="" value={quarter} onChange={(e) => setQuarter(e.target.value as "Q1" | "Q2" | "Q3" | "Q4")} options={MIS_QUARTERS.map((q) => ({ value: q.code, label: q.labelEn }))} />
              </div>
              <button
                type="button"
                onClick={() => setBdtMode((m) => (m === "LAKH_CRORE" ? "NUMERIC" : "LAKH_CRORE"))}
                className="h-9 px-3 rounded-lg border border-border bg-muted/30 hover:bg-muted text-xs font-bold cursor-pointer"
              >
                BDT: {bdtMode === "LAKH_CRORE" ? "Lakh / Crore" : "Numeric"}
              </button>
            </div>
            <DataFreshnessPill
              state={staleSources > 0 ? "STALE" : "FRESH"}
              label={`${freshSources}/${db.sources.length} Sources Fresh${staleSources > 0 ? ` • ${staleSources} Stale` : ""}`}
            />
          </div>

          {/* Top 6 Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {topKpis.map(({ kpi, snap }) => {
              const displayValue =
                quarter === "Q1" && snap.priorPeriodValue !== undefined
                  ? snap.priorPeriodValue
                  : snap.value;
              return (
                <div
                  key={kpi.id}
                  onClick={() => setDrillKpi(kpi)}
                  className="rounded-2xl bg-card border border-border/80 hover:border-primary/40 p-4 shadow-xs space-y-2.5 cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold text-muted-foreground">
                      {isBn ? kpi.nameBn : kpi.nameEn}
                    </div>
                    <TrafficLightBadge status={snap.status} language={language} compact />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-2xl font-extrabold text-foreground tabular-nums">
                      {formatKpiValue(displayValue, kpi.unit, bdtMode)}
                    </div>
                    <span className="text-[10.5px] text-muted-foreground tabular-nums">
                      {quarter} • Target: {formatKpiValue(kpi.targetValue, kpi.unit, bdtMode)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] text-muted-foreground pt-1 border-t border-border/60">
                    <span>
                      n = {snap.denominator.toLocaleString("en-IN")}
                      {snap.medianValue !== undefined ? ` • Median ${snap.medianValue}d` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectKpi(kpi);
                      }}
                      className="text-primary font-bold hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      <FileText className="size-3" /> Def
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Division Comparison Chart */}
          <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold text-foreground">
                Division-wise Citizen Charter SLA vs Grievance Disposal (%)
              </div>
              <button type="button" onClick={() => onNavigate("/mis/gis/map")} className="text-xs font-bold text-primary hover:underline cursor-pointer">
                Open GIS Map →
              </button>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={divChartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="charter" name="Charter SLA %" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="grievance" name="GRS Disposal %" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Red & Amber Exceptions Strip */}
          <div className="space-y-2">
            <div className="text-sm font-extrabold text-foreground">
              Red &amp; Amber Exceptions ({redRows.filter((r) => r.snap.status === "RED").length} Critical)
            </div>
            <DataTable columns={excCols} data={redRows} exportFilename="mis-executive-exceptions" />
          </div>
        </div>
      )}

      {/* Inspectors */}
      <KpiDefinitionModal
        kpi={inspectKpi}
        snapshot={inspectKpi ? db.snapshots.find((s) => s.kpiId === inspectKpi.id) : null}
        bdtMode={bdtMode}
        language={language}
        onClose={() => setInspectKpi(null)}
      />
      <DrilldownRecordDrawer
        open={Boolean(drillKpi)}
        kpi={drillKpi}
        records={drillRecords}
        onClose={() => setDrillKpi(null)}
        onNavigate={onNavigate}
      />
      <MeetingBriefPrintView
        pack={previewPack}
        kpis={db.kpis}
        snapshots={db.snapshots}
        explanations={db.explanations}
        actions={db.actions}
        onClose={() => setPreviewPack(null)}
      />

      {/* Form #4: Red-KPI Exception Explanation Modal */}
      <ViewModal
        open={Boolean(expTarget)}
        onOpenChange={(o) => !o && setExpTarget(null)}
        title={expTarget ? `Exception Explanation — ${expTarget.kpiCode}` : "Submit Explanation"}
        subtitle="Mandatory before a Red KPI can be marked Reviewed in coordination meetings"
      >
        <div className="space-y-3 text-xs">
          <FormSelect
            label="Root Cause Category *"
            value={expCat}
            onChange={(e) => setExpCat(e.target.value as ExceptionExplanation["rootCauseCategory"])}
            options={ROOT_CAUSE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
          />
          <FormTextarea label="Detailed Root Cause (min 15 chars) *" value={expCause} onChange={(e) => setExpCause(e.target.value)} />
          <FormTextarea label="Corrective Action (min 10 chars) *" value={expAction} onChange={(e) => setExpAction(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Expected Recovery Date *" type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} />
            <FormInput label="Escalation Support Needed" value={expEscalation} onChange={(e) => setExpEscalation(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={expSpawnAction} onChange={(e) => setExpSpawnAction(e.target.checked)} className="size-4 accent-primary" />
            <span>Automatically spawn a tracked Follow-Up Action</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!expTarget) return;
                const res = submitRedException({
                  kpiId: expTarget.id,
                  period: `FY ${fy} ${quarter}`,
                  rootCauseCategory: expCat,
                  detailedCause: expCause,
                  correctiveAction: expAction,
                  expectedRecoveryDate: expDate,
                  escalationSupportNeeded: expEscalation,
                  createFollowUpAction: expSpawnAction,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Explanation saved for ${expTarget.kpiCode}.`);
                setExpTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Submit Explanation
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #9: Meeting Brief Pack Generator */}
      <ViewModal open={briefOpen} onOpenChange={(o) => !o && setBriefOpen(false)} title="Generate Executive Brief & Meeting Pack (Form #9)">
        <div className="space-y-3 text-xs">
          <FormSelect
            label="Meeting Type *"
            value={briefType}
            onChange={(e) => setBriefType(e.target.value as MeetingBriefPack["meetingType"])}
            options={[
              { value: "MONTHLY_COORDINATION", label: "Monthly Coordination Meeting" },
              { value: "ADP_REVIEW", label: "Monthly ADP Review" },
              { value: "GPMS_QUARTERLY", label: "GPMS Quarterly Review" },
              { value: "SECRETARY_BRIEF", label: "Ad-hoc Secretary Brief" },
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Meeting Date *" type="date" value={briefDate} onChange={(e) => setBriefDate(e.target.value)} />
            <FormInput label="Chairperson *" value={briefChair} onChange={(e) => setBriefChair(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={briefIncRed} onChange={(e) => setBriefIncRed(e.target.checked)} className="size-4 accent-primary" />
            <span>Include Red-KPI Exceptions &amp; Root Causes</span>
          </label>
          <label className="flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={briefIncAct} onChange={(e) => setBriefIncAct(e.target.checked)} className="size-4 accent-primary" />
            <span>Include Prior Follow-Up Action Tracker</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBriefOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({ title: `Generate brief pack (${briefType})?`, description: "Compiles an official A4 executive meeting brief pack.", confirmLabel: "Yes, Generate" });
                if (!ok) return;
                const res = generateBriefPack(
                  {
                    meetingType: briefType,
                    meetingDate: briefDate,
                    chairperson: briefChair,
                    period: `FY ${fy} ${quarter}`,
                    includedModules: ["EOFFICE", "CITIZEN_PORTAL", "BUDGET", "GRIEVANCE", "PROCUREMENT"],
                    includeRedExceptions: briefIncRed,
                    includePriorActionTracker: briefIncAct,
                    distributionList: ["All Additional Secretaries", "Wing Chiefs"],
                  },
                  profile.nameEn,
                  activeRole,
                );
                if (!res.ok || !res.data) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Generated ${res.data.packNo}!`);
                setBriefOpen(false);
                setPreviewPack(res.data);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Generate &amp; Preview A4
            </button>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
