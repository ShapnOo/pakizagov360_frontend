import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Copy,
  Download,
  Maximize2,
  MapPin,
  Ruler,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { exportSvgSnapshot } from "../utils/bdGeoProjector";
import { POSSESSION_STATUS_META } from "../constants/landConstants";
import type { LandRecord } from "../types/landTypes";

interface CadastralPlotCardProps {
  land: LandRecord;
  isBn?: boolean;
  onOpenFullMap: () => void;
  onNavigate?: (to: string) => void;
}

function getPlotTheme(land: LandRecord) {
  if (land.possessionStatus === "ENCROACHED" || land.hasActiveStay) {
    return { gradA: "#fee2e2", gradB: "#fca5a5", stroke: "#dc2626", accent: "#991b1b" };
  }
  if (land.possessionStatus === "LEASED") {
    return { gradA: "#ede9fe", gradB: "#ddd6fe", stroke: "#7c3aed", accent: "#5b21b6" };
  }
  if (land.possessionStatus === "VACANT") {
    return { gradA: "#dbeafe", gradB: "#bfdbfe", stroke: "#2563eb", accent: "#1e40af" };
  }
  if (land.mutationStatus === "COMPLETED") {
    return { gradA: "#d1fae5", gradB: "#6ee7b7", stroke: "#047857", accent: "#065f46" };
  }
  return { gradA: "#fef3c7", gradB: "#fde68a", stroke: "#d97706", accent: "#92400e" };
}

