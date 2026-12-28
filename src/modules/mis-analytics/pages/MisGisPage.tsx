import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import admin1Raw from "@/modules/land-property/data/maps/bd-admin1.geojson?raw";
import {
  createBdProjector,
  normalizeGeoName,
  type BdAdmin1Props,
  type BdFeatureCollection,
} from "@/modules/land-property/utils/bdGeoProjector";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { DataFreshnessPill } from "@/components/shared/feedback/DataFreshnessPill";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { useMisDb } from "../hooks/useMisDb";
import type { GisRegionMetric } from "../types/analytics.types";

type MetricKey = "charterCompliancePct" | "grievanceDisposalPct" | "vacancyRatePct" | "adpProgressPct";

const METRIC_META: Record<MetricKey, { label: string; higherBetter: boolean }> = {
  charterCompliancePct: { label: "Citizen Charter SLA %", higherBetter: true },
  grievanceDisposalPct: { label: "Grievance Disposal %", higherBetter: true },
  vacancyRatePct: { label: "Post Vacancy Rate %", higherBetter: false },
  adpProgressPct: { label: "ADP Progress %", higherBetter: true },
};

function getBandColor(val: number | null, higherBetter: boolean): { bg: string; text: string; label: string } {
  if (val === null) return { bg: "url(#noDataHatch)", text: "#475569", label: "No Data" };
  if (higherBetter) {
    if (val >= 88) return { bg: "#0f766e", text: "#ffffff", label: "Strong (≥88%)" };
    if (val >= 80) return { bg: "#14b8a6", text: "#042f2e", label: "Moderate (80–87%)" };
    if (val >= 75) return { bg: "#f59e0b", text: "#451a03", label: "At Risk (75–79%)" };
    return { bg: "#dc2626", text: "#ffffff", label: "Critical (<75%)" };
  }
  if (val <= 15) return { bg: "#0f766e", text: "#ffffff", label: "Low Vacancy" };
  if (val <= 20) return { bg: "#14b8a6", text: "#042f2e", label: "Moderate" };
  if (val <= 25) return { bg: "#f59e0b", text: "#451a03", label: "Elevated" };
  return { bg: "#dc2626", text: "#ffffff", label: "Critical" };
}

