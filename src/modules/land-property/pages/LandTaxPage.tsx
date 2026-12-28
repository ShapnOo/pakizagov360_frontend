import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, Plus, Printer, Receipt } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useLandDb } from "../hooks/useLandDb";
import { payTaxRecord, recordLdTaxAssessment } from "../services/landService";
import { appendLandAuditLog, updateLandDb } from "../services/mockLandDb";
import { calculateLdTax, getCurrentBdFiscalYear } from "../utils/ldTaxCalc";
import type { MaintenanceRecord, TaxRecord, ValuationRecord } from "../types/landTypes";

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
  const [viewingTax, setViewingTax] = useState<TaxRecord | null>(null);
  const [viewingVal, setViewingVal] = useState<ValuationRecord | null>(null);
  const [viewingMnt, setViewingMnt] = useState<MaintenanceRecord | null>(null);

  // Form #15: Valuation modal
  const [valOpen, setValOpen] = useState(false);
  const [valLandId, setValLandId] = useState(db.lands[0]?.id || "");
  const [valPurpose, setValPurpose] = useState<ValuationRecord["purpose"]>("ACCOUNTING");
  const [valOrg, setValOrg] = useState("PWD Valuation Circle, Dhaka");
  const [valLandAmt, setValLandAmt] = useState("15000000");
  const [valBldAmt, setValBldAmt] = useState("0");
  const [valDate, setValDate] = useState(new Date().toISOString().slice(0, 10));
  const [valUntil, setValUntil] = useState(new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10));

  // Form #21: Maintenance & Inspection modal
  const [mntOpen, setMntOpen] = useState(false);
  const [mntAssetId, setMntAssetId] = useState(db.buildings[0]?.id || db.lands[0]?.id || "");
  const [mntDate, setMntDate] = useState(new Date().toISOString().slice(0, 10));
  const [mntInspector, setMntInspector] = useState(profile.nameEn);
  const [mntCond, setMntCond] = useState<MaintenanceRecord["condition"]>("NEEDS_REPAIR");
  const [mntDesc, setMntDesc] = useState("");
  const [mntCost, setMntCost] = useState("50000");
  const [mntNextDate, setMntNextDate] = useState(new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10));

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
    {
      key: "actions",
      label: "Actions",
      accessor: (t: TaxRecord) => t.id,
      render: (t: TaxRecord) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setViewingTax(t); }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> {t.status === "PAID" ? "Receipt" : "View"}
          </button>
          {canWrite && t.status === "DUE" && (
            <button
              type="button"
              onClick={() => {
                setPayTarget(t);
                setDakhilaNo("");
              }}
              className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="size-3" /> Pay
            </button>
          )}
        </div>
      ),
    },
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
            : canWrite && mode === "VALUATION"
              ? { label: "+ Add Valuation (Form #15)", icon: Plus, onClick: () => setValOpen(true) }
              : canWrite && mode === "MAINTENANCE"
                ? { label: "+ Log Inspection (Form #21)", icon: Plus, onClick: () => setMntOpen(true) }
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
            {
              key: "view",
              label: "View",
              render: (v) => (
                <button type="button" onClick={(e) => { e.stopPropagation(); setViewingVal(v); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Eye className="size-3" /> View
                </button>
              ),
            },
          ]}
          data={db.valuations}
          exportFilename="land-valuation"
          onRowClick={(v) => setViewingVal(v)}
        />
      ) : mode === "MAINTENANCE" ? (
        <DataTable
          columns={[
            { key: "asset", label: "Asset", accessor: (m) => m.landOrBuildingId, render: (m) => <span className="font-mono font-bold text-primary">{m.landOrBuildingId}</span> },
            { key: "cond", label: "Condition", accessor: (m) => m.condition, render: (m) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.condition === "RISKY" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-amber-800"}`}>{m.condition}</span> },
            { key: "work", label: "Description", accessor: (m) => m.workDescription, render: (m) => <span className="text-xs">{m.workDescription}</span> },
            { key: "cost", label: "Est. Cost", accessor: (m) => m.estimatedCostBdt, render: (m) => <span className="tabular-nums font-bold text-xs">৳{m.estimatedCostBdt.toLocaleString()}</span> },
            { key: "next", label: "Next Inspection", accessor: (m) => m.nextInspectionDate, render: (m) => <span className="tabular-nums text-xs">{m.nextInspectionDate}</span> },
            {
              key: "view",
              label: "View",
              render: (m) => (
                <button type="button" onClick={(e) => { e.stopPropagation(); setViewingMnt(m); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Eye className="size-3" /> View
                </button>
              ),
            },
          ]}
          data={db.maintenance}
          exportFilename="land-maintenance"
          onRowClick={(m) => setViewingMnt(m)}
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

      {/* Form #15: Valuation Modal */}
      <ViewModal
        open={valOpen}
        onOpenChange={(o) => !o && setValOpen(false)}
        title="Add Asset Valuation (Form #15)"
        subtitle="Used by Accounting, Lease, Acquisition, and Disposal (Form #16) guards"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setValOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!valOrg.trim()) {
                  toast.error("Valuer organization is required.");
                  return;
                }
                const landV = Math.max(0, Number(valLandAmt) || 0);
                const bldV = Math.max(0, Number(valBldAmt) || 0);
                const rec: ValuationRecord = {
                  id: `val-${Date.now()}`,
                  landId: valLandId,
                  purpose: valPurpose,
                  valuerOrg: valOrg.trim(),
                  landValueBdt: landV,
                  buildingValueBdt: bldV,
                  totalValueBdt: landV + bldV,
                  valuationDate: valDate,
                  validUntil: valUntil,
                };
                updateLandDb((curr) =>
                  appendLandAuditLog(
                    { ...curr, valuations: [rec, ...curr.valuations] },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "VALUATION_ADDED",
                      entityType: "VALUATION",
                      entityRef: valLandId,
                      summary: `Valued at ৳${rec.totalValueBdt.toLocaleString()} (${rec.purpose}, valid until ${rec.validUntil}).`,
                    },
                  ),
                );
                toast.success(`Valuation saved (৳${rec.totalValueBdt.toLocaleString()}).`);
                setValOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Valuation
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Land Plot"
              value={valLandId}
              onChange={(e) => setValLandId(e.target.value)}
              options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name}` }))}
            />
            <FormSelect
              label="Purpose"
              value={valPurpose}
              onChange={(e) => setValPurpose(e.target.value as ValuationRecord["purpose"])}
              options={[
                { value: "ACCOUNTING", label: "Accounting / Asset Register" },
                { value: "LEASE", label: "Lease Rent Basis" },
                { value: "DISPOSAL", label: "Disposal / Transfer" },
                { value: "ACQUISITION", label: "Acquisition Assessment" },
              ]}
            />
            <FormInput label="Valuer Organization" required value={valOrg} onChange={(e) => setValOrg(e.target.value)} />
            <FormInput label="Valuation Date" type="date" value={valDate} onChange={(e) => setValDate(e.target.value)} />
            <FormInput label="Land Value (BDT)" type="number" value={valLandAmt} onChange={(e) => setValLandAmt(e.target.value)} />
            <FormInput label="Building Value (BDT)" type="number" value={valBldAmt} onChange={(e) => setValBldAmt(e.target.value)} />
            <FormInput label="Valid Until" type="date" value={valUntil} onChange={(e) => setValUntil(e.target.value)} />
          </div>
          <div className="rounded-xl bg-primary/5 border border-primary/25 px-3 py-2 text-xs font-bold text-primary">
            Total Assessed Value: ৳{((Number(valLandAmt) || 0) + (Number(valBldAmt) || 0)).toLocaleString()}
          </div>
        </div>
      </ViewModal>

      {/* Form #21: Maintenance & Inspection Modal */}
      <ViewModal
        open={mntOpen}
        onOpenChange={(o) => !o && setMntOpen(false)}
        title="Log Maintenance & Inspection (Form #21)"
        subtitle="Track structural condition, repair estimates, and next inspection date"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMntOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!mntDesc.trim()) {
                  toast.error("Work description is required.");
                  return;
                }
                const rec: MaintenanceRecord = {
                  id: `mnt-${Date.now()}`,
                  landOrBuildingId: mntAssetId,
                  inspectionDate: mntDate,
                  inspectorName: mntInspector.trim() || profile.nameEn,
                  condition: mntCond,
                  workDescription: mntDesc.trim(),
                  estimatedCostBdt: Math.max(0, Number(mntCost) || 0),
                  nextInspectionDate: mntNextDate,
                  status: "OPEN",
                };
                updateLandDb((curr) =>
                  appendLandAuditLog(
                    { ...curr, maintenance: [rec, ...curr.maintenance] },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "MAINTENANCE_LOGGED",
                      entityType: "MAINTENANCE",
                      entityRef: rec.landOrBuildingId,
                      summary: `${rec.condition}: ${rec.workDescription} (est. ৳${rec.estimatedCostBdt.toLocaleString()}).`,
                    },
                  ),
                );
                toast.success("Maintenance inspection logged.");
                setMntOpen(false);
                setMntDesc("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Inspection
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormSelect
            label="Asset (Building or Land)"
            value={mntAssetId}
            onChange={(e) => setMntAssetId(e.target.value)}
            options={[
              ...db.buildings.map((b) => ({ value: b.id, label: `${b.buildingNo} — ${b.buildingName}` })),
              ...db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name}` })),
            ]}
          />
          <FormSelect
            label="Condition"
            value={mntCond}
            onChange={(e) => setMntCond(e.target.value as MaintenanceRecord["condition"])}
            options={[
              { value: "GOOD", label: "Good" },
              { value: "NEEDS_REPAIR", label: "Needs Repair" },
              { value: "RISKY", label: "Risky / Urgent" },
            ]}
          />
          <FormInput label="Inspection Date" type="date" value={mntDate} onChange={(e) => setMntDate(e.target.value)} />
          <FormInput label="Inspector Name" value={mntInspector} onChange={(e) => setMntInspector(e.target.value)} />
          <FormInput label="Estimated Cost (BDT)" type="number" value={mntCost} onChange={(e) => setMntCost(e.target.value)} />
          <FormInput label="Next Inspection Date" type="date" value={mntNextDate} onChange={(e) => setMntNextDate(e.target.value)} />
          <div className="sm:col-span-2">
            <FormInput label="Work Description" required value={mntDesc} onChange={(e) => setMntDesc(e.target.value)} placeholder="Describe boundary wall, roof, drainage, or structural work..." />
          </div>
        </div>
      </ViewModal>

      {/* View Valuation Details Modal */}
      <ViewModal open={Boolean(viewingVal)} onOpenChange={(o) => !o && setViewingVal(null)} title="Asset Valuation Details" size="md">
        {viewingVal && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Property</span><strong className="font-mono text-primary">{db.lands.find((l) => l.id === viewingVal.landId)?.propertyNo || viewingVal.landId}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Purpose</span><strong>{viewingVal.purpose}</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Valuer Organization</span><strong>{viewingVal.valuerOrg}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Land Value</span><strong className="tabular-nums">৳{viewingVal.landValueBdt.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Building Value</span><strong className="tabular-nums">৳{viewingVal.buildingValueBdt.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Total Value</span><strong className="tabular-nums text-primary">৳{viewingVal.totalValueBdt.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Valid Until</span><strong className="tabular-nums">{viewingVal.validUntil}</strong></div>
          </div>
        )}
      </ViewModal>

      {/* View Maintenance Inspection Modal */}
      <ViewModal open={Boolean(viewingMnt)} onOpenChange={(o) => !o && setViewingMnt(null)} title="Maintenance & Inspection Details" size="md">
        {viewingMnt && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Asset</span><strong className="font-mono text-primary">{viewingMnt.landOrBuildingId}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Condition</span><strong>{viewingMnt.condition}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Inspector</span><strong>{viewingMnt.inspectorName}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Inspection Date</span><strong className="tabular-nums">{viewingMnt.inspectionDate}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Est. Cost</span><strong className="tabular-nums">৳{viewingMnt.estimatedCostBdt.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Next Inspection</span><strong className="tabular-nums">{viewingMnt.nextInspectionDate}</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Description</span><p className="text-foreground">{viewingMnt.workDescription}</p></div>
          </div>
        )}
      </ViewModal>

      {/* View Tax Assessment / Printable e-Dakhila Receipt Modal */}
      <ViewModal open={Boolean(viewingTax)} onOpenChange={(o) => !o && setViewingTax(null)} title={viewingTax ? `Tax Assessment / e-Dakhila — FY ${viewingTax.fiscalYear}` : "Tax Receipt"} size="md">
        {viewingTax && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-300 bg-white text-slate-900 p-5 space-y-3 text-xs">
              <div className="text-center border-b border-slate-300 pb-2">
                <div className="text-[10.5px] font-semibold uppercase text-slate-600">Government of the People&apos;s Republic of Bangladesh</div>
                <div className="text-sm font-extrabold">{viewingTax.status === "PAID" ? "Land Development Tax e-Dakhila Receipt" : "LD Tax Assessment Summary"}</div>
                <div className="font-mono text-[11px]">{viewingTax.dakhilaNo || `ASSESS-${viewingTax.fiscalYear}`}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><strong>Plot:</strong> {db.lands.find((l) => l.id === viewingTax.landId)?.propertyNo || viewingTax.landId}</div>
                <div><strong>Fiscal Year:</strong> {viewingTax.fiscalYear}</div>
                <div><strong>Tax Type:</strong> {viewingTax.taxType.replace(/_/g, " ")}</div>
                <div><strong>Status:</strong> {viewingTax.status}</div>
                <div><strong>Base Demand:</strong> ৳{viewingTax.baseDemandBdt.toLocaleString()}</div>
                <div><strong>Penalty (6.25%):</strong> ৳{viewingTax.penaltyBdt.toLocaleString()}</div>
                <div className="col-span-2 pt-2 border-t border-slate-200 font-extrabold text-emerald-700 text-sm">
                  Total Demand / Paid: ৳{viewingTax.totalDemandBdt.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 print:hidden">
              <button type="button" onClick={() => window.print()} className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                <Printer className="size-3.5" /> Print Receipt
              </button>
              <button type="button" onClick={() => setViewingTax(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        )}
      </ViewModal>
    </div>
  );
}
