import type { TrafficLightStatus } from "@/components/shared/feedback/TrafficLightBadge";
import type { DataFreshnessState } from "@/components/shared/feedback/DataFreshnessPill";
import type { KpiPolarity } from "../types/kpi.types";

/**
 * Statistical Honesty Engine — Module 10 MIS & Analytics
 * Enforces median/mean/P90, small-cell suppression (<5), Lakh/Crore formatting,
 * and strict separation of Missing/Stale data (GREY_NO_DATA) from Zero or Green.
 */
export function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2))
    : Number(sorted[mid].toFixed(2));
}

export function computeMean(values: number[]): number {
  if (values.length === 0) return 0;
  const sum = values.reduce((a, b) => a + b, 0);
  return Number((sum / values.length).toFixed(2));
}

export function computePercentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

/**
 * Statistical Disclosure Control (Small-Cell Suppression).
 * Any cell with 0 < count < threshold (default 5) is masked to prevent re-identification.
 */
export function suppressSmallCell(count: number | null, threshold = 5): string {
  if (count === null || Number.isNaN(count)) return "—";
  if (count > 0 && count < threshold) return `< ${threshold}`;
  return count.toLocaleString("en-IN");
}

/**
 * Evaluates KPI Traffic Light status with strict Grey-vs-Zero honesty.
 * Stale/Missing feeds NEVER show Green or Zero.
 */
export function evaluateTrafficLight(params: {
  value: number | null;
  polarity: KpiPolarity;
  amberThreshold: number;
  redThreshold: number;
  freshness: DataFreshnessState;
}): TrafficLightStatus {
  const { value, polarity, amberThreshold, redThreshold, freshness } = params;
  if (value === null || freshness === "MISSING" || freshness === "STALE") {
    return "GREY_NO_DATA";
  }
  if (polarity === "HIGHER_BETTER") {
    if (value < redThreshold) return "RED";
    if (value < amberThreshold) return "AMBER";
    return "GREEN";
  }
  // LOWER_BETTER
  if (value > redThreshold) return "RED";
  if (value > amberThreshold) return "AMBER";
  return "GREEN";
}

/**
 * Formats BDT monetary amounts in Bangladesh Lakh/Crore style or standard numeric.
 */
export function formatBdt(
  amountBdt: number | null,
  mode: "LAKH_CRORE" | "NUMERIC" = "LAKH_CRORE",
  isBn = false,
): string {
  if (amountBdt === null || Number.isNaN(amountBdt)) return "—";
  if (mode === "NUMERIC") {
    return `৳${Math.round(amountBdt).toLocaleString("en-IN")}`;
  }
  const abs = Math.abs(amountBdt);
  const sign = amountBdt < 0 ? "-" : "";
  if (abs >= 10_000_000) {
    return `${sign}৳${(abs / 10_000_000).toFixed(2)} ${isBn ? "কোটি" : "Cr"}`;
  }
  if (abs >= 100_000) {
    return `${sign}৳${(abs / 100_000).toFixed(2)} ${isBn ? "লাখ" : "L"}`;
  }
  return `${sign}৳${Math.round(abs).toLocaleString("en-IN")}`;
}

export function formatKpiValue(
  value: number | null,
  unit: "COUNT" | "PERCENT" | "BDT" | "DAYS" | "HOURS" | "SCORE",
  bdtMode: "LAKH_CRORE" | "NUMERIC" = "LAKH_CRORE",
): string {
  if (value === null || Number.isNaN(value)) return "No Data";
  switch (unit) {
    case "PERCENT":
      return `${value.toFixed(1)}%`;
    case "BDT":
      return formatBdt(value, bdtMode);
    case "DAYS":
      return `${value.toFixed(1)}d`;
    case "HOURS":
      return `${value.toFixed(1)}h`;
    case "SCORE":
      return `${value.toFixed(1)} / 100`;
    default:
      return value.toLocaleString("en-IN");
  }
}

export function getBdFiscalYear(date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed (6 = July)
  const start = month >= 6 ? year : year - 1;
  return `${start}-${String(start + 1).slice(-2)}`;
}
