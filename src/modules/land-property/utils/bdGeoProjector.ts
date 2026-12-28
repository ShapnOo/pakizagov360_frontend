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

export interface BdAdmin3Props {
  pcode: string;
  dist_id: number;
  div_id: number;
  adm2_pcode: string;
  name_en: string;
  dist_en: string;
  dist_bn: string;
  area_sqkm: number;
  center: [number, number] | null;
  hq: [number, number] | null;
}

const upazilaCache = new Map<number, Array<BdFeature<BdAdmin3Props>>>();
const upazilaInflight = new Map<number, Promise<Array<BdFeature<BdAdmin3Props>>>>();

/** Lazy-loads all Upazila/City Corp polygons for a division from /maps/upazilas/{divId}.json */
export async function loadDivisionUpazilas(divId: number): Promise<Array<BdFeature<BdAdmin3Props>>> {
  const cached = upazilaCache.get(divId);
  if (cached) return cached;
  const pending = upazilaInflight.get(divId);
  if (pending) return pending;

  const base = import.meta.env.BASE_URL || "/";
  const url = `${base.endsWith("/") ? base : `${base}/`}maps/upazilas/${divId}.json`;
  const promise = fetch(url)
    .then(async (res) => {
      if (!res.ok) throw new Error(`Failed to load upazilas (${res.status})`);
      const fc = (await res.json()) as BdFeatureCollection<BdAdmin3Props>;
      const feats = fc.features ?? [];
      upazilaCache.set(divId, feats);
      return feats;
    })
    .finally(() => {
      upazilaInflight.delete(divId);
    });

  upazilaInflight.set(divId, promise);
  return promise;
}

/** Real-world [lon, lat] anchors for known BD mouzas & metro thanas */
const MOUZA_COORDS: Record<string, [number, number]> = {
  // Dhaka Metro
  "segunbagicha": [90.4067, 23.7335],
  "ramna": [90.3996, 23.7385],
  "karwan bazar": [90.3929, 23.7511],
  "tejgaon": [90.3925, 23.7598],
  "motijheel": [90.4178, 23.7330],
  "dhanmondi": [90.3742, 23.7461],
  "gulshan": [90.4152, 23.7925],
  "mirpur": [90.3537, 23.8223],
  "uttara": [90.3965, 23.8759],
  "banani": [90.4043, 23.7937],
  // Gazipur
  "joydebpur": [90.4203, 23.9999],
  "gazipur": [90.4125, 23.9999],
  // Chattogram
  "agrabad": [91.8123, 22.3233],
  "double mooring": [91.8140, 22.3290],
  "panchlaish": [91.8258, 22.3620],
  "pahartali": [91.7731, 22.3574],
  // Rajshahi
  "sapura": [88.6011, 24.3845],
  "boalia": [88.6042, 24.3745],
  "motihar": [88.6365, 24.3640],
  "rajpara": [88.5830, 24.3780],
  // Other divisional HQs
  "khulna": [89.5403, 22.8456],
  "sylhet": [91.8687, 24.8949],
  "barishal": [90.3535, 22.7010],
  "rangpur": [89.2752, 25.7439],
  "mymensingh": [90.4203, 24.7471],
  "cumilla": [91.1809, 23.4607],
  "bogura": [89.3773, 24.8481],
  "narayanganj": [90.5000, 23.6238],
  "savar": [90.2667, 23.8583],
};

const METRO_THANAS_TO_CITY_CORP: Record<string, string> = {
  "ramna": "dhaka south city corporation",
  "motijheel": "dhaka south city corporation",
  "dhanmondi": "dhaka south city corporation",
  "paltan": "dhaka south city corporation",
  "shahbagh": "dhaka south city corporation",
  "lalbagh": "dhaka south city corporation",
  "tejgaon": "dhaka north city corporation",
  "gulshan": "dhaka north city corporation",
  "banani": "dhaka north city corporation",
  "mirpur": "dhaka north city corporation",
  "uttara": "dhaka north city corporation",
  "mohammadpur": "dhaka north city corporation",
  "boalia": "rajshahi city corporation",
  "rajpara": "rajshahi city corporation",
  "motihar": "rajshahi city corporation",
  "shah makhdum": "rajshahi city corporation",
  "double mooring": "chattogram city corporation",
  "agrabad": "chattogram city corporation",
  "panchlaish": "chattogram city corporation",
  "kotwali": "chattogram city corporation",
};