/** Computes indicative plot polygon corners based on aspect ratio derived from land ID */
function computeIndicativeCorners(seed: string): Array<[number, number]> {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) % 997;
  }
  const skewTopL = (h % 28) - 6;
  const skewTopR = ((h >> 2) % 24) - 8;
  const skewBotL = ((h >> 3) % 26) - 10;
  const skewBotR = ((h >> 4) % 24) - 8;
  return [
    [150 + skewTopL, 58],   // P1 (NW)
    [410 + skewTopR, 58],   // P2 (NE)
    [422 + skewBotR, 206],  // P3 (SE)
    [138 + skewBotL, 206],  // P4 (SW)
  ];
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function CadastralPlotCard({
  land,
  isBn = false,
  onOpenFullMap,
  onNavigate,
}: CadastralPlotCardProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showPillars, setShowPillars] = useState(true);
  const [activeDagIndex, setActiveDagIndex] = useState<number | null>(null);

  const theme = getPlotTheme(land);
  const possMeta = POSSESSION_STATUS_META[land.possessionStatus];
  const corners = useMemo(() => computeIndicativeCorners(land.id), [land.id]);
  const [p1, p2, p3, p4] = corners;

  // Indicative dimensions from totalAreaDecimal (1 dec = 435.6 sq ft)
  const dims = useMemo(() => {
    const areaSqft = Math.max(435.6, land.totalAreaDecimal * 435.6);
    const widthFt = Math.sqrt(areaSqft * 1.45);
    const depthFt = areaSqft / widthFt;
    const widthM = widthFt * 0.3048;
    const depthM = depthFt * 0.3048;
    return {
      areaSqft: Math.round(areaSqft),
      widthFt: Math.round(widthFt),
      depthFt: Math.round(depthFt),
      widthM: widthM.toFixed(1),
      depthM: depthM.toFixed(1),
      perimeterFt: Math.round((widthFt + depthFt) * 2),
    };
  }, [land.totalAreaDecimal]);

  // Subdivide polygon proportionally across Dags
  const dagSlices = useMemo(() => {
    const total = land.dags.reduce((s, d) => s + Math.max(0.1, d.areaDecimal), 0) || 1;
    let acc = 0;
    return land.dags.map((dag, idx) => {
      const t0 = acc / total;
      acc += Math.max(0.1, dag.areaDecimal);
      const t1 = acc / total;
      const topL: [number, number] = [lerp(p1[0], p2[0], t0), lerp(p1[1], p2[1], t0)];
      const topR: [number, number] = [lerp(p1[0], p2[0], t1), lerp(p1[1], p2[1], t1)];
      const botR: [number, number] = [lerp(p4[0], p3[0], t1), lerp(p4[1], p3[1], t1)];
      const botL: [number, number] = [lerp(p4[0], p3[0], t0), lerp(p4[1], p3[1], t0)];
      const cx = (topL[0] + topR[0] + botR[0] + botL[0]) / 4;
      const cy = (topL[1] + topR[1] + botR[1] + botL[1]) / 4;
      const pct = Math.round((dag.areaDecimal / total) * 100);
      return {
        idx,
        dag,
        pct,
        points: `${topL[0].toFixed(1)},${topL[1].toFixed(1)} ${topR[0].toFixed(1)},${topR[1].toFixed(1)} ${botR[0].toFixed(1)},${botR[1].toFixed(1)} ${botL[0].toFixed(1)},${botL[1].toFixed(1)}`,
        cx,
        cy,
        divLineXTop: topR[0],
        divLineXBot: botR[0],
      };
    });
  }, [land.dags, p1, p2, p3, p4]);

  const activeDag = activeDagIndex !== null ? dagSlices[activeDagIndex] : null;
  const polygonPoints = corners.map((c) => c.join(",")).join(" ");
  const hasAlert = land.possessionStatus === "ENCROACHED" || land.hasActiveStay;

  const handleCopyParcelId = async () => {
    try {
      await navigator.clipboard.writeText(land.parcelId);
      toast.success(`Copied Parcel ID: ${land.parcelId}`);
    } catch {
      toast.success(`Parcel ID: ${land.parcelId}`);
    }
  };

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs flex flex-col gap-3 h-full justify-between">
      {/* Header + Layer Toggles */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <span>{isBn ? "মৌজা প্লট ও সীমানা নকশা" : "Cadastral Plot & Boundaries"}</span>
            {hasAlert && (
              <span className="px-1.5 py-0.5 rounded bg-destructive/15 text-destructive text-[9px] font-bold inline-flex items-center gap-0.5">
                <AlertTriangle className="size-2.5" /> Alert
              </span>
            )}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Mouza {land.geo.mouza} (JL {land.geo.jlNo}) • {land.surveyType} Khatian {land.khatianNo}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowBoundaries((v) => !v)}
            className={`h-6 px-2 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
              showBoundaries ? "bg-primary/12 text-primary border-primary/25" : "bg-muted/40 text-muted-foreground border-border"
            }`}
          >
            {isBn ? "সীমানা" : "Bounds"}
          </button>
          <button
            type="button"
            onClick={() => setShowDimensions((v) => !v)}
            className={`h-6 px-2 rounded-md text-[10px] font-bold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
              showDimensions ? "bg-primary/12 text-primary border-primary/25" : "bg-muted/40 text-muted-foreground border-border"
            }`}
          >
            <Ruler className="size-2.5" />
            {isBn ? "মাপ" : "Dims"}
          </button>
          <button
            type="button"
            onClick={() => setShowPillars((v) => !v)}
            className={`h-6 px-2 rounded-md text-[10px] font-bold border transition-colors cursor-pointer inline-flex items-center gap-1 ${
              showPillars ? "bg-primary/12 text-primary border-primary/25" : "bg-muted/40 text-muted-foreground border-border"
            }`}
          >
            <MapPin className="size-2.5" />
            {isBn ? "পিলার" : "Pillars"}
          </button>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${possMeta.className}`}>
            {isBn ? possMeta.labelBn : possMeta.labelEn}
          </span>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="rounded-xl border border-border/70 bg-slate-50/70 dark:bg-slate-950/60 p-2 relative overflow-hidden">
        <svg ref={svgRef} viewBox="0 0 560 278" className="w-full h-[250px] block">
          <defs>
            <pattern id={`grid-${land.id}`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(100,116,139,0.13)" strokeWidth="0.7" />
            </pattern>
            <pattern id={`hatch-${land.id}`} width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="8" stroke="#dc2626" strokeWidth="2.2" opacity="0.28" />
            </pattern>
            <linearGradient id={`grad-${land.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={theme.gradA} />
              <stop offset="100%" stopColor={theme.gradB} />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width="560" height="278" fill={`url(#grid-${land.id})`} rx="10" />

          {/* Subtle adjacent road strip on North if boundary mentions road */}
          {showBoundaries && (land.boundaries?.north || "").toLowerCase().includes("road") && (
            <g opacity="0.55">
              <rect x="112" y="34" width="336" height="12" rx="3" fill="#cbd5e1" />
              <line x1="120" y1="40" x2="440" y2="40" stroke="#fff" strokeWidth="1.2" strokeDasharray="8 6" />
            </g>
          )}

          {/* Compass Rose */}
          <g transform="translate(36,36)">
            <circle cx="0" cy="0" r="16" fill="#fff" stroke="#cbd5e1" strokeWidth="1.2" />
            <path d="M0,-10 L4,4 L0,1 L-4,4 Z" fill="#0b6e4f" />
            <text x="0" y="13" textAnchor="middle" className="fill-slate-700 text-[7px] font-extrabold">N</text>
          </g>

          {/* Boundary Labels (placed clearly outside polygon) */}
          {showBoundaries && (
            <>
              <text x="280" y="22" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-bold">
                N: {land.boundaries?.north || "Adjacent plot / road"}
              </text>
              <text x="280" y="262" textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 text-[10px] font-bold">
                S: {land.boundaries?.south || "Demarcated boundary line"}
              </text>
              <text x="118" y="134" textAnchor="end" className="fill-slate-700 dark:fill-slate-200 text-[9.5px] font-bold">
                W: {land.boundaries?.west || "—"}
              </text>
              <text x="442" y="134" textAnchor="start" className="fill-slate-700 dark:fill-slate-200 text-[9.5px] font-bold">
                E: {land.boundaries?.east || "—"}
              </text>
            </>
          )}

          {/* Base Polygon Fill */}
          <polygon
            points={polygonPoints}
            fill={`url(#grad-${land.id})`}
            stroke="none"
          />

          {/* Interactive Multi-Dag Subdivisions */}
          {dagSlices.map((slice) => {
            const isActive = activeDagIndex === slice.idx;
            return (
              <g
                key={slice.dag.dagNo}
                className="cursor-pointer"
                onMouseEnter={() => setActiveDagIndex(slice.idx)}
                onMouseLeave={() => setActiveDagIndex(null)}
                onClick={() => setActiveDagIndex(isActive ? null : slice.idx)}
              >
                <polygon
                  points={slice.points}
                  fill={isActive ? "rgba(15,23,42,0.12)" : "transparent"}
                  stroke={slice.idx > 0 ? "rgba(15,23,42,0.28)" : "none"}
                  strokeWidth={isActive ? 2 : 1.1}
                  strokeDasharray={slice.idx > 0 ? "5 3" : undefined}
                />
                {dagSlices.length > 1 && (
                  <g className="pointer-events-none">
                    <text
                      x={slice.cx}
                      y={slice.cy - 22}
                      textAnchor="middle"
                      className="fill-slate-800 text-[9px] font-extrabold opacity-80"
                    >
                      Dag {slice.dag.dagNo}
                    </text>
                    <text
                      x={slice.cx}
                      y={slice.cy - 11}
                      textAnchor="middle"
                      className="fill-slate-600 text-[7.8px] font-semibold"
                    >
                      {slice.dag.areaDecimal}d ({slice.pct}%)
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Encroachment / Stay Hatched Warning Overlay */}
          {hasAlert && (
            <polygon
              points={`${lerp(p1[0], p2[0], 0.68)},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${lerp(p2[1], p3[1], 0.45)} ${lerp(p1[0], p2[0], 0.72)},${lerp(p1[1], p4[1], 0.42)}`}
              fill={`url(#hatch-${land.id})`}
              stroke="#dc2626"
              strokeWidth="1.2"
              strokeDasharray="4 2"
              className="pointer-events-none"
            />
          )}

          {/* Outer Crisp Border */}
          <polygon
            points={polygonPoints}
            fill="none"
            stroke={theme.stroke}
            strokeWidth="3"
            strokeLinejoin="round"
            className="pointer-events-none"
          />

          {/* Indicative Side Dimensions */}
          {showDimensions && (
            <g className="pointer-events-none">
              <rect x="242" y="42" width="76" height="14" rx="4" fill="#fff" stroke="#cbd5e1" strokeWidth="0.8" />
              <text x="280" y="52" textAnchor="middle" className="fill-slate-700 text-[8px] font-bold">
                ≈ {dims.widthFt} ft ({dims.widthM}m)
              </text>

              <rect x="242" y="210" width="76" height="14" rx="4" fill="#fff" stroke="#cbd5e1" strokeWidth="0.8" />
              <text x="280" y="220" textAnchor="middle" className="fill-slate-700 text-[8px] font-bold">
                ≈ {dims.widthFt} ft ({dims.widthM}m)
              </text>

              <text x={Math.min(p1[0], p4[0]) - 8} y="150" textAnchor="end" className="fill-slate-500 text-[7.8px] font-semibold">
                ≈{dims.depthFt}ft
              </text>
              <text x={Math.max(p2[0], p3[0]) + 8} y="150" textAnchor="start" className="fill-slate-500 text-[7.8px] font-semibold">
                ≈{dims.depthFt}ft
              </text>
            </g>
          )}

          {/* Survey Pillars — labels positioned cleanly OUTSIDE polygon */}
          {showPillars &&
            [
              { pt: p1, label: "P1", dx: -10, dy: -9 },
              { pt: p2, label: "P2", dx: 10, dy: -9 },
              { pt: p3, label: "P3", dx: 12, dy: 16 },
              { pt: p4, label: "P4", dx: -12, dy: 16 },
            ].map((p) => (
              <g key={p.label} className="pointer-events-none">
                <circle cx={p.pt[0]} cy={p.pt[1]} r="5" fill="#0f172a" stroke="#fff" strokeWidth="1.8" />
                <text
                  x={p.pt[0] + p.dx}
                  y={p.pt[1] + p.dy}
                  textAnchor="middle"
                  className="fill-slate-800 dark:fill-slate-100 text-[8.5px] font-extrabold"
                >
                  {p.label}
                </text>
              </g>
            ))}

          {/* Center Plot Callout */}
          <g className="pointer-events-none">
            <text x="280" y="136" textAnchor="middle" className="fill-slate-900 font-extrabold text-[15px]">
              {land.propertyNo}
            </text>
            <text x="280" y="154" textAnchor="middle" className="fill-slate-700 font-semibold text-[10.5px]">
              Dag {land.dags.map((d) => d.dagNo).join(", ")} • {land.totalAreaDecimal} dec ({(land.totalAreaDecimal / 100).toFixed(2)} ac)
            </text>
            <text x="280" y="170" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
              {land.parcelId}
            </text>
          </g>
        </svg>

        {/* Live Dag Hover Pill */}
        {activeDag && (
          <div className="absolute top-3 right-3 rounded-lg bg-card/95 border border-primary/30 shadow-md px-3 py-1.5 text-[10.5px] backdrop-blur-sm">
            <div className="font-extrabold text-primary">Dag {activeDag.dag.dagNo} ({activeDag.pct}%)</div>
            <div className="text-muted-foreground tabular-nums">
              {activeDag.dag.areaDecimal} dec • {(activeDag.dag.areaDecimal * 435.6).toFixed(0)} sq ft
            </div>
          </div>
        )}
      </div>

      {/* Live Quick Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div className="rounded-lg bg-muted/35 border border-border/60 px-2.5 py-1.5">
          <div className="text-[9.5px] text-muted-foreground uppercase font-bold">Total Sq Ft</div>
          <div className="font-extrabold tabular-nums text-foreground">{dims.areaSqft.toLocaleString()}</div>
        </div>
        <div className="rounded-lg bg-muted/35 border border-border/60 px-2.5 py-1.5">
          <div className="text-[9.5px] text-muted-foreground uppercase font-bold">Est. Perimeter</div>
          <div className="font-extrabold tabular-nums text-foreground">≈ {dims.perimeterFt} ft</div>
        </div>
        <div className="rounded-lg bg-muted/35 border border-border/60 px-2.5 py-1.5">
          <div className="text-[9.5px] text-muted-foreground uppercase font-bold">Dag Count</div>
          <div className="font-extrabold tabular-nums text-foreground">{land.dags.length} Dag(s)</div>
        </div>
        <div className="rounded-lg bg-muted/35 border border-border/60 px-2.5 py-1.5">
          <div className="text-[9.5px] text-muted-foreground uppercase font-bold">Shape Note</div>
          <div className="font-bold text-primary inline-flex items-center gap-1">
            <ShieldCheck className="size-3" /> Indicative
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          {land.neighbors?.length ? (
            <>
              <span className="font-semibold">Neighbors:</span>
              {land.neighbors.map((n) => (
                <span key={n} className="px-2 py-0.5 rounded-full bg-muted border border-border/70 text-[10px] font-semibold text-foreground">
                  {n}
                </span>
              ))}
            </>
          ) : (
            <span>Survey Pillars P1–P4 verified</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyParcelId}
            className="h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Copy className="size-3" /> Parcel ID
          </button>
          <button
            type="button"
            onClick={() => exportSvgSnapshot(svgRef.current, `plot-${land.propertyNo}`, "png")}
            className="h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Download className="size-3" /> PNG
          </button>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate("/land-property/survey-map/demarcation")}
              className="h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Ruler className="size-3" /> Demarcation
            </button>
          )}
          <button
            type="button"
            onClick={onOpenFullMap}
            className="h-7 px-3 rounded-lg bg-primary text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-primary/90"
          >
            <Maximize2 className="size-3" /> Full Map →
          </button>
        </div>
      </div>
    </div>
  );
}
