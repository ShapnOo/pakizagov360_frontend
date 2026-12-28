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
  const [mouzaZoom, setMouzaZoom] = useState(1);
  const [selectedRegion, setSelectedRegion] = useState<{ label: string; lands: LandRecord[] } | null>(null);
  const selectedLand = db.lands.find((l) => l.id === selectedLandId) || db.lands[0];

  // Realistic contiguous irregular RS/BS cadastral Dag polygons (fits up to 20 plots seamlessly)
  const CADASTRAL_SLOTS: string[] = [
    "34,76 168,68 182,162 46,174",
    "172,68 318,74 308,166 186,162",
    "322,74 446,66 458,158 312,166",
    "460,66 576,78 564,174 462,158",
    "48,182 178,170 192,262 60,278",
    "182,170 306,174 294,258 196,262",
    "310,174 454,166 442,266 298,258",
    "458,166 566,182 552,272 446,266",
    // Below main horizontal Mouza Road (y = 290..312)
    "36,320 144,316 154,398 44,404",
    "148,316 258,322 246,404 158,398",
    "262,322 368,318 358,408 250,404",
    "372,318 468,324 458,402 362,408",
    "472,324 574,318 562,406 462,402",
    // Southern block
    "42,410 154,404 166,486 52,494",
    "158,404 248,410 238,492 170,486",
    "252,410 358,414 348,496 242,492",
    "362,414 458,408 448,492 352,496",
    "462,408 564,412 552,496 452,492",
  ];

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
                    <div>
                      <div className="font-extrabold text-foreground">
                        {isBn ? "ক্যাডাস্ট্রাল মৌজা নকশা (আরএস / বিএস শিট)" : "Cadastral Mouza Sheet (RS / BS Survey Map)"}
                      </div>
                      <div className="text-[10.5px] text-muted-foreground">
                        {selectedLand ? `${selectedLand.geo.mouza} • JL ${selectedLand.geo.jlNo} • Scale 16" = 1 Mile` : "Scale 16\" = 1 Mile"}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#bbf7d0] border border-[#15803d]" /> Mutated</span>
                        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#fde68a] border border-[#d97706]" /> Pending</span>
                        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#fecaca] border border-[#dc2626]" /> Encroached</span>
                        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#bfdbfe] border border-[#2563eb]" /> Vacant</span>
                        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#ddd6fe] border border-[#7c3aed]" /> Leased</span>
                      </div>
                      <div className="inline-flex items-center rounded-lg border border-border bg-muted/30 text-[10.5px] font-bold">
                        <button type="button" onClick={() => setMouzaZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))} className="h-6 px-2 hover:bg-muted cursor-pointer">−</button>
                        <span className="px-1.5 tabular-nums">{Math.round(mouzaZoom * 100)}%</span>
                        <button type="button" onClick={() => setMouzaZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))} className="h-6 px-2 hover:bg-muted cursor-pointer">+</button>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border-2 border-[#c8bfa6] bg-[#f6f2e4] p-2 overflow-auto max-h-[560px] shadow-inner">
                    <div style={{ transform: `scale(${mouzaZoom})`, transformOrigin: "top left", width: mouzaZoom > 1 ? `${mouzaZoom * 100}%` : "100%" }}>
                      <svg viewBox="0 0 640 530" className="w-full min-w-[520px] h-auto select-none">
                        <defs>
                          <pattern id="mouzaChainGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(120,105,75,0.13)" strokeWidth="0.6" />
                          </pattern>
                          <pattern id="encroachedHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                            <rect width="7" height="7" fill="#fee2e2" />
                            <line x1="0" y1="0" x2="0" y2="7" stroke="#dc2626" strokeWidth="1.4" strokeOpacity="0.45" />
                          </pattern>
                          <pattern id="khalWater" width="12" height="12" patternUnits="userSpaceOnUse">
                            <rect width="12" height="12" fill="#dbeafe" />
                            <path d="M 0 6 Q 3 4 6 6 T 12 6" fill="none" stroke="#60a5fa" strokeWidth="0.7" />
                          </pattern>
                        </defs>

                        {/* Survey Sheet Frame & Chain Grid */}
                        <rect x="4" y="4" width="632" height="522" fill="#faf7ec" stroke="#8b7d5b" strokeWidth="1.8" rx="4" />
                        <rect x="9" y="9" width="622" height="512" fill="url(#mouzaChainGrid)" stroke="#b3a582" strokeWidth="0.8" />

                        {/* Official Sheet Title Stamp */}
                        <g transform="translate(22, 18)">
                          <text x="0" y="13" fill="#443b29" fontSize="11" fontWeight="800" letterSpacing="0.5">
                            MOUZA CADASTRAL SHEET — {selectedLand?.geo.mouza?.toUpperCase() || "PORTFOLIO"} (JL {selectedLand?.geo.jlNo || "01"})
                          </text>
                          <text x="0" y="25" fill="#6b5e42" fontSize="8" fontWeight="600">
                            RS / BS Composite Plot Index • Department of Land Records &amp; Survey Standard
                          </text>
                        </g>

                        {/* North Arrow Compass */}
                        <g transform="translate(596, 36)">
                          <circle cx="0" cy="0" r="18" fill="#fdfbf2" stroke="#5c5037" strokeWidth="1.2" />
                          <polygon points="0,-13 4.5,3 0,0 -4.5,3" fill="#1e293b" />
                          <polygon points="0,13 4,3 0,0 -4,3" fill="#cbd5e1" stroke="#475569" strokeWidth="0.5" />
                          <text x="0" y="-14.5" textAnchor="middle" fill="#0f172a" fontSize="7" fontWeight="900">N</text>
                        </g>

                        {/* Eastern Khal / Canal Feature */}
                        <path
                          d="M 590,74 C 608,160 582,250 598,340 C 612,415 588,465 596,512 L 624,512 L 624,74 Z"
                          fill="url(#khalWater)"
                          stroke="#3b82f6"
                          strokeWidth="1"
                        />
                        <text transform="translate(612, 290) rotate(90)" textAnchor="middle" fill="#1d4ed8" fontSize="8.5" fontWeight="700" letterSpacing="1.5">
                          GOVT. KHAL / CANAL
                        </text>

                        {/* Main Horizontal Public Road (20ft–40ft) */}
                        <path
                          d="M 16,294 L 588,286 L 588,308 L 16,314 Z"
                          fill="#e7e5e0"
                          stroke="#78716c"
                          strokeWidth="1"
                        />
                        <line x1="20" y1="304" x2="584" y2="297" stroke="#57534e" strokeWidth="0.9" strokeDasharray="8 6" />
                        <text x="302" y="303" textAnchor="middle" fill="#44403c" fontSize="7.5" fontWeight="800" letterSpacing="2">
                          PUBLIC ACCESS ROAD (40 FT) — সরকারি সড়ক
                        </text>

                        {/* Secondary Vertical Lane */}
                        <path d="M 18,74 L 30,74 L 38,504 L 22,504 Z" fill="#ebe8e1" stroke="#a8a29e" strokeWidth="0.7" />

                        {/* Contiguous Irregular Cadastral Dag Plots */}
                        {db.lands.slice(0, CADASTRAL_SLOTS.length).map((l, idx) => {
                          const poly = CADASTRAL_SLOTS[idx];
                          const style = getPlotFill(l);
                          const isSelected = l.id === selectedLand?.id;
                          const isEncroached = l.possessionStatus === "ENCROACHED" || l.hasActiveStay;
                          const pts = poly.split(" ").map((p) => p.split(",").map(Number));
                          const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
                          const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
                          return (
                            <g
                              key={l.id}
                              onClick={() => setSelectedLandId(l.id)}
                              className="cursor-pointer group"
                            >
                              <polygon
                                points={poly}
                                fill={isEncroached ? "url(#encroachedHatch)" : style.fill}
                                fillOpacity={isSelected ? 0.96 : 0.78}
                                stroke={isSelected ? "#0f172a" : style.stroke}
                                strokeWidth={isSelected ? 3 : 1.3}
                                strokeLinejoin="round"
                                className="transition-all group-hover:fill-opacity-95"
                              />
                              {/* Survey Corner Pillars */}
                              {pts.map(([px, py], pi) => (
                                <circle
                                  key={`${l.id}-p-${pi}`}
                                  cx={px}
                                  cy={py}
                                  r={isSelected ? 2.6 : 1.5}
                                  fill={isSelected ? "#0f172a" : "#78716c"}
                                  stroke="#ffffff"
                                  strokeWidth="0.5"
                                  className="pointer-events-none"
                                />
                              ))}
                              {/* Dag Number & Area */}
                              <text
                                x={cx}
                                y={cy - 4}
                                textAnchor="middle"
                                fill="#0f172a"
                                fontSize={isSelected ? "11" : "10"}
                                fontWeight="800"
                                className="pointer-events-none"
                              >
                                {l.dags[0]?.dagNo || `D-${idx + 1}`}
                              </text>
                              <text
                                x={cx}
                                y={cy + 8}
                                textAnchor="middle"
                                fill="#334155"
                                fontSize="8"
                                fontWeight="700"
                                className="pointer-events-none"
                              >
                                {l.totalAreaDecimal} dec
                              </text>
                              <text
                                x={cx}
                                y={cy + 18}
                                textAnchor="middle"
                                fill="#475569"
                                fontSize="6.8"
                                fontWeight="600"
                                className="pointer-events-none"
                              >
                                {l.surveyType} KH-{l.khatianNo}
                              </text>
                            </g>
                          );
                        })}

                        {/* Official Scale Bar */}
                        <g transform="translate(22, 507)">
                          <line x1="0" y1="4" x2="100" y2="4" stroke="#334155" strokeWidth="2" />
                          <line x1="0" y1="0" x2="0" y2="8" stroke="#334155" strokeWidth="1.5" />
                          <line x1="50" y1="1" x2="50" y2="7" stroke="#334155" strokeWidth="1.2" />
                          <line x1="100" y1="0" x2="100" y2="8" stroke="#334155" strokeWidth="1.5" />
                          <text x="110" y="7" fill="#475569" fontSize="7.5" fontWeight="700">
                            0 — 50 — 100 ft (Survey Scale 16&quot; = 1 Mile)
                          </text>
                        </g>
                      </svg>
                    </div>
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
