import { cn } from "@/lib/utils";

export interface FilterFieldOption {
  value: string;
  label: string;
}

export interface FilterFieldConfig {
  key: string;
  label: string;
  type: "text" | "select" | "date";
  placeholder?: string;
  options?: FilterFieldOption[];
  colSpan?: 1 | 2;
}

interface FilterFieldProps {
  config: FilterFieldConfig;
  value: string;
  onChange: (value: string) => void;
  allLabel?: string;
}

export function FilterField({
  config,
  value,
  onChange,
  allLabel = "All",
}: FilterFieldProps) {
  const isActive = Boolean(value && value.trim() !== "");

  return (
    <div className={cn("space-y-1 min-w-0", config.colSpan === 2 && "md:col-span-2")}>
      <label className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        <span className="truncate">{config.label}</span>
        {isActive && (
          <span className="size-1.5 rounded-full bg-primary shrink-0" />
        )}
      </label>

      {config.type === "select" ? (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "w-full h-9 px-2.5 rounded-lg border text-[11.5px] font-medium outline-none transition-all cursor-pointer",
            isActive
              ? "bg-primary/[0.04] border-primary/45 text-foreground font-semibold ring-1 ring-primary/15"
              : "bg-background border-border hover:border-primary/40 text-foreground focus:border-primary focus:ring-2 focus:ring-primary/15",
          )}
        >
          <option value="">{config.placeholder || allLabel}</option>
          {config.options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={config.type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={config.placeholder}
          className={cn(
            "w-full h-9 px-2.5 rounded-lg border text-[11.5px] font-medium outline-none transition-all placeholder:text-muted-foreground/65",
            isActive
              ? "bg-primary/[0.04] border-primary/45 text-foreground font-semibold ring-1 ring-primary/15"
              : "bg-background border-border hover:border-primary/40 text-foreground focus:border-primary focus:ring-2 focus:ring-primary/15",
          )}
        />
      )}
    </div>
  );
}
