import {
  DEFAULT_GPF_PROFIT_SLABS,
  PAYROLL_STATUTORY_DEFAULTS,
  type HouseRentTier,
} from "../constants/hrmisConstants";
import type { EmployeeRecord, PayBillLine, PensionCase } from "../types";
import { completedAgeYears } from "./leaveEngine";

/**
 * iBAS++ / Treasury Rounding Rule: round half-up to nearest 1 BDT.
 */
export function roundBdt(value: number): number {
  return Math.round(Number.isFinite(value) ? value : 0);
}

/**
 * Bangladesh National Pay Scale House Rent tier calculation (configurable slabs).
 */
export function computeHouseRentBdt(basicPay: number, tier: HouseRentTier): number {
  if (tier === "DHAKA_METRO") {
    if (basicPay <= 9700) return roundBdt(Math.max(5600, basicPay * 0.65));
    if (basicPay <= 16000) return roundBdt(Math.max(6400, basicPay * 0.60));
    if (basicPay <= 35500) return roundBdt(Math.max(9600, basicPay * 0.55));
    return roundBdt(Math.max(19500, basicPay * 0.50));
  }
  if (tier === "CITY_CORP_DIV") {
    if (basicPay <= 9700) return roundBdt(Math.max(4800, basicPay * 0.55));
    if (basicPay <= 16000) return roundBdt(Math.max(5400, basicPay * 0.50));
    if (basicPay <= 35500) return roundBdt(Math.max(8000, basicPay * 0.45));
    return roundBdt(Math.max(16000, basicPay * 0.40));
  }
  if (basicPay <= 9700) return roundBdt(Math.max(4000, basicPay * 0.50));
  if (basicPay <= 16000) return roundBdt(Math.max(4500, basicPay * 0.45));
  if (basicPay <= 35500) return roundBdt(Math.max(6400, basicPay * 0.40));
  return roundBdt(Math.max(12800, basicPay * 0.35));
}

/**
 * Simple monthly AIT estimate (Income Tax Act 2023 demo approximation).
 */
export function estimateMonthlyAitBdt(annualTaxableBdt: number): number {
  if (annualTaxableBdt <= 350_000) return 0;
  let tax = 0;
  let rem = annualTaxableBdt - 350_000;
  const slabs: Array<[number, number]> = [
    [100_000, 0.05],
    [400_000, 0.10],
    [500_000, 0.15],
    [500_000, 0.20],
    [Infinity, 0.25],
  ];
  for (const [cap, rate] of slabs) {
    if (rem <= 0) break;
    const chunk = Math.min(rem, cap);
    tax += chunk * rate;
    rem -= chunk;
  }
  return roundBdt(tax / 12);
}

/**
 * Builds one PayBillLine with:
 *  - LPC Double-Salary Lock (BR-02 / BR-03)
 *  - PRL Partial-Month Split (BR-15)
 *  - Suspension 50% Subsistence Allowance (BR-10)
 */
