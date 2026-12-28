import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Receipt } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useLandDb } from "../hooks/useLandDb";
import { payTaxRecord, recordLdTaxAssessment } from "../services/landService";
import { calculateLdTax, getCurrentBdFiscalYear } from "../utils/ldTaxCalc";
import type { TaxRecord } from "../types/landTypes";

export type LandTaxMode =
  | "LD_TAX"
  | "HOLDING_TAX"
  | "DUES_NOTICES"
  | "VALUATION"
  | "MAINTENANCE";

const META: Record<LandTaxMode, { en: string; bn: string }> = {
  LD_TAX: { en: "LD Tax / Khajna (Act 2023)", bn: "ভূমি উন্নয়ন কর / খাজনা" },
  HOLDING_TAX: { en: "Holding Tax (Urban Buildings)", bn: "হোল্ডিং ট্যাক্স" },
  DUES_NOTICES: { en: "Tax Dues & Notices", bn: "বকেয়া কর ও নোটিশ" },
  VALUATION: { en: "Valuation Register", bn: "মূল্যায়ন রেজিস্টার" },
  MAINTENANCE: { en: "Maintenance & Inspection", bn: "রক্ষণাবেক্ষণ ও পরিদর্শন" },
};

interface LandTaxPageProps {
  mode: LandTaxMode;
  onNavigate: (to: string) => void;
}

