import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  FileSignature,
  Fuel,
  Package,
  Plus,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";
import { BarComparisonChart } from "@/components/shared/chart-card/BarComparisonChart";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import { KpiGrid } from "@/components/shared/stat-card/KpiGrid";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { getEffectiveFuelCeiling } from "../utils/fuelCeilingCalc";

type DomainScope = "ALL" | "PROCUREMENT" | "CONTRACTS" | "ASSETS" | "FLEET";

interface ProcurementDashboardPageProps {
  onNavigate: (to: string) => void;
}

export function ProcurementDashboardPage({ onNavigate }: ProcurementDashboardPageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useProcDb();
  const [scope, setScope] = useState<DomainScope>("ALL");

  const stats = useMemo(() => {
    const totalEstCr = db.packages.reduce((s, p) => s + p.estimatedCostExclVat, 0) / 10_000_000;
    const awardedOrExec = db.packages.filter((p) =>
      ["AWARD_APPROVED", "NOA_ISSUED", "CONTRACT_SIGNED", "IN_EXECUTION", "COMPLETED", "CLOSED"].includes(p.stage),
    );
    const execRate = db.packages.length ? Math.round((awardedOrExec.length / db.packages.length) * 100) : 0;
    const delayedContracts = db.contracts.filter((c) => c.status === "DELAYED").length;
    const pendingBills = db.bills.filter((b) => b.status === "SUBMITTED" || b.status === "MATCHED").length;
    const pendingBillValCr =
      db.bills
        .filter((b) => b.status === "SUBMITTED" || b.status === "MATCHED")
        .reduce((s, b) => s + b.breakdown.netPayableBdt, 0) / 10_000_000;
    const lowStock = db.stockItems.filter((s) => s.qtyOnHand <= s.reorderLevel).length;
    const totalNbvCr = db.assets.reduce((s, a) => s + a.netBookValueBdt, 0) / 10_000_000;
    const fuelOver = db.vehicles.filter((v) => {
      const { ceiling } = getEffectiveFuelCeiling(v.vehicleClass, v.fuelType, db.settings.austerityCutEnabled);
      return v.monthlyFuelUsed > ceiling;
    }).length;
    return {
      totalEstCr: totalEstCr.toFixed(1),
      execRate,
      awardedCount: awardedOrExec.length,
      delayedContracts,
      pendingBills,
      pendingBillValCr: pendingBillValCr.toFixed(2),
      lowStock,
      totalNbvCr: totalNbvCr.toFixed(2),
      fuelOver,
    };
  }, [db]);

  const methodData = useMemo(() => {
    const map = new Map<string, number>();
    db.packages.forEach((p) => {
      map.set(p.method, (map.get(p.method) || 0) + Math.round(p.estimatedCostExclVat / 1_000_000));
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [db.packages]);

  const stageData = useMemo(() => {
    const buckets = [
      { name: "Planned / Req", stages: ["APP_PLANNED", "REQUISITION_APPROVED", "DOCUMENT_READY"], color: "#64748b" },
      { name: "Published / Eval", stages: ["PUBLISHED_EGP", "OPENED_TOC", "UNDER_EVALUATION"], color: "#2563eb" },
      { name: "Award / Exec", stages: ["AWARD_APPROVED", "NOA_ISSUED", "CONTRACT_SIGNED", "IN_EXECUTION"], color: "#0b6e4f" },
      { name: "Paused / Alert", stages: ["COMPLAINT_PAUSED", "CANCELLED_RETENDER"], color: "#e11d48" },
    ];
    return buckets
      .map((b) => ({
        name: b.name,
        value: db.packages.filter((p) => b.stages.includes(p.stage)).length,
        color: b.color,
      }))
      .filter((d) => d.value > 0);
  }, [db.packages]);

  const savingsData = useMemo(() => {
    return db.packages
      .filter((p) => p.awardValueBdt)
      .map((p) => ({
        name: p.packageCode.replace("2026-", ""),
        value: Math.round((p.estimatedCostExclVat - (p.awardValueBdt || 0)) / 100_000),
      }));
  }, [db.packages]);

  const fuelData = useMemo(() => {
    return db.vehicles.map((v) => ({
      name: v.regNo.split("-").slice(-1)[0],
      value: v.monthlyFuelUsed,
    }));
  }, [db.vehicles]);

  const exceptions = useMemo(() => {
    const list: Array<{ id: string; tag: string; ref: string; title: string; severity: "HIGH" | "WARN"; to: string }> = [];
    db.packages
      .filter((p) => p.splittingAlertFlag)
      .forEach((p) =>
        list.push({ id: p.id, tag: "SPLITTING ALERT", ref: p.packageCode, title: p.title, severity: "WARN", to: "/procurement/planning/app" }),
      );
    db.packages
      .filter((p) => p.stage === "COMPLAINT_PAUSED")
      .forEach((p) =>
        list.push({ id: `${p.id}-c`, tag: "COMPLAINT PAUSED", ref: p.packageCode, title: p.title, severity: "HIGH", to: "/procurement/tendering/complaints" }),
      );
    db.contracts
      .filter((c) => c.status === "DELAYED")
      .forEach((c) =>
        list.push({ id: c.id, tag: "CONTRACT DELAYED", ref: c.contractNo, title: `${c.title} (LD accrued)`, severity: "HIGH", to: "/procurement/contracts/active" }),
      );
    db.stockItems
      .filter((s) => s.qtyOnHand <= s.reorderLevel)
      .forEach((s) =>
        list.push({ id: s.id, tag: "LOW STOCK", ref: s.sku, title: `${s.name} (${s.qtyOnHand}/${s.reorderLevel} ${s.unit})`, severity: "WARN", to: "/procurement/store/alerts" }),
      );
    db.vehicles
      .filter((v) => {
        const { ceiling } = getEffectiveFuelCeiling(v.vehicleClass, v.fuelType, db.settings.austerityCutEnabled);
        return v.monthlyFuelUsed > ceiling;
      })
      .forEach((v) =>
        list.push({ id: v.id, tag: "FUEL OVER CEILING", ref: v.regNo, title: `${v.model} (${v.monthlyFuelUsed} used)`, severity: "HIGH", to: "/procurement/fleet/fuel" }),
      );
    return list.slice(0, 8);
  }, [db]);

  return (
    <div className="space-y-5">
      {/* Control Strip */}
      <div className="rounded-2xl bg-card border border-border/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-extrabold tracking-tight text-foreground">
              {isBn ? "ক্রয় ও সম্পদ সারসংক্ষেপ ড্যাশবোর্ড" : "Procurement & Asset Command Dashboard"}
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold inline-flex items-center gap-1">
              <ShieldCheck className="size-3" /> {db.settings.activePprRegime.replace("_", " ")} Active
            </span>
            <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-bold">
              FY {db.settings.fiscalYear}
            </span>
            {db.settings.austerityCutEnabled && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-warning text-[10px] font-bold">
                20% Fuel Austerity ON
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(["ALL", "PROCUREMENT", "CONTRACTS", "ASSETS", "FLEET"] as DomainScope[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`h-7 px-2.5 rounded-lg text-[10.5px] font-bold border transition-colors cursor-pointer ${
                  scope === s
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover:bg-muted"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("/procurement/planning/app")}
          className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="size-4" />
          <span>{isBn ? "নতুন এপিপি প্যাকেজ" : "New APP Package"}</span>
        </button>
      </div>

      {/* 6 KPIs */}
      <KpiGrid>
        <KpiStatCard
          label={isBn ? "এপিপি বাস্তবায়ন হার" : "APP Execution Rate"}
          value={`${stats.execRate}%`}
          subtitle={`${stats.awardedCount}/${db.packages.length} pkgs • ৳${stats.totalEstCr} Cr`}
          colorToken="primary"
          icon={FileSignature}
          sparklineData={[20, 32, 41, 48, 55, stats.execRate]}
          onClick={() => onNavigate("/procurement/planning/app")}
        />
        <KpiStatCard
          label={isBn ? "গড় ক্রয় চক্র" : "Procurement Cycle"}
          value="52d"
          subtitle="OTM median • RFQ 8d"
          colorToken="info"
          icon={TrendingDown}
          sparklineData={[64, 60, 58, 55, 53, 52]}
          onClick={() => onNavigate("/procurement/tendering/packages")}
        />
        <KpiStatCard
          label={isBn ? "চলমান চুক্তি" : "Active Contracts"}
          value={db.contracts.length}
          subtitle={`${stats.delayedContracts} delayed (LD accrued)`}
          colorToken="violet"
          icon={FileSignature}
          sparklineData={[3, 4, 4, 5, 6, db.contracts.length]}
          onClick={() => onNavigate("/procurement/contracts/active")}
        />
        <KpiStatCard
          label={isBn ? "অপেক্ষমান বিল (VDS/AIT)" : "Pending Vendor Bills"}
          value={stats.pendingBills}
          subtitle={`৳${stats.pendingBillValCr} Cr net payable`}
          colorToken="warning"
          icon={Banknote}
          sparklineData={[4, 3, 5, 4, 3, stats.pendingBills]}
          onClick={() => onNavigate("/procurement/contracts/bills")}
        />
        <KpiStatCard
          label={isBn ? "ভাণ্ডার ও স্থায়ী সম্পদ" : "Store & Asset Book Value"}
          value={`৳${stats.totalNbvCr} Cr`}
          subtitle={`${stats.lowStock} low-stock alerts • ${db.assets.length} assets`}
          colorToken="success"
          icon={Package}
          sparklineData={[1.8, 1.9, 2.0, 2.1, 2.1, Number(stats.totalNbvCr)]}
          onClick={() => onNavigate("/procurement/assets/register")}
        />
        <KpiStatCard
          label={isBn ? "ফ্লিট জ্বালানি সীমা" : "Fleet Fuel Compliance"}
          value={stats.fuelOver}
          subtitle="Vehicles over MoPA cap"
          colorToken="rose"
          icon={Fuel}
          sparklineData={[2, 2, 1, 2, 1, stats.fuelOver]}
          onClick={() => onNavigate("/procurement/fleet/fuel")}
        />
      </KpiGrid>

      {/* 4 Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ChartCard title={isBn ? "পদ্ধতিভিত্তিক ব্যয় (লক্ষ/মিলিয়ন টাকা)" : "Planned Spend by Method (BDT M)"} subtitle="OTM, LTM, RFQ, QCBS, Framework & Reverse Auction">
          <BarComparisonChart data={methodData} seriesLabel="BDT M" />
        </ChartCard>
        <ChartCard title={isBn ? "প্যাকেজ পর্যায়ের বিভাজন" : "APP Package Stage Breakdown"} subtitle="Across all FY 2026-27 packages">
          <DonutBreakdownChart data={stageData} centerLabel="Packages" />
        </ChartCard>
        <ChartCard title={isBn ? "প্রাক্কলন বনাম সাশ্রয় (লক্ষ টাকা)" : "Award Savings vs Estimate (BDT Lakh)"} subtitle="Positive values indicate savings below Official Estimate">
          <BarComparisonChart data={savingsData.length ? savingsData : [{ name: "N/A", value: 0 }]} seriesLabel="Savings (Lakh)" />
        </ChartCard>
        <ChartCard title={isBn ? "যানবাহনের মাসিক জ্বালানি ব্যবহার" : "Fleet Monthly Fuel Usage (L / m³)"} subtitle="Subject to MoPA ceiling & 20% austerity cut">
          <BarComparisonChart data={fuelData} seriesLabel="Used" />
        </ChartCard>
      </div>

      {/* Live Exception Watch */}
      <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
            <AlertTriangle className="size-3.5 text-amber-600" />
            <span>{isBn ? "জরুরি ব্যতিক্রম ও সতর্কতা" : "Compliance & Exception Watch"}</span>
          </h2>
          <span className="text-[11px] font-semibold text-muted-foreground">{exceptions.length} alert(s)</span>
        </div>
        <div className="divide-y divide-border/60">
          {exceptions.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => onNavigate(e.to)}
              className="w-full text-left px-4 py-2.5 hover:bg-muted/40 flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold shrink-0 ${
                    e.severity === "HIGH" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-amber-800 dark:text-warning"
                  }`}
                >
                  {e.tag}
                </span>
                <span className="font-mono font-bold text-primary shrink-0">{e.ref}</span>
                <span className="font-semibold text-foreground truncate">{e.title}</span>
              </div>
              <span className="text-[10.5px] font-bold text-primary shrink-0">Inspect →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
