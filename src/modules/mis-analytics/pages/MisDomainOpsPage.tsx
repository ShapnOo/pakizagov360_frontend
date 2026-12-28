import { useMemo, useState } from "react";
import { ExternalLink, FileText, ShieldCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DataFreshnessPill } from "@/components/shared/feedback/DataFreshnessPill";
import { TrafficLightBadge } from "@/components/shared/feedback/TrafficLightBadge";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { MIS_SOURCE_MODULES, type MisSourceModule } from "../constants/misConstants";
import { KpiDefinitionModal } from "../components/KpiDefinitionModal";
import { useMisDb } from "../hooks/useMisDb";
import { formatKpiValue, suppressSmallCell } from "../utils/statEngine";
import type { KpiDefinition } from "../types/kpi.types";

const SUB_META: Record<string, { titleEn: string; titleBn: string; source: MisSourceModule; summary: string }> = {
  "e-office": { titleEn: "e-Office & File Pendency", titleBn: "ই-অফিস ও নথি ঝুলে থাকা", source: "EOFFICE", summary: "Dak receipt, noting velocity, >15-day overdue files, and Potrojari dispatch aging." },
  "citizen-services": { titleEn: "Citizen Services & Charter SLA", titleBn: "নাগরিক সেবা ও চার্টার এসএলএ", source: "CITIZEN_PORTAL", summary: "Promised vs actual median delivery days across Citizen Charter services." },
  "land-property": { titleEn: "Land & Property Portfolio", titleBn: "ভূমি ও সম্পত্তি পোর্টফোলিও", source: "LAND", summary: "Mutation completion, LD Tax / e-Dakhila compliance, leases, and court stay restrictions." },
  licensing: { titleEn: "Licensing & Enforcement", titleBn: "লাইসেন্স ও প্রয়োগ", source: "LICENSING", summary: "On-time renewals, field inspection coverage (note stale hill-district feed), and enforcement." },
  grievance: { titleEn: "Grievance & GRS Root Cause", titleBn: "অভিযোগ ও জিআরএস মূল কারণ", source: "GRIEVANCE", summary: "60-day SLA disposal rate, escalation aging, median resolution time, and citizen CSAT." },
  "survey-satisfaction": { titleEn: "Survey & Satisfaction", titleBn: "জরিপ ও সন্তুষ্টি", source: "GRIEVANCE", summary: "Post-resolution citizen satisfaction ratings and service feedback trends." },
  "equity-inclusion": { titleEn: "Equity & Inclusion", titleBn: "সমতা ও অন্তর্ভুক্তি", source: "CITIZEN_PORTAL", summary: "Disaggregated access metrics with mandatory small-cell (< 5) suppression." },
  "digital-service-health": { titleEn: "Digital Service Health", titleBn: "ডিজিটাল সেবার স্বাস্থ্য", source: "EOFFICE", summary: "System feed freshness, uptime, and integration completeness across ERP modules." },
};

