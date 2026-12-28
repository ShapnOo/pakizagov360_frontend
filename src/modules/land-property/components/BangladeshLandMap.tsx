import { useEffect, useMemo, useRef, useState } from "react";
import { Compass, Download, Layers, MapPin, Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import admin0Raw from "../data/maps/bd-admin0.geojson?raw";
import admin1Raw from "../data/maps/bd-admin1.geojson?raw";
import admin2Raw from "../data/maps/bd-admin2.geojson?raw";
import {
  createBdProjector,
  exportSvgSnapshot,
  formatLonLat,
  loadDivisionUpazilas,
  matchUpazilaFeature,
  normalizeGeoName,
  resolvePlotLonLat,
  type BdAdmin1Props,
  type BdAdmin2Props,
  type BdAdmin3Props,
  type BdFeature,
  type BdFeatureCollection,
} from "../utils/bdGeoProjector";
import type { LandRecord } from "../types/landTypes";

type MapLevel = "DIVISION" | "DISTRICT" | "UPAZILA";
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
  alertCount: number;
  lands: LandRecord[];
}

function getHeatColor(stats: AggStats | undefined, maxVal: number, mode: MapColorMode, isFocused: boolean, hasAlertFocus = false): string {
  if (isFocused) return hasAlertFocus ? "#fecaca" : "#0b6e4f";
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
  focusUpazila?: string;
  focusMouza?: string;
  selectedRegionKey?: string | null;
  onSelectRegion?: (level: MapLevel, nameEn: string, landsInRegion: LandRecord[]) => void;
}

