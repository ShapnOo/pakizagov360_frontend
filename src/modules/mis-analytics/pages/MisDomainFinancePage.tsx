import { useMemo, useState } from "react";
import { AlertTriangle, ExternalLink, Eye, FileText } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { TrafficLightBadge } from "@/components/shared/feedback/TrafficLightBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { MIS_SOURCE_MODULES, type MisSourceModule } from "../constants/misConstants";
import { KpiDefinitionModal } from "../components/KpiDefinitionModal";
import { useMisDb } from "../hooks/useMisDb";
import { formatKpiValue } from "../utils/statEngine";
import type { AdpProjectMetric } from "../types/analytics.types";
import type { KpiDefinition } from "../types/kpi.types";

const SUB_META: Record<string, { titleEn: string; titleBn: string; source: MisSourceModule }> = {
  revenue: { titleEn: "Revenue & Collection", titleBn: "রাজস্ব ও আদায়", source: "REVENUE" },
  "budget-adp": { titleEn: "Budget, ADP & IMED Progress", titleBn: "বাজেট, এডিপি ও আইএমইডি অগ্রগতি", source: "BUDGET" },
  "procurement-asset": { titleEn: "Procurement & Asset Cycle", titleBn: "ক্রয় ও সম্পদ চক্র", source: "PROCUREMENT" },
  hrmis: { titleEn: "HRMIS, Vacancy & Payroll", titleBn: "এইচআরএমআইএস, শূন্য পদ ও পে-রোল", source: "HRMIS" },
};

