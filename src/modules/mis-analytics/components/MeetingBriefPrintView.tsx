import { Printer } from "lucide-react";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import type { ExceptionExplanation, FollowUpAction, KpiDefinition, KpiSnapshot } from "../types/kpi.types";
import type { MeetingBriefPack } from "../types/report.types";
import { formatKpiValue } from "../utils/statEngine";

interface MeetingBriefPrintViewProps {
  pack: MeetingBriefPack | null;
  kpis: KpiDefinition[];
  snapshots: KpiSnapshot[];
  explanations: ExceptionExplanation[];
  actions: FollowUpAction[];
  onClose: () => void;
}

export function MeetingBriefPrintView({
  pack,
  kpis,
  snapshots,
  explanations,
  actions,
  onClose,
}: MeetingBriefPrintViewProps) {
  const redSnapshots = snapshots.filter((s) => s.status === "RED");

  return (
    <ViewModal
      open={Boolean(pack)}
      onOpenChange={(o) => !o && onClose()}
      title={pack ? `${pack.packNo} — A4 Executive Meeting Brief Pack` : "Executive Brief Pack"}
      size="xl"
      footer={
        <button
          type="button"
          onClick={() => window.print()}
          className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer print:hidden"
        >
          <Printer className="size-3.5" /> Print A4 Brief Pack
        </button>
      }
    >
      {pack && (
        <div className="rounded-xl border-2 border-slate-300 bg-white text-slate-900 p-6 space-y-5 text-xs">
          {/* Official Letterhead */}
          <div className="text-center border-b-2 border-slate-800 pb-3 space-y-0.5">
            <div className="text-sm font-extrabold">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</div>
            <div className="text-[11px] font-bold text-slate-700">Government of the People&apos;s Republic of Bangladesh</div>
            <div className="text-[11px] text-slate-600">Ministry of Public Infrastructure &amp; Estates • MIS &amp; Planning Cell</div>
            <div className="inline-block mt-2 px-3 py-0.5 border border-slate-800 font-extrabold uppercase text-[10.5px] tracking-wider">
              Executive Brief &amp; Meeting Pack ({pack.meetingType.replace(/_/g, " ")})
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div><span className="text-slate-500 block">Pack No</span><strong className="font-mono">{pack.packNo}</strong></div>
            <div><span className="text-slate-500 block">Meeting Date</span><strong className="tabular-nums">{pack.meetingDate}</strong></div>
            <div><span className="text-slate-500 block">Period</span><strong>{pack.period}</strong></div>
            <div><span className="text-slate-500 block">Chairperson</span><strong>{pack.chairperson}</strong></div>
          </div>

          {/* Red Exceptions */}
          {pack.includeRedExceptions && (
            <div className="space-y-2">
              <div className="font-extrabold uppercase text-[10.5px] tracking-wider text-red-700">
                1. Critical / Red KPI Exceptions ({redSnapshots.length})
              </div>
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">KPI</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Value / Target</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Root Cause / Action</th>
                  </tr>
                </thead>
                <tbody>
                  {redSnapshots.map((sn) => {
                    const k = kpis.find((x) => x.id === sn.kpiId);
                    const exp = explanations.find((e) => e.kpiId === sn.kpiId);
                    return (
                      <tr key={sn.id}>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-bold">{k?.kpiCode} — {k?.nameEn}</td>
                        <td className="border border-slate-300 px-2.5 py-1.5 tabular-nums">
                          <span className="font-bold text-red-700">{k ? formatKpiValue(sn.value, k.unit) : sn.value}</span> / {k ? formatKpiValue(k.targetValue, k.unit) : "—"}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5">
                          {exp ? `${exp.rootCauseCategory}: ${exp.correctiveAction}` : <span className="text-red-600 font-bold">Explanation Pending</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Prior Follow-Up Actions */}
          {pack.includePriorActionTracker && (
            <div className="space-y-2">
              <div className="font-extrabold uppercase text-[10.5px] tracking-wider text-slate-800">
                2. Prior Meeting Follow-Up Actions ({actions.length})
              </div>
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Action No</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Directive</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Unit / Due</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {actions.slice(0, 6).map((a) => (
                    <tr key={a.id}>
                      <td className="border border-slate-300 px-2.5 py-1.5 font-mono font-bold">{a.actionNo}</td>
                      <td className="border border-slate-300 px-2.5 py-1.5">{a.directiveText}</td>
                      <td className="border border-slate-300 px-2.5 py-1.5">{a.assignedUnit} ({a.dueDate})</td>
                      <td className="border border-slate-300 px-2.5 py-1.5 font-bold">{a.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-300 text-[10px] text-slate-500">
            <span>Generated by: <strong>{pack.generatedBy}</strong> on {pack.generatedAt}</span>
            <span>Pakiza Gov360 ERP • Read-Only Analytical Snapshot • Internal Official Use</span>
          </div>
        </div>
      )}
    </ViewModal>
  );
}
