import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { TrafficLightBadge } from "@/components/shared/feedback/TrafficLightBadge";
import { DataFreshnessPill } from "@/components/shared/feedback/DataFreshnessPill";
import { CLASSIFICATION_META } from "../constants/misConstants";
import { formatKpiValue } from "../utils/statEngine";
import type { KpiDefinition, KpiSnapshot } from "../types/kpi.types";

interface KpiDefinitionModalProps {
  kpi: KpiDefinition | null;
  snapshot?: KpiSnapshot | null;
  bdtMode?: "LAKH_CRORE" | "NUMERIC";
  language?: "en" | "bn";
  onClose: () => void;
}

export function KpiDefinitionModal({
  kpi,
  snapshot,
  bdtMode = "LAKH_CRORE",
  language = "en",
  onClose,
}: KpiDefinitionModalProps) {
  return (
    <ViewModal
      open={Boolean(kpi)}
      onOpenChange={(o) => !o && onClose()}
      title={kpi ? `${kpi.kpiCode} — ${language === "bn" ? kpi.nameBn : kpi.nameEn}` : "KPI Definition"}
      subtitle={kpi ? `Version v${kpi.version} • Effective ${kpi.effectiveFrom} • ${kpi.ownerUnit}` : undefined}
      size="lg"
    >
      {kpi && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${CLASSIFICATION_META[kpi.classification].className}`}>
              {CLASSIFICATION_META[kpi.classification].labelEn}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">
              Source: {kpi.sourceModule}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">
              Refresh: {kpi.refreshFrequency}
            </span>
            {kpi.sdgTargetCode && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 text-[10px] font-bold">
                {kpi.sdgTargetCode}
              </span>
            )}
            {snapshot && <TrafficLightBadge status={snapshot.status} language={language} />}
            {snapshot && <DataFreshnessPill state={snapshot.freshness} language={language} />}
          </div>

          <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Official Definition</div>
            <p className="text-foreground leading-relaxed">{kpi.definition}</p>
          </div>

          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-primary">Formula Expression</div>
            <code className="font-mono font-bold text-foreground block">{kpi.formulaExpression}</code>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-lg border border-border p-2.5">
              <span className="text-[10px] text-muted-foreground block">Target</span>
              <strong className="text-emerald-700 tabular-nums">{formatKpiValue(kpi.targetValue, kpi.unit, bdtMode)}</strong>
            </div>
            <div className="rounded-lg border border-border p-2.5">
              <span className="text-[10px] text-muted-foreground block">Amber Threshold</span>
              <strong className="text-amber-700 tabular-nums">{formatKpiValue(kpi.amberThreshold, kpi.unit, bdtMode)}</strong>
            </div>
            <div className="rounded-lg border border-border p-2.5">
              <span className="text-[10px] text-muted-foreground block">Red Threshold</span>
              <strong className="text-destructive tabular-nums">{formatKpiValue(kpi.redThreshold, kpi.unit, bdtMode)}</strong>
            </div>
            <div className="rounded-lg border border-border p-2.5">
              <span className="text-[10px] text-muted-foreground block">Polarity</span>
              <strong>{kpi.polarity === "HIGHER_BETTER" ? "Higher Better ↑" : "Lower Better ↓"}</strong>
            </div>
          </div>

          {snapshot && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl border border-border bg-card p-3">
              <div>
                <span className="text-[10px] text-muted-foreground block">Latest Value</span>
                <strong className="text-sm text-primary tabular-nums">{formatKpiValue(snapshot.value, kpi.unit, bdtMode)}</strong>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block">Denominator (n)</span>
                <strong className="tabular-nums">{snapshot.denominator.toLocaleString("en-IN")}</strong>
              </div>
              {snapshot.medianValue !== undefined && (
                <div>
                  <span className="text-[10px] text-muted-foreground block">Median / Mean</span>
                  <strong className="tabular-nums">{snapshot.medianValue} / {snapshot.meanValue ?? "—"}</strong>
                </div>
              )}
              {snapshot.oldestPendingDays !== undefined && (
                <div>
                  <span className="text-[10px] text-muted-foreground block">Oldest Pending</span>
                  <strong className="text-destructive tabular-nums">{snapshot.oldestPendingDays}d</strong>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground pt-1 border-t border-border">
            <div>Dimensions: <strong className="text-foreground">{kpi.dimensions.join(", ")}</strong></div>
            {kpi.benchmarkValue !== undefined && (
              <div>Benchmark: <strong className="text-foreground">{formatKpiValue(kpi.benchmarkValue, kpi.unit, bdtMode)}</strong> ({kpi.benchmarkSource})</div>
            )}
          </div>
        </div>
      )}
    </ViewModal>
  );
}
