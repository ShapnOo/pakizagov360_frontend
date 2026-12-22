import { Lock, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type SecurityLevel =
  | "ORDINARY"
  | "RESTRICTED"
  | "CONFIDENTIAL"
  | "SECRET"
  | "TOP_SECRET"
  | "SPECIAL_SECRET";

interface SecurityBadgeProps {
  level: SecurityLevel;
  language?: "en" | "bn";
  className?: string;
}

const SECURITY_META: Record<
  SecurityLevel,
  { en: string; bn: string; classes: string; Icon: typeof Shield }
> = {
  ORDINARY: {
    en: "Ordinary",
    bn: "সাধারণ",
    classes: "bg-muted text-muted-foreground border-border/60",
    Icon: Shield,
  },
  RESTRICTED: {
    en: "Restricted",
    bn: "সীমিত",
    classes: "bg-info/12 text-info border-info/20",
    Icon: ShieldCheck,
  },
  CONFIDENTIAL: {
    en: "Confidential",
    bn: "একান্ত গোপনীয়",
    classes: "bg-warning/15 text-amber-700 dark:text-warning border-warning/25",
    Icon: Lock,
  },
  SECRET: {
    en: "Secret",
    bn: "গোপনীয়",
    classes: "bg-rose/15 text-rose border-rose/25",
    Icon: ShieldAlert,
  },
  TOP_SECRET: {
    en: "Top Secret",
    bn: "অতি গোপনীয়",
    classes: "bg-destructive/15 text-destructive border-destructive/25",
    Icon: ShieldAlert,
  },
  SPECIAL_SECRET: {
    en: "Special Secret",
    bn: "বিশেষ গোপনীয়",
    classes: "bg-destructive/20 text-destructive border-destructive/35 font-bold",
    Icon: ShieldAlert,
  },
};

export function SecurityBadge({
  level,
  language = "en",
  className,
}: SecurityBadgeProps) {
  const meta = SECURITY_META[level];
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
      <span>{language === "bn" ? meta.bn : meta.en}</span>
    </span>
  );
}
