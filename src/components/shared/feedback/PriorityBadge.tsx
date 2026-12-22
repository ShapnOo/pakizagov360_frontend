import { AlertTriangle, Clock, Flame, Info, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export type PriorityLevel =
  | "TOP_PRIORITY"
  | "IMMEDIATE"
  | "URGENT"
  | "REMINDER"
  | "ORDINARY";

interface PriorityBadgeProps {
  priority: PriorityLevel;
  language?: "en" | "bn";
  className?: string;
}

const PRIORITY_META: Record<
  PriorityLevel,
  {
    labelEn: string;
    labelBn: string;
    classes: string;
    Icon: typeof Clock;
  }
> = {
  TOP_PRIORITY: {
    labelEn: "Top Priority",
    labelBn: "সর্বোচ্চ অগ্রাধিকার",
    classes: "bg-destructive/15 text-destructive border-destructive/20",
    Icon: Flame,
  },
  IMMEDIATE: {
    labelEn: "Immediate",
    labelBn: "অবিলম্বে",
    classes: "bg-rose/15 text-rose border-rose/20",
    Icon: Zap,
  },
  URGENT: {
    labelEn: "Urgent",
    labelBn: "জরুরি",
    classes: "bg-warning/15 text-amber-700 dark:text-warning border-warning/25",
    Icon: AlertTriangle,
  },
  REMINDER: {
    labelEn: "Reminder",
    labelBn: "তাগিদপত্র",
    classes: "bg-violet/15 text-violet border-violet/20",
    Icon: Info,
  },
  ORDINARY: {
    labelEn: "Ordinary",
    labelBn: "সাধারণ",
    classes: "bg-muted text-muted-foreground border-border/60",
    Icon: Clock,
  },
};

export function PriorityBadge({
  priority,
  language = "en",
  className,
}: PriorityBadgeProps) {
  const meta = PRIORITY_META[priority];
  const Icon = meta.Icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap",
        meta.classes,
        className,
      )}
    >
      <Icon className="size-2.5 shrink-0" />
      <span>{language === "bn" ? meta.labelBn : meta.labelEn}</span>
    </span>
  );
}
