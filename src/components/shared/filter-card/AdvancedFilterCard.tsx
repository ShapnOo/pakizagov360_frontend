import { useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FilterField, type FilterFieldConfig } from "./FilterField";

interface AdvancedFilterCardProps {
  title?: string;
  fields: FilterFieldConfig[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onReset: () => void;
  onApply?: () => void;
  defaultOpen?: boolean;
  resetLabel?: string;
  applyLabel?: string;
  allLabel?: string;
  totalCount?: number;
  filteredCount?: number;
  className?: string;
}

export function AdvancedFilterCard({
  title = "Filters",
  fields,
  values,
  onChange,
  onReset,
  onApply,
  defaultOpen = false,
  resetLabel = "Clear all",
  applyLabel = "Apply Filters",
  allLabel = "All",
  totalCount,
  filteredCount,
  className,
}: AdvancedFilterCardProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const activeEntries = fields
    .map((f) => {
      const val = values[f.key];
      if (!val || val.trim() === "") return null;
      const optLabel =
        f.type === "select"
          ? f.options?.find((o) => o.value === val)?.label || val
          : val;
      return { key: f.key, label: f.label, displayValue: optLabel };
    })
    .filter((x): x is { key: string; label: string; displayValue: string } => Boolean(x));

  const activeCount = activeEntries.length;

  return (
    <div
      className={cn(
        "relative bg-card rounded-lg border border-border/80 shadow-xs print:hidden",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] rounded-t-lg overflow-hidden"
        style={{ background: "var(--gradient-primary)" }}
      />

      {/* Sleek Header Bar */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="inline-flex items-center gap-2.5 text-left cursor-pointer group min-w-0"
        >
          <div className="size-7 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <SlidersHorizontal className="size-3.5" />
          </div>
          <span className="text-[12px] font-bold text-foreground group-hover:text-primary transition-colors">
            {title}
          </span>
          {activeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[9.5px] font-extrabold tabular-nums">
              {activeCount}
            </span>
          )}
          {typeof totalCount === "number" && typeof filteredCount === "number" && (
            <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-[10px] font-semibold tabular-nums">
              {filteredCount} / {totalCount}
            </span>
          )}
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="h-7 px-2.5 rounded-md border border-border bg-background hover:bg-muted text-[10.5px] font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3" />
              <span>{resetLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="h-7 px-2.5 rounded-md hover:bg-muted text-[10.5px] font-bold text-primary inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>{isOpen ? "Hide" : "Show"}</span>
            <ChevronDown
              className={cn(
                "size-3.5 transition-transform duration-200",
                isOpen && "rotate-180",
              )}
            />
          </button>
        </div>
      </div>

      {/* Active Filter Chips Strip — always visible so user sees active filters */}
      {activeEntries.length > 0 && (
        <div className="px-4 pb-2.5 flex flex-wrap items-center gap-1.5">
          {activeEntries.map((entry) => (
            <span
              key={entry.key}
              className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-[10.5px] font-semibold text-primary"
            >
              <span className="opacity-75 font-medium">{entry.label}:</span>
              <span className="max-w-[160px] truncate">{entry.displayValue}</span>
              <button
                type="button"
                onClick={() => onChange(entry.key, "")}
                aria-label={`Remove ${entry.label} filter`}
                className="size-4 rounded-full hover:bg-primary/20 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="size-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Filter Inputs Grid */}
      {isOpen && (
        <div className="px-4 pb-4 pt-3 border-t border-border/60 bg-muted/15 rounded-b-lg space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {fields.map((field) => (
              <FilterField
                key={field.key}
                config={field}
                value={values[field.key] || ""}
                onChange={(v) => onChange(field.key, v)}
                allLabel={allLabel}
              />
            ))}
          </div>

          {onApply && (
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onReset}
                className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3" />
                <span>{resetLabel}</span>
              </button>
              <button
                type="button"
                onClick={onApply}
                className="h-8 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold transition-colors cursor-pointer"
              >
                {applyLabel}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