interface MisDomainOpsPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisDomainOpsPage({ currentPath, onNavigate }: MisDomainOpsPageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useMisDb();
  const sub = currentPath.split("/").pop() || "e-office";
  const meta = SUB_META[sub] || SUB_META["e-office"];
  const sourceMeta = MIS_SOURCE_MODULES.find((m) => m.code === meta.source);

  const [inspectKpi, setInspectKpi] = useState<KpiDefinition | null>(null);

  const linkedKpis = useMemo(
    () => db.kpis.filter((k) => k.sourceModule === meta.source),
    [db.kpis, meta.source],
  );

  const chartData = useMemo(
    () =>
      db.gisRegions
        .filter((r) => r.level === "DIVISION")
        .map((r) => ({
          name: r.nameEn,
          value:
            meta.source === "GRIEVANCE"
              ? r.grievanceDisposalPct ?? 0
              : meta.source === "EOFFICE"
                ? r.filePendencyCount ?? 0
                : r.charterCompliancePct ?? 0,
        })),
    [db.gisRegions, meta.source],
  );

  const equityRows = [
    { group: "Urban Citizens", apps: 8420, slaPct: 89.2 },
    { group: "Rural / Upazila Citizens", apps: 5860, slaPct: 82.4 },
    { group: "Female Applicants", apps: 4910, slaPct: 87.8 },
    { group: "Persons with Disability", apps: 142, slaPct: 91.5 },
    { group: "Hill District (Remote Sub-group)", apps: 3, slaPct: 100.0 },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "কার্যক্রম ও নাগরিক বিশ্লেষণ" : "Operations & Citizen" },
          { label: isBn ? meta.titleBn : meta.titleEn },
        ]}
        primaryAction={
          sourceMeta
            ? { label: `Open ${sourceMeta.labelEn}`, icon: ExternalLink, onClick: () => onNavigate(sourceMeta.route) }
            : undefined
        }
      />

      <div className="rounded-xl bg-card border border-border/80 px-4 py-3 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
        <span>{meta.summary}</span>
        <span className="font-mono text-[10.5px] font-bold text-primary">Read-Only Analytical Overlay</span>
      </div>

      {/* Linked KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {linkedKpis.map((kpi) => {
          const sn = db.snapshots.find((s) => s.kpiId === kpi.id);
          return (
            <div key={kpi.id} className="rounded-2xl bg-card border border-border/80 p-4 shadow-xs space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono font-bold text-primary text-[11px]">{kpi.kpiCode}</span>
                {sn && <TrafficLightBadge status={sn.status} language={language} compact />}
              </div>
              <div className="font-bold text-sm text-foreground">{isBn ? kpi.nameBn : kpi.nameEn}</div>
              <div className="flex items-baseline justify-between gap-2">
                <strong className="text-2xl font-extrabold tabular-nums text-foreground">
                  {sn ? formatKpiValue(sn.value, kpi.unit, db.settings.numberFormat) : "No Data"}
                </strong>
                <span className="text-[10.5px] text-muted-foreground">Target: {formatKpiValue(kpi.targetValue, kpi.unit, db.settings.numberFormat)}</span>
              </div>
              {sn && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-[10.5px] text-muted-foreground">
                  <span>
                    n = {sn.denominator.toLocaleString("en-IN")}
                    {sn.medianValue !== undefined ? ` • Median ${sn.medianValue} / Mean ${sn.meanValue}` : ""}
                    {sn.oldestPendingDays !== undefined ? ` • Oldest ${sn.oldestPendingDays}d` : ""}
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    <DataFreshnessPill state={sn.freshness} language={language} />
                    <button type="button" onClick={() => setInspectKpi(kpi)} className="text-primary font-bold inline-flex items-center gap-0.5 cursor-pointer hover:underline">
                      <FileText className="size-3" /> Def
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {sub === "equity-inclusion" ? (
        <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-sm text-foreground">
            <ShieldCheck className="size-4 text-emerald-700" />
            Disaggregated Access (Small-Cell Suppression &lt; {db.settings.smallCellThreshold} Active)
          </div>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full border-collapse">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-3 py-2 text-left font-bold">Demographic Group</th>
                  <th className="px-3 py-2 text-left font-bold">Applications (Suppressed)</th>
                  <th className="px-3 py-2 text-left font-bold">Charter SLA %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {equityRows.map((row) => (
                  <tr key={row.group}>
                    <td className="px-3 py-2 font-semibold">{row.group}</td>
                    <td className="px-3 py-2 font-mono font-bold">
                      {suppressSmallCell(row.apps, db.settings.smallCellThreshold)}
                      {row.apps < db.settings.smallCellThreshold && (
                        <span className="ml-2 text-[10px] text-amber-700 font-semibold">(Suppressed for privacy)</span>
                      )}
                    </td>
                    <td className="px-3 py-2 tabular-nums font-bold">{row.apps < 5 ? "—" : `${row.slaPct.toFixed(1)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
          <div className="text-sm font-extrabold text-foreground">
            Division-wise Breakdown — {isBn ? meta.titleBn : meta.titleEn}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" name={meta.source === "EOFFICE" ? "Overdue Files" : "Compliance %"} fill="#0f766e" radius={[6, 6, 0, 0]} />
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
    </div>
  );
}