/** Maps a plot's upazila/thana name to the exact ADM3 polygon name in upazilas/*.json */
export function matchUpazilaFeature(
  features: Array<BdFeature<BdAdmin3Props>>,
  district: string,
  upazila: string,
  mouza?: string,
): BdFeature<BdAdmin3Props> | undefined {
  const distKey = normalizeGeoName(district);
  const upaKey = (upazila || "").trim().toLowerCase();
  const mouzaKey = (mouza || "").trim().toLowerCase();

  const inDist = features.filter((f) => normalizeGeoName(f.properties.dist_en) === distKey);
  const pool = inDist.length > 0 ? inDist : features;

  const exact = pool.find((f) => f.properties.name_en.toLowerCase() === upaKey);
  if (exact) return exact;

  const cc = METRO_THANAS_TO_CITY_CORP[upaKey] || METRO_THANAS_TO_CITY_CORP[mouzaKey];
  if (cc) {
    const ccMatch = pool.find((f) => f.properties.name_en.toLowerCase() === cc);
    if (ccMatch) return ccMatch;
  }

  if (upaKey.includes("sadar")) {
    const sadarMatch = pool.find((f) => f.properties.name_en.toLowerCase().includes("sadar"));
    if (sadarMatch) return sadarMatch;
  }

  const partial = pool.find(
    (f) =>
      f.properties.name_en.toLowerCase().includes(upaKey) ||
      upaKey.includes(f.properties.name_en.toLowerCase()),
  );
  if (partial) return partial;

  const ccFallback = pool.find((f) => f.properties.name_en.toLowerCase().includes("city corporation"));
  return ccFallback || pool[0];
}

/** Resolves exact [lon, lat] for a plot using known mouza/thana anchors or fallback center */
export function resolvePlotLonLat(
  seedId: string,
  geo: { division: string; district: string; upazila: string; mouza: string },
  fallbackCenter?: [number, number] | null,
): { coords: [number, number]; accuracy: "MOUZA" | "THANA" | "DISTRICT" } {
  const mKey = (geo.mouza || "").trim().toLowerCase();
  const uKey = (geo.upazila || "").trim().toLowerCase();
  const dKey = normalizeGeoName(geo.district);

  // Small deterministic jitter (≤ ~0.002°) so sibling plots in the same mouza never stack invisibly
  let h = 0;
  for (let i = 0; i < seedId.length; i += 1) h = (h * 31 + seedId.charCodeAt(i)) % 997;
  const jLon = ((h % 19) - 9) * 0.00022;
  const jLat = (((h >> 3) % 19) - 9) * 0.00022;

  if (MOUZA_COORDS[mKey]) {
    return { coords: [MOUZA_COORDS[mKey][0] + jLon, MOUZA_COORDS[mKey][1] + jLat], accuracy: "MOUZA" };
  }
  if (MOUZA_COORDS[uKey]) {
    return { coords: [MOUZA_COORDS[uKey][0] + jLon, MOUZA_COORDS[uKey][1] + jLat], accuracy: "THANA" };
  }
  if (MOUZA_COORDS[dKey]) {
    return { coords: [MOUZA_COORDS[dKey][0] + jLon, MOUZA_COORDS[dKey][1] + jLat], accuracy: "DISTRICT" };
  }
  if (fallbackCenter) {
    return { coords: [fallbackCenter[0] + jLon, fallbackCenter[1] + jLat], accuracy: "DISTRICT" };
  }
  return { coords: [90.4125, 23.8103], accuracy: "DISTRICT" };
}

export function formatLonLat(coords: [number, number]): string {
  return `${coords[1].toFixed(4)}° N, ${coords[0].toFixed(4)}° E`;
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
