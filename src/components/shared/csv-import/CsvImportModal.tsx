import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { ViewModal } from "@/components/shared/feedback/ViewModal";

export interface CsvValidatedRow {
  rowIndex: number;
  data: Record<string, string>;
  errors: string[];
}

interface CsvImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  headers: string[];
  sampleRow: Record<string, string>;
  validateRow: (row: Record<string, string>, seenRows: Record<string, string>[]) => string[];
  onImport: (validRows: Record<string, string>[]) => void;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function CsvImportModal({
  open,
  onOpenChange,
  title,
  subtitle,
  headers,
  sampleRow,
  validateRow,
  onImport,
}: CsvImportModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [rows, setRows] = useState<CsvValidatedRow[]>([]);
  const [fileName, setFileName] = useState("");

  const validRows = rows.filter((r) => r.errors.length === 0);
  const errorRows = rows.filter((r) => r.errors.length > 0);

  const handleDownloadTemplate = () => {
    const line1 = headers.join(",");
    const line2 = headers.map((h) => `"${(sampleRow[h] || "").replace(/"/g, '""')}"`).join(",");
    const blob = new Blob([`${line1}\n${line2}\n`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "land-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = (file?: File) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        toast.error("CSV must include a header row and at least one data row.");
        setRows([]);
        return;
      }
      const csvHeaders = parseCsvLine(lines[0]);
      const seen: Record<string, string>[] = [];
      const validated: CsvValidatedRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const vals = parseCsvLine(lines[i]);
        const record: Record<string, string> = {};
        headers.forEach((h) => {
          const idx = csvHeaders.findIndex((c) => c.toLowerCase() === h.toLowerCase());
          record[h] = idx >= 0 ? vals[idx] || "" : "";
        });
        const errs = validateRow(record, seen);
        seen.push(record);
        validated.push({ rowIndex: i + 1, data: record, errors: errs });
      }
      setRows(validated);
    };
    reader.readAsText(file);
  };

  const handleClose = () => {
    setRows([]);
    setFileName("");
    onOpenChange(false);
  };

  return (
    <ViewModal
      open={open}
      onOpenChange={(o) => !o && handleClose()}
      title={title}
      subtitle={subtitle || `Expected columns: ${headers.join(", ")}`}
      size="xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="text-xs text-muted-foreground">
            {rows.length > 0 && (
              <>
                <strong className="text-success">{validRows.length} valid</strong>
                {" • "}
                <strong className="text-destructive">{errorRows.length} error(s)</strong>
              </>
            )}
          </div>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={validRows.length === 0}
              onClick={() => {
                onImport(validRows.map((r) => r.data));
                toast.success(`Imported ${validRows.length} valid row(s).`);
                handleClose();
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer disabled:opacity-45"
            >
              Import {validRows.length > 0 ? `${validRows.length} Valid Row(s)` : ""}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/20 p-4">
          <div className="space-y-0.5 text-xs">
            <div className="font-bold text-foreground">
              {fileName ? `Selected: ${fileName}` : "Upload a CSV file to validate & preview"}
            </div>
            <div className="text-muted-foreground">
              Invalid or duplicate rows are highlighted and skipped automatically.
            </div>
          </div>
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="h-8.5 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="size-3.5" />
              Template CSV
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-8.5 px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="size-3.5" />
              Choose CSV
            </button>
          </div>
        </div>

        {rows.length > 0 && (
          <div className="max-h-72 overflow-auto rounded-xl border border-border">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-muted/50 sticky top-0">
                <tr>
                  <th className="px-2.5 py-2 text-left font-bold border-b border-border w-12">Row</th>
                  <th className="px-2.5 py-2 text-left font-bold border-b border-border w-20">Status</th>
                  {headers.slice(0, 5).map((h) => (
                    <th key={h} className="px-2.5 py-2 text-left font-bold border-b border-border">
                      {h}
                    </th>
                  ))}
                  <th className="px-2.5 py-2 text-left font-bold border-b border-border">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {rows.map((r) => {
                  const ok = r.errors.length === 0;
                  return (
                    <tr key={r.rowIndex} className={ok ? "" : "bg-destructive/5"}>
                      <td className="px-2.5 py-2 font-mono text-muted-foreground">{r.rowIndex}</td>
                      <td className="px-2.5 py-2">
                        {ok ? (
                          <span className="inline-flex items-center gap-1 text-success font-bold">
                            <CheckCircle2 className="size-3.5" /> OK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-destructive font-bold">
                            <AlertCircle className="size-3.5" /> Error
                          </span>
                        )}
                      </td>
                      {headers.slice(0, 5).map((h) => (
                        <td key={h} className="px-2.5 py-2 max-w-[160px] truncate">
                          {r.data[h] || "—"}
                        </td>
                      ))}
                      <td className="px-2.5 py-2 text-[10.5px] text-destructive font-medium">
                        {ok ? <span className="text-muted-foreground">Ready to import</span> : r.errors.join("; ")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ViewModal>
  );
}