export function BangladeshLandMap({
  lands,
  isBn = false,
  compact = false,
  focusDivision,
  focusDistrict,
  focusUpazila,
  focusMouza,
  selectedRegionKey,
  onSelectRegion,
}: BangladeshLandMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const initialDivId = useMemo(() => {
    if (!focusDivision) return null;
    return (
      ADMIN1_FC.features.find(
        (f) => normalizeGeoName(f.properties.name_en) === normalizeGeoName(focusDivision),
      )?.properties.div_id ?? null
    );
  }, [focusDivision]);

  const initialDistId = useMemo(() => {
    if (!focusDistrict) return null;
    return (
      ADMIN2_FC.features.find(
        (f) => normalizeGeoName(f.properties.name_en) === normalizeGeoName(focusDistrict),
      )?.properties.dist_id ?? null
    );
  }, [focusDistrict]);

  const [level, setLevel] = useState<MapLevel>(
    focusDistrict && (focusUpazila || compact) ? "UPAZILA" : focusDistrict ? "DISTRICT" : "DIVISION",
  );
  const [colorMode, setColorMode] = useState<MapColorMode>("PLOTS");
  const [activeDivId, setActiveDivId] = useState<number | null>(initialDivId);
  const [activeDistId, setActiveDistId] = useState<number | null>(initialDistId);
  const [upazilaFeatures, setUpazilaFeatures] = useState<Array<BdFeature<BdAdmin3Props>>>([]);
  const [upazilaLoading, setUpazilaLoading] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [hovered, setHovered] = useState<{
    nameEn: string;
    nameBn: string;
    sublabel?: string;
    areaSqKm: number;
    stats?: AggStats;
    x: number;
    y: number;
  } | null>(null);

  // Sync focus when user navigates between plots
  useEffect(() => {
    if (focusDistrict && initialDistId !== null) {
      setActiveDivId(initialDivId);
      setActiveDistId(initialDistId);
      setLevel(focusUpazila || compact ? "UPAZILA" : "DISTRICT");
      setZoom(1);
    }
  }, [focusDivision, focusDistrict, focusUpazila, initialDivId, initialDistId, compact]);

  // Lazy-load Upazila GeoJSON when entering UPAZILA level
  useEffect(() => {
    if (level !== "UPAZILA" || activeDivId === null) return;
    let cancelled = false;
    setUpazilaLoading(true);
    loadDivisionUpazilas(activeDivId)
      .then((feats) => {
        if (!cancelled) setUpazilaFeatures(feats);
      })
      .catch(() => {
        if (!cancelled) setUpazilaFeatures([]);
      })
      .finally(() => {
        if (!cancelled) setUpazilaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [level, activeDivId]);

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

  const upazilaPaths = useMemo(() => {
    if (level !== "UPAZILA") return [];
    const filtered = activeDistId !== null
      ? upazilaFeatures.filter((f) => f.properties.dist_id === activeDistId)
      : upazilaFeatures;
    return filtered.map((f) => ({
      feature: f,
      key: f.properties.name_en.toLowerCase(),
      d: PROJECTOR.geometryToPath(f.geometry),
      bounds: PROJECTOR.featureBounds(f.geometry),
      centerPt: f.properties.center
        ? PROJECTOR.project(f.properties.center[0], f.properties.center[1])
        : (() => {
            const b = PROJECTOR.featureBounds(f.geometry);
            return [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2] as [number, number];
          })(),
    }));
  }, [level, upazilaFeatures, activeDistId]);

  const focusDivKey = focusDivision ? normalizeGeoName(focusDivision) : null;
  const focusDistKey = focusDistrict ? normalizeGeoName(focusDistrict) : null;

  const focusedUpazilaPcode = useMemo(() => {
    if (!focusDistrict || !focusUpazila || upazilaFeatures.length === 0) return null;
    return matchUpazilaFeature(upazilaFeatures, focusDistrict, focusUpazila, focusMouza)?.properties.pcode ?? null;
  }, [upazilaFeatures, focusDistrict, focusUpazila, focusMouza]);

  // Exact GPS pinpoint markers for all plots visible at the current zoom
  const plotPins = useMemo(() => {
    return lands.map((l) => {
      const distCenter = ADMIN2_FC.features.find(
        (d) => normalizeGeoName(d.properties.name_en) === normalizeGeoName(l.geo.district),
      )?.properties.center;
      const upaCenter =
        upazilaFeatures.length > 0
          ? matchUpazilaFeature(upazilaFeatures, l.geo.district, l.geo.upazila, l.geo.mouza)?.properties.center
          : null;
      const resolved = resolvePlotLonLat(l.id, l.geo, upaCenter || distCenter);
      const [x, y] = PROJECTOR.project(resolved.coords[0], resolved.coords[1]);
      return {
        land: l,
        lonLat: resolved.coords,
        accuracy: resolved.accuracy,
        x,
        y,
        isAlert: l.possessionStatus === "ENCROACHED" || l.hasActiveStay,
      };
    });
  }, [lands, upazilaFeatures]);

  const primaryPin = plotPins.length === 1 ? plotPins[0] : null;

  const visibleDivDistFeatures = useMemo(() => {
    if (level === "DIVISION") return DIVISION_PATHS;
    if (level === "DISTRICT") {
      return activeDivId !== null
        ? DISTRICT_PATHS.filter((d) => d.feature.properties.div_id === activeDivId)
        : DISTRICT_PATHS;
    }
    return [];
  }, [level, activeDivId]);

  const statsMap = level === "DIVISION" ? divStats : distStats;
  const maxVal = useMemo(() => {
    let m = 0;
    visibleDivDistFeatures.forEach((vf) => {
      const s = statsMap.get(vf.key);
      if (!s) return;
      const v = colorMode === "AREA" ? s.totalDec : s.count;
      if (v > m) m = v;
    });
    return m;
  }, [visibleDivDistFeatures, statsMap, colorMode]);

  const viewBox = useMemo(() => {
    let minX = 0;
    let minY = 0;
    let maxX = PROJECTOR.width;
    let maxY = PROJECTOR.height;

    if (level === "UPAZILA" && upazilaPaths.length > 0) {
      minX = Math.min(...upazilaPaths.map((f) => f.bounds.minX)) - 10;
      minY = Math.min(...upazilaPaths.map((f) => f.bounds.minY)) - 10;
      maxX = Math.max(...upazilaPaths.map((f) => f.bounds.maxX)) + 10;
      maxY = Math.max(...upazilaPaths.map((f) => f.bounds.maxY)) + 10;
    } else if (level === "DISTRICT" && activeDivId !== null) {
      const feats = DISTRICT_PATHS.filter((d) => d.feature.properties.div_id === activeDivId);
      if (feats.length > 0) {
        minX = Math.min(...feats.map((f) => f.bounds.minX)) - 22;
        minY = Math.min(...feats.map((f) => f.bounds.minY)) - 22;
        maxX = Math.max(...feats.map((f) => f.bounds.maxX)) + 22;
        maxY = Math.max(...feats.map((f) => f.bounds.maxY)) + 22;
      }
    }

    const w = (maxX - minX) / zoom;
    const h = (maxY - minY) / zoom;
    const cx = primaryPin && zoom > 1.2 && level === "UPAZILA" ? primaryPin.x : (minX + maxX) / 2;
    const cy = primaryPin && zoom > 1.2 && level === "UPAZILA" ? primaryPin.y : (minY + maxY) / 2;
    return `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }, [level, activeDivId, upazilaPaths, zoom, primaryPin]);

  const activeDivName = useMemo(() => {
    if (activeDivId === null) return null;
    const found = ADMIN1_FC.features.find((f) => f.properties.div_id === activeDivId);
    return found ? (isBn ? found.properties.name_bn : found.properties.name_en) : null;
  }, [activeDivId, isBn]);

  const activeDistName = useMemo(() => {
    if (activeDistId === null) return null;
    const found = ADMIN2_FC.features.find((f) => f.properties.dist_id === activeDistId);
    return found ? (isBn ? found.properties.name_bn : found.properties.name_en) : null;
  }, [activeDistId, isBn]);

  const handleReset = () => {
    setActiveDivId(null);
    setActiveDistId(null);
    setLevel("DIVISION");
    setZoom(1);
  };

  // Scale font size inversely with viewBox span so labels look crisp at every zoom!
  const vbWidth = Number(viewBox.split(" ")[2]) || PROJECTOR.width;
  const labelScale = Math.max(0.2, Math.min(1, vbWidth / PROJECTOR.width));

  return (
    <div className="space-y-2.5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={handleReset}
            className={`h-7 px-2 rounded-lg font-bold border transition-colors cursor-pointer text-[10.5px] ${
              level === "DIVISION"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-border hover:bg-muted"
            }`}
          >
            {isBn ? "বাংলাদেশ" : "BD"}
          </button>
          <button
            type="button"
            onClick={() => {
              setLevel("DISTRICT");
              setZoom(1);
            }}
            className={`h-7 px-2 rounded-lg font-bold border transition-colors cursor-pointer text-[10.5px] ${
              level === "DISTRICT"
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-foreground border-border hover:bg-muted"
            }`}
          >
            {activeDivName || (isBn ? "৬৪ জেলা" : "Districts")}
          </button>
          {(activeDistName || level === "UPAZILA") && (
            <button
              type="button"
              onClick={() => {
                setLevel("UPAZILA");
                setZoom(1);
              }}
              className={`h-7 px-2 rounded-lg font-bold border transition-colors cursor-pointer text-[10.5px] ${
                level === "UPAZILA"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-muted"
              }`}
            >
              {activeDistName ? `${activeDistName} ↑` : isBn ? "উপজেলা" : "Upazilas"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {!compact && (
            <div className="inline-flex rounded-lg border border-border overflow-hidden bg-card">
              {(["PLOTS", "AREA", "STATUS"] as MapColorMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setColorMode(m)}
                  className={`h-7 px-2 text-[10px] font-bold transition-colors cursor-pointer ${
                    colorMode === m
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {m === "PLOTS" ? (isBn ? "প্লট" : "Plots") : m === "AREA" ? (isBn ? "আয়তন" : "Area") : isBn ? "অবস্থা" : "Status"}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(2))))}
            className="size-7 rounded-lg border border-border bg-card hover:bg-muted flex items-center justify-center cursor-pointer"
            title="Zoom in"
          >
            <Plus className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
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
          {!compact && (
            <button
              type="button"
              onClick={() => exportSvgSnapshot(svgRef.current, "bangladesh-land-map", "png")}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="size-3" /> PNG
            </button>
          )}
        </div>
      </div>

      {/* Map Canvas */}
      <div className="relative rounded-2xl border border-border/80 bg-gradient-to-b from-sky-50/80 via-slate-50 to-emerald-50/40 dark:from-slate-900 dark:via-slate-900/95 dark:to-slate-800/70 overflow-hidden shadow-inner">
        {upazilaLoading && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/50 backdrop-blur-[2px] text-xs font-bold text-primary">
            Loading Upazila / Thana boundaries…
          </div>
        )}

        <svg
          ref={svgRef}
          viewBox={viewBox}
          className={`w-full block transition-all duration-300 ${compact ? "h-[300px]" : "h-[520px]"}`}
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <pattern id="bdMapGrid" width={32 * labelScale} height={32 * labelScale} patternUnits="userSpaceOnUse">
              <path d={`M ${32 * labelScale} 0 L 0 0 0 ${32 * labelScale}`} fill="none" stroke="rgba(100,116,139,0.12)" strokeWidth={0.6 * labelScale} />
            </pattern>
          </defs>

          <rect x="-200" y="-200" width={PROJECTOR.width + 400} height={PROJECTOR.height + 400} fill="url(#bdMapGrid)" />

          {/* Faint national backdrop for geographic context */}
          <path d={NATIONAL_OUTLINE_D} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={1.1 * labelScale} opacity={level === "UPAZILA" ? 0.3 : 0.45} />

          {/* LEVEL 1 & 2: Divisions & Districts */}
          {visibleDivDistFeatures.map((item) => {
            const stats = statsMap.get(item.key);
            const isFocused =
              (level === "DIVISION" && focusDivKey === item.key) ||
              (level === "DISTRICT" && focusDistKey === item.key);
            const hasAlertFocus = Boolean(isFocused && primaryPin?.isAlert);
            const isSelected = selectedRegionKey === item.key;
            const fill = getHeatColor(stats, maxVal, colorMode, isFocused, hasAlertFocus);
            const strokeColor = isSelected || isFocused ? "#0f172a" : "#64748b";
            const strokeW = (isSelected || isFocused ? 2.2 : level === "DIVISION" ? 1.15 : 0.75) * labelScale;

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
                  if (level === "DIVISION") {
                    const divId = (item.feature.properties as BdAdmin1Props).div_id;
                    setActiveDivId(divId);
                    setActiveDistId(null);
                    setLevel("DISTRICT");
                    setZoom(1);
                  } else if (level === "DISTRICT") {
                    const dProps = item.feature.properties as BdAdmin2Props;
                    setActiveDivId(dProps.div_id);
                    setActiveDistId(dProps.dist_id);
                    setLevel("UPAZILA");
                    setZoom(1);
                  }
                  onSelectRegion?.(level, item.feature.properties.name_en, stats?.lands || []);
                }}
              />
            );
          })}

          {/* LEVEL 3: Upazila / Thana / City Corporation Polygons */}
          {level === "UPAZILA" &&
            upazilaPaths.map((item) => {
              const isFocused = item.feature.properties.pcode === focusedUpazilaPcode;
              const isAlert = Boolean(isFocused && primaryPin?.isAlert);
              return (
                <path
                  key={item.feature.properties.pcode}
                  d={item.d}
                  fill={isFocused ? (isAlert ? "#fecaca" : "#a7f3d0") : "#f8fafc"}
                  stroke={isFocused ? (isAlert ? "#dc2626" : "#047857") : "#64748b"}
                  strokeWidth={(isFocused ? 2.6 : 0.9) * labelScale}
                  strokeLinejoin="round"
                  className="cursor-pointer transition-colors hover:fill-primary/15"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                    if (!rect) return;
                    setHovered({
                      nameEn: item.feature.properties.name_en,
                      nameBn: item.feature.properties.dist_bn,
                      sublabel: `${item.feature.properties.dist_en} District`,
                      areaSqKm: item.feature.properties.area_sqkm,
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    });
                  }}
                />
              );
            })}

          {/* Upazila labels */}
          {level === "UPAZILA" &&
            upazilaPaths.map((item) => {
              const [cx, cy] = item.centerPt;
              const isFocused = item.feature.properties.pcode === focusedUpazilaPcode;
              const shortName = item.feature.properties.name_en
                .replace("City Corporation", "CC")
                .replace("Sadar", "Sadar");
              return (
                <text
                  key={`ulbl-${item.feature.properties.pcode}`}
                  x={cx}
                  y={cy + (isFocused ? 14 * labelScale : 3 * labelScale)}
                  textAnchor="middle"
                  className={`pointer-events-none ${isFocused ? "font-extrabold fill-slate-900" : "font-semibold fill-slate-600"}`}
                  fontSize={(isFocused ? 9.5 : 8) * labelScale}
                  style={{
                    paintOrder: "stroke",
                    stroke: "rgba(255,255,255,0.92)",
                    strokeWidth: 2.5 * labelScale,
                  }}
                >
                  {shortName}
                </text>
              );
            })}

          {/* Division / District Labels */}
          {visibleDivDistFeatures.map((item) => {
            const [cx, cy] = item.centerPt;
            const isFocused =
              (level === "DIVISION" && focusDivKey === item.key) ||
              (level === "DISTRICT" && focusDistKey === item.key);
            const showLabel = level === "DIVISION" || activeDivId !== null || isFocused;
            if (!showLabel) return null;
            return (
              <text
                key={`lbl-${item.feature.properties.pcode}`}
                x={cx}
                y={cy + (isFocused ? 20 * labelScale : 4 * labelScale)}
                textAnchor="middle"
                className={`pointer-events-none font-bold ${isFocused ? "fill-slate-900" : "fill-slate-800"}`}
                fontSize={(isFocused ? 11 : 9.5) * labelScale}
                style={{
                  paintOrder: "stroke",
                  stroke: "rgba(255,255,255,0.9)",
                  strokeWidth: 3 * labelScale,
                }}
              >
                {isBn ? item.feature.properties.name_bn : item.feature.properties.name_en}
              </text>
            );
          })}

          {/* Exact GPS Pinpoint Markers for Plots */}
          {(level === "UPAZILA" || !compact || plotPins.length === 1) &&
            plotPins.map((pin) => {
              const r = 10 * labelScale;
              const dotR = 4.6 * labelScale;
              const pinColor = pin.isAlert ? "#dc2626" : "#0b6e4f";
              return (
                <g
                  key={`pin-${pin.land.id}`}
                  className="cursor-pointer"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                    if (!rect) return;
                    setHovered({
                      nameEn: `${pin.land.propertyNo} — ${pin.land.geo.mouza}`,
                      nameBn: `${pin.land.geo.upazila}, ${pin.land.geo.district}`,
                      sublabel: `${formatLonLat(pin.lonLat)} (${pin.accuracy} pin)`,
                      areaSqKm: 0,
                      stats: {
                        count: 1,
                        totalDec: pin.land.totalAreaDecimal,
                        pendingMut: pin.land.mutationStatus !== "COMPLETED" ? 1 : 0,
                        alertCount: pin.isAlert ? 1 : 0,
                        lands: [pin.land],
                      },
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    });
                  }}
                >
                  {/* Crosshair ticks at exact spot */}
                  <line x1={pin.x - r * 1.4} y1={pin.y} x2={pin.x + r * 1.4} y2={pin.y} stroke={pinColor} strokeWidth={0.8 * labelScale} opacity="0.55" />
                  <line x1={pin.x} y1={pin.y - r * 1.4} x2={pin.x} y2={pin.y + r * 1.4} stroke={pinColor} strokeWidth={0.8 * labelScale} opacity="0.55" />
                  {/* Pulsing radar ring */}
                  <circle cx={pin.x} cy={pin.y} r={r} fill={pinColor} opacity="0.22">
                    <animate attributeName="r" values={`${dotR};${r * 1.8};${dotR}`} dur="2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.5;0.05;0.5" dur="2s" repeatCount="indefinite" />
                  </circle>
                  {/* Pin dot */}
                  <circle cx={pin.x} cy={pin.y} r={dotR} fill={pinColor} stroke="#fff" strokeWidth={1.6 * labelScale} />
                  {/* Exact Mouza Callout Badge next to pin */}
                  {level === "UPAZILA" && primaryPin?.land.id === pin.land.id && (
                    <g transform={`translate(${pin.x + 12 * labelScale}, ${pin.y - 16 * labelScale})`}>
                      <rect
                        x="0"
                        y="0"
                        width={118 * labelScale}
                        height={24 * labelScale}
                        rx={5 * labelScale}
                        fill="#0f172a"
                        opacity="0.92"
                      />
                      <text
                        x={6 * labelScale}
                        y={10 * labelScale}
                        className="fill-white font-extrabold"
                        fontSize={7.8 * labelScale}
                      >
                        {pin.land.geo.mouza} ({pin.land.geo.upazila})
                      </text>
                      <text
                        x={6 * labelScale}
                        y={19 * labelScale}
                        className="fill-emerald-300 font-mono"
                        fontSize={6.5 * labelScale}
                      >
                        {formatLonLat(pin.lonLat)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
        </svg>

        {/* Compass Badge */}
        <div className="pointer-events-none absolute top-3 left-3 size-8 rounded-full bg-card/90 border border-border/80 shadow-xs flex flex-col items-center justify-center text-[8px] font-extrabold text-primary backdrop-blur-sm">
          <Compass className="size-3.5" />
          <span className="-mt-0.5 leading-none">N</span>
        </div>

        {/* Exact GPS Coordinate Chip (Single Plot Focus) */}
        {primaryPin && (
          <div className="pointer-events-none absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-900/90 text-white text-[10px] font-mono shadow-sm flex items-center gap-1.5 backdrop-blur-sm">
            <MapPin className="size-3 text-emerald-400" />
            <span>{formatLonLat(primaryPin.lonLat)}</span>
            <span className="px-1.5 py-0.2 rounded bg-white/15 text-[8.5px] font-sans font-bold uppercase">
              {primaryPin.accuracy}
            </span>
          </div>
        )}

        {/* Source Badge */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 px-2 py-1 rounded-lg bg-card/85 border border-border/70 text-[9.5px] font-semibold text-muted-foreground backdrop-blur-sm flex items-center gap-1">
          <Layers className="size-3 text-primary" />
          <span>{level === "UPAZILA" ? "ADM3 Upazila/Thana" : level === "DISTRICT" ? "ADM2 District" : "ADM1 Division"}</span>
        </div>

        {/* Hover Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute z-20 rounded-xl bg-card/95 border border-border shadow-lg px-3 py-2 text-[11px] backdrop-blur-md min-w-[180px]"
            style={{
              left: Math.min(hovered.x + 14, 300),
              top: Math.max(hovered.y - 12, 12),
            }}
          >
            <div className="font-extrabold text-foreground">{hovered.nameEn}</div>
            <div className="text-[10px] text-muted-foreground">
              {hovered.sublabel || hovered.nameBn}
              {hovered.areaSqKm > 0 ? ` • ${Math.round(hovered.areaSqKm).toLocaleString()} sq km` : ""}
            </div>
            {hovered.stats && hovered.stats.count > 0 && (
              <div className="space-y-0.5 border-t border-border/60 pt-1 mt-1">
                <div className="flex justify-between gap-3"><span>Plots:</span><strong>{hovered.stats.count}</strong></div>
                <div className="flex justify-between gap-3"><span>Area:</span><strong>{hovered.stats.totalDec.toFixed(1)} dec</strong></div>
                {hovered.stats.alertCount > 0 && (
                  <div className="flex justify-between gap-3"><span>Alert:</span><strong className="text-destructive">{hovered.stats.alertCount} Stay/Enc.</strong></div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Hint */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-foreground px-1">
          <span className="inline-flex items-center gap-1 font-medium">
            <Maximize2 className="size-3" />
            {isBn
              ? "বিভাগ → জেলা → উপজেলা পর্যন্ত ড্রিল-ডাউন করুন"
              : "Click Division → District → Upazila/Thana to inspect exact plot pins"}
          </span>
          <span className="font-mono text-[10px]">{plotPins.length} plot pin(s) plotted</span>
        </div>
      )}
    </div>
  );
}
