export interface GeoPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface GeoMultiPolygon {
  type: "MultiPolygon";
  coordinates: number[][][][];
}

export type GeoGeometry = GeoPolygon | GeoMultiPolygon;

export interface BdFeature<P> {
  type: "Feature";
  properties: P;
  geometry: GeoGeometry;
}

export interface BdFeatureCollection<P> {
  type: "FeatureCollection";
  features: Array<BdFeature<P>>;
}

export interface BdAdmin1Props {
  div_id: number;
  pcode: string;
  srcid: string;
  name_en: string;
  name_bn: string;
  area_sqkm: number;
  center: [number, number] | null;
}

export interface BdAdmin2Props {
  dist_id: number;
  div_id: number;
  pcode: string;
  adm1_pcode: string;
  srcid: string;
  name_en: string;
  name_bn: string;
  area_sqkm: number;
  center: [number, number] | null;
}

const GEO_ALIASES: Record<string, string> = {
  barisal: "barishal",
  bogra: "bogura",
  brahamanbaria: "brahmanbaria",
  chittagong: "chattogram",
  comilla: "cumilla",
  jessore: "jashore",
  maulvibazar: "moulvibazar",
  nawabganj: "chapainawabganj",
  netrakona: "netrokona",
  rajshani: "rajshahi",
  "cox's bazar": "cox's bazar",
  coxsbazar: "cox's bazar",
};

export function normalizeGeoName(raw: string): string {
  const s = (raw || "").trim().toLowerCase();
  return GEO_ALIASES[s] ?? s;
}

/** Fixed Bangladesh national bounding box (lon/lat) for consistent projection */
export const BGD_BOUNDS = {
  minLon: 87.95,
  maxLon: 92.75,
  minLat: 20.55,
  maxLat: 26.7,
} as const;

const COS_REF_LAT = Math.cos((23.7 * Math.PI) / 180);

export interface BdProjector {
  width: number;
  height: number;
  project: (lon: number, lat: number) => [number, number];
  geometryToPath: (geometry: GeoGeometry) => string;
  featureBounds: (geometry: GeoGeometry) => { minX: number; minY: number; maxX: number; maxY: number };
}

export function createBdProjector(width = 640, height = 740, padding = 24): BdProjector {
  const spanX = (BGD_BOUNDS.maxLon - BGD_BOUNDS.minLon) * COS_REF_LAT;
  const spanY = BGD_BOUNDS.maxLat - BGD_BOUNDS.minLat;
  const availW = width - padding * 2;
  const availH = height - padding * 2;
  const scale = Math.min(availW / spanX, availH / spanY);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;

  const project = (lon: number, lat: number): [number, number] => {
    const x = offsetX + (lon - BGD_BOUNDS.minLon) * COS_REF_LAT * scale;
    const y = offsetY + (BGD_BOUNDS.maxLat - lat) * scale;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  };

  const ringToPath = (ring: number[][]): string => {
    if (!ring.length) return "";
    let d = "";
    for (let i = 0; i < ring.length; i += 1) {
      const [x, y] = project(ring[i][0], ring[i][1]);
      d += i === 0 ? `M${x},${y}` : `L${x},${y}`;
    }
    return `${d}Z`;
  };

  const geometryToPath = (geometry: GeoGeometry): string => {
    if (geometry.type === "Polygon") {
      return geometry.coordinates.map(ringToPath).join(" ");
    }
    return geometry.coordinates.map((poly) => poly.map(ringToPath).join(" ")).join(" ");
  };

  const featureBounds = (geometry: GeoGeometry) => {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const visitRing = (ring: number[][]) => {
      for (const pt of ring) {
        const [x, y] = project(pt[0], pt[1]);
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    };
    if (geometry.type === "Polygon") {
      geometry.coordinates.forEach(visitRing);
    } else {
      geometry.coordinates.forEach((poly) => poly.forEach(visitRing));
    }
    return { minX, minY, maxX, maxY };
  };

  return { width, height, project, geometryToPath, featureBounds };
}

export function exportSvgSnapshot(svgEl: SVGSVGElement | null, filenameBase: string, mode: "svg" | "png") {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const src = serializer.serializeToString(svgEl);

  if (mode === "svg") {
    const blob = new Blob([src], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filenameBase}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const rect = svgEl.getBoundingClientRect();
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(800, Math.round(rect.width * scale));
  canvas.height = Math.max(900, Math.round(rect.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = new Image();
  const svgBlob = new Blob([src], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  img.onload = () => {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    const pngUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = `${filenameBase}.png`;
    a.click();
  };
  img.src = url;
}
