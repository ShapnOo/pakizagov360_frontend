import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FormSectionCardProps {
  stepNumber: number;
  title: string;
  description?: string;
  columns?: 1 | 2 | 3 | 4;
  children: ReactNode;
  className?: string;
}

const GRID_COLS: Record<NonNullable<FormSectionCardProps["columns"]>, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-3",
  4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
};

export function FormSectionCard({
  stepNumber,
  title,
  description,
  columns = 2,
  children,
  className,
}: FormSectionCardProps) {
  return (
    <section
      className={cn(
        "relative bg-card border border-border/85 rounded-2xl p-5 sm:p-6 shadow-xs",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-2xl overflow-hidden"
        style={{ background: "var(--gradient-primary)" }}
      />

      <div className="flex items-start gap-3 pb-3.5 mb-5 border-b border-border/70">
        <div className="size-7 rounded-lg bg-primary/10 border border-primary/20 text-xs font-extrabold text-primary flex items-center justify-center shrink-0 tabular-nums">
          {stepNumber}
        </div>
        <div className="min-w-0">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
            {title}
          </h3>
          {description && (
            <p className="text-[11px] text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
      </div>

      <div className={cn("grid gap-x-6 gap-y-4", GRID_COLS[columns])}>{children}</div>
    </section>
  );
}
