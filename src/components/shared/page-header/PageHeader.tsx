import { ChevronRight, Home, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

export interface StatPillItem {
  label: string;
  value: string | number;
  tone?: "default" | "success" | "warning" | "destructive" | "info" | "primary";
  icon?: LucideIcon;
}

export interface HeaderActionConfig {
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
}

interface PageHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  statPills?: StatPillItem[];
  secondaryAction?: HeaderActionConfig;
  primaryAction?: HeaderActionConfig;
  className?: string;
}

const PILL_TONES: Record<NonNullable<StatPillItem["tone"]>, string> = {
  default: "bg-card text-foreground border-border/80",
  primary: "bg-primary/10 text-primary border-primary/20",
  success: "bg-success/15 text-success border-success/20",
  warning: "bg-warning/15 text-amber-700 dark:text-warning border-warning/25",
  destructive: "bg-destructive/12 text-destructive border-destructive/20",
  info: "bg-info/12 text-info border-info/20",
};

export function PageHeader({
  breadcrumbs,
  statPills,
  secondaryAction,
  primaryAction,
  className,
}: PageHeaderProps) {
  const SecondaryIcon = secondaryAction?.icon;
  const PrimaryIcon = primaryAction?.icon;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className,
      )}
    >
      {/* Left: Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground min-w-0"
      >
        <Home className="size-3.5 shrink-0 text-muted-foreground/80" />
        {breadcrumbs.map((crumb, idx) => {
          const isLast = idx === breadcrumbs.length - 1;
          return (
            <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/50" />
              {crumb.onClick && !isLast ? (
                <button
                  type="button"
                  onClick={crumb.onClick}
                  className="hover:text-primary transition-colors cursor-pointer truncate"
                >
                  {crumb.label}
                </button>
              ) : (
                <span
                  className={cn(
                    "truncate",
                    isLast ? "text-foreground font-semibold" : "text-muted-foreground",
                  )}
                >
                  {crumb.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      {/* Right: Stat Pills + Actions */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {statPills?.map((pill, idx) => {
          const Icon = pill.icon;
          return (
            <div
              key={`${pill.label}-${idx}`}
              className={cn(
                "h-8 px-3 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 shadow-2xs",
                PILL_TONES[pill.tone || "default"],
              )}
            >
              {Icon && <Icon className="size-3 shrink-0" />}
              <span className="opacity-80 font-semibold">{pill.label}:</span>
              <span className="tabular-nums font-extrabold">{pill.value}</span>
            </div>
          );
        })}

        {secondaryAction && (
          <button
            type="button"
            onClick={secondaryAction.onClick}
            disabled={secondaryAction.disabled}
            className="h-9 px-3.5 rounded-lg bg-card border border-border/80 hover:bg-muted text-success text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {SecondaryIcon && <SecondaryIcon className="size-3.5 shrink-0" />}
            <span>{secondaryAction.label}</span>
          </button>
        )}

        {primaryAction && (
          <button
            type="button"
            onClick={primaryAction.onClick}
            disabled={primaryAction.disabled}
            className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold uppercase tracking-wide inline-flex items-center gap-1.5 shadow-xs transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {PrimaryIcon && <PrimaryIcon className="size-3.5 shrink-0" />}
            <span>{primaryAction.label}</span>
          </button>
        )}
      </div>
    </div>
  );
}
