import { ExternalLink } from "lucide-react";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { MIS_SOURCE_MODULES } from "../constants/misConstants";
import type { DrilldownRecord } from "../types/analytics.types";
import type { KpiDefinition } from "../types/kpi.types";

interface DrilldownRecordDrawerProps {
  open: boolean;
  kpi: KpiDefinition | null;
  records: DrilldownRecord[];
  onClose: () => void;
  onNavigate: (to: string) => void;
}

export function DrilldownRecordDrawer({
  open,
  kpi,
  records,
  onClose,
  onNavigate,
}: DrilldownRecordDrawerProps) {
  const sourceMeta = kpi
    ? MIS_SOURCE_MODULES.find((m) => m.code === kpi.sourceModule)
    : null;

  return (
    <ViewModal
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={kpi ? `Drill-Down Records — ${kpi.kpiCode}` : "Underlying Records"}
      subtitle={kpi ? `${kpi.nameEn} • Read-only snapshot from ${sourceMeta?.labelEn || kpi.sourceModule}` : undefined}
      size="lg"
      footer={
        sourceMeta ? (
          <div className="flex items-center justify-between w-full">
            <span className="text-[11px] text-muted-foreground">
              Showing {records.length} linked operational record(s) (read-only overlay).
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate(sourceMeta.route);
              }}
              className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="size-3.5" /> Open in {sourceMeta.labelEn}
            </button>
          </div>
        ) : null
      }
    >
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-xs border-collapse">
          <thead className="bg-muted/40">
            <tr>
              <th className="px-3 py-2 text-left font-bold">Ref No</th>
              <th className="px-3 py-2 text-left font-bold">Title / Record</th>
              <th className="px-3 py-2 text-left font-bold">Office</th>
              <th className="px-3 py-2 text-left font-bold">Metric</th>
              <th className="px-3 py-2 text-left font-bold">Age</th>
              <th className="px-3 py-2 text-left font-bold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {records.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                  No individual records available for this indicator.
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="hover:bg-muted/20">
                  <td className="px-3 py-2 font-mono font-bold text-primary">{r.refNo}</td>
                  <td className="px-3 py-2 font-semibold text-foreground">{r.title}</td>
                  <td className="px-3 py-2 text-muted-foreground">{r.office}</td>
                  <td className="px-3 py-2 tabular-nums font-bold">{r.metricValue}</td>
                  <td className="px-3 py-2 tabular-nums">{r.ageDays}d</td>
                  <td className="px-3 py-2">
                    <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">{r.status}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </ViewModal>
  );
}
