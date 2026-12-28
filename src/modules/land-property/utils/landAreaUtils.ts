import type { DagEntry } from "../types/landTypes";

export interface AreaBreakdown {
  decimal: number;
  acre: number;
  katha: number;
  bigha: number;
  sqft: number;
}

export function decimalToAllUnits(decimal: number): AreaBreakdown {
  const safe = Number.isFinite(decimal) && decimal > 0 ? decimal : 0;
  return {
    decimal: Number(safe.toFixed(2)),
    acre: Number((safe / 100).toFixed(4)),
    katha: Number((safe / 1.65).toFixed(2)),
    bigha: Number((safe / 33).toFixed(2)),
    sqft: Math.round(safe * 435.6),
  };
}

export function computeTotalDagArea(dags: DagEntry[]): number {
  const sum = dags.reduce((acc, d) => {
    const area = Number.isFinite(d.areaDecimal) && d.areaDecimal > 0 ? d.areaDecimal : 0;
    const share = Number.isFinite(d.share) && d.share > 0 ? Math.min(d.share, 1) : 0;
    return acc + area * share;
  }, 0);
  return Number(sum.toFixed(4));
}

export function validateShareValue(share: number): boolean {
  return Number.isFinite(share) && share > 0 && share <= 1;
}

export function formatAreaSummary(decimal: number, lang: "en" | "bn" = "en"): string {
  const u = decimalToAllUnits(decimal);
  return lang === "bn"
    ? `${u.decimal} শতক (${u.acre} একর • ${u.katha} কাঠা)`
    : `${u.decimal} dec (${u.acre} ac • ${u.katha} katha)`;
}