export function computePayBillLine(
  emp: EmployeeRecord,
  billMonth: number,
  billYear: number,
  extraAllowancesBdt = 0,
  extraLoanInstallmentBdt = 0,
): PayBillLine {
  // LPC Double-Salary Lock
  if (emp.lpcStatus !== "CLEAR") {
    return {
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullNameEn,
      grade: emp.grade,
      basicPay: 0,
      houseRentBdt: 0,
      medicalBdt: 0,
      educationBdt: 0,
      otherAllowancesBdt: 0,
      grossPayBdt: 0,
      gpfSubBdt: 0,
      welfareFundBdt: 0,
      groupInsuranceBdt: 0,
      aitBdt: 0,
      loanInstallmentBdt: 0,
      totalDeductionBdt: 0,
      netPayBdt: 0,
      blockedReason:
        emp.lpcStatus === "ISSUED_AWAITING_JOIN"
          ? "Excluded — LPC Issued (Awaiting Joining at New Office)"
          : "Blocked — LPC Pending Receipt",
    };
  }

  let effectiveBasic = roundBdt(emp.basicPay);
  let prlSplitNote: string | undefined;
  let suspensionSplitNote: string | undefined;

  // Suspension rule (BR-10): 50% Basic + full eligible allowances
  if (emp.status === "SUSPENDED") {
    effectiveBasic = roundBdt(emp.basicPay * 0.5);
    suspensionSplitNote = "Suspended — 50% Subsistence Basic + Full Allowances (Rules 2018)";
  }

  // PRL Partial-Month Split (BR-15)
  if (emp.prlStartDate) {
    const [py, pm, pd] = emp.prlStartDate.split("-").map(Number);
    if (py === billYear && pm === billMonth && pd > 1) {
      prlSplitNote = `PRL Partial-Month Split: Days 1–${pd - 1} Active + Days ${pd}–end PRL`;
    }
  }

  const houseRentBdt = computeHouseRentBdt(emp.basicPay, emp.houseRentTier);
  const medicalBdt = PAYROLL_STATUTORY_DEFAULTS.MEDICAL_ALLOWANCE_BDT;
  const educationBdt =
    Math.min(emp.childrenCount, PAYROLL_STATUTORY_DEFAULTS.EDUCATION_MAX_CHILDREN) *
    PAYROLL_STATUTORY_DEFAULTS.EDUCATION_ALLOWANCE_PER_CHILD_BDT;
  const otherAllowancesBdt = roundBdt(
    (emp.grade >= 11 ? PAYROLL_STATUTORY_DEFAULTS.TIFFIN_ALLOWANCE_BDT : 0) +
      (emp.grade >= 17 ? PAYROLL_STATUTORY_DEFAULTS.WASHING_ALLOWANCE_BDT : 0) +
      extraAllowancesBdt,
  );
  const grossPayBdt = effectiveBasic + houseRentBdt + medicalBdt + educationBdt + otherAllowancesBdt;

  const gpfSubBdt =
    emp.status === "PRL" ? 0 : roundBdt(emp.basicPay * (emp.gpfSubscriptionPct / 100));
  const welfareFundBdt = Math.min(
    PAYROLL_STATUTORY_DEFAULTS.WELFARE_FUND_MAX_BDT,
    roundBdt(emp.basicPay * (PAYROLL_STATUTORY_DEFAULTS.WELFARE_FUND_PCT / 100)),
  );
  const groupInsuranceBdt = emp.grade >= 11 ? 0 : PAYROLL_STATUTORY_DEFAULTS.GROUP_INSURANCE_BDT;
  const aitBdt = emp.grade <= 10 ? estimateMonthlyAitBdt(emp.basicPay * 12) : 0;
  const loanInstallmentBdt = roundBdt(extraLoanInstallmentBdt);

  const totalDeductionBdt =
    gpfSubBdt + welfareFundBdt + groupInsuranceBdt + aitBdt + loanInstallmentBdt;
  const netPayBdt = grossPayBdt - totalDeductionBdt;

  return {
    employeeId: emp.id,
    employeeCode: emp.employeeCode,
    employeeName: emp.fullNameEn,
    grade: emp.grade,
    basicPay: effectiveBasic,
    houseRentBdt,
    medicalBdt,
    educationBdt,
    otherAllowancesBdt,
    grossPayBdt,
    gpfSubBdt,
    welfareFundBdt,
    groupInsuranceBdt,
    aitBdt,
    loanInstallmentBdt,
    totalDeductionBdt,
    netPayBdt,
    prlSplitNote,
    suspensionSplitNote,
  };
}

/**
 * GPF Slab-Based Annual Profit Calculator (FY 2025–26 / 2026–27: 13% / 12% / 11%).
 */
export function computeGpfSlabProfit(
  balanceBdt: number,
  slabs: ReadonlyArray<{ upToBdt: number | null; ratePct: number }> = DEFAULT_GPF_PROFIT_SLABS,
): { totalProfitBdt: number; effectiveRatePct: number } {
  let remaining = Math.max(0, balanceBdt);
  let prevCap = 0;
  let totalProfit = 0;

  for (const slab of slabs) {
    if (remaining <= 0) break;
    const width = slab.upToBdt === null ? remaining : Math.max(0, slab.upToBdt - prevCap);
    const slice = Math.min(remaining, width);
    totalProfit += slice * (slab.ratePct / 100);
    remaining -= slice;
    prevCap = slab.upToBdt ?? prevCap;
  }

  const totalProfitBdt = roundBdt(totalProfit);
  const effectiveRatePct = balanceBdt > 0 ? Math.round((totalProfitBdt / balanceBdt) * 10000) / 100 : 0;
  return { totalProfitBdt, effectiveRatePct };
}

/**
 * GPF Advance / Withdrawal Validator (BR-07 & BR-08).
 */
