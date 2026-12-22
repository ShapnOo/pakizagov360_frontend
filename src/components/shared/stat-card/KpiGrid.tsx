import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface KpiGridProps {
  children: ReactNode;
  className?: string;
}

export function KpiGrid({ children, className }: KpiGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5",
        className,
      )}
    >
      {children}
    </div>
  );
}
