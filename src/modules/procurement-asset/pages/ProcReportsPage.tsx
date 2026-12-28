import { useMemo } from "react";
import { Banknote, FileSignature, Package, Printer, ShieldCheck } from "lucide-react";
import { BarComparisonChart } from "@/components/shared/chart-card/BarComparisonChart";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import { DataTable } from "@/components/shared/data-table/DataTable";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { KpiGrid } from "@/components/shared/stat-card/KpiGrid";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";

interface ProcReportsPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcReportsPage({ currentPath, onNavigate }: ProcReportsPageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "procurement";

  const methodData = useMemo(() => {
    const map = new Map<string, number>();
    db.packages.forEach((p) => map.set(p.method, (map.get(p.method) || 0) + 1));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [db.packages]);

  const vdsTotal = useMemo(() => db.bills.reduce((s, b) => s + b.breakdown.vdsAmountBdt, 0), [db.bills]);
  const aitTotal = useMemo(() => db.bills.reduce((s, b) => s + b.breakdown.aitAmountBdt, 0), [db.bills]);
  const assetNbv = useMemo(() => db.assets.reduce((s, a) => s + a.netBookValueBdt, 0), [db.assets]);

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "প্রতিবেদনসমূহ" : "Reports" },
          { label: sub.toUpperCase() },
        ]}
        primaryAction={{ label: "Print Report", icon: Printer, onClick: () => window.print() }}
      />

      <KpiGrid>
        <KpiStatCard label="APP Packages" value={db.packages.length} subtitle={`FY ${db.settings.fiscalYear}`} colorToken="primary" icon={FileSignature} sparklineData={[4, 5, 7, 8, 9, db.packages.length]} />
        <KpiStatCard label="VDS Withheld" value={`৳${vdsTotal.toLocaleString()}`} subtitle="NBR SRO 182/2025" colorToken="info" icon={Banknote} sparklineData={[100, 200, 400, 800, 1200, Math.round(vdsTotal / 1000)]} />
        <KpiStatCard label="AIT Deducted" value={`৳${aitTotal.toLocaleString()}`} subtitle="Source Tax" colorToken="violet" icon={ShieldCheck} sparklineData={[50, 120, 240, 480, 720, Math.round(aitTotal / 1000)]} />
        <KpiStatCard label="Asset Book Value" value={`৳${(assetNbv / 10_000_000).toFixed(2)} Cr`} subtitle={`${db.assets.length} assets`} colorToken="success" icon={Package} sparklineData={[1.5, 1.7, 1.8, 1.9, 2.0, Number((assetNbv / 10_000_000).toFixed(2))]} />
      </KpiGrid>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ChartCard title="Packages by Procurement Method" subtitle="Live APP distribution">
          <BarComparisonChart data={methodData} seriesLabel="Packages" />
        </ChartCard>
        <ChartCard title="Vendor Compliance Split" subtitle="Active vs BPPA Debarred vs Start-up">
          <DonutBreakdownChart
            data={[
              { name: "Active", value: db.vendors.filter((v) => v.debarmentStatus === "ACTIVE" && !v.isRegisteredStartup).length, color: "#0b6e4f" },
              { name: "Start-up (VDS 0%)", value: db.vendors.filter((v) => v.isRegisteredStartup).length, color: "#2563eb" },
              { name: "Debarred", value: db.vendors.filter((v) => v.debarmentStatus === "DEBARRED").length, color: "#e11d48" },
            ].filter((d) => d.value > 0)}
            centerLabel="Vendors"
          />
        </ChartCard>
      </div>

      {sub === "contracts" ? (
        <DataTable
          columns={[
            { key: "bill", label: "Bill No", accessor: (b) => b.billNo, render: (b) => <span className="font-mono font-bold text-primary text-xs">{b.billNo}</span> },
            { key: "gross", label: "Gross", accessor: (b) => b.breakdown.grossAmountBdt, render: (b) => <span className="tabular-nums text-xs">৳{b.breakdown.grossAmountBdt.toLocaleString()}</span> },
            { key: "vds", label: "VDS", accessor: (b) => b.breakdown.vdsAmountBdt, render: (b) => <span className="tabular-nums text-xs">৳{b.breakdown.vdsAmountBdt.toLocaleString()}</span> },
            { key: "ait", label: "AIT", accessor: (b) => b.breakdown.aitAmountBdt, render: (b) => <span className="tabular-nums text-xs">৳{b.breakdown.aitAmountBdt.toLocaleString()}</span> },
            { key: "net", label: "Net Payable", accessor: (b) => b.breakdown.netPayableBdt, render: (b) => <span className="tabular-nums font-bold text-xs text-success">৳{b.breakdown.netPayableBdt.toLocaleString()}</span> },
          ]}
          data={db.bills}
          exportFilename="proc-vds-ait-report"
        />
      ) : sub === "assets" ? (
        <DataTable
          columns={[
            { key: "code", label: "Asset Code", accessor: (a) => a.assetCode, render: (a) => <span className="font-mono font-bold text-primary text-xs">{a.assetCode}</span> },
            { key: "name", label: "Name", accessor: (a) => a.name, render: (a) => <span className="font-bold text-xs">{a.name}</span> },
            { key: "class", label: "Class", accessor: (a) => a.assetClass, render: (a) => <span className="text-xs">{a.assetClass}</span> },
            { key: "nbv", label: "NBV", accessor: (a) => a.netBookValueBdt, render: (a) => <span className="tabular-nums font-bold text-xs">৳{a.netBookValueBdt.toLocaleString()}</span> },
            { key: "status", label: "Status", accessor: (a) => a.status, render: (a) => <span className="text-xs font-semibold">{a.status}</span> },
          ]}
          data={db.assets}
          exportFilename="proc-asset-report"
        />
      ) : (
        <DataTable
          columns={[
            { key: "code", label: "Package", accessor: (p) => p.packageCode, render: (p) => <span className="font-mono font-bold text-primary text-xs">{p.packageCode}</span> },
            { key: "title", label: "Title", accessor: (p) => p.title, render: (p) => <span className="font-bold text-xs">{p.title}</span> },
            { key: "method", label: "Method", accessor: (p) => p.method, render: (p) => <span className="text-xs font-semibold">{p.method}</span> },
            { key: "est", label: "Est. Value", accessor: (p) => p.estimatedCostExclVat, render: (p) => <span className="tabular-nums text-xs">৳{p.estimatedCostExclVat.toLocaleString()}</span> },
            { key: "stage", label: "Stage", accessor: (p) => p.stage, render: (p) => <span className="text-xs font-semibold text-primary">{p.stage.replace(/_/g, " ")}</span> },
          ]}
          data={db.packages}
          exportFilename="proc-app-report"
        />
      )}
    </div>
  );
}
