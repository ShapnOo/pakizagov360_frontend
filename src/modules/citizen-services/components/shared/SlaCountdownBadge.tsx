import { AlertTriangle, Clock, PauseCircle } from "lucide-react";
import { getSlaStatus } from "../../utils/slaWorkingDays";

interface SlaCountdownBadgeProps {
  dueDateIso: string;
  paused?: boolean;
  language?: "en" | "bn";
}

export function SlaCountdownBadge({
  dueDateIso,
  paused = false,
  language = "en",
}: SlaCountdownBadgeProps) {
  const info = getSlaStatus(dueDateIso, paused);

  const tone =
    info.state === "PAUSED"
      ? "bg-muted text-muted-foreground border-border"
      : info.state === "OVERDUE"
        ? "bg-destructive/15 text-destructive border-destructive/25"
        : info.state === "WARNING"
          ? "bg-warning/15 text-amber-700 dark:text-warning border-warning/30"
          : "bg-info/12 text-info border-info/25";

  const Icon =
    info.state === "PAUSED"
      ? PauseCircle
      : info.state === "OVERDUE"
        ? AlertTriangle
        : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold tabular-nums whitespace-nowrap ${tone}`}
      title={`SLA Due: ${dueDateIso}`}
    >
      <Icon className="size-3 shrink-0" />
      <span>{language === "bn" ? info.labelBn : info.labelEn}</span>
    </span>
  );
}
