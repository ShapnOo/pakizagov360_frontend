import { useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/shared/data-table/DataTable";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { NBR_VDS_SCHEDULE } from "../constants/procConstants";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, resetProcDb, updateProcDb } from "../services/mockProcDb";

interface ProcSettingsPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcSettingsPage({ currentPath, onNavigate }: ProcSettingsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canAdmin = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "ppr-setup";

  const [regime, setRegime] = useState(db.settings.activePprRegime);
  const [austerity, setAusterity] = useState(db.settings.austerityCutEnabled);
  const [capThreshold, setCapThreshold] = useState(String(db.settings.capitalizationThresholdBdt));
  const [rfqMax, setRfqMax] = useState(String(db.settings.rfqMaxBdt));
  const [ltmGoods, setLtmGoods] = useState(String(db.settings.ltmGoodsMaxBdt));
  const [ltmWorks, setLtmWorks] = useState(String(db.settings.ltmWorksMaxBdt));

  const handleSave = async () => {
    const ok = await confirm({ title: "Save PPR 2025 & Fleet settings?", confirmLabel: "Yes, Save Settings" });
    if (!ok) return;
    updateProcDb((curr) =>
      appendProcAuditLog(
        {
          ...curr,
          settings: {
            ...curr.settings,
            activePprRegime: regime,
            austerityCutEnabled: austerity,
            capitalizationThresholdBdt: Math.max(0, Number(capThreshold) || 25_000),
            rfqMaxBdt: Math.max(0, Number(rfqMax) || 1_000_000),
            ltmGoodsMaxBdt: Math.max(0, Number(ltmGoods) || 5_000_000),
            ltmWorksMaxBdt: Math.max(0, Number(ltmWorks) || 50_000_000),
          },
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "PPR_SETTINGS_UPDATED",
          category: "GENERAL",
          entityRef: "SETTINGS",
          summary: `Set ${regime}, Austerity ${austerity ? "ON" : "OFF"}, Cap ৳${capThreshold}.`,
        },
      ),
    );
    toast.success("PPR 2025 & Fleet settings saved.");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "সেটিংস ও অডিট" : "Settings & Admin" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
      />

      {sub === "audit-log" ? (
        <DataTable
          columns={[
            { key: "ts", label: "Time", accessor: (a) => a.timestamp, render: (a) => <span className="tabular-nums text-[11px] text-muted-foreground">{a.timestamp.slice(0, 19).replace("T", " ")}</span> },
            { key: "cat", label: "Category", accessor: (a) => a.category, render: (a) => <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${a.category === "BID_ACCESS" ? "bg-violet/15 text-violet" : a.category === "STATUTORY_BLOCK" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>{a.category}</span> },
            { key: "actor", label: "Actor", accessor: (a) => a.actorName, render: (a) => <span className="text-xs font-bold">{a.actorName} ({a.actorRole})</span> },
            { key: "ref", label: "Ref", accessor: (a) => a.entityRef, render: (a) => <span className="font-mono text-xs text-primary font-bold">{a.entityRef}</span> },
            { key: "summary", label: "Summary", accessor: (a) => a.summary, render: (a) => <span className="text-xs text-muted-foreground">{a.summary}</span> },
          ]}
          data={db.auditLogs}
          exportFilename="proc-audit-bid-access-log"
        />
      ) : sub === "catalog-setup" ? (
        <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-border font-extrabold text-sm">NBR VDS Deduction Schedule (SRO 182/2025 + Jul 2026)</div>
          <div className="divide-y divide-border/60 text-xs">
            {NBR_VDS_SCHEDULE.map((v) => (
              <div key={v.code} className="px-4 py-2.5 flex justify-between">
                <span className="font-semibold">{v.label}</span>
                <span className="font-mono font-bold text-primary">{v.ratePct}%</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-2xl rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-extrabold text-foreground">PPR 2025 Rules, Thresholds & Fleet Setup (Form #22)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Active PPR Regime"
              value={regime}
              disabled={!canAdmin}
              onChange={(e) => setRegime(e.target.value as "PPR_2025" | "PPR_2008")}
              options={[
                { value: "PPR_2025", label: "PPR 2025 (154 Rules — Active)" },
                { value: "PPR_2008", label: "Legacy PPR 2008" },
              ]}
            />
            <FormInput label="Capitalization Threshold (BDT)" type="number" disabled={!canAdmin} value={capThreshold} onChange={(e) => setCapThreshold(e.target.value)} />
            <FormInput label="RFQ Max Threshold (BDT)" type="number" disabled={!canAdmin} value={rfqMax} onChange={(e) => setRfqMax(e.target.value)} />
            <FormInput label="LTM Goods Max (BDT)" type="number" disabled={!canAdmin} value={ltmGoods} onChange={(e) => setLtmGoods(e.target.value)} />
            <FormInput label="LTM Works Max (BDT)" type="number" disabled={!canAdmin} value={ltmWorks} onChange={(e) => setLtmWorks(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" disabled={!canAdmin} checked={austerity} onChange={(e) => setAusterity(e.target.checked)} className="size-4 accent-primary" />
            <span>Enable MoPA 20% Monthly Fuel Austerity Cut</span>
          </label>
          {canAdmin && (
            <div className="flex justify-between pt-3 border-t border-border">
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({ title: "Reset ALL Procurement & Asset demo data?", description: "This erases local demo changes.", confirmLabel: "Yes, Reset Data", variant: "destructive" });
                  if (!ok) return;
                  resetProcDb();
                  toast.success("Procurement demo dataset reset.");
                }}
                className="h-9 px-3 rounded-lg border border-destructive/30 text-destructive text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="size-3.5" /> Reset Demo Data
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="size-3.5" /> Save Settings
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