export function validateGpfWithdrawal(
  emp: EmployeeRecord,
  withdrawalType: "REFUNDABLE" | "NON_REFUNDABLE" | "FINAL_SETTLEMENT",
  purpose: "MEDICAL" | "HOUSE_BUILDING" | "EDUCATION" | "MARRIAGE" | "RETIREMENT",
  requestedAmountBdt: number,
): { valid: boolean; error?: string; completedAge: number } {
  const completedAge = completedAgeYears(emp.dob);
  if (requestedAmountBdt <= 0) {
    return { valid: false, error: "Requested amount must be greater than 0 BDT.", completedAge };
  }
  if (withdrawalType === "NON_REFUNDABLE" && completedAge < PAYROLL_STATUTORY_DEFAULTS.GPF_NON_REFUNDABLE_AGE) {
    return {
      valid: false,
      error: `GPF Rule: Non-Refundable Advance requires completed age 52+ (current completed age: ${completedAge}).`,
      completedAge,
    };
  }
  if (withdrawalType === "REFUNDABLE") {
    const capPct =
      purpose === "HOUSE_BUILDING"
        ? PAYROLL_STATUTORY_DEFAULTS.GPF_HOUSE_BUILDING_CAP_PCT
        : PAYROLL_STATUTORY_DEFAULTS.GPF_REFUNDABLE_CAP_PCT;
    const maxAllowed = roundBdt(emp.gpfBalance * (capPct / 100));
    if (requestedAmountBdt > maxAllowed) {
      return {
        valid: false,
        error: `GPF Rule: Maximum refundable advance for ${purpose} is ${capPct}% (৳${maxAllowed.toLocaleString("en-IN")}).`,
        completedAge,
      };
    }
  }
  return { valid: true, completedAge };
}

/**
 * Pension, Gratuity & 18-Month Lump Grant Calculator (BR-09).
 */
export function calculatePensionSettlement(params: {
  caseType: PensionCase["caseType"];
  qualifyingServiceYears: number;
  lastBasicPayBdt: number;
  earnedLeaveFullDays: number;
  surrenderRate?: number;
}): {
  pensionPct: number;
  grossPensionBdt: number;
  netMonthlyPensionBdt: number;
  gratuityBdt: number;
  lumpGrantMonths: number;
  lumpGrantBdt: number;
  lumpGrantBlockedReason?: string;
} {
  const surrenderRate = params.surrenderRate ?? PAYROLL_STATUTORY_DEFAULTS.PENSION_SURRENDER_RATE;
  const yrs = Math.max(0, Math.min(25, params.qualifyingServiceYears));
  // Standard BD Govt Pension table approximation: 25+ yrs = 90% of last basic
  const pensionPct = yrs >= 25 ? 90 : yrs >= 20 ? 72 : yrs >= 15 ? 54 : yrs >= 10 ? 36 : yrs >= 5 ? 21 : 0;
  const grossPensionBdt = roundBdt(params.lastBasicPayBdt * (pensionPct / 100));
  const surrenderedHalf = grossPensionBdt * PAYROLL_STATUTORY_DEFAULTS.PENSION_COMMUTATION_SHARE;
  const netMonthlyPensionBdt = roundBdt(grossPensionBdt - surrenderedHalf);
  const gratuityBdt = roundBdt(surrenderedHalf * surrenderRate);

  const lumpGrantBlocked =
    params.caseType === "COMPULSORY_RETIREMENT_PENALTY" ||
    (params.caseType === "VOLUNTARY_25YR" && params.qualifyingServiceYears < 25);

  const lumpGrantMonths = lumpGrantBlocked
    ? 0
    : Math.min(
        PAYROLL_STATUTORY_DEFAULTS.LUMP_GRANT_MAX_MONTHS,
        Math.floor(params.earnedLeaveFullDays / 30),
      );
  const lumpGrantBdt = roundBdt(lumpGrantMonths * params.lastBasicPayBdt);

  return {
    pensionPct,
    grossPensionBdt,
    netMonthlyPensionBdt,
    gratuityBdt,
    lumpGrantMonths,
    lumpGrantBdt,
    lumpGrantBlockedReason: lumpGrantBlocked
      ? "Blocked under Pension & Leave Encashment Rules (Compulsory retirement penalty or voluntary resignation < 25 yrs)."
      : undefined,
  };
}
