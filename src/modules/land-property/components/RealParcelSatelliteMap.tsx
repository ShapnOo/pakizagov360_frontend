import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Layers, LocateFixed, Maximize2 } from "lucide-react";
import { formatLonLat, resolvePlotLonLat } from "../utils/bdGeoProjector";
import type { LandRecord } from "../types/landTypes";

type TileMode = "SATELLITE" | "STREET" | "TOPO";

const TILE_LAYERS: Record<TileMode, { url: string; attribution: string; label: string }> = {
  SATELLITE: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri — World Imagery",
    label: "Satellite",
  },
  STREET: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    label: "Street",
  },
  TOPO: {
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenTopoMap",
    label: "Topo",
  },
};

function getParcelColors(l: LandRecord): { fill: string; stroke: string; label: string } {
  if (l.possessionStatus === "ENCROACHED" || l.hasActiveStay) {
    return { fill: "#ef4444", stroke: "#991b1b", label: "Encroached / Stay" };
  }
  if (l.possessionStatus === "LEASED") {
    return { fill: "#8b5cf6", stroke: "#5b21b6", label: "Leased" };
  }
  if (l.possessionStatus === "VACANT") {
    return { fill: "#3b82f6", stroke: "#1d4ed8", label: "Vacant" };
  }
  if (l.mutationStatus !== "COMPLETED") {
    return { fill: "#f59e0b", stroke: "#b45309", label: "Mutation Pending" };
  }
  return { fill: "#10b981", stroke: "#065f46", label: "Mutated / Own" };
}

/** Generates a realistic slight-angled polygon around [lat, lon] scaled to actual decimal area. */
function makeParcelPolygon(lat: number, lon: number, areaDecimal: number, seed: number): [number, number][] {
  // 1 decimal ≈ 40.47 m². Side length of square ≈ sqrt(area * 40.47) meters; min visible 26m
  const sideMeters = Math.max(26, Math.min(180, Math.sqrt(Math.max(1, areaDecimal) * 40.47)));
  const dLat = (sideMeters / 111320) * 0.55;
  const dLon = (sideMeters / (111320 * Math.cos((lat * Math.PI) / 180))) * 0.65;
  const skew = ((seed % 7) - 3) * 0.08;
  return [
    [lat + dLat * (1 + skew), lon - dLon * (1 - skew)],
    [lat + dLat * (0.92 - skew), lon + dLon * (1.05 + skew)],
    [lat - dLat * (1.04 + skew), lon + dLon * (0.94 - skew)],
    [lat - dLat * (0.96 - skew), lon - dLon * (1.02 + skew)],
  ];
}

interface RealParcelSatelliteMapProps {
  lands: LandRecord[];
  selectedLandId: string;
  onSelectLand: (id: string) => void;
}