interface MisDomainFinancePageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisDomainFinancePage({ currentPath, onNavigate }: MisDomainFinancePageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useMisDb();
  const sub = currentPath.split("/").pop() || "budget-adp";
  const meta = SUB_META[sub] || SUB_META["budget-adp"];
  const sourceMeta = MIS_SOURCE_MODULES.find((m) => m.code === meta.source);

  const [inspectKpi, setInspectKpi] = useState<KpiDefinition | null>(null);
  const [viewingProject, setViewingProject] = useState<AdpProjectMetric | null>(null);

  const linkedKpis = useMemo(
    () => db.kpis.filter((k) => k.sourceModule === meta.source),
    [db.kpis, meta.source],
  );

  const adpChartData = useMemo(
    () =>
      db.adpProjects.map((p) => ({
        name: p.projectCode,
        physical: p.physicalProgressPct,
        financial: p.financialProgressPct,
      })),
    [db.adpProjects],
  );

  const adpCols: DataTableColumn<AdpProjectMetric>[] = [
    { key: "code", label: "Project", accessor: (p) => `${p.projectCode} ${p.projectName}`, render: (p) => <div><div className="font-mono font-bold text-primary text-xs">{p.projectCode}</div><div className="font-bold text-xs">{p.projectName}</div></div> },
    { key: "alloc", label: "RADP / Spent (Cr)", accessor: (p) => p.expenditureCr, render: (p) => <span className="tabular-nums text-xs">৳{p.expenditureCr} / <strong>৳{p.radpRevisedCr} Cr</strong></span> },
    { key: "gob", label: "GoB / PA (Cr)", accessor: (p) => p.gobAllocationCr, render: (p) => <span className="tabular-nums text-xs text-muted-foreground">৳{p.gobAllocationCr} / ৳{p.paAllocationCr}</span> },
    { key: "phys", label: "Physical %", accessor: (p) => p.physicalProgressPct, render: (p) => <span className="tabular-nums font-bold text-xs text-emerald-700">{p.physicalProgressPct}%</span> },
    { key: "fin", label: "Financial %", accessor: (p) => p.financialProgressPct, render: (p) => <span className="tabular-nums font-bold text-xs text-blue-700">{p.financialProgressPct}%</span> },
    { key: "status", label: "IMED Flag", accessor: (p) => p.status, render: (p) => (
      <div className="inline-flex items-center gap-1.5">
        <TrafficLightBadge status={p.status} language={language} compact />
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewingProject(p); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
      </div>
    ) },
  ];

  const ibasRec = db.reconciliations.find((r) => r.externalSystem === "iBAS++");

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "অর্থ, মানবসম্পদ ও সম্পদ" : "Finance, HR & Asset" },
          { label: isBn ? meta.titleBn : meta.titleEn },
        ]}
        primaryAction={
          sourceMeta
            ? { label: `Open ${sourceMeta.labelEn}`, icon: ExternalLink, onClick: () => onNavigate(sourceMeta.route) }
            : undefined
        }
      />

      {/* Linked KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {linkedKpis.map((kpi) => {
          const sn = db.snapshots.find((s) => s.kpiId === kpi.id);
          return (
            <div key={kpi.id} className="rounded-2xl bg-card border border-border/80 p-4 shadow-xs space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono font-bold text-primary text-[11px]">{kpi.kpiCode}</span>
                {sn && <TrafficLightBadge status={sn.status} language={language} compact />}
              </div>
              <div className="font-bold text-sm text-foreground">{isBn ? kpi.nameBn : kpi.nameEn}</div>
              <div className="flex items-baseline justify-between">
                <strong className="text-2xl font-extrabold tabular-nums">
                  {sn ? formatKpiValue(sn.value, kpi.unit, db.settings.numberFormat) : "No Data"}
                </strong>
                <button type="button" onClick={() => setInspectKpi(kpi)} className="text-primary font-bold inline-flex items-center gap-0.5 cursor-pointer hover:underline">
                  <FileText className="size-3" /> Def
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {sub === "budget-adp" && (
        <div className="space-y-4">
          {ibasRec && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 font-semibold flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                iBAS++ Reconciliation: Gov360 ৳{ibasRec.gov360Value} Cr vs iBAS++ ৳{ibasRec.externalValue} Cr (Variance {ibasRec.variancePct}% — {ibasRec.status.replace(/_/g, " ")})
              </span>
              <button type="button" onClick={() => onNavigate("/mis/governance/reconciliation")} className="underline font-bold cursor-pointer">
                View Reconciliation →
              </button>
            </div>
          )}

          <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
            <div className="text-sm font-extrabold text-foreground">
              IMED Monthly ADP Review — Physical Progress % vs Financial Progress %
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={adpChartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="physical" name="Physical %" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="financial" name="Financial %" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <DataTable columns={adpCols} data={db.adpProjects} exportFilename="mis-imed-adp-projects" />
        </div>
      )}

      {sub !== "budget-adp" && (
        <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
          <div className="text-sm font-extrabold text-foreground">
            Division-wise {isBn ? meta.titleBn : meta.titleEn} Breakdown
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={db.gisRegions
                  .filter((r) => r.level === "DIVISION")
                  .map((r) => ({
                    name: r.nameEn,
                    metric:
                      sub === "hrmis"
                        ? r.vacancyRatePct ?? 0
                        : sub === "procurement-asset"
                          ? r.adpProgressPct ?? 0
                          : r.charterCompliancePct ?? 0,
                  }))}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="metric"
                  name={sub === "hrmis" ? "Vacancy Rate %" : sub === "procurement-asset" ? "Execution %" : "Collection %"}
                  fill={sub === "hrmis" ? "#dc2626" : "#0f766e"}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <KpiDefinitionModal
        kpi={inspectKpi}
        snapshot={inspectKpi ? db.snapshots.find((s) => s.kpiId === inspectKpi.id) : null}
        bdtMode={db.settings.numberFormat}
        language={language}
        onClose={() => setInspectKpi(null)}
      />

      <ViewModal open={Boolean(viewingProject)} onOpenChange={(o) => !o && setViewingProject(null)} title={viewingProject ? `${viewingProject.projectCode} — ADP Project Details` : "ADP Project"} size="md">
        {viewingProject && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4">
              <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Project Name</span><strong className="text-sm">{viewingProject.projectName}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Wing</span><strong>{viewingProject.ministryWing}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Completion Date</span><strong className="tabular-nums">{viewingProject.completionDate}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Total / RADP (Cr)</span><strong className="tabular-nums">৳{viewingProject.totalAllocationCr} / ৳{viewingProject.radpRevisedCr} Cr</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">GoB / Project Aid</span><strong className="tabular-nums">৳{viewingProject.gobAllocationCr} / ৳{viewingProject.paAllocationCr} Cr</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Cumulative Spent</span><strong className="tabular-nums text-primary">৳{viewingProject.expenditureCr} Cr</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Slow-Moving Flag</span><strong className={viewingProject.slowMovingFlag ? "text-destructive" : "text-success"}>{viewingProject.slowMovingFlag ? "Yes (IMED Watch)" : "On Schedule"}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Physical Progress</span><strong className="tabular-nums text-emerald-700 text-sm">{viewingProject.physicalProgressPct}%</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Financial Progress</span><strong className="tabular-nums text-blue-700 text-sm">{viewingProject.financialProgressPct}%</strong></div>
            </div>
          </div>
        )}
      </ViewModal>
    </div>
  );
}
