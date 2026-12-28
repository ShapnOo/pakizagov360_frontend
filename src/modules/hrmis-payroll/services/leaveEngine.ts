import { PAYROLL_STATUTORY_DEFAULTS } from "../constants/hrmisConstants";
import type { EmployeeRecord, LeaveType } from "../types";

export function completedAgeYears(dobIso: string, asOfIso = new Date().toISOString().slice(0, 10)): number {
  const dob = new Date(`${dobIso.slice(0, 10)}T00:00:00Z`);
  const asOf = new Date(`${asOfIso.slice(0, 10)}T00:00:00Z`);
  let years = asOf.getUTCFullYear() - dob.getUTCFullYear();
  const m = asOf.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && asOf.getUTCDate() < dob.getUTCDate())) {
    years -= 1;
  }
  return Math.max(0, years);
}

export function computeRetirementDate(
  dobIso: string,
  isFreedomFighter: boolean,
  generalAge: number = PAYROLL_STATUTORY_DEFAULTS.RETIREMENT_AGE_GENERAL,
  ffAge: number = PAYROLL_STATUTORY_DEFAULTS.RETIREMENT_AGE_FF,
): string {
  const dob = new Date(`${dobIso.slice(0, 10)}T00:00:00Z`);
  const age = isFreedomFighter ? ffAge : generalAge;
  dob.setUTCFullYear(dob.getUTCFullYear() + age);
  return dob.toISOString().slice(0, 10);
}

export function calendarDaysInclusive(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso.slice(0, 10)}T00:00:00Z`);
  const b = new Date(`${toIso.slice(0, 10)}T00:00:00Z`);
  if (b < a) return 0;
  return Math.floor((b.getTime() - a.getTime()) / 86_400_000) + 1;
}

export interface LeaveValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Prescribed Leave Rules 1959 + SRO R&R Leave Rules 1979 + Ex-BD GO Rules.
 * Enforces BR-04, BR-05, BR-06 and EC-04.
 */
export function validateLeaveApplication(
  employee: EmployeeRecord,
  params: {
    leaveType: LeaveType;
    fromDate: string;
    toDate: string;
    isExBangladesh: boolean;
    passportExpiry?: string;
    goConditionsAccepted: boolean;
    convertHalfToFullMedical: boolean;
  },
): LeaveValidationResult {
  const days = calendarDaysInclusive(params.fromDate, params.toDate);
  if (days <= 0) {
    return { valid: false, error: "End date must be on or after start date." };
  }

  // Ex-Bangladesh GO check (BR-06)
  if (params.isExBangladesh) {
    if (!params.goConditionsAccepted) {
      return { valid: false, error: "Ex-BD GO Rule: All 5 mandatory statutory GO conditions must be accepted." };
    }
    if (!params.passportExpiry || params.passportExpiry < params.toDate) {
      return { valid: false, error: "Ex-BD GO Rule: Passport expiry date must extend beyond the leave end date." };
    }
  }

  // Casual Leave check (BR-04)
  if (params.leaveType === "CASUAL") {
    const maxContinuous = employee.isChtPosted
      ? PAYROLL_STATUTORY_DEFAULTS.CASUAL_LEAVE_CHT_MAX
      : PAYROLL_STATUTORY_DEFAULTS.CASUAL_LEAVE_CONTINUOUS_MAX;
    if (days > maxContinuous) {
      return {
        valid: false,
        error: `Prescribed Leave Rules 1959: Continuous Casual Leave cannot exceed ${maxContinuous} days.`,
      };
    }
    if (employee.casualLeaveUsedThisYear + days > PAYROLL_STATUTORY_DEFAULTS.CASUAL_LEAVE_ANNUAL_MAX) {
      return {
        valid: false,
        error: `Annual Casual Leave cap (20 days) exceeded. Already used: ${employee.casualLeaveUsedThisYear}d.`,
      };
    }
  }

  // Rest & Recreation Leave check (BR-05 & EC-04)
  if (params.leaveType === "RECREATION") {
    if (employee.status === "PRL" || employee.budgetType === "DEVELOPMENT") {
      return {
        valid: false,
        error: "SRO 1979 R&R Guard: Employees on PRL or Development Project posts are ineligible for R&R Leave.",
      };
    }
    if (employee.earnedLeaveFullDays < PAYROLL_STATUTORY_DEFAULTS.RR_LEAVE_DAYS) {
      return {
        valid: false,
        error: `SRO 1979 R&R Guard: Requires at least 15 days in Full Average Pay EL bucket (current: ${employee.earnedLeaveFullDays}d). Half-to-Full conversion is not allowed for R&R.`,
      };
    }
    if (employee.lastRecreationLeaveDate) {
      const years = completedAgeYears(employee.lastRecreationLeaveDate, params.fromDate);
      if (years < PAYROLL_STATUTORY_DEFAULTS.RR_CYCLE_YEARS) {
        return {
          valid: false,
          error: `SRO 1979 R&R Guard: 3-year cycle not completed since last R&R (${employee.lastRecreationLeaveDate}).`,
        };
      }
    }
    if (days !== PAYROLL_STATUTORY_DEFAULTS.RR_LEAVE_DAYS) {
      return {
        valid: false,
        error: "Rest & Recreation Leave must be exactly 15 days.",
      };
    }
  }

  // Earned Leave Full check (with optional 2:1 medical conversion)
  if (params.leaveType === "EARNED_FULL") {
    const effectiveAvailable = params.convertHalfToFullMedical
      ? employee.earnedLeaveFullDays + Math.floor(employee.earnedLeaveHalfDays / 2)
      : employee.earnedLeaveFullDays;
    if (days > effectiveAvailable) {
      return {
        valid: false,
        error: `Insufficient Full Average Pay Earned Leave balance (available: ${effectiveAvailable}d, requested: ${days}d).`,
      };
    }
    if (days > 180) {
      return {
        valid: false,
        error: "Continuous Earned Leave cannot exceed 180 calendar days (extended cap).",
      };
    }
  }

  return { valid: true };
}

/**
 * Dual-bucket accrual helper per Prescribed Leave Rules 1959:
 * Full Average Pay: 1 day per 11 duty days; Half Average Pay: 1 day per 12 duty days.
 */
export function accrueEarnedLeave(dutyDays: number): { fullDays: number; halfDays: number } {
  return {
    fullDays: Math.round((dutyDays / 11) * 100) / 100,
    halfDays: Math.round((dutyDays / 12) * 100) / 100,
  };
}
