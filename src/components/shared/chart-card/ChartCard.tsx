import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChartCardTab {
  key: string;
  label: string;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  tabs?: ChartCardTab[];
  activeTab?: string;
  onTabChange?: (key: string) => void;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  tabs,
  activeTab,
  onTabChange,
  action,
  children,
  className,
}: ChartCardProps) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-lg bg-card border border-border/75 p-4 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        style={{ background: "var(--gradient-primary)" }}
      />

      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h3 className="text-[13px] font-bold tracking-tight text-foreground truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[10.5px] text-muted-foreground mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {tabs && tabs.length > 0 && (
            <div className="inline-flex items-center rounded-lg bg-muted/70 p-0.5 border border-border/60">
              {tabs.map((tab) => {
                const isActive = tab.key === activeTab;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onTabChange?.(tab.key)}
                    className={cn(
                      "px-2 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer",
                      isActive
                        ? "bg-card text-primary shadow-2xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
          {action}
        </div>
      </div>

      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}
