import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  Columns3,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
} from "lucide-react";
import { useAppStore } from "@/stores/useAppStore";

interface ColumnToggleOption {
  key: string;
  label: string;
  visible: boolean;
}

interface DataTableToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  onExportExcel?: () => void;
  onPrint?: () => void;
  onExportPdf?: () => void;
  columnOptions?: ColumnToggleOption[];
  onToggleColumn?: (key: string) => void;
  selectedCount?: number;
  bulkActions?: ReactNode;
}

export function DataTableToolbar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search table...",
  onExportExcel,
  onPrint,
  onExportPdf,
  columnOptions,
  onToggleColumn,
  selectedCount = 0,
  bulkActions,
}: DataTableToolbarProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const [colsOpen, setColsOpen] = useState(false);
  const colsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (colsRef.current && !colsRef.current.contains(e.target as Node)) {
        setColsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  return (
    <div className="p-4 sm:p-5 border-b border-border/70 flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        {onExportExcel && (
          <button
            type="button"
            onClick={onExportExcel}
            title={isBn ? "CSV ফরম্যাটে ডাউনলোড (Excel-সহায়ক)" : "Export CSV (Excel-compatible UTF-8)"}
            className="h-8.5 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="size-3.5 text-success" />
            <span>{isBn ? "CSV ডাউনলোড" : "CSV"}</span>
          </button>
        )}
        {onPrint && (
          <button
            type="button"
            onClick={onPrint}
            className="h-8.5 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="size-3.5 text-primary" />
            <span>{isBn ? "প্রিন্ট" : "Print"}</span>
          </button>
        )}
        {onExportPdf && (
          <button
            type="button"
            onClick={onExportPdf}
            title={isBn ? "প্রিন্ট ভিউ থেকে PDF হিসেবে সংরক্ষণ" : "Print or Save as PDF"}
            className="h-8.5 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileText className="size-3.5 text-destructive" />
            <span>{isBn ? "PDF / প্রিন্ট" : "PDF"}</span>
          </button>
        )}

        {selectedCount > 0 && (
          <div className="flex items-center gap-2 pl-2 border-l border-border/70">
            <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-[10.5px] font-bold tabular-nums">
              {isBn ? `${selectedCount} টি নির্বাচিত` : `${selectedCount} selected`}
            </span>
            {bulkActions}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto">
        <div className="relative flex-1 sm:flex-none">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={isBn ? "তালিকায় খুঁজুন..." : searchPlaceholder}
            className="w-full sm:w-60 lg:w-72 h-8.5 pl-8.5 pr-3 rounded-lg bg-muted border border-border/60 focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/15 outline-none text-xs font-medium text-foreground transition-colors"
          />
        </div>

        {columnOptions && onToggleColumn && (
          <div ref={colsRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setColsOpen((v) => !v)}
              className="h-8.5 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Columns3 className="size-3.5 text-muted-foreground" />
              <span className="hidden md:inline">{isBn ? "কলাম" : "Columns"}</span>
            </button>

            {colsOpen && (
              <div className="absolute right-0 top-10 w-52 rounded-xl bg-popover border border-border shadow-xl p-1.5 z-50">
                {columnOptions.map((col) => (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() => onToggleColumn(col.key)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    <span className="truncate">{col.label}</span>
                    {col.visible && <Check className="size-3.5 text-primary shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
