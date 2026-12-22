import type { PriorityLevel } from "@/components/shared/feedback/PriorityBadge";
import { PRIORITY_SLA_DAYS } from "@/modules/e-office/constants/eOfficeConstants";

export function calculateDueDateIso(receivedDateIso: string, priority: PriorityLevel): string {
  const base = new Date(receivedDateIso);
  if (Number.isNaN(base.getTime())) return new Date().toISOString().slice(0, 10);
  const days = PRIORITY_SLA_DAYS[priority] ?? 7;
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

export function daysSince(isoDate: string): number {
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 0;
  const diff = Date.now() - dt.getTime();
  return Math.max(0, Math.floor(diff / 86_400_000));
}

export function isSlaOverdue(dueDateIso: string): boolean {
  const due = new Date(dueDateIso);
  if (Number.isNaN(due.getTime())) return false;
  return Date.now() > due.getTime();
}

/** Statutory >30 Days Pending Check (Secretariat Instructions Appendix-29) */
export function isAppendix29Overdue(createdOrLastMovedIso: string): boolean {
  return daysSince(createdOrLastMovedIso) > 30;
}
