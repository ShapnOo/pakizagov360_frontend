import { EyeOff, Lock, Shield, ShieldAlert } from "lucide-react";

export type SensitivityLevel =
  | "NORMAL"
  | "SENSITIVE"
  | "WHISTLEBLOWER_2011"
  | "SEA_SH_CONFIDENTIAL";

interface SensitivityBadgeProps {
  level: SensitivityLevel;
  language?: "en" | "bn";
  compact?: boolean;
  className?: string;
}

const SENSITIVITY_META: Record<
  SensitivityLevel,
  {
    en: string;
    bn: string;
    shortEn: string;
    shortBn: string;
    classes: string;
    icon: typeof Shield;
  }
> = {
  NORMAL: {
    en: "Normal",
    bn: "সাধারণ",
    shortEn: "Normal",
    shortBn: "সাধারণ",
    classes: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-400/30",
    icon: Shield,
  },
  SENSITIVE: {
    en: "Sensitive",
    bn: "সংবেদনশীল",
    shortEn: "Sensitive",
    shortBn: "সংবেদনশীল",
    classes: "bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/35",
    icon: ShieldAlert,
  },
  WHISTLEBLOWER_2011: {
    en: "Protected (Act 2011)",
    bn: "সুরক্ষিত (আইন ২০১১)",
    shortEn: "Act 2011",
    shortBn: "আইন ২০১১",
    classes: "bg-violet-500/12 text-violet-800 dark:text-violet-300 border-violet-500/35",
    icon: EyeOff,
  },
  SEA_SH_CONFIDENTIAL: {
    en: "Confidential SEA/SH",
    bn: "গোপনীয় SEA/SH",
    shortEn: "SEA/SH",
    shortBn: "SEA/SH",
    classes: "bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/35",
    icon: Lock,
  },
};

/**
 * Shared Sensitivity Classification Badge (e-Office, Land & Grievance).
 * Highlights Whistleblower Act 2011 and SEA/SH Confidential tiers cleanly.
 */
export function SensitivityBadge({
  level,
  language = "en",
  compact = false,
  className = "",
}: SensitivityBadgeProps) {
  const m = SENSITIVITY_META[level] ?? SENSITIVITY_META.NORMAL;
  const Icon = m.icon;
  const label = compact
    ? language === "bn"
      ? m.shortBn
      : m.shortEn
    : language === "bn"
      ? m.bn
      : m.en;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-bold whitespace-nowrap ${
        compact ? "px-1.5 py-0.5 text-[9.5px]" : "px-2 py-0.5 text-[10.5px]"
      } ${m.classes} ${className}`}
      title={language === "bn" ? m.bn : m.en}
    >
      <Icon className={compact ? "size-2.5 shrink-0" : "size-3 shrink-0"} />
      <span>{label}</span>
    </span>
  );
}
