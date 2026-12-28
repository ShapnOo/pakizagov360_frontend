import { NBR_VDS_SCHEDULE, type VdsCategoryCode } from "../constants/procConstants";
import type { VdsAitBreakdown } from "../types/contract.types";

/**
 * Computes Liquidated Damages (LD), Retention, NBR VDS (SRO 182/2025 + Jul 2026
 * Registered Start-up Exemption), and AIT (Source Tax) for a Vendor Bill.
 */
export function calculateVendorBillBreakdown(params: {
  grossAmountBdt: number;
  daysDelayed: number;
  ldDailyRatePct: number;
  ldMaxPct: number;
  retentionPct: number;
  vdsCategory: VdsCategoryCode;
  aitRatePct: number;
  isRegisteredStartup?: boolean;
}): VdsAitBreakdown {
  const gross = Math.max(0, params.grossAmountBdt);
  const delayed = Math.max(0, params.daysDelayed);

  // LD capped at ldMaxPct (default 10% under PPR)
  const rawLdPct = delayed * Math.max(0, params.ldDailyRatePct);
  const effectiveLdPct = Math.min(Math.max(0, params.ldMaxPct), rawLdPct);
  const ldDeductionBdt = Math.round((gross * effectiveLdPct) / 100);

  const retentionDeductionBdt = Math.round((gross * Math.max(0, params.retentionPct)) / 100);

  const schedule = NBR_VDS_SCHEDULE.find((s) => s.code === params.vdsCategory);
  const vdsRatePct = params.isRegisteredStartup ? 0 : (schedule?.ratePct ?? 10);
  const effectiveVdsCat: VdsCategoryCode = params.isRegisteredStartup
    ? "STARTUP_EXEMPT"
    : params.vdsCategory;

  const vdsAmountBdt = Math.round((gross * vdsRatePct) / 100);
  const aitRatePct = Math.max(0, params.aitRatePct);
  const aitAmountBdt = Math.round((gross * aitRatePct) / 100);

  const netPayableBdt = Math.max(
    0,
    gross - ldDeductionBdt - retentionDeductionBdt - vdsAmountBdt - aitAmountBdt,
  );

  return {
    grossAmountBdt: gross,
    ldDeductionBdt,
    retentionDeductionBdt,
    vdsCategory: effectiveVdsCat,
    vdsRatePct,
    vdsAmountBdt,
    aitRatePct,
    aitAmountBdt,
    netPayableBdt,
  };
}