export function RealParcelSatelliteMap({
  lands,
  selectedLandId,
  onSelectLand,
}: RealParcelSatelliteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [tileMode, setTileMode] = useState<TileMode>("SATELLITE");

  const plotCoords = useMemo(
    () =>
      lands.map((l, idx) => {
        const res = resolvePlotLonLat(l.id, l.geo);
        return {
          land: l,
          lon: res.coords[0],
          lat: res.coords[1],
          accuracy: res.accuracy,
          seed: idx + l.propertyNo.length,
        };
      }),
    [lands],
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [23.75, 90.4],
      zoom: 7,
      zoomControl: true,
    });
    const cfg = TILE_LAYERS.SATELLITE;
    tileRef.current = L.tileLayer(cfg.url, { maxZoom: 19, attribution: cfg.attribution }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Switch tile layer (Satellite / Street / Topo)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) map.removeLayer(tileRef.current);
    const cfg = TILE_LAYERS[tileMode];
    tileRef.current = L.tileLayer(cfg.url, { maxZoom: 19, attribution: cfg.attribution }).addTo(map);
  }, [tileMode]);

  // Draw parcel polygons & markers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    plotCoords.forEach(({ land, lat, lon, seed }) => {
      const style = getParcelColors(land);
      const isSelected = land.id === selectedLandId;
      const poly = makeParcelPolygon(lat, lon, land.totalAreaDecimal, seed);

      const polygon = L.polygon(poly, {
        color: isSelected ? "#ffffff" : style.stroke,
        weight: isSelected ? 3.5 : 2,
        fillColor: style.fill,
        fillOpacity: isSelected ? 0.55 : 0.35,
      });

      polygon.bindTooltip(
        `<div style="font-size:11px;font-weight:700;line-height:1.35">
          <div>${land.propertyNo} — Dag ${land.dags[0]?.dagNo || "—"}</div>
          <div style="font-weight:500">${land.geo.mouza} • ${land.totalAreaDecimal} dec • ${style.label}</div>
        </div>`,
        { direction: "top", sticky: true },
      );

      polygon.on("click", () => onSelectLand(land.id));
      polygon.addTo(group);

      // Center pin marker for visibility at country/division zoom
      const marker = L.circleMarker([lat, lon], {
        radius: isSelected ? 8 : 5.5,
        color: "#ffffff",
        weight: 2,
        fillColor: style.fill,
        fillOpacity: 1,
      });
      marker.on("click", () => onSelectLand(land.id));
      marker.addTo(group);
    });
  }, [plotCoords, selectedLandId, onSelectLand]);

  const flyToSelected = () => {
    const map = mapRef.current;
    const hit = plotCoords.find((p) => p.land.id === selectedLandId);
    if (map && hit) {
      map.flyTo([hit.lat, hit.lon], 17, { duration: 1.1 });
    }
  };

  const fitAll = () => {
    const map = mapRef.current;
    if (!map || plotCoords.length === 0) return;
    const bounds = L.latLngBounds(plotCoords.map((p) => [p.lat, p.lon] as [number, number]));
    map.fitBounds(bounds.pad(0.18), { maxZoom: 14 });
  };

  // Auto-fly closely to the selected parcel whenever it changes
  useEffect(() => {
    const map = mapRef.current;
    const hit = plotCoords.find((p) => p.land.id === selectedLandId);
    if (map && hit) {
      map.flyTo([hit.lat, hit.lon], 17, { duration: 0.9 });
    }
  }, [selectedLandId, plotCoords]);

  const selectedEntry = plotCoords.find((p) => p.land.id === selectedLandId) || plotCoords[0];

  return (
    <div className="space-y-2.5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/30 p-0.5">
          <Layers className="size-3.5 text-muted-foreground ml-2 mr-1" />
          {(Object.keys(TILE_LAYERS) as TileMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTileMode(mode)}
              className={`h-7 px-2.5 rounded-lg font-bold cursor-pointer transition ${
                tileMode === mode ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {TILE_LAYERS[mode].label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={flyToSelected}
            className="h-8 px-2.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground font-bold inline-flex items-center gap-1 cursor-pointer transition"
          >
            <LocateFixed className="size-3.5" /> Zoom to Plot
          </button>
          <button
            type="button"
            onClick={fitAll}
            className="h-8 px-2.5 rounded-lg border border-border bg-card hover:bg-muted font-bold inline-flex items-center gap-1 cursor-pointer transition"
          >
            <Maximize2 className="size-3.5" /> Fit All
          </button>
        </div>
      </div>

      {/* Real Interactive Map Canvas */}
      <div className="relative rounded-xl overflow-hidden border border-border shadow-xs">
        <div ref={containerRef} className="w-full h-[500px] z-0" />
        {selectedEntry && (
          <div className="absolute bottom-3 left-3 z-[400] rounded-xl bg-slate-950/80 backdrop-blur-sm text-white px-3 py-2 text-[10.5px] space-y-0.5 border border-white/15">
            <div className="font-mono font-bold text-emerald-300">{selectedEntry.land.propertyNo} • Dag {selectedEntry.land.dags[0]?.dagNo}</div>
            <div className="font-semibold">{selectedEntry.land.geo.mouza}, {selectedEntry.land.geo.district}</div>
            <div className="font-mono text-[10px] text-slate-300">
              GPS: {formatLonLat([selectedEntry.lon, selectedEntry.lat])} ({selectedEntry.accuracy})
            </div>
          </div>
        )}
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-semibold text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#10b981]" /> Mutated</span>
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#f59e0b]" /> Pending</span>
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#ef4444]" /> Encroached / Stay</span>
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#3b82f6]" /> Vacant</span>
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#8b5cf6]" /> Leased</span>
        </div>
        <span>Live Esri Satellite / OpenStreetMap • Scroll to zoom</span>
      </div>
    </div>
  );
}
