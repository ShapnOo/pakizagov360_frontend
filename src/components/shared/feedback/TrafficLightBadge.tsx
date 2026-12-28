import { AlertCircle, CheckCircle2, HelpCircle, XCircle } from "lucide-react";

export type TrafficLightStatus = "GREEN" | "AMBER" | "RED" | "GREY_NO_DATA";

interface TrafficLightBadgeProps {
  status: TrafficLightStatus;
  language?: "en" | "bn";
  compact?: boolean;
  className?: string;
}

const META: Record<
  TrafficLightStatus,
  { en: string; bn: string; classes: string; icon: typeof CheckCircle2 }
> = {
  GREEN: {
    en: "On Track",
    bn: "লক্ষ্যমাত্রায়",
    classes: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    icon: CheckCircle2,
  },
  AMBER: {
    en: "At Risk",
    bn: "ঝুঁকিপূর্ণ",
    classes: "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/35",
    icon: AlertCircle,
  },
  RED: {
    en: "Critical",
    bn: "সংকটাপন্ন",
    classes: "bg-destructive/12 text-destructive border-destructive/30",
    icon: XCircle,
  },
  GREY_NO_DATA: {
    en: "No Data",
    bn: "তথ্য নেই",
    classes: "bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-400/40",
    icon: HelpCircle,
  },
};

/**
 * Shared Traffic-Light indicator for MIS KPIs & scorecards.
 * Explicitly separates GREY_NO_DATA from zero or green per statistical honesty rules.
 */
export function TrafficLightBadge({
  status,
  language = "en",
  compact = false,
  className = "",
}: TrafficLightBadgeProps) {
  const m = META[status] || META.GREY_NO_DATA;
  const Icon = m.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-bold whitespace-nowrap ${
        compact ? "px-1.5 py-0.5 text-[9.5px]" : "px-2 py-0.5 text-[10.5px]"
      } ${m.classes} ${className}`}
    >
      <Icon className={compact ? "size-2.5 shrink-0" : "size-3 shrink-0"} />
      <span>{language === "bn" ? m.bn : m.en}</span>
    </span>
  );
}
