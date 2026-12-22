import { cn } from "@/lib/utils";

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export function TableSkeleton({
  rows = 6,
  columns = 6,
  className,
}: TableSkeletonProps) {
  return (
    <div className={cn("w-full overflow-hidden", className)}>
      <div className="border-b border-border/70 bg-muted/40 px-4 py-3 grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }).map((_, idx) => (
          <div key={idx} className="h-3 rounded bg-muted animate-pulse" />
        ))}
      </div>
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="px-4 py-3.5 grid gap-3 items-center even:bg-muted/20"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((_, cIdx) => (
              <div
                key={cIdx}
                className={cn(
                  "h-3.5 rounded bg-muted/80 animate-pulse",
                  cIdx === 0 ? "w-3/4" : cIdx === columns - 1 ? "w-1/2 ml-auto" : "w-full",
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
