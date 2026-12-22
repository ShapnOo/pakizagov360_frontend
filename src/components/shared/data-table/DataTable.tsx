import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { EmptyState } from "@/components/shared/feedback/EmptyState";
import { TableSkeleton } from "@/components/shared/feedback/TableSkeleton";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/useAppStore";
import { DataTableToolbar } from "./DataTableToolbar";
import { DataTablePagination } from "./DataTablePagination";
import { exportRowsToCsv } from "./exportUtils";

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  align?: "left" | "center" | "right";
  className?: string;
  headerClassName?: string;
  accessor?: (row: T) => string | number | undefined | null;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T extends { id: string }> {
  columns: DataTableColumn<T>[];
  data: T[];
  isLoading?: boolean;
  selectable?: boolean;
  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => ReactNode;
  bulkActions?: (selectedRows: T[], clearSelection: () => void) => ReactNode;
  exportFilename?: string;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  isLoading = false,
  selectable = false,
  onRowClick,
  rowActions,
  bulkActions,
  exportFilename = "gov360-export",
  searchPlaceholder = "Search records...",
  emptyTitle,
  emptyDescription,
  className,
}: DataTableProps<T>) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const resolvedEmptyTitle =
    emptyTitle ?? (isBn ? "কোনো তথ্য পাওয়া যায়নি" : "No records found");
  const resolvedEmptyDesc =
    emptyDescription ??
    (isBn
      ? "সার্চ বা ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।"
      : "Try adjusting your search or filter criteria.");
  const storageKey = `gov360_tbl_${exportFilename}`;
  const readStored = () => {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(storageKey);
      return raw
        ? (JSON.parse(raw) as {
            searchQuery?: string;
            sortKey?: string | null;
            sortDir?: "asc" | "desc";
            page?: number;
            pageSize?: number;
          })
        : null;
    } catch {
      return null;
    }
  };
  const initialState = readStored();

  const [searchQuery, setSearchQuery] = useState(initialState?.searchQuery || "");
  const [sortKey, setSortKey] = useState<string | null>(initialState?.sortKey ?? null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">(initialState?.sortDir || "asc");
  const [page, setPage] = useState(initialState?.page || 1);
  const [pageSize, setPageSize] = useState(initialState?.pageSize || 10);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ searchQuery, sortKey, sortDir, page, pageSize }),
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [storageKey, searchQuery, sortKey, sortDir, page, pageSize]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols.has(c.key)),
    [columns, hiddenCols],
  );

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      columns.some((col) => {
        if (!col.accessor) return false;
        const val = col.accessor(row);
        return val !== undefined && val !== null && String(val).toLowerCase().includes(q);
      }),
    );
  }, [data, columns, searchQuery]);

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.accessor) return filteredData;
    return [...filteredData].sort((a, b) => {
      const va = col.accessor!(a) ?? "";
      const vb = col.accessor!(b) ?? "";
      const cmp =
        typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb));
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredData, columns, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedData = useMemo(
    () => sortedData.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sortedData, safePage, pageSize],
  );

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedData.length && paginatedData.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedData.map((r) => r.id)));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleColumn = (key: string) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else if (next.size < columns.length - 1) next.add(key);
      return next;
    });
  };

  const selectedRows = useMemo(
    () => data.filter((r) => selectedIds.has(r.id)),
    [data, selectedIds],
  );

  const handleExport = () => {
    const exportCols = visibleColumns.filter((c) => Boolean(c.accessor));
    exportRowsToCsv(
      exportFilename,
      exportCols.map((c) => c.label),
      sortedData,
      (row) => exportCols.map((c) => c.accessor!(row)),
    );
  };

  return (
    <div
      className={cn(
        "bg-card rounded-lg border border-border/80 shadow-xs",
        className,
      )}
    >
      <DataTableToolbar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        searchPlaceholder={searchPlaceholder}
        onExportExcel={handleExport}
        onPrint={() => window.print()}
        onExportPdf={() => window.print()}
        columnOptions={columns.map((c) => ({
          key: c.key,
          label: c.label,
          visible: !hiddenCols.has(c.key),
        }))}
        onToggleColumn={toggleColumn}
        selectedCount={selectedIds.size}
        bulkActions={
          bulkActions ? bulkActions(selectedRows, () => setSelectedIds(new Set())) : undefined
        }
      />

      {isLoading ? (
        <TableSkeleton rows={6} columns={Math.min(visibleColumns.length + 1, 7)} />
      ) : paginatedData.length === 0 ? (
        <div className="p-6">
          <EmptyState title={resolvedEmptyTitle} description={resolvedEmptyDesc} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs whitespace-nowrap">
            <thead className="bg-muted/45 border-b border-border/70 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                {selectable && (
                  <th className="w-10 px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      aria-label="Select all rows"
                      checked={
                        paginatedData.length > 0 && selectedIds.size === paginatedData.length
                      }
                      onChange={toggleSelectAll}
                      className="size-3.5 rounded accent-primary cursor-pointer"
                    />
                  </th>
                )}
                {rowActions && (
                  <th className="px-3 py-3 text-left w-24 print:hidden">
                    {isBn ? "কার্যক্রম" : "Action"}
                  </th>
                )}
                {visibleColumns.map((col) => {
                  const isSorted = sortKey === col.key;
                  const alignClass =
                    col.align === "center"
                      ? "text-center"
                      : col.align === "right"
                        ? "text-right"
                        : "text-left";
                  return (
                    <th
                      key={col.key}
                      className={cn("px-3.5 py-3", alignClass, col.headerClassName)}
                    >
                      {col.sortable && col.accessor ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className="inline-flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer uppercase"
                        >
                          <span>{col.label}</span>
                          {isSorted ? (
                            sortDir === "asc" ? (
                              <ArrowUp className="size-3 text-primary" />
                            ) : (
                              <ArrowDown className="size-3 text-primary" />
                            )
                          ) : (
                            <ArrowUpDown className="size-3 opacity-45" />
                          )}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {paginatedData.map((row) => (
                <tr
                  key={row.id}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={() => onRowClick?.(row)}
                  onKeyDown={(e) => {
                    if (onRowClick && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      onRowClick(row);
                    }
                  }}
                  className={cn(
                    "even:bg-muted/25 hover:bg-muted/50 transition-colors",
                    onRowClick &&
                      "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50",
                    selectedIds.has(row.id) && "bg-primary/[0.06]",
                  )}
                >
                  {selectable && (
                    <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select row ${row.id}`}
                        checked={selectedIds.has(row.id)}
                        onChange={() => toggleRow(row.id)}
                        className="size-3.5 rounded accent-primary cursor-pointer"
                      />
                    </td>
                  )}
                  {rowActions && (
                    <td className="px-3 py-2.5">{rowActions(row)}</td>
                  )}
                  {visibleColumns.map((col) => {
                    const alignClass =
                      col.align === "center"
                        ? "text-center"
                        : col.align === "right"
                          ? "text-right"
                          : "text-left";
                    return (
                      <td
                        key={col.key}
                        className={cn("px-3.5 py-2.5", alignClass, col.className)}
                      >
                        {col.render(row)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DataTablePagination
        page={safePage}
        pageSize={pageSize}
        totalItems={sortedData.length}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </div>
  );
}
