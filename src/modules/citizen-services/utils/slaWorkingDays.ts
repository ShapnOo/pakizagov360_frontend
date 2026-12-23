/**
 * Working-days SLA engine aligned with Bangladesh Government weekend (Friday & Saturday).
 */
export function isBdWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 5 || day === 6; // Friday = 5, Saturday = 6
}

function formatLocalIsoDate(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addWorkingDays(startIso: string, workingDays: number): string {
  const dt = new Date(`${startIso.slice(0, 10)}T00:00:00`);
  let added = 0;
  while (added < workingDays) {
    dt.setDate(dt.getDate() + 1);
    if (!isBdWeekend(dt)) {
      added += 1;
    }
  }
  return formatLocalIsoDate(dt);
}

export function workingDaysRemaining(dueDateIso: string, todayIso = new Date().toISOString().slice(0, 10)): number {
  const start = new Date(`${todayIso.slice(0, 10)}T00:00:00`);
  const end = new Date(`${dueDateIso.slice(0, 10)}T00:00:00`);
  if (start.getTime() === end.getTime()) return 0;

  const isFuture = end > start;
  const cursor = new Date(isFuture ? start : end);
  const target = isFuture ? end : start;
  let count = 0;

  while (cursor < target) {
    cursor.setDate(cursor.getDate() + 1);
    if (!isBdWeekend(cursor)) count += 1;
  }

  return isFuture ? count : -count;
}

export interface SlaStatusInfo {
  labelEn: string;
  labelBn: string;
  state: "PAUSED" | "OVERDUE" | "WARNING" | "ON_TRACK";
  daysRemaining: number;
}

export function getSlaStatus(dueDateIso: string, paused: boolean): SlaStatusInfo {
  if (paused) {
    return {
      labelEn: "Paused (Citizen Reply)",
      labelBn: "স্থগিত (নাগরিক জবাব)",
      state: "PAUSED",
      daysRemaining: 0,
    };
  }
  const rem = workingDaysRemaining(dueDateIso);
  if (rem < 0) {
    const d = Math.abs(rem);
    return {
      labelEn: `Overdue ${d}d`,
      labelBn: `মেয়াদোত্তীর্ণ ${d} দিন`,
      state: "OVERDUE",
      daysRemaining: rem,
    };
  }
  if (rem <= 1) {
    return {
      labelEn: rem === 0 ? "Due Today" : "1d left",
      labelBn: rem === 0 ? "আজ শেষ দিন" : "১ দিন বাকি",
      state: "WARNING",
      daysRemaining: rem,
    };
  }
  return {
    labelEn: `${rem}d left`,
    labelBn: `${rem} দিন বাকি`,
    state: "ON_TRACK",
    daysRemaining: rem,
  };
}