interface MisGisPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisGisPage({ currentPath, onNavigate }: MisGisPageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useMisDb();
  const sub = currentPath.split("/").pop() || "map";

  const [level, setLevel] = useState<"DIVISION" | "DISTRICT">("DIVISION");
  const [metric, setMetric] = useState<MetricKey>("charterCompliancePct");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const regions = useMemo(
    () => db.gisRegions.filter((r) => (sub === "hierarchy" ? true : r.level === level)),
    [db.gisRegions, level, sub],
  );

  const selected = regions.find((r) => r.id === selectedId) || regions[0];
  const mMeta = METRIC_META[metric];

  const cols: DataTableColumn<GisRegionMetric>[] = [
    { key: "name", label: "Region", sortable: true, accessor: (r) => r.nameEn, render: (r) => <div><div className="font-bold text-xs">{isBn ? r.nameBn : r.nameEn}</div><div className="text-[10px] text-muted-foreground font-mono">BBS {r.bbsGeoCode} • {r.level}</div></div> },
    {
      key: "val",
      label: mMeta.label,
      sortable: true,
      accessor: (r) => r[metric] ?? -1,
      render: (r) => {
        const v = r[metric];
        return v === null ? (
          <span className="px-2 py-0.5 rounded-full bg-slate-500/15 text-slate-600 text-[10px] font-bold">No Data</span>
        ) : (
          <span className="font-bold tabular-nums text-xs">{v.toFixed(1)}%</span>
        );
      },
    },
    { key: "off", label: "Offices Reported", accessor: (r) => r.reportedOffices, render: (r) => <span className="tabular-nums text-xs">{r.reportedOffices} / {r.totalOffices}</span> },
    { key: "n", label: "n", accessor: (r) => r.denominator, render: (r) => <span className="tabular-nums text-xs text-muted-foreground">{r.denominator.toLocaleString("en-IN")}</span> },
    { key: "fresh", label: "Freshness", accessor: (r) => r.freshness, render: (r) => <DataFreshnessPill state={r.freshness} language={language} /> },
  ];

  const divFeatures = useMemo(() => {
    const fc = JSON.parse(admin1Raw) as BdFeatureCollection<BdAdmin1Props>;
    return fc.features;
  }, []);

  const projector = useMemo(() => createBdProjector(460, 540, 18), []);

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "জিআইএস ও মাঠ কর্মসম্পাদন" : "GIS & Field" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
      />

      {sub === "map" ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-card border border-border/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-56">
                <FormSelect
                  label=""
                  value={metric}
                  onChange={(e) => setMetric(e.target.value as MetricKey)}
                  options={Object.entries(METRIC_META).map(([k, v]) => ({ value: k, label: v.label }))}
                />
              </div>
              <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5 text-xs">
                {(["DIVISION", "DISTRICT"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`h-8 px-3 rounded-md font-bold cursor-pointer ${level === lvl ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                  >
                    {lvl === "DIVISION" ? "8 Divisions" : "Sample Districts"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-semibold">
              <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#0f766e]" /> Strong</span>
              <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#14b8a6]" /> Moderate</span>
              <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#f59e0b]" /> At Risk</span>
              <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#dc2626]" /> Critical</span>
              <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-slate-300 border border-slate-500" /> Grey (No Data)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-6 rounded-2xl bg-card border border-border/80 p-4 shadow-xs space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                Bangladesh {level === "DIVISION" ? "Divisional" : "District"} Choropleth — {mMeta.label}
              </div>
              {level === "DIVISION" ? (
                <svg viewBox="0 0 460 540" className="w-full max-h-[500px] h-auto rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-border">
                  <defs>
                    <pattern id="noDataHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <rect width="8" height="8" fill="#cbd5e1" />
                      <line x1="0" y1="0" x2="0" y2="8" stroke="#64748b" strokeWidth="2" />
                    </pattern>
                  </defs>
                  {divFeatures.map((feat) => {
                    const key = normalizeGeoName(feat.properties.name_en);
                    const matched = regions.find((r) => normalizeGeoName(r.nameEn) === key);
                    const val = matched ? matched[metric] : null;
                    const style = getBandColor(val, mMeta.higherBetter);
                    const active = matched && selected?.id === matched.id;
                    const d = projector.geometryToPath(feat.geometry);
                    const b = projector.featureBounds(feat.geometry);
                    const cx = (b.minX + b.maxX) / 2;
                    const cy = (b.minY + b.maxY) / 2;
                    return (
                      <g
                        key={feat.properties.pcode}
                        onClick={() => matched && setSelectedId(matched.id)}
                        className="cursor-pointer transition-opacity hover:opacity-90"
                      >
                        <path
                          d={d}
                          fill={style.bg}
                          stroke={active ? "#0f172a" : "#ffffff"}
                          strokeWidth={active ? 2.5 : 1.2}
                          strokeLinejoin="round"
                        />
                        <text x={cx} y={cy - 3} textAnchor="middle" fill={style.text} fontSize="10" fontWeight="800" className="pointer-events-none">
                          {feat.properties.name_en}
                        </text>
                        <text x={cx} y={cy + 10} textAnchor="middle" fill={style.text} fontSize="9.5" fontWeight="700" className="pointer-events-none">
                          {val === null ? "No Data" : `${val.toFixed(1)}%`}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {regions.map((r) => {
                    const val = r[metric];
                    const missing = val === null;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedId(r.id)}
                        className={`rounded-xl border p-3 text-left text-xs cursor-pointer transition ${
                          selected?.id === r.id ? "border-primary ring-2 ring-primary/20" : "border-border"
                        } ${missing ? "bg-slate-200/70 dark:bg-slate-800" : "bg-card"}`}
                      >
                        <div className="font-bold">{isBn ? r.nameBn : r.nameEn}</div>
                        <div className="text-[10px] text-muted-foreground">{r.division} • BBS {r.bbsGeoCode}</div>
                        <div className="text-base font-extrabold mt-1 tabular-nums">
                          {missing ? "No Data" : `${val.toFixed(1)}%`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {selected && (
                <div className="rounded-xl bg-muted/30 border border-border p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong>{isBn ? selected.nameBn : selected.nameEn}</strong> ({selected.reportedOffices}/{selected.totalOffices} offices • n = {selected.denominator.toLocaleString("en-IN")})
                  </div>
                  <DataFreshnessPill state={selected.freshness} language={language} />
                </div>
              )}
            </div>

            <div className="xl:col-span-6">
              <DataTable columns={cols} data={regions} exportFilename={`mis-gis-${level.toLowerCase()}`} onRowClick={(r) => setSelectedId(r.id)} />
            </div>
          </div>
        </div>
      ) : sub === "coverage" ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
            <div className="text-sm font-extrabold text-foreground">
              Field Office Reporting Coverage (%) — 8 Divisions
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={db.gisRegions
                    .filter((r) => r.level === "DIVISION")
                    .map((r) => ({
                      name: r.nameEn,
                      pct: r.totalOffices > 0 ? Math.round((r.reportedOffices / r.totalOffices) * 100) : 0,
                    }))}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="pct" name="Coverage %" fill="#0f766e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <DataTable columns={cols} data={db.gisRegions} exportFilename="mis-gis-coverage" />
        </div>
      ) : (
        <DataTable columns={cols} data={regions} exportFilename={`mis-gis-${sub}`} />
      )}
    </div>
  );
}
