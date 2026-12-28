import { RTI_STATUTORY_CLOCKS } from "../constants/grievanceConstants";
import type { HolidayEntry } from "../types/config.types";
import type { ComplaintRecord } from "../types/grievance.types";
import type { RtiClockType } from "../types/sensitive.types";

/**
 * Bangladesh Government weekend: Friday (5) and Saturday (6).
 */
export function isBdWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 5 || day === 6;
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isWorkingDay(date: Date, holidayDates: Set<string>): boolean {
  if (isBdWeekend(date)) return false;
  return !holidayDates.has(toIsoDate(date));
}

export function buildHolidaySet(holidays: HolidayEntry[] = []): Set<string> {
  return new Set(holidays.filter((h) => h.type !== "WEEKEND_OVERRIDE").map((h) => h.date));
}

export function addWorkingDays(
  startDateIso: string,
  workingDays: number,
  holidays: HolidayEntry[] = [],
): string {
  const holidaySet = buildHolidaySet(holidays);
  const d = new Date(`${startDateIso.slice(0, 10)}T00:00:00Z`);
  let added = 0;
  while (added < workingDays) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (isWorkingDay(d, holidaySet)) {
      added += 1;
    }
  }
  return toIsoDate(d);
}

export function countWorkingDaysBetween(
  fromIso: string,
  toIso: string,
  holidays: HolidayEntry[] = [],
): number {
  const holidaySet = buildHolidaySet(holidays);
  const start = new Date(`${fromIso.slice(0, 10)}T00:00:00Z`);
  const end = new Date(`${toIso.slice(0, 10)}T00:00:00Z`);
  const negative = end < start;
  const cursor = new Date(negative ? end : start);
  const target = negative ? start : end;
  let count = 0;
  while (cursor < target) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (isWorkingDay(cursor, holidaySet)) {
      count += 1;
    }
  }
  return negative ? -count : count;
}

export type SlaHealth = "ON_TRACK" | "DUE_SOON" | "OVERDUE" | "PAUSED" | "CLOSED";

export interface SlaStatusResult {
  health: SlaHealth;
  daysRemaining: number;
  labelEn: string;
  labelBn: string;
  needsInterimReply: boolean;
  escalationHint: 0 | 1 | 2 | 3;
}

export function computeSlaStatus(
  complaint: Pick<ComplaintRecord, "status" | "slaDueDate" | "slaPaused" | "interimReplySentCount">,
  holidays: HolidayEntry[] = [],
  referenceDateIso = new Date().toISOString().slice(0, 10),
): SlaStatusResult {
  if (
    complaint.status === "CLOSED" ||
    complaint.status === "REJECTED_NON_MAINTAINABLE" ||
    complaint.status === "MERGED_DUPLICATE"
  ) {
    return {
      health: "CLOSED",
      daysRemaining: 0,
      labelEn: "Closed",
      labelBn: "নিষ্পত্তিকৃত",
      needsInterimReply: false,
      escalationHint: 0,
    };
  }

  if (complaint.slaPaused) {
    const daysRemaining = countWorkingDaysBetween(referenceDateIso, complaint.slaDueDate, holidays);
    return {
      health: "PAUSED",
      daysRemaining,
      labelEn: "SLA Paused",
      labelBn: "এসএলএ বিরতিতে",
      needsInterimReply: false,
      escalationHint: 0,
    };
  }

  const daysRemaining = countWorkingDaysBetween(referenceDateIso, complaint.slaDueDate, holidays);

  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    const escalationHint: 0 | 1 | 2 | 3 = overdue >= 15 ? 3 : overdue >= 7 ? 2 : 1;
    return {
      health: "OVERDUE",
      daysRemaining,
      labelEn: `Overdue ${overdue}d`,
      labelBn: `${overdue} দিন মেয়াদোত্তীর্ণ`,
      needsInterimReply: complaint.interimReplySentCount === 0,
      escalationHint,
    };
  }

  if (daysRemaining <= 3) {
    return {
      health: "DUE_SOON",
      daysRemaining,
      labelEn: daysRemaining === 0 ? "Due Today" : `Due in ${daysRemaining}d`,
      labelBn: daysRemaining === 0 ? "আজ শেষ দিন" : `${daysRemaining} দিন বাকি`,
      needsInterimReply: complaint.interimReplySentCount === 0,
      escalationHint: 0,
    };
  }

  return {
    health: "ON_TRACK",
    daysRemaining,
    labelEn: `${daysRemaining}d left`,
    labelBn: `${daysRemaining} দিন বাকি`,
    needsInterimReply: false,
    escalationHint: 0,
  };
}

/**
 * Computes RTI Act 2009 statutory due dates (Sec 9, 24, 27).
 */
export function computeRtiDueDates(
  submittedAtIso: string,
  clockType: RtiClockType,
  holidays: HolidayEntry[] = [],
): { dueDate: string; refusalDueDate: string } {
  const refusalDueDate = addWorkingDays(
    submittedAtIso,
    RTI_STATUTORY_CLOCKS.REFUSAL_NOTICE_WORKING_DAYS,
    holidays,
  );

  if (clockType === "LIFE_LIBERTY_24H") {
    const d = new Date(submittedAtIso);
    d.setHours(d.getHours() + RTI_STATUTORY_CLOCKS.LIFE_LIBERTY_HOURS);
    return {
      dueDate: d.toISOString(),
      refusalDueDate: d.toISOString(),
    };
  }

  if (clockType === "MULTI_UNIT_30D") {
    return {
      dueDate: addWorkingDays(submittedAtIso, RTI_STATUTORY_CLOCKS.MULTI_UNIT_WORKING_DAYS, holidays),
      refusalDueDate,
    };
  }

  if (clockType === "APPEAL_15D") {
    return {
      dueDate: addWorkingDays(submittedAtIso, RTI_STATUTORY_CLOCKS.APPEAL_DECISION_DAYS, holidays),
      refusalDueDate,
    };
  }

  if (clockType === "INFO_COMMISSION") {
    return {
      dueDate: addWorkingDays(submittedAtIso, RTI_STATUTORY_CLOCKS.INFO_COMMISSION_MIN_DAYS, holidays),
      refusalDueDate,
    };
  }

  return {
    dueDate: addWorkingDays(submittedAtIso, RTI_STATUTORY_CLOCKS.STANDARD_WORKING_DAYS, holidays),
    refusalDueDate,
  };
}

export function computeRtiPenaltyEstimate(overdueDays: number): number {
  if (overdueDays <= 0) return 0;
  return Math.min(
    overdueDays * RTI_STATUTORY_CLOCKS.WILLFUL_DELAY_PENALTY_PER_DAY_BDT,
    RTI_STATUTORY_CLOCKS.WILLFUL_DELAY_MAX_PENALTY_BDT,
  );
}

export function generateTrackingNo(existingCount: number, year = 2026): string {
  const seq = String(existingCount + 1).padStart(5, "0");
  return `GRS-${year}-${seq}`;
}

export function generateSixDigitPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
