import { useMemo, useState } from "react";
import { CheckCircle2, Eye, Globe2, Map, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { BangladeshLandMap } from "../components/BangladeshLandMap";
import { useLandDb } from "../hooks/useLandDb";
import { reconcileSurveyMismatch } from "../services/landService";
import { appendLandAuditLog, updateLandDb } from "../services/mockLandDb";
import { formatAreaSummary } from "../utils/landAreaUtils";
import type { LandRecord, SurveyDemarcation } from "../types/landTypes";

export type LandSurveyMode =
  | "MOUZA_MAP"
  | "DEMARCATION"
  | "SURVEY_REPORTS"
  | "MISMATCH";

const META: Record<LandSurveyMode, { en: string; bn: string }> = {
  MOUZA_MAP: { en: "Interactive Mouza Map (SVG)", bn: "মৌজা নকশা (ইন্টারেক্টিভ)" },
  DEMARCATION: { en: "Demarcation Logs", bn: "সীমানা চিহ্নিতকরণ" },
  SURVEY_REPORTS: { en: "Survey Reports", bn: "জরিপ প্রতিবেদন" },
  MISMATCH: { en: "Map vs Record Mismatch", bn: "নকশা ও রেকর্ডের অমিল" },
};

function getPlotFill(l: LandRecord): { fill: string; stroke: string; label: string } {
  if (l.possessionStatus === "ENCROACHED" || l.hasActiveStay) {
    return { fill: "#fecaca", stroke: "#dc2626", label: "Encroached / Stay" };
  }
  if (l.possessionStatus === "LEASED") {
    return { fill: "#ddd6fe", stroke: "#7c3aed", label: "Leased" };
  }
  if (l.possessionStatus === "VACANT") {
    return { fill: "#bfdbfe", stroke: "#2563eb", label: "Vacant" };
  }
  if (l.mutationStatus !== "COMPLETED") {
    return { fill: "#fde68a", stroke: "#d97706", label: "Mutation Pending" };
  }
  return { fill: "#bbf7d0", stroke: "#15803d", label: "Mutated / Own" };
}

interface LandSurveyPageProps {
  mode: LandSurveyMode;
  onNavigate: (to: string) => void;
}

export function LandSurveyPage({ mode, onNavigate }: LandSurveyPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  const [selectedLandId, setSelectedLandId] = useState<string>(db.lands[0]?.id || "");
  const [mapViewMode, setMapViewMode] = useState<"BD_MAP" | "MOUZA_PARCELS">("BD_MAP");
  const [selectedRegion, setSelectedRegion] = useState<{ label: string; lands: LandRecord[] } | null>(null);
  const selectedLand = db.lands.find((l) => l.id === selectedLandId) || db.lands[0];

  // Form #9: Log Survey / Demarcation
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [srvLandId, setSrvLandId] = useState(db.lands[0]?.id || "");
  const [srvWo, setSrvWo] = useState(`WO-SRV-${new Date().getFullYear()}-0${db.surveys.length + 1}`);
  const [srvDate, setSrvDate] = useState(new Date().toISOString().slice(0, 10));
  const [srvSheet, setSrvSheet] = useState("Sheet-01");
  const [srvMeasured, setSrvMeasured] = useState("100");
  const [srvPillars, setSrvPillars] = useState("4");
  const [srvRemarks, setSrvRemarks] = useState("");
  const [viewingSurvey, setViewingSurvey] = useState<SurveyDemarcation | null>(null);
  const srvTargetLand = db.lands.find((l) => l.id === srvLandId);
  const srvVariance = Number(((Number(srvMeasured) || 0) - (srvTargetLand?.totalAreaDecimal || 0)).toFixed(2));

  const rows = useMemo(() => {
    if (mode === "MISMATCH") {
      return db.surveys.filter((s) => Math.abs(s.varianceDecimal) > 0.01);
    }
    return db.surveys;
  }, [db.surveys, mode]);

  const cols: DataTableColumn<SurveyDemarcation>[] = [
    { key: "wo", label: "Work Order", accessor: (s) => s.workOrderNo, render: (s) => <span className="font-mono font-bold text-primary text-xs">{s.workOrderNo}</span> },
    { key: "land", label: "Plot / Sheet", accessor: (s) => `${s.landId} ${s.mapSheetNo}`, render: (s) => <span className="text-xs font-bold">{db.lands.find((l) => l.id === s.landId)?.propertyNo || s.landId} • {s.mapSheetNo}</span> },
    { key: "record", label: "Record (Dec)", accessor: (s) => s.recordAreaDecimal, render: (s) => <span className="tabular-nums text-xs">{s.recordAreaDecimal}</span> },
    { key: "measured", label: "Measured (Dec)", accessor: (s) => s.measuredAreaDecimal, render: (s) => <span className="tabular-nums text-xs font-semibold">{s.measuredAreaDecimal}</span> },
    {
      key: "variance",
      label: "Variance",
      accessor: (s) => s.varianceDecimal,
      render: (s) => (
        <span className={`font-bold tabular-nums text-xs ${Math.abs(s.varianceDecimal) > 0.01 ? "text-destructive" : "text-success"}`}>
          {s.varianceDecimal > 0 ? `+${s.varianceDecimal}` : s.varianceDecimal} dec
        </span>
      ),
    },
    { key: "pillars", label: "Pillars", accessor: (s) => s.pillarsInstalled, render: (s) => <span className="tabular-nums text-xs">{s.pillarsInstalled}</span> },
    {
      key: "status",
      label: "Status / Actions",
      accessor: (s) => (s.reconciled ? "RECONCILED" : "MISMATCH"),
      render: (s) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setViewingSurvey(s); }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> View
          </button>
          {s.reconciled ? (
            <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Reconciled</span>
          ) : canWrite ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                reconcileSurveyMismatch(s.id, profile.nameEn, activeRole);
                toast.success(`Reconciled variance for ${s.workOrderNo}.`);
              }}
              className="h-7 px-2 rounded-lg bg-primary text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="size-3" /> Reconcile
            </button>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-warning/15 text-amber-800 text-[10px] font-bold">Open</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "জরিপ ও নকশা" : "Survey & Map" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite && mode !== "MOUZA_MAP"
            ? { label: "+ Log Survey (Form #9)", icon: Plus, onClick: () => setSurveyOpen(true) }
            : undefined
        }
      />

      {mode === "MOUZA_MAP" ? (
        <div className="space-y-4">
          {/* View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card border border-border/80 px-4 py-2.5">
            <div className="text-xs font-semibold text-muted-foreground">
              {isBn ? "মানচিত্র মোড নির্বাচন করুন" : "Choose interactive map view"}
            </div>
            <div className="inline-flex rounded-xl border border-border bg-muted/30 p-0.5">
              <button
                type="button"
                onClick={() => setMapViewMode("BD_MAP")}
                className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  mapViewMode === "BD_MAP" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Globe2 className="size-3.5" />
                <span>{isBn ? "বাংলাদেশ পোর্টফোলিও ম্যাপ" : "Bangladesh Portfolio Map"}</span>
              </button>
              <button
                type="button"
                onClick={() => setMapViewMode("MOUZA_PARCELS")}
                className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  mapViewMode === "MOUZA_PARCELS" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Map className="size-3.5" />
                <span>{isBn ? "মৌজা দাগ লেআউট" : "Mouza Parcel Layout"}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Interactive Map Area */}
            <div className="xl:col-span-8 rounded-2xl bg-card border border-border/80 p-4 shadow-xs space-y-3">
              {mapViewMode === "BD_MAP" ? (
                <BangladeshLandMap
                  lands={db.lands}
                  isBn={isBn}
                  selectedRegionKey={selectedRegion?.label.toLowerCase() || null}
                  onSelectRegion={(_lvl, nameEn, regionLands) => {
                    setSelectedRegion({ label: nameEn, lands: regionLands });
                    if (regionLands.length > 0) setSelectedLandId(regionLands[0].id);
                  }}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-extrabold text-foreground">
                      {isBn ? "ক্যাডাস্ট্রাল মৌজা দাগ লেআউট" : "Cadastral Parcel Layout (Mouza Sheet)"}
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] font-semibold">
                      <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#bbf7d0] border border-[#15803d]" /> Mutated</span>
                      <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#fde68a] border border-[#d97706]" /> Pending</span>
                      <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#fecaca] border border-[#dc2626]" /> Encroached</span>
                      <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#bfdbfe] border border-[#2563eb]" /> Vacant</span>
                      <span className="inline-flex items-center gap-1"><span className="size-3 rounded bg-[#ddd6fe] border border-[#7c3aed]" /> Leased</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-slate-50 dark:bg-slate-900/70 p-2 overflow-x-auto">
                    <svg viewBox="0 0 500 415" className="w-full min-w-[440px] h-auto">
                      <defs>
                        <pattern id="mouzaGrid" width="25" height="25" patternUnits="userSpaceOnUse">
                          <path d="M 25 0 L 0 0 0 25" fill="none" stroke="rgba(100,116,139,0.14)" strokeWidth="0.7" />
                        </pattern>
                      </defs>
                      <rect x="0" y="0" width="500" height="415" fill="url(#mouzaGrid)" rx="8" />
                      {db.lands
                        .filter((l) => Boolean(l.mapCoords))
                        .map((l) => {
                          const style = getPlotFill(l);
                          const isSelected = l.id === selectedLand?.id;
                          const pts = l.mapCoords!.split(" ").map((p) => p.split(",").map(Number));
                          const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
                          const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
                          return (
                            <g
                              key={l.id}
                              onClick={() => setSelectedLandId(l.id)}
                              className="cursor-pointer transition-opacity hover:opacity-90"
                            >
                              <polygon
                                points={l.mapCoords}
                                fill={style.fill}
                                stroke={isSelected ? "#0f172a" : style.stroke}
                                strokeWidth={isSelected ? 3.5 : 1.8}
                                strokeLinejoin="round"
                              />
                              <text
                                x={cx}
                                y={cy - 2}
                                textAnchor="middle"
                                className="fill-slate-900 font-bold text-[10px] pointer-events-none"
                              >
                                D-{l.dags[0]?.dagNo}
                              </text>
                              <text
                                x={cx}
                                y={cy + 10}
                                textAnchor="middle"
                                className="fill-slate-700 text-[8px] pointer-events-none"
                              >
                                {l.totalAreaDecimal}d
                              </text>
                            </g>
                          );
                        })}
                    </svg>
                  </div>
                </>
              )}
            </div>

            {/* Selected Region / Dag Detail Card */}
            <div className="xl:col-span-4 rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-4 text-xs">
              {mapViewMode === "BD_MAP" && selectedRegion && (
                <div className="space-y-2 pb-3 border-b border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary">
                      {selectedRegion.label} ({selectedRegion.lands.length} plots)
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedRegion(null)}
                      className="text-[10.5px] text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {selectedRegion.lands.length === 0 ? (
                      <div className="text-muted-foreground py-2">No plots registered in this region.</div>
                    ) : (
                      selectedRegion.lands.map((rl) => (
                        <button
                          key={rl.id}
                          type="button"
                          onClick={() => setSelectedLandId(rl.id)}
                          className={`w-full text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${
                            rl.id === selectedLand?.id
                              ? "border-primary bg-primary/8"
                              : "border-border hover:bg-muted/50"
                          }`}
                        >
                          <div className="font-mono font-bold text-primary text-[11px]">{rl.propertyNo}</div>
                          <div className="font-semibold text-foreground truncate">{rl.name}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary">
                  Selected Parcel Details
                </div>
                {selectedLand && (
                  <>
                    <div className="space-y-1">
                      <div className="font-mono font-bold text-primary">{selectedLand.propertyNo}</div>
                      <div className="text-base font-extrabold text-foreground">{selectedLand.name}</div>
                      <div className="text-muted-foreground">
                        {selectedLand.geo.division} → {selectedLand.geo.district} • {selectedLand.geo.mouza} (JL {selectedLand.geo.jlNo})
                      </div>
                    </div>
                    <div className="rounded-xl bg-muted/30 border border-border p-3 space-y-1.5">
                      <div><strong>Khatian:</strong> {selectedLand.surveyType} KH {selectedLand.khatianNo}</div>
                      <div><strong>Area:</strong> {formatAreaSummary(selectedLand.totalAreaDecimal, language)}</div>
                      <div><strong>Map Area:</strong> {selectedLand.mapAreaDecimal ?? selectedLand.totalAreaDecimal} dec</div>
                      <div><strong>Status:</strong> {getPlotFill(selectedLand).label}</div>
                      <div><strong>Use:</strong> {selectedLand.currentUse}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/land-property/land-register/${selectedLand.id}`)}
                      className="w-full h-9 rounded-lg bg-primary text-primary-foreground font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="size-3.5" /> Open Land Profile 360°
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <DataTable
          columns={cols}
          data={rows}
          exportFilename={`land-survey-${mode.toLowerCase()}`}
          onRowClick={(s) => onNavigate(`/land-property/land-register/${s.landId}`)}
        />
      )}

      {/* Form #9: Log Survey / Demarcation Modal */}
      <ViewModal
        open={surveyOpen}
        onOpenChange={(o) => !o && setSurveyOpen(false)}
        title="Log Survey & Demarcation (Form #9)"
        subtitle="Automatically computes variance vs recorded Khatian area"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSurveyOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!srvTargetLand || !srvWo.trim()) {
                  toast.error("Land plot and Work Order No are required.");
                  return;
                }
                const entry: SurveyDemarcation = {
                  id: `srv-${Date.now()}`,
                  workOrderNo: srvWo.trim(),
                  landId: srvTargetLand.id,
                  inspectionDate: srvDate,
                  mapSheetNo: srvSheet.trim() || "Sheet-01",
                  measuredAreaDecimal: Number(srvMeasured) || 0,
                  recordAreaDecimal: srvTargetLand.totalAreaDecimal,
                  varianceDecimal: srvVariance,
                  pillarsInstalled: Math.max(0, Number(srvPillars) || 0),
                  boundariesMatch: Math.abs(srvVariance) <= 0.01,
                  reconciled: Math.abs(srvVariance) <= 0.01,
                  surveyorName: profile.nameEn,
                  remarks: srvRemarks.trim() || undefined,
                };
                updateLandDb((curr) =>
                  appendLandAuditLog(
                    { ...curr, surveys: [entry, ...curr.surveys] },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "SURVEY_LOGGED",
                      entityType: "SURVEY",
                      entityRef: entry.workOrderNo,
                      summary: `Logged survey for ${srvTargetLand.propertyNo} (variance ${entry.varianceDecimal} dec).`,
                    },
                  ),
                );
                toast.success(`Logged survey ${entry.workOrderNo}.`);
                setSurveyOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Survey
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Land Plot"
              value={srvLandId}
              onChange={(e) => {
                setSrvLandId(e.target.value);
                const found = db.lands.find((l) => l.id === e.target.value);
                if (found) setSrvMeasured(String(found.totalAreaDecimal));
              }}
              options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name} (${l.totalAreaDecimal} dec)` }))}
            />
            <FormInput label="Work Order No" required value={srvWo} onChange={(e) => setSrvWo(e.target.value)} />
            <FormInput label="Inspection Date" type="date" value={srvDate} onChange={(e) => setSrvDate(e.target.value)} />
            <FormInput label="Map Sheet No" value={srvSheet} onChange={(e) => setSrvSheet(e.target.value)} />
            <FormInput label="Measured Area (Decimal)" type="number" value={srvMeasured} onChange={(e) => setSrvMeasured(e.target.value)} />
            <FormInput label="Pillars Installed" type="number" value={srvPillars} onChange={(e) => setSrvPillars(e.target.value)} />
          </div>
          <div className="rounded-xl bg-muted/40 border border-border px-3 py-2 text-xs flex justify-between">
            <span>Record Area: <strong>{srvTargetLand?.totalAreaDecimal || 0} dec</strong></span>
            <span className={Math.abs(srvVariance) > 0.01 ? "text-destructive font-bold" : "text-success font-bold"}>
              Variance: {srvVariance > 0 ? `+${srvVariance}` : srvVariance} dec
            </span>
          </div>
          <FormInput label="Remarks" value={srvRemarks} onChange={(e) => setSrvRemarks(e.target.value)} placeholder="Boundary observation or pillar condition..." />
        </div>
      </ViewModal>

      {/* View Survey Report Modal */}
      <ViewModal open={Boolean(viewingSurvey)} onOpenChange={(o) => !o && setViewingSurvey(null)} title={viewingSurvey ? `${viewingSurvey.workOrderNo} — Survey & Demarcation Report` : "Survey Report"} size="md">
        {viewingSurvey && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
              <div><span className="text-[10px] text-muted-foreground block">Work Order</span><strong className="font-mono text-primary">{viewingSurvey.workOrderNo}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Date</span><span className="tabular-nums font-semibold">{viewingSurvey.inspectionDate}</span></div>
              <div><span className="text-[10px] text-muted-foreground block">Plot</span><strong>{db.lands.find((l) => l.id === viewingSurvey.landId)?.propertyNo || viewingSurvey.landId}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Map Sheet</span><strong>{viewingSurvey.mapSheetNo}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Record Area</span><strong className="tabular-nums">{viewingSurvey.recordAreaDecimal} dec</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Measured Area</span><strong className="tabular-nums">{viewingSurvey.measuredAreaDecimal} dec</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Variance</span><strong className={`tabular-nums ${Math.abs(viewingSurvey.varianceDecimal) > 0.01 ? "text-destructive" : "text-success"}`}>{viewingSurvey.varianceDecimal > 0 ? `+${viewingSurvey.varianceDecimal}` : viewingSurvey.varianceDecimal} dec</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Pillars Installed</span><strong className="tabular-nums">{viewingSurvey.pillarsInstalled}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Surveyor</span><strong>{viewingSurvey.surveyorName}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Reconciled</span><strong>{viewingSurvey.reconciled ? "Yes" : "Pending"}</strong></div>
              {viewingSurvey.remarks && (
                <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Remarks</span><p className="text-foreground">{viewingSurvey.remarks}</p></div>
              )}
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setViewingSurvey(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        )}
      </ViewModal>
    </div>
  );
}
