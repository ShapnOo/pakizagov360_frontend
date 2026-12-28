import { Clock, Radio, ShieldAlert, WifiOff } from "lucide-react";

export type DataFreshnessState = "LIVE" | "FRESH" | "STALE" | "MISSING";

interface DataFreshnessPillProps {
  state: DataFreshnessState;
  label?: string;
  language?: "en" | "bn";
  title?: string;
  className?: string;
}

const META: Record<
  DataFreshnessState,
  { en: string; bn: string; classes: string; icon: typeof Radio }
> = {
  LIVE: {
    en: "Live",
    bn: "লাইভ",
    classes: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    icon: Radio,
  },
  FRESH: {
    en: "Fresh",
    bn: "হালনাগাদ",
    classes: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30",
    icon: Clock,
  },
  STALE: {
    en: "Stale (>24h)",
    bn: "পুরাতন (>২৪ঘ)",
    classes: "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/35",
    icon: ShieldAlert,
  },
  MISSING: {
    en: "Missing",
    bn: "অনুপস্থিত",
    classes: "bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-400/40",
    icon: WifiOff,
  },
};

/**
 * Shared freshness indicator showing whether a KPI or source feed is current, stale, or missing.
 */
export function DataFreshnessPill({
  state,
  label,
  language = "en",
  title,
  className = "",
}: DataFreshnessPillProps) {
  const m = META[state] || META.MISSING;
  const Icon = m.icon;
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${m.classes} ${className}`}
    >
      <Icon className="size-3 shrink-0" />
      <span>{label || (language === "bn" ? m.bn : m.en)}</span>
    </span>
  );
}
