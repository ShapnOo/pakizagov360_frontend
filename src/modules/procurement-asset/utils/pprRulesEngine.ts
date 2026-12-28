import {
  PPR_2025_THRESHOLDS,
  PPR_RULE_78_4_WINDOWS,
} from "../constants/procConstants";
import type { AppPackage, ApprovingTier, PurchaseRequisition } from "../types/procurement.types";

/**
 * PPR 2025 Rule 78(4) minimum advertisement days based on estimated value.
 */
export function getMinAdDaysRule78(estimatedValueBdt: number, isEmergency = false): number {
  if (isEmergency) return 7;
  for (const w of PPR_RULE_78_4_WINDOWS) {
    if (estimatedValueBdt <= w.maxValueBdt) return w.minDays;
  }
  return 28;
}

/**
 * Checks whether submissionDeadline satisfies PPR 2025 Rule 78(4) min window.
 */
export function validateRule78Window(params: {
  publishDate: string;
  submissionDeadline: string;
  estimatedValueBdt: number;
  method: string;
  isEmergency?: boolean;
}): { valid: boolean; actualDays: number; requiredDays: number; reason?: string } {
  if (params.method === "RFQ") {
    const actual = daysBetween(params.publishDate, params.submissionDeadline);
    return {
      valid: actual >= 1,
      actualDays: actual,
      requiredDays: 1,
      reason: actual < 1 ? "RFQ requires at least 24 hours advertisement." : undefined,
    };
  }
  const requiredDays = getMinAdDaysRule78(params.estimatedValueBdt, params.isEmergency);
  const actualDays = daysBetween(params.publishDate, params.submissionDeadline);
  return {
    valid: actualDays >= requiredDays,
    actualDays,
    requiredDays,
    reason:
      actualDays < requiredDays
        ? `PPR 2025 Rule 78(4) requires at least ${requiredDays} days (got ${actualDays}d).`
        : undefined,
  };
}

/**
 * Computes DOFP Approving Tier from estimated value (prototype standard).
 */
export function getDofpApprovingTier(estimatedValueBdt: number): ApprovingTier {
  if (estimatedValueBdt <= 10_000_000) return "PE";
  if (estimatedValueBdt <= 100_000_000) return "HOPE";
  if (estimatedValueBdt <= 500_000_000) return "MINISTRY";
  return "CCGP";
}

/**
 * PPR 2025 Abnormally Low Tender (ALT) check — replaces legacy ±10% cap.
 */
export function checkAbnormallyLowTender(
  bidPriceBdt: number,
  officialEstimateBdt: number,
): { isAlt: boolean; ratioPct: number } {
  if (officialEstimateBdt <= 0) return { isAlt: false, ratioPct: 100 };
  const ratio = bidPriceBdt / officialEstimateBdt;
  return {
    isAlt: ratio < PPR_2025_THRESHOLDS.altThresholdRatio,
    ratioPct: Number((ratio * 100).toFixed(1)),
  };
}

/**
 * Validates Tender Validity (60–150 days under PPR 2025).
 */
export function isValidTenderValidity(days: number): boolean {
  return (
    days >= PPR_2025_THRESHOLDS.validityMinDays &&
    days <= PPR_2025_THRESHOLDS.validityMaxDays
  );
}

/**
 * Anti-circumvention Package Splitting Detector: flags repeated similar items
 * whose combined value crosses the RFQ threshold (BDT 10 Lakh).
 */
export function detectPackageSplitting(
  requisitions: PurchaseRequisition[],
  rfqMaxBdt: number = PPR_2025_THRESHOLDS.rfqGoodsMaxBdt,
): Set<string> {
  const buckets = new Map<string, PurchaseRequisition[]>();
  requisitions.forEach((r) => {
    const key = r.itemSummary.trim().toLowerCase().split(/\s+/).slice(0, 2).join(" ");
    if (!key) return;
    const arr = buckets.get(key) || [];
    arr.push(r);
    buckets.set(key, arr);
  });
  const flagged = new Set<string>();
  buckets.forEach((list) => {
    const sum = list.reduce((s, x) => s + x.estimatedAmountBdt, 0);
    if (list.length >= 2 && sum > rfqMaxBdt) {
      list.forEach((x) => flagged.add(x.id));
    }
  });
  return flagged;
}

/**
 * Checks whether NOA can be issued for a package (Advance Procurement & Validity gates).
 */
export function checkNoaEligibility(pkg: AppPackage, todayIso = new Date().toISOString().slice(0, 10)): {
  allowed: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];
  if (pkg.stage === "COMPLAINT_PAUSED") {
    reasons.push("Award paused due to an open bidder complaint.");
  }
  if (pkg.isAdvanceProcurement && !pkg.budgetConfirmed) {
    reasons.push("Advance Procurement Gate: Budget confirmation is required before issuing NOA.");
  }
  if (pkg.submissionDeadline) {
    const expiry = addDaysIso(pkg.submissionDeadline, pkg.tenderValidityDays);
    if (todayIso > expiry) {
      reasons.push(`Tender Validity expired on ${expiry}. Extend validity before issuing NOA.`);
    }
  }
  return { allowed: reasons.length === 0, reasons };
}

export function daysBetween(startIso: string, endIso: string): number {
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return 0;
  return Math.floor((e - s) / 86_400_000);
}

export function addDaysIso(dateIso: string, days: number): string {
  const d = new Date(dateIso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
