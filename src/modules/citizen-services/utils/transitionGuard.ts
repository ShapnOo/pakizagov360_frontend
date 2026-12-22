import type { ApplicationStatus } from "../types/cspTypes";

export const TERMINAL_STATUSES = new Set<ApplicationStatus>([
  "REJECTED",
  "CLOSED",
  "WITHDRAWN",
  "CERTIFICATE_ISSUED",
]);

export const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  DRAFT: ["SUBMITTED", "PAYMENT_PENDING", "WITHDRAWN"],
  SUBMITTED: ["UNDER_VERIFICATION", "PAYMENT_PENDING", "WITHDRAWN", "CLOSED"],
  PAYMENT_PENDING: ["SUBMITTED", "UNDER_VERIFICATION", "WITHDRAWN", "CLOSED"],
  UNDER_VERIFICATION: [
    "QUERY_SENT",
    "INSPECTION_PENDING",
    "DEMAND_NOTE_ISSUED",
    "AWAITING_APPROVAL",
    "REJECTED",
    "CLOSED",
  ],
  QUERY_SENT: ["UNDER_VERIFICATION", "WITHDRAWN", "CLOSED"],
  INSPECTION_PENDING: ["INSPECTION_DONE", "QUERY_SENT", "CLOSED"],
  INSPECTION_DONE: [
    "DEMAND_NOTE_ISSUED",
    "AWAITING_APPROVAL",
    "QUERY_SENT",
    "INSPECTION_PENDING",
    "REJECTED",
  ],
  DEMAND_NOTE_ISSUED: ["AWAITING_APPROVAL", "UNDER_VERIFICATION", "WITHDRAWN", "CLOSED"],
  AWAITING_APPROVAL: ["APPROVED", "REJECTED", "QUERY_SENT", "UNDER_VERIFICATION"],
  APPROVED: ["CERTIFICATE_ISSUED", "CLOSED"],
  CERTIFICATE_ISSUED: ["CLOSED"],
  REJECTED: ["UNDER_VERIFICATION", "CLOSED"],
  WITHDRAWN: ["CLOSED"],
  CLOSED: [],
};

export function isTerminalStatus(status: ApplicationStatus): boolean {
  return TERMINAL_STATUSES.has(status);
}

export function canTransition(
  from: ApplicationStatus,
  to: ApplicationStatus,
): { ok: boolean; error?: string } {
  if (from === to) return { ok: true };
  const allowed = ALLOWED_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    return {
      ok: false,
      error: `Invalid status transition: cannot move from ${from.replace(/_/g, " ")} to ${to.replace(/_/g, " ")}.`,
    };
  }
  return { ok: true };
}
