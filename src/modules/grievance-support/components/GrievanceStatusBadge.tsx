import { COMPLAINT_STATUS_META, type ComplaintStatus } from "../constants/grievanceConstants";
import { computeSlaStatus } from "../services/slaEngine";
import type { ComplaintRecord, HolidayEntry } from "../types";

const TONE_CLASSES = {
  neutral: "bg-slate-100 text-slate-700 border-slate-300",
  info: "bg-sky-50 text-sky-800 border-sky-200",
  warning: "bg-amber-50 text-amber-800 border-amber-300",
  success: "bg-emerald-50 text-emerald-800 border-emerald-300",
  danger: "bg-rose-50 text-rose-800 border-rose-300",
} as const;

export function GrievanceStatusBadge({
  status,
  language = "en",
}: {
  status: ComplaintStatus;
  language?: "en" | "bn";
}) {
  const m = COMPLAINT_STATUS_META[status] ?? COMPLAINT_STATUS_META.SUBMITTED;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap ${TONE_CLASSES[m.tone]}`}
    >
      {language === "bn" ? m.bn : m.en}
    </span>
  );
}

const SLA_CLASSES = {
  ON_TRACK: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DUE_SOON: "bg-amber-50 text-amber-800 border-amber-300",
  OVERDUE: "bg-rose-50 text-rose-700 border-rose-300",
  PAUSED: "bg-slate-100 text-slate-600 border-slate-300",
  CLOSED: "bg-slate-50 text-slate-500 border-slate-200",
} as const;

export function GrievanceSlaBadge({
  complaint,
  holidays,
  language = "en",
}: {
  complaint: Pick<ComplaintRecord, "status" | "slaDueDate" | "slaPaused" | "interimReplySentCount">;
  holidays?: HolidayEntry[];
  language?: "en" | "bn";
}) {
  const sla = computeSlaStatus(complaint, holidays);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${SLA_CLASSES[sla.health]}`}
    >
      {language === "bn" ? sla.labelBn : sla.labelEn}
    </span>
  );
}
