interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
}

interface CustomChartTooltipProps {
  active?: boolean;
  label?: string;
  payload?: TooltipEntry[];
}

export function CustomChartTooltip({
  active,
  label,
  payload,
}: CustomChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl bg-card/92 backdrop-blur-md border border-border/80 px-3 py-2 shadow-lg text-xs">
      {label && (
        <div className="text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground mb-1">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground/85">
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || "var(--primary)" }}
              />
              {entry.name}
            </span>
            <span className="text-[11px] font-extrabold text-foreground tabular-nums">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
