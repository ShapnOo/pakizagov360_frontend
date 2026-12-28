import { useMemo, useState } from "react";
import { ArrowLeft, Download, Globe2 } from "lucide-react";
import { toast } from "sonner";
import { TrafficLightBadge } from "@/components/shared/feedback/TrafficLightBadge";
import { useMisDb } from "../hooks/useMisDb";
import { formatKpiValue } from "../utils/statEngine";
import type { OpenDataDataset } from "../types/governance.types";

interface MisPublicPortalPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

const TABS = [
  { to: "/public/mis/service-performance", label: "Service Performance" },
  { to: "/public/mis/accountability", label: "Accountability Tools" },
  { to: "/public/mis/budget-projects", label: "Budget & ADP" },
  { to: "/public/mis/grievance-summary", label: "Grievance Summary" },
  { to: "/public/mis/open-data", label: "Open Data (data.gov.bd)" },
  { to: "/public/mis/methodology", label: "Methodology" },
];

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function MisPublicPortalPage({ currentPath, onNavigate }: MisPublicPortalPageProps) {
  const { db } = useMisDb();
  const [search, setSearch] = useState("");
  const sub = currentPath.split("/").pop() || "service-performance";

  const publicKpis = useMemo(
    () => db.kpis.filter((k) => k.classification === "PUBLIC"),
    [db.kpis],
  );

  const publishedDatasets = useMemo(
    () =>
      db.openDataDatasets.filter(
        (d) =>
          d.published &&
          (!search.trim() ||
            d.title.toLowerCase().includes(search.toLowerCase()) ||
            d.topic.toLowerCase().includes(search.toLowerCase())),
      ),
    [db.openDataDatasets, search],
  );

  const handleDownload = (d: OpenDataDataset, fmt: "CSV" | "JSON") => {
    const rows = d.kpiIds.map((id) => {
      const k = db.kpis.find((x) => x.id === id);
      const s = db.snapshots.find((x) => x.kpiId === id);
      return {
        datasetCode: d.datasetCode,
        kpiCode: k?.kpiCode || id,
        name: k?.nameEn || id,
        value: s?.value ?? "No Data",
        target: k?.targetValue ?? "",
        denominator: s?.denominator ?? 0,
      };
    });
    if (fmt === "JSON") {
      downloadBlob(`${d.datasetCode}.json`, JSON.stringify({ metadata: d, data: rows }, null, 2), "application/json");
    } else {
      const csv = [
        "datasetCode,kpiCode,name,value,target,denominator",
        ...rows.map((r) => `${r.datasetCode},${r.kpiCode},"${r.name}",${r.value},${r.target},${r.denominator}`),
      ].join("\n");
      downloadBlob(`${d.datasetCode}.csv`, csv, "text/csv");
    }
    toast.success(`Downloaded ${d.datasetCode}.${fmt.toLowerCase()}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-foreground">
      {/* Standalone Public Header (ZERO ERP sidebar/menus!) */}
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-emerald-700 text-white font-black flex items-center justify-center">
              <Globe2 className="size-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold">Bangladesh Public MIS &amp; Open Data Portal</div>
              <div className="text-[11px] text-muted-foreground">data.gov.bd Compatible • PII-Free • Small-Cell (&lt;5) Suppressed</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("/mis/executive/overview")}
            className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="size-3.5" /> Back to Officer ERP
          </button>
        </div>
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto pb-2">
          {TABS.map((t) => (
            <button
              key={t.to}
              type="button"
              onClick={() => onNavigate(t.to)}
              className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                currentPath === t.to ? "bg-emerald-700 text-white" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {sub === "open-data" ? (
          <div className="space-y-4">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search open datasets by title or topic..."
              className="w-full max-w-md h-10 rounded-xl border border-border bg-card px-3 text-xs font-semibold"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {publishedDatasets.map((d) => (
                <div key={d.id} className="rounded-2xl bg-card border border-border p-5 space-y-3 text-xs shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono font-bold text-emerald-700">{d.datasetCode} • {d.topic}</div>
                      <div className="text-sm font-extrabold text-foreground mt-0.5">{d.title}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">{d.granularity}</span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{d.description}</p>
                  <div className="text-[10.5px] text-muted-foreground">{d.license} • Updated: {d.updateFrequency}</div>
                  <div className="flex items-center gap-2 pt-1">
                    <button type="button" onClick={() => handleDownload(d, "CSV")} className="h-8 px-3 rounded-lg bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                      <Download className="size-3.5" /> CSV
                    </button>
                    <button type="button" onClick={() => handleDownload(d, "JSON")} className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted font-bold inline-flex items-center gap-1 cursor-pointer">
                      <Download className="size-3.5" /> JSON
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : sub === "accountability" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {db.accountabilityTools.map((t) => (
              <div key={t.id} className="rounded-2xl bg-card border border-border p-5 space-y-2 text-xs shadow-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-sm">{t.nameEn}</strong>
                  <TrafficLightBadge status={t.status} compact />
                </div>
                <div className="text-2xl font-extrabold text-emerald-700 tabular-nums">{t.score} / {t.maxScore}</div>
                <ul className="list-disc pl-4 text-muted-foreground space-y-0.5">
                  {t.highlights.map((h) => <li key={h}>{h}</li>)}
                </ul>
              </div>
            ))}
          </div>
        ) : sub === "budget-projects" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {db.adpProjects.map((p) => (
              <div key={p.id} className="rounded-2xl bg-card border border-border p-5 space-y-2 text-xs shadow-xs">
                <div className="font-mono font-bold text-emerald-700">{p.projectCode}</div>
                <div className="text-sm font-extrabold">{p.projectName}</div>
                <div className="flex justify-between pt-1">
                  <span>Physical: <strong className="text-emerald-700">{p.physicalProgressPct}%</strong></span>
                  <span>Financial: <strong className="text-blue-700">{p.financialProgressPct}%</strong></span>
                  <span>RADP: <strong>৳{p.radpRevisedCr} Cr</strong></span>
                </div>
              </div>
            ))}
          </div>
        ) : sub === "methodology" ? (
          <div className="rounded-2xl bg-card border border-border p-6 space-y-3 text-xs leading-relaxed">
            <h2 className="text-base font-extrabold">Public Data Methodology &amp; Limitations</h2>
            <p>All published indicators come exclusively from <strong>PUBLIC-classified KPIs</strong>. Zero personal identifying information (PII) or officer names are included.</p>
            <p><strong>Small-Cell Suppression:</strong> Disaggregated counts between 1 and 4 are automatically masked as <code>&lt; 5</code> to prevent re-identification.</p>
            <p><strong>Missing vs Zero:</strong> Unreported or stale offices appear as <em>No Data</em> — never padded to zero or shown as green.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicKpis
              .filter((k) => (sub === "grievance-summary" ? k.sourceModule === "GRIEVANCE" : true))
              .map((k) => {
                const sn = db.snapshots.find((s) => s.kpiId === k.id);
                return (
                  <div key={k.id} className="rounded-2xl bg-card border border-border p-5 space-y-2 text-xs shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-emerald-700">{k.kpiCode}</span>
                      {sn && <TrafficLightBadge status={sn.status} compact />}
                    </div>
                    <div className="font-bold text-sm">{k.nameEn}</div>
                    <div className="text-2xl font-extrabold tabular-nums">
                      {sn ? formatKpiValue(sn.value, k.unit, "LAKH_CRORE") : "No Data"}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground">
                      Target: {formatKpiValue(k.targetValue, k.unit)} • n = {sn?.denominator.toLocaleString("en-IN") ?? 0}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </main>
    </div>
  );
}
