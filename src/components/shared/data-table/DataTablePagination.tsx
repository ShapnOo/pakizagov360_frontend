import { ChevronLeft, ChevronRight } from "lucide-react";
import { toBanglaDigits } from "@/lib/formatters/banglaDigits";
import { useAppStore } from "@/stores/useAppStore";

interface DataTablePaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function DataTablePagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: DataTablePaginationProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const fmt = (n: number) => (isBn ? toBanglaDigits(n) : String(n));
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="px-5 py-3 border-t border-border/70 bg-muted/20 rounded-b-lg flex flex-wrap items-center justify-between gap-3 text-xs print:hidden">
      <div className="flex items-center gap-3 text-muted-foreground font-medium">
        <span>
          {isBn ? (
            <>
              মোট <strong className="text-foreground tabular-nums">{fmt(totalItems)}</strong> টির মধ্যে{" "}
              <strong className="text-foreground tabular-nums">{fmt(start)}–{fmt(end)}</strong>
            </>
          ) : (
            <>
              Showing <strong className="text-foreground tabular-nums">{start}–{end}</strong> of{" "}
              <strong className="text-foreground tabular-nums">{totalItems}</strong>
            </>
          )}
        </span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          aria-label="Rows per page"
          className="h-7.5 px-2 rounded-lg bg-card border border-border text-[11px] font-bold text-foreground outline-none"
        >
          {[10, 20, 50].map((size) => (
            <option key={size} value={size}>
              {isBn ? `${fmt(size)} / পৃষ্ঠা` : `${size} / page`}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="h-8 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
        >
          <ChevronLeft className="size-3.5" />
          <span className="hidden sm:inline">{isBn ? "পূর্ববর্তী" : "Prev"}</span>
        </button>

        <span className="px-2.5 text-[11px] font-bold text-foreground tabular-nums">
          {fmt(page)} / {fmt(totalPages)}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="h-8 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer transition-colors"
        >
          <span className="hidden sm:inline">{isBn ? "পরবর্তী" : "Next"}</span>
          <ChevronRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
