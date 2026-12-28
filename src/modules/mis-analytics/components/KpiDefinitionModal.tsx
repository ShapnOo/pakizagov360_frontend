import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { TrafficLightBadge } from "@/components/shared/feedback/TrafficLightBadge";
import { DataFreshnessPill } from "@/components/shared/feedback/DataFreshnessPill";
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
    <GovRecordViewModal
      open={Boolean(kpi)}
      onClose={onClose}
      title={kpi ? `${kpi.kpiCode} — Official KPI Specification` : "KPI Specification"}
      formTitle="কেপিআই নির্দেশিকা / Official KPI Definition Sheet (Form #1)"
      refNo={kpi ? `${kpi.kpiCode} (v${kpi.version})` : "—"}
      date={kpi?.effectiveFrom}
      classification={kpi?.classification || "INTERNAL"}
      wingName={`${kpi?.ownerUnit || "MIS & Planning Cell"} • Pakiza Gov360 ERP`}
      banner={
        snapshot ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2">
              <TrafficLightBadge status={snapshot.status} language={language} />
              <DataFreshnessPill state={snapshot.freshness} language={language} />
            </div>
            <div className="text-[11px] font-bold">
              Latest Value:{" "}
              <span className="text-sm font-extrabold text-emerald-800 tabular-nums">
                {formatKpiValue(snapshot.value, kpi?.unit || "COUNT", bdtMode)}
              </span>
              {" • "}n = <span className="tabular-nums">{snapshot.denominator.toLocaleString("en-IN")}</span>
            </div>
          </div>
        ) : undefined
      }
      sections={
        kpi
          ? [
              {
                title: "1. Indicator Identity & Governance",
                fields: [
                  { label: "Indicator Name (English)", value: kpi.nameEn },
                  { label: "সূচকের নাম (বাংলা)", value: kpi.nameBn },
                  { label: "Source Module", value: kpi.sourceModule },
                  { label: "Refresh Cadence", value: kpi.refreshFrequency },
                  { label: "Statistical Method", value: kpi.statMethod },
                  { label: "SDG Alignment", value: kpi.sdgTargetCode || "N/A" },
                  { label: "Formula Expression", value: kpi.formulaExpression, fullWidth: true, mono: true },
                  { label: "Disaggregation Dimensions", value: kpi.dimensions.join(", "), fullWidth: true },
                ],
              },
              {
                title: "2. Targets, Thresholds & Statistical Honesty",
                fields: [
                  { label: "Polarity", value: kpi.polarity === "HIGHER_BETTER" ? "Higher Better ↑" : "Lower Better ↓" },
                  { label: "Target Value", value: formatKpiValue(kpi.targetValue, kpi.unit, bdtMode) },
                  { label: "Amber Threshold", value: formatKpiValue(kpi.amberThreshold, kpi.unit, bdtMode) },
                  { label: "Red Threshold", value: formatKpiValue(kpi.redThreshold, kpi.unit, bdtMode) },
                  {
                    label: "Benchmark",
                    value: kpi.benchmarkValue !== undefined
                      ? `${formatKpiValue(kpi.benchmarkValue, kpi.unit, bdtMode)} (${kpi.benchmarkSource || "National"})`
                      : "Not configured",
                    fullWidth: true,
                  },
                ],
              },
              ...(snapshot
                ? [
                    {
                      title: "3. Latest Reporting Snapshot",
                      fields: [
                        { label: "Fiscal Year / Period", value: `FY ${snapshot.fiscalYear} • ${snapshot.periodLabel}` },
                        { label: "Prior Period Value", value: formatKpiValue(snapshot.priorPeriodValue ?? null, kpi.unit, bdtMode) },
                        {
                          label: "Median / Mean",
                          value: snapshot.medianValue !== undefined
                            ? `${snapshot.medianValue} / ${snapshot.meanValue ?? "—"}`
                            : "N/A",
                        },
                        {
                          label: "Oldest Pending Age",
                          value: snapshot.oldestPendingDays !== undefined ? `${snapshot.oldestPendingDays} days` : "N/A",
                        },
                      ],
                    },
                  ]
                : []),
            ]
          : []
      }
      notesTitle="Official Definition & Scope (Included / Excluded)"
      notes={kpi?.definition}
      preparedBy="MIS Analyst"
      verifiedBy="Data Steward"
      approvedBy="Secretary / Head"
    />
  );
}