export function LandTaxPage({ mode, onNavigate }: LandTaxPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  // Form #14: Assess LD Tax
  const [assessOpen, setAssessOpen] = useState(false);
  const [landId, setLandId] = useState(db.lands[0]?.id || "");
  const [fiscalYear, setFiscalYear] = useState(getCurrentBdFiscalYear());
  const [rate, setRate] = useState("120");
  const [years, setYears] = useState("1");
  const [isExempt, setIsExempt] = useState(false);
  const [exemptRef, setExemptRef] = useState("");

  // Record Payment modal
  const [payTarget, setPayTarget] = useState<TaxRecord | null>(null);
  const [dakhilaNo, setDakhilaNo] = useState("");

  const selectedLand = db.lands.find((l) => l.id === landId);
  const liveCalc = useMemo(
    () =>
      calculateLdTax({
        areaDecimal: selectedLand?.totalAreaDecimal || 0,
        ratePerDecimal: Number(rate) || 0,
        arrearsYears: Number(years) || 1,
        isExempt,
      }),
    [selectedLand, rate, years, isExempt],
  );

  const taxRows = useMemo(() => {
    if (mode === "LD_TAX") return db.taxes.filter((t) => t.taxType === "LD_TAX");
    if (mode === "HOLDING_TAX") return db.taxes.filter((t) => t.taxType === "HOLDING_TAX");
    if (mode === "DUES_NOTICES") return db.taxes.filter((t) => t.status === "DUE");
    return db.taxes;
  }, [db.taxes, mode]);

  const taxCols: DataTableColumn<TaxRecord>[] = [
    {
      key: "land",
      label: "Plot & Fiscal Year",
      accessor: (t) => `${t.landId} ${t.fiscalYear}`,
      render: (t) => (
        <div>
          <div className="font-bold text-xs text-primary font-mono">{db.lands.find((l) => l.id === t.landId)?.propertyNo || t.landId}</div>
          <div className="text-[10.5px] text-muted-foreground">FY {t.fiscalYear} • {t.taxType.replace(/_/g, " ")}</div>
        </div>
      ),
    },
    { key: "base", label: "Base Demand", accessor: (t) => t.baseDemandBdt, render: (t) => <span className="tabular-nums text-xs">৳{t.baseDemandBdt.toLocaleString()}</span> },
    {
      key: "penalty",
      label: "Penalty (6.25%)",
      accessor: (t) => t.penaltyBdt,
      render: (t) => (
        <span className={`tabular-nums text-xs font-semibold ${t.penaltyBdt > 0 ? "text-destructive" : "text-muted-foreground"}`}>
          ৳{t.penaltyBdt.toLocaleString()}
        </span>
      ),
    },
    { key: "total", label: "Total Payable", accessor: (t) => t.totalDemandBdt, render: (t) => <span className="font-bold tabular-nums text-xs">৳{t.totalDemandBdt.toLocaleString()}</span> },
    {
      key: "status",
      label: "Status / e-Dakhila",
      accessor: (t) => t.status,
      render: (t) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.status === "PAID" ? "bg-success/15 text-success" : t.status === "EXEMPT" ? "bg-info/12 text-info" : "bg-rose/15 text-rose"}`}>
          {t.status === "PAID" && t.dakhilaNo ? `PAID (${t.dakhilaNo})` : t.status}
        </span>
      ),
    },
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "Action",
            accessor: (t: TaxRecord) => t.id,
            render: (t: TaxRecord) =>
              t.status === "DUE" ? (
                <button
                  type="button"
                  onClick={() => {
                    setPayTarget(t);
                    setDakhilaNo("");
                  }}
                  className="h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="size-3" /> Record e-Dakhila
                </button>
              ) : (
                <span className="text-[10.5px] text-muted-foreground">—</span>
              ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "কর ও মূল্যায়ন" : "Tax & Valuation" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite && (mode === "LD_TAX" || mode === "DUES_NOTICES")
            ? { label: "+ Assess LD Tax", icon: Receipt, onClick: () => setAssessOpen(true) }
            : undefined
        }
      />

      {mode === "VALUATION" ? (
        <DataTable
          columns={[
            { key: "land", label: "Property", accessor: (v) => v.landId, render: (v) => <span className="font-mono font-bold text-primary">{db.lands.find((l) => l.id === v.landId)?.propertyNo || v.landId}</span> },
            { key: "purpose", label: "Purpose", accessor: (v) => v.purpose, render: (v) => <span className="text-xs font-semibold">{v.purpose}</span> },
            { key: "org", label: "Valuer Org", accessor: (v) => v.valuerOrg, render: (v) => <span className="text-xs">{v.valuerOrg}</span> },
            { key: "total", label: "Total Value", accessor: (v) => v.totalValueBdt, render: (v) => <span className="font-bold tabular-nums text-xs">৳{v.totalValueBdt.toLocaleString()}</span> },
            { key: "valid", label: "Valid Until", accessor: (v) => v.validUntil, render: (v) => <span className="tabular-nums text-xs">{v.validUntil}</span> },
          ]}
          data={db.valuations}
          exportFilename="land-valuation"
        />
      ) : mode === "MAINTENANCE" ? (
        <DataTable
          columns={[
            { key: "asset", label: "Asset", accessor: (m) => m.landOrBuildingId, render: (m) => <span className="font-mono font-bold text-primary">{m.landOrBuildingId}</span> },
            { key: "cond", label: "Condition", accessor: (m) => m.condition, render: (m) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.condition === "RISKY" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-amber-800"}`}>{m.condition}</span> },
            { key: "work", label: "Description", accessor: (m) => m.workDescription, render: (m) => <span className="text-xs">{m.workDescription}</span> },
            { key: "cost", label: "Est. Cost", accessor: (m) => m.estimatedCostBdt, render: (m) => <span className="tabular-nums font-bold text-xs">৳{m.estimatedCostBdt.toLocaleString()}</span> },
            { key: "next", label: "Next Inspection", accessor: (m) => m.nextInspectionDate, render: (m) => <span className="tabular-nums text-xs">{m.nextInspectionDate}</span> },
          ]}
          data={db.maintenance}
          exportFilename="land-maintenance"
        />
      ) : (
        <DataTable columns={taxCols} data={taxRows} exportFilename={`land-tax-${mode.toLowerCase()}`} />
      )}

      {/* Form #14: Assess LD Tax */}
      <ViewModal
        open={assessOpen}
        onOpenChange={(o) => !o && setAssessOpen(false)}
        title="Assess LD Tax / Khajna (Act 2023)"
        subtitle="Fiscal Year: 1 July – 30 June • Arrears ≥ 3 yrs trigger 6.25%/yr penalty"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssessOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const res = recordLdTaxAssessment({
                  landId,
                  fiscalYear,
                  ratePerDecimal: Number(rate) || 0,
                  arrearsYears: Number(years) || 1,
                  isExempt,
                  exemptionOrderRef: exemptRef || undefined,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`LD Tax assessed for FY ${fiscalYear}.`);
                setAssessOpen(false);
              }}
              className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Assessment
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect label="Land Plot" value={landId} onChange={(e) => setLandId(e.target.value)} options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name} (${l.totalAreaDecimal} dec)` }))} />
            <FormInput label="Fiscal Year" value={fiscalYear} onChange={(e) => setFiscalYear(e.target.value)} />
            <FormInput label="Rate per Decimal (BDT)" type="number" disabled={isExempt} value={rate} onChange={(e) => setRate(e.target.value)} />
            <FormInput label="Arrears Years" type="number" disabled={isExempt} value={years} onChange={(e) => setYears(e.target.value)} />
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={isExempt} onChange={(e) => setIsExempt(e.target.checked)} className="size-4 accent-primary" />
              <span>Government Tax Exempt</span>
            </label>
            {isExempt && (
              <FormInput label="Exemption Order Ref" value={exemptRef} onChange={(e) => setExemptRef(e.target.value)} placeholder="e.g. MOF-EXEMPT-2024-11" />
            )}
          </div>
          {liveCalc.certificateCaseWarning && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive font-bold flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              Public Demands Recovery Act, 1913 warning: 3+ years unpaid triggers 6.25%/yr penalty!
            </div>
          )}
          <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 grid grid-cols-3 gap-3 text-xs">
            <div><span className="text-muted-foreground block text-[10px]">Base Demand</span><strong>৳{liveCalc.baseDemandBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">Penalty ({liveCalc.penaltyRatePct}%)</span><strong>৳{liveCalc.penaltyBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">Total Demand</span><strong className="text-primary">৳{liveCalc.totalDemandBdt.toLocaleString()}</strong></div>
          </div>
        </div>
      </ViewModal>

      {/* Record e-Dakhila Payment Modal */}
      <ViewModal
        open={Boolean(payTarget)}
        onOpenChange={(o) => !o && setPayTarget(null)}
        title="Record e-Dakhila Payment"
        subtitle={payTarget ? `FY ${payTarget.fiscalYear} • ৳${payTarget.totalDemandBdt.toLocaleString()}` : undefined}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayTarget(null)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!payTarget) return;
                const res = payTaxRecord({
                  taxId: payTarget.id,
                  dakhilaNo,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Recorded e-Dakhila ${dakhilaNo}. Plot tax status updated.`);
                setPayTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Confirm Payment
            </button>
          </div>
        }
      >
        <FormInput label="e-Dakhila Receipt No" required value={dakhilaNo} onChange={(e) => setDakhilaNo(e.target.value)} placeholder="e.g. DKL-2026-2044" />
      </ViewModal>
    </div>
  );
}
