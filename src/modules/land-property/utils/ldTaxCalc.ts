/**
 * Land Development Tax Act, 2023 (Act No. 31) Calculator
 * - Fiscal year: 1 July – 30 June
 * - Arrears unpaid for 3+ consecutive years incur statutory 6.25% annual penalty
 *   and trigger a Public Demands Recovery Act, 1913 certificate-case warning.
 */
export interface LdTaxCalcInput {
  areaDecimal: number;
  ratePerDecimal: number;
  arrearsYears: number;
  isExempt: boolean;
}

export interface LdTaxCalcResult {
  baseDemandBdt: number;
  penaltyRatePct: number;
  penaltyBdt: number;
  totalDemandBdt: number;
  certificateCaseWarning: boolean;
}

export function calculateLdTax(input: LdTaxCalcInput): LdTaxCalcResult {
  if (input.isExempt) {
    return {
      baseDemandBdt: 0,
      penaltyRatePct: 0,
      penaltyBdt: 0,
      totalDemandBdt: 0,
      certificateCaseWarning: false,
    };
  }
  const area = Math.max(0, input.areaDecimal || 0);
  const rate = Math.max(0, input.ratePerDecimal || 0);
  const years = Math.max(0, Math.floor(input.arrearsYears || 0));

  const annualBase = Math.round(area * rate);
  const baseDemandBdt = years > 0 ? annualBase * years : annualBase;
  const penaltyRatePct = years >= 3 ? 6.25 : 0;
  const penaltyBdt =
    years >= 3 ? Math.round((baseDemandBdt * 6.25 * years) / 100) : 0;

  return {
    baseDemandBdt,
    penaltyRatePct,
    penaltyBdt,
    totalDemandBdt: baseDemandBdt + penaltyBdt,
    certificateCaseWarning: years >= 3,
  };
}

export function getCurrentBdFiscalYear(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1; // 1–12
  return m >= 7 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}
