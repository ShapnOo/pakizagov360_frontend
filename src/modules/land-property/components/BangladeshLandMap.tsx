import { useMemo, useRef, useState } from "react";
import { Compass, Download, Layers, Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import admin0Raw from "../data/maps/bd-admin0.geojson?raw";
import admin1Raw from "../data/maps/bd-admin1.geojson?raw";
import admin2Raw from "../data/maps/bd-admin2.geojson?raw";
import {
  createBdProjector,
  exportSvgSnapshot,
  normalizeGeoName,
  type BdAdmin1Props,
  type BdAdmin2Props,
  type BdFeatureCollection,
} from "../utils/bdGeoProjector";
import type { LandRecord } from "../types/landTypes";

type MapLevel = "DIVISION" | "DISTRICT";
type MapColorMode = "PLOTS" | "AREA" | "STATUS";

const ADMIN0_FC = JSON.parse(admin0Raw) as BdFeatureCollection<{ pcode: string; name_en: string; area_sqkm: number }>;
const ADMIN1_FC = JSON.parse(admin1Raw) as BdFeatureCollection<BdAdmin1Props>;
const ADMIN2_FC = JSON.parse(admin2Raw) as BdFeatureCollection<BdAdmin2Props>;

const PROJECTOR = createBdProjector(640, 740, 26);

const DIVISION_PATHS = ADMIN1_FC.features.map((f) => ({
  feature: f,
  key: normalizeGeoName(f.properties.name_en),
  d: PROJECTOR.geometryToPath(f.geometry),
  bounds: PROJECTOR.featureBounds(f.geometry),
  centerPt: f.properties.center
    ? PROJECTOR.project(f.properties.center[0], f.properties.center[1])
    : (() => {
        const b = PROJECTOR.featureBounds(f.geometry);
        return [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2] as [number, number];
      })(),
}));

const DISTRICT_PATHS = ADMIN2_FC.features.map((f) => ({
  feature: f,
  key: normalizeGeoName(f.properties.name_en),
  d: PROJECTOR.geometryToPath(f.geometry),
  bounds: PROJECTOR.featureBounds(f.geometry),
  centerPt: f.properties.center
    ? PROJECTOR.project(f.properties.center[0], f.properties.center[1])
    : (() => {
        const b = PROJECTOR.featureBounds(f.geometry);
        return [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2] as [number, number];
      })(),
}));

const NATIONAL_OUTLINE_D = ADMIN0_FC.features.map((f) => PROJECTOR.geometryToPath(f.geometry)).join(" ");

interface AggStats {
  count: number;
  totalDec: number;
  pendingMut: number;
  alertCount: number; // encroached or stay
  lands: LandRecord[];
}

function getHeatColor(stats: AggStats | undefined, maxVal: number, mode: MapColorMode, isFocused: boolean): string {
  if (isFocused) return "#0b6e4f";
  if (!stats || stats.count === 0) return "#f1f5f9";
  if (mode === "STATUS") {
    if (stats.alertCount > 0) return "#fca5a5";
    if (stats.pendingMut > 0) return "#fcd34d";
    return "#6ee7b7";
  }
  const val = mode === "AREA" ? stats.totalDec : stats.count;
  const ratio = maxVal > 0 ? Math.log1p(val) / Math.log1p(maxVal) : 0;
  if (ratio < 0.3) return "#d1fae5";
  if (ratio < 0.6) return "#6ee7b7";
  if (ratio < 0.85) return "#10b981";
  return "#047857";
}

interface BangladeshLandMapProps {
  lands: LandRecord[];
  isBn?: boolean;
  compact?: boolean;
  focusDivision?: string;
  focusDistrict?: string;
  selectedRegionKey?: string | null;
  onSelectRegion?: (level: MapLevel, nameEn: string, landsInRegion: LandRecord[]) => void;
}

export function BangladeshLandMap({
  lands,
  isBn = false,
  compact = false,
  focusDivision,
  focusDistrict,
  selectedRegionKey,
  onSelectRegion,
}: BangladeshLandMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [level, setLevel] = useState<MapLevel>(focusDistrict ? "DISTRICT" : "DIVISION");
  const [colorMode, setColorMode] = useState<MapColorMode>("PLOTS");
  const [activeDivId, setActiveDivId] = useState<number | null>(() => {
    if (!focusDivision) return null;
    const match = ADMIN1_FC.features.find(
      (f) => normalizeGeoName(f.properties.name_en) === normalizeGeoName(focusDivision),
    );
    return match?.properties.div_id ?? null;
  });
  const [zoom, setZoom] = useState(1);
  const [hovered, setHovered] = useState<{
    nameEn: string;
    nameBn: string;
    areaSqKm: number;
    stats: AggStats | undefined;
    x: number;
    y: number;
  } | null>(null);

  const divStats = useMemo(() => {
    const map = new Map<string, AggStats>();
    lands.forEach((l) => {
      const k = normalizeGeoName(l.geo.division);
      const curr = map.get(k) || { count: 0, totalDec: 0, pendingMut: 0, alertCount: 0, lands: [] };
      curr.count += 1;
      curr.totalDec += l.totalAreaDecimal;
      if (l.mutationStatus !== "COMPLETED") curr.pendingMut += 1;
      if (l.possessionStatus === "ENCROACHED" || l.hasActiveStay) curr.alertCount += 1;
      curr.lands.push(l);
      map.set(k, curr);
    });
    return map;
  }, [lands]);

  const distStats = useMemo(() => {
    const map = new Map<string, AggStats>();
    lands.forEach((l) => {
      const k = normalizeGeoName(l.geo.district);
      const curr = map.get(k) || { count: 0, totalDec: 0, pendingMut: 0, alertCount: 0, lands: [] };
      curr.count += 1;
      curr.totalDec += l.totalAreaDecimal;
      if (l.mutationStatus !== "COMPLETED") curr.pendingMut += 1;
      if (l.possessionStatus === "ENCROACHED" || l.hasActiveStay) curr.alertCount += 1;
      curr.lands.push(l);
      map.set(k, curr);
    });
    return map;
  }, [lands]);

  const focusDivKey = focusDivision ? normalizeGeoName(focusDivision) : null;
  const focusDistKey = focusDistrict ? normalizeGeoName(focusDistrict) : null;

  const visibleFeatures = useMemo(() => {
    if (level === "DIVISION") return DIVISION_PATHS;
    if (activeDivId !== null) {
      return DISTRICT_PATHS.filter((d) => d.feature.properties.div_id === activeDivId);
    }
    return DISTRICT_PATHS;
  }, [level, activeDivId]);

  const statsMap = level === "DIVISION" ? divStats : distStats;
  const maxVal = useMemo(() => {
    let m = 0;
    visibleFeatures.forEach((vf) => {
      const s = statsMap.get(vf.key);
      if (!s) return;
      const v = colorMode === "AREA" ? s.totalDec : s.count;
      if (v > m) m = v;
    });
    return m;
  }, [visibleFeatures, statsMap, colorMode]);

  const viewBox = useMemo(() => {
    let minX = 0;
    let minY = 0;
    let maxX = PROJECTOR.width;
    let maxY = PROJECTOR.height;

    if (activeDivId !== null && level === "DISTRICT") {
      const feats = DISTRICT_PATHS.filter((d) => d.feature.properties.div_id === activeDivId);
      if (feats.length > 0) {
        minX = Math.min(...feats.map((f) => f.bounds.minX)) - 26;
        minY = Math.min(...feats.map((f) => f.bounds.minY)) - 26;
        maxX = Math.max(...feats.map((f) => f.bounds.maxX)) + 26;
        maxY = Math.max(...feats.map((f) => f.bounds.maxY)) + 26;
      }
    }

    const w = (maxX - minX) / zoom;
    const h = (maxY - minY) / zoom;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    return `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }, [activeDivId, level, zoom]);

  const activeDivName = useMemo(() => {
    if (activeDivId === null) return null;
    const found = ADMIN1_FC.features.find((f) => f.properties.div_id === activeDivId);
    return found ? (isBn ? found.properties.name_bn : found.properties.name_en) : null;
  }, [activeDivId, isBn]);

  const handleReset = () => {
    setActiveDivId(null);
    setLevel("DIVISION");
    setZoom(1);
  };

  return (
    <div className="space-y-2.5">
      {/* Toolbar */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setLevel("DIVISION");
                setActiveDivId(null);
                setZoom(1);
              }}
              className={`h-7 px-2.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                level === "DIVISION"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-muted"
              }`}
            >
              {isBn ? "৮ বিভাগ" : "8 Divisions"}
            </button>
            <button
              type="button"
              onClick={() => {
                setLevel("DISTRICT");
                setZoom(1);
              }}
              className={`h-7 px-2.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                level === "DISTRICT"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-muted"
              }`}
            >
              {isBn ? "৬৪ জেলা" : "64 Districts"}
            </button>
            {activeDivName && (
              <span className="px-2 py-1 rounded-lg bg-primary/10 text-primary font-bold text-[11px] inline-flex items-center gap-1.5">
                {activeDivName}
                <button
                  type="button"
                  onClick={handleReset}
                  className="hover:underline cursor-pointer"
                  aria-label="Reset zoom"
                >
                  ×
                </button>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-lg border border-border overflow-hidden bg-card">
              {(["PLOTS", "AREA", "STATUS"] as MapColorMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setColorMode(m)}
                  className={`h-7 px-2 text-[10.5px] font-bold transition-colors cursor-pointer ${
                    colorMode === m
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {m === "PLOTS" ? (isBn ? "প্লট" : "Plots") : m === "AREA" ? (isBn ? "আয়তন" : "Area") : isBn ? "অবস্থা" : "Status"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.35).toFixed(2))))}
              className="size-7 rounded-lg border border-border bg-card hover:bg-muted flex items-center justify-center cursor-pointer"
              title="Zoom in"
            >
              <Plus className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
              className="size-7 rounded-lg border border-border bg-card hover:bg-muted flex items-center justify-center cursor-pointer"
              title="Zoom out"
            >
              <Minus className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="size-7 rounded-lg border border-border bg-card hover:bg-muted flex items-center justify-center cursor-pointer"
              title="Reset view"
            >
              <RotateCcw className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => exportSvgSnapshot(svgRef.current, "bangladesh-land-map", "png")}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              title="Download PNG"
            >
              <Download className="size-3" /> PNG
            </button>
          </div>
        </div>
      )}

      {/* Map Canvas */}
      <div className="relative rounded-2xl border border-border/80 bg-gradient-to-b from-sky-50/80 via-slate-50 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900/95 dark:to-slate-800/70 overflow-hidden shadow-inner">
        {/* Subtle water / grid pattern */}
        <svg
          ref={svgRef}
          viewBox={viewBox}
          className={`w-full block transition-all duration-300 ${compact ? "h-[280px]" : "h-[520px]"}`}
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <pattern id="bdMapGrid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(100,116,139,0.12)" strokeWidth="0.7" />
            </pattern>
            <filter id="bdShadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.12" />
            </filter>
          </defs>

          <rect x="0" y="0" width={PROJECTOR.width} height={PROJECTOR.height} fill="url(#bdMapGrid)" />

          {/* National outline shadow backdrop */}
          <path d={NATIONAL_OUTLINE_D} fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" filter="url(#bdShadow)" opacity="0.5" />

          {/* Regions */}
          {visibleFeatures.map((item) => {
            const stats = statsMap.get(item.key);
            const isFocused =
              (level === "DIVISION" && focusDivKey === item.key) ||
              (level === "DISTRICT" && focusDistKey === item.key);
            const isSelected = selectedRegionKey === item.key;
            const fill = getHeatColor(stats, maxVal, colorMode, isFocused);
            const strokeColor = isSelected || isFocused ? "#0f172a" : "#64748b";
            const strokeW = isSelected || isFocused ? 2.2 : level === "DIVISION" ? 1.15 : 0.65;

            return (
              <path
                key={item.feature.properties.pcode}
                d={item.d}
                fill={fill}
                stroke={strokeColor}
                strokeWidth={strokeW}
                strokeLinejoin="round"
                className="cursor-pointer transition-all duration-200 hover:brightness-95"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (!rect) return;
                  setHovered({
                    nameEn: item.feature.properties.name_en,
                    nameBn: item.feature.properties.name_bn,
                    areaSqKm: item.feature.properties.area_sqkm,
                    stats,
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                  });
                }}
                onClick={() => {
                  if (level === "DIVISION" && !compact) {
                    const divId = (item.feature.properties as BdAdmin1Props).div_id;
                    setActiveDivId(divId);
                    setLevel("DISTRICT");
                    setZoom(1);
                  }
                  onSelectRegion?.(level, item.feature.properties.name_en, stats?.lands || []);
                }}
              />
            );
          })}

          {/* Region labels & pulsing pins */}
          {visibleFeatures.map((item) => {
            const stats = statsMap.get(item.key);
            const [cx, cy] = item.centerPt;
            const isFocused =
              (level === "DIVISION" && focusDivKey === item.key) ||
              (level === "DISTRICT" && focusDistKey === item.key);
            const hasAlert = (stats?.alertCount || 0) > 0;
            const showLabel = level === "DIVISION" || (activeDivId !== null && !compact) || isFocused;

            return (
              <g key={`lbl-${item.feature.properties.pcode}`} className="pointer-events-none">
                {(hasAlert || isFocused) && (
                  <>
                    <circle cx={cx} cy={cy} r={isFocused ? 14 : 11} fill={hasAlert ? "#ef4444" : "#0b6e4f"} opacity="0.22">
                      <animate attributeName="r" values="6;16;6" dur="2.2s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.45;0.05;0.45" dur="2.2s" repeatCount="indefinite" />
                    </circle>
                    <circle cx={cx} cy={cy} r={isFocused ? 5.5 : 4.2} fill={hasAlert ? "#dc2626" : "#0b6e4f"} stroke="#fff" strokeWidth="1.5" />
                  </>
                )}

                {!compact && stats && stats.count > 0 && !hasAlert && !isFocused && (
                  <circle cx={cx} cy={cy - (showLabel ? 10 : 0)} r="8.5" fill="#0f172a" opacity="0.82" />
                )}
                {!compact && stats && stats.count > 0 && !hasAlert && !isFocused && (
                  <text
                    x={cx}
                    y={cy - (showLabel ? 10 : 0) + 3.2}
                    textAnchor="middle"
                    className="fill-white text-[8.5px] font-bold"
                  >
                    {stats.count}
                  </text>
                )}

                {showLabel && (
                  <text
                    x={cx}
                    y={cy + (hasAlert || isFocused ? 16 : 6)}
                    textAnchor="middle"
                    className={`font-bold ${
                      isFocused ? "fill-slate-900 text-[11px]" : "fill-slate-800 dark:fill-slate-100 text-[10px]"
                    }`}
                    style={{ paintOrder: "stroke", stroke: "rgba(255,255,255,0.85)", strokeWidth: 3 }}
                  >
                    {isBn ? item.feature.properties.name_bn : item.feature.properties.name_en}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Compass Badge */}
        <div className="pointer-events-none absolute top-3 left-3 size-9 rounded-full bg-card/90 border border-border/80 shadow-xs flex flex-col items-center justify-center text-[9px] font-extrabold text-primary backdrop-blur-sm">
          <Compass className="size-4" />
          <span className="-mt-0.5 leading-none">N</span>
        </div>

        {/* Scale & Source Badge */}
        <div className="pointer-events-none absolute bottom-2.5 left-3 px-2 py-1 rounded-lg bg-card/85 border border-border/70 text-[10px] font-semibold text-muted-foreground backdrop-blur-sm flex items-center gap-1.5">
          <Layers className="size-3 text-primary" />
          <span>{isBn ? "বাংলাদেশ প্রশাসনিক সীমানা (HDX/OCHA)" : "Bangladesh Admin Boundaries (HDX/OCHA)"}</span>
        </div>

        {/* Interactive Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute z-20 rounded-xl bg-card/95 border border-border shadow-lg px-3 py-2 text-[11px] backdrop-blur-md min-w-[175px]"
            style={{
              left: Math.min(hovered.x + 14, 340),
              top: Math.max(hovered.y - 12, 12),
            }}
          >
            <div className="font-extrabold text-foreground">
              {hovered.nameEn} <span className="text-muted-foreground font-normal">({hovered.nameBn})</span>
            </div>
            <div className="text-[10px] text-muted-foreground mb-1">
              {Math.round(hovered.areaSqKm).toLocaleString()} sq km
            </div>
            {hovered.stats && hovered.stats.count > 0 ? (
              <div className="space-y-0.5 border-t border-border/60 pt-1">
                <div className="flex justify-between gap-3"><span>Plots:</span><strong>{hovered.stats.count}</strong></div>
                <div className="flex justify-between gap-3"><span>Area:</span><strong>{hovered.stats.totalDec.toFixed(1)} dec</strong></div>
                <div className="flex justify-between gap-3"><span>Mut. Pending:</span><strong className="text-amber-600">{hovered.stats.pendingMut}</strong></div>
                {hovered.stats.alertCount > 0 && (
                  <div className="flex justify-between gap-3"><span>Encroached/Stay:</span><strong className="text-destructive">{hovered.stats.alertCount}</strong></div>
                )}
              </div>
            ) : (
              <div className="text-[10px] text-muted-foreground border-t border-border/60 pt-1">
                No registered plots in this area
              </div>
            )}
          </div>
        )}
      </div>

      {/* Legend */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-foreground px-1">
          <div className="flex flex-wrap items-center gap-3">
            {colorMode === "STATUS" ? (
              <>
                <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#6ee7b7] border border-emerald-600" /> Mutated</span>
                <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#fcd34d] border border-amber-600" /> Mutation Pending</span>
                <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#fca5a5] border border-red-600" /> Encroached / Stay</span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#f1f5f9] border border-slate-300" /> 0</span>
                <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#d1fae5] border border-emerald-300" /> Low</span>
                <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#6ee7b7] border border-emerald-500" /> Med</span>
                <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#047857]" /> High</span>
              </>
            )}
          </div>
          <span className="inline-flex items-center gap-1 font-medium">
            <Maximize2 className="size-3" />
            {isBn ? "জুম/ড্রিল-ডাউন করতে যেকোনো বিভাগে ক্লিক করুন" : "Click any Division to drill down to Districts"}
          </span>
        </div>
      )}
    </div>
  );
}
