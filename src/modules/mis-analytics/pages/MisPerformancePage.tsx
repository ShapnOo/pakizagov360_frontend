import { useMemo, useState } from "react";
import { Eye, Plus, Printer, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { TrafficLightBadge } from "@/components/shared/feedback/TrafficLightBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useMisDb } from "../hooks/useMisDb";
import { savePlanItem } from "../services/misService";
import { appendMisAuditLog, updateMisDb } from "../services/mockMisDb";
import type { PerformanceFramework, QuarterlyEvidence, StrategicPlanItem } from "../types/performance.types";

interface MisPerformancePageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisPerformancePage({ currentPath, onNavigate }: MisPerformancePageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useMisDb();

  const sub = currentPath.split("/").pop() || "plans";
  const [framework, setFramework] = useState<PerformanceFramework>(db.settings.activeFramework);

  // Form #2: Add Plan Activity modal (100% weight guard)
  const [planOpen, setPlanOpen] = useState(false);
  const [plObj, setPlObj] = useState("");
  const [plAct, setPlAct] = useState("");
  const [plKpiId, setPlKpiId] = useState(db.kpis[0]?.id || "");
  const [plWeight, setPlWeight] = useState("10");
  const [plTarget, setPlTarget] = useState("90");
  const [plUnit, setPlUnit] = useState("Service Delivery Wing");

  // Form #3: Quarterly Evidence modal
  const [evOpen, setEvOpen] = useState(false);
  const [evPlanId, setEvPlanId] = useState(db.plans[0]?.id || "");
  const [evQuarter, setEvQuarter] = useState<QuarterlyEvidence["quarter"]>("Q2");
  const [evAchieved, setEvAchieved] = useState("85");
  const [evFile, setEvFile] = useState("");
  const [evExpl, setEvExpl] = useState("");
  const [viewPlan, setViewPlan] = useState<StrategicPlanItem | null>(null);
  const [viewEvidence, setViewEvidence] = useState<QuarterlyEvidence | null>(null);

  const totalWeight = useMemo(
    () => db.plans.reduce((s, p) => s + p.weight, 0),
    [db.plans],
  );

  const weightedScore = useMemo(() => {
    if (db.plans.length === 0) return 0;
    return Number(
      db.plans
        .reduce((sum, p) => {
          const ratio = p.targetValue > 0 ? Math.min(1, p.achievedValue / p.targetValue) : 0;
          return sum + p.weight * ratio;
        }, 0)
        .toFixed(1),
    );
  }, [db.plans]);

  const fiveToolsTotal = useMemo(
    () => Number(db.accountabilityTools.reduce((s, t) => s + t.score, 0).toFixed(1)),
    [db.accountabilityTools],
  );

  const planCols: DataTableColumn<StrategicPlanItem>[] = [
    { key: "obj", label: "Strategic Objective & Activity", accessor: (p) => `${p.strategicObjective} ${p.activityName}`, render: (p) => <div><div className="font-bold text-xs">{p.activityName}</div><div className="text-[10.5px] text-muted-foreground">{p.strategicObjective} • {p.responsibleUnit}</div></div> },
    { key: "weight", label: "Weight", accessor: (p) => p.weight, render: (p) => <span className="tabular-nums font-bold text-xs text-primary">{p.weight}%</span> },
    { key: "prog", label: "Achieved / Target", accessor: (p) => p.achievedValue, render: (p) => <span className="tabular-nums text-xs font-semibold">{p.achievedValue} / {p.targetValue}</span> },
    { key: "ev", label: "Evidence Type", accessor: (p) => p.evidenceType, render: (p) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{p.evidenceType.replace(/_/g, " ")}</span> },
    { key: "status", label: "Status / View", accessor: (p) => p.status, render: (p) => (
      <div className="inline-flex items-center gap-1.5">
        <TrafficLightBadge status={p.status} language={language} compact />
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewPlan(p); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
      </div>
    ) },
  ];

  const sdgKpis = useMemo(() => db.kpis.filter((k) => Boolean(k.sdgTargetCode)), [db.kpis]);

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "কর্মসম্পাদন ও জিপিএমএস" : "Performance & GPMS" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "plans"
            ? { label: "Add Plan Activity (Form #2)", icon: Plus, onClick: () => setPlanOpen(true) }
            : canWrite && sub === "quarterly-review"
              ? { label: "Submit Evidence (Form #3)", icon: Plus, onClick: () => setEvOpen(true) }
              : undefined
        }
      />

      {sub === "accountability-tools" ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-card border border-border/80 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-10 rounded-xl bg-emerald-500/12 text-emerald-700 flex items-center justify-center">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-foreground">
                  {isBn ? "সুশাসনের ৫টি জবাবদিহিমূলক উপকরণ" : "Cabinet Division Five Accountability Tools"}
                </div>
                <div className="text-[11px] text-muted-foreground">Citizen&apos;s Charter • GRS • NIS • RTI • e-Governance &amp; Innovation</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10.5px] font-bold uppercase text-muted-foreground">Composite Score</div>
              <div className="text-2xl font-extrabold text-primary tabular-nums">{fiveToolsTotal} / 100</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {db.accountabilityTools.map((t) => {
              const pct = Math.round((t.score / t.maxScore) * 100);
              return (
                <div key={t.id} className="rounded-2xl bg-card border border-border/80 p-4 space-y-3 shadow-xs text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-foreground">{isBn ? t.nameBn : t.nameEn}</div>
                      <div className="text-[10.5px] text-muted-foreground">{t.ownerUnit}</div>
                    </div>
                    <TrafficLightBadge status={t.status} language={language} compact />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between font-bold tabular-nums">
                      <span>{t.score} / {t.maxScore} pts</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <ul className="space-y-1 text-[11px] text-muted-foreground list-disc pl-4">
                    {t.highlights.map((h) => <li key={h}>{h}</li>)}
                  </ul>
                  <div className="flex items-center justify-between pt-2 border-t border-border/60 text-[10.5px]">
                    <span className={`px-2 py-0.5 rounded-full font-bold ${t.evidenceStatus === "VERIFIED" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-800"}`}>
                      Evidence: {t.evidenceStatus}
                    </span>
                    <span className="text-muted-foreground tabular-nums">{t.lastReviewedAt}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : sub === "quarterly-review" ? (
        <DataTable
          columns={[
            { key: "q", label: "Quarter", accessor: (e) => e.quarter, render: (e) => <span className="font-mono font-bold text-primary text-xs">{e.quarter}</span> },
            { key: "val", label: "Achieved", accessor: (e) => e.achievedValue, render: (e) => <span className="tabular-nums font-bold text-xs">{e.achievedValue}</span> },
            { key: "file", label: "Evidence File", accessor: (e) => e.evidenceFileName || "—", render: (e) => <span className="font-mono text-xs">{e.evidenceFileName || "System Auto"}</span> },
            { key: "expl", label: "Explanation", accessor: (e) => e.explanation || "—", render: (e) => <span className="text-xs text-muted-foreground">{e.explanation || "—"}</span> },
            { key: "status", label: "Status / Review", accessor: (e) => e.status, render: (e) => (
              <div className="inline-flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${e.status === "VERIFIED" ? "bg-success/15 text-success" : e.status === "RETURNED" ? "bg-destructive/15 text-destructive" : "bg-sky-500/15 text-sky-700"}`}>{e.status}</span>
                <button type="button" onClick={(ev) => { ev.stopPropagation(); setViewEvidence(e); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Eye className="size-3" /> View
                </button>
                {canWrite && e.status === "SUBMITTED" && (
                  <>
                    <button
                      type="button"
                      onClick={async (ev) => {
                        ev.stopPropagation();
                        const ok = await confirm({ title: `Verify ${e.quarter} evidence?`, confirmLabel: "Yes, Verify" });
                        if (!ok) return;
                        updateMisDb((curr) =>
                          appendMisAuditLog(
                            { ...curr, evidences: curr.evidences.map((x) => (x.id === e.id ? { ...x, status: "VERIFIED" } : x)) },
                            { actorName: profile.nameEn, actorRole: activeRole, action: "EVIDENCE_VERIFIED", category: "GOVERNANCE", entityRef: e.quarter, summary: `Verified ${e.quarter} evidence.` },
                          ),
                        );
                        toast.success("Evidence verified.");
                      }}
                      className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={async (ev) => {
                        ev.stopPropagation();
                        const ok = await confirm({ title: `Return ${e.quarter} evidence for revision?`, confirmLabel: "Yes, Return", variant: "destructive" });
                        if (!ok) return;
                        updateMisDb((curr) =>
                          appendMisAuditLog(
                            { ...curr, evidences: curr.evidences.map((x) => (x.id === e.id ? { ...x, status: "RETURNED" } : x)) },
                            { actorName: profile.nameEn, actorRole: activeRole, action: "EVIDENCE_RETURNED", category: "GOVERNANCE", entityRef: e.quarter, summary: `Returned ${e.quarter} evidence.` },
                          ),
                        );
                        toast.warning("Evidence returned for revision.");
                      }}
                      className="h-7 px-2 rounded-lg border border-destructive/30 text-destructive text-[10px] font-bold cursor-pointer"
                    >
                      Return
                    </button>
                  </>
                )}
              </div>
            ) },
          ]}
          data={db.evidences}
          exportFilename="mis-quarterly-evidence"
        />
      ) : sub === "report" ? (
        <div className="rounded-2xl border-2 border-slate-300 bg-white text-slate-900 p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-800 pb-3">
            <div>
              <div className="text-base font-extrabold">Strategic Performance Report (GPMS 2026)</div>
              <div className="text-[11px] text-slate-600">FY {db.settings.defaultFiscalYear} • Weighted Composite Score: <strong>{weightedScore} / 100</strong></div>
            </div>
            <button type="button" onClick={() => window.print()} className="h-8 px-3 rounded-lg bg-slate-900 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer print:hidden">
              <Printer className="size-3.5" /> Print Report
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border border-slate-300 p-3"><span className="text-[10px] text-slate-500 block">Total Plan Weight</span><strong className="text-lg">{totalWeight}%</strong></div>
            <div className="rounded-lg border border-slate-300 p-3"><span className="text-[10px] text-slate-500 block">GPMS Weighted Score</span><strong className="text-lg text-emerald-700">{weightedScore} / 100</strong></div>
            <div className="rounded-lg border border-slate-300 p-3"><span className="text-[10px] text-slate-500 block">5 Accountability Tools</span><strong className="text-lg text-blue-700">{fiveToolsTotal} / 100</strong></div>
          </div>
        </div>
      ) : sub === "sdg-commitments" ? (
        <DataTable
          columns={[
            { key: "sdg", label: "SDG Target", accessor: (k) => k.sdgTargetCode || "", render: (k) => <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10.5px] font-extrabold">{k.sdgTargetCode}</span> },
            { key: "code", label: "KPI", accessor: (k) => k.kpiCode, render: (k) => <span className="font-mono font-bold text-primary text-xs">{k.kpiCode}</span> },
            { key: "name", label: "Indicator", accessor: (k) => k.nameEn, render: (k) => <span className="font-bold text-xs">{isBn ? k.nameBn : k.nameEn}</span> },
            { key: "target", label: "Target", accessor: (k) => k.targetValue, render: (k) => <span className="tabular-nums text-xs font-semibold">{k.targetValue} ({k.unit})</span> },
          ]}
          data={sdgKpis}
          exportFilename="mis-sdg-commitments"
        />
      ) : sub === "forecast-run-rate" ? (
        <DataTable
          columns={[
            { key: "act", label: "Activity", accessor: (p) => p.activityName, render: (p) => <span className="font-bold text-xs">{p.activityName}</span> },
            { key: "cur", label: "Q2 Actual", accessor: (p) => p.achievedValue, render: (p) => <span className="tabular-nums text-xs">{p.achievedValue}</span> },
            { key: "tgt", label: "FY Target", accessor: (p) => p.targetValue, render: (p) => <span className="tabular-nums text-xs font-semibold">{p.targetValue}</span> },
            { key: "gap", label: "Remaining Gap", accessor: (p) => p.targetValue - p.achievedValue, render: (p) => <span className="tabular-nums font-bold text-xs text-primary">{Math.max(0, Number((p.targetValue - p.achievedValue).toFixed(1)))}</span> },
            { key: "rate", label: "Required / Quarter (Q3–Q4)", accessor: (p) => (p.targetValue - p.achievedValue) / 2, render: (p) => <span className="tabular-nums font-bold text-xs text-amber-700">{Math.max(0, Number(((p.targetValue - p.achievedValue) / 2).toFixed(1)))} / qtr</span> },
          ]}
          data={db.plans}
          exportFilename="mis-forecast-run-rate"
        />
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl bg-card border border-border/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5">
              {(["GPMS_3YEAR", "APA_ANNUAL"] as const).map((fw) => (
                <button
                  key={fw}
                  type="button"
                  onClick={() => setFramework(fw)}
                  className={`h-7 px-3 rounded-md font-bold cursor-pointer ${framework === fw ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                >
                  {fw === "GPMS_3YEAR" ? "GPMS 2026 (3-Year)" : "APA (Legacy Annual)"}
                </button>
              ))}
            </div>
            <div className="font-semibold">
              Total Plan Weight: <strong className={totalWeight === 100 ? "text-success" : "text-amber-700"}>{totalWeight}%</strong> / 100% • Composite Score: <strong className="text-primary">{weightedScore}</strong>
            </div>
          </div>
          <DataTable columns={planCols} data={db.plans} exportFilename="mis-gpms-plans" />
        </div>
      )}

      {/* Form #2: Add Plan Activity */}
      <ViewModal open={planOpen} onOpenChange={(o) => !o && setPlanOpen(false)} title="Add Strategic Plan Activity (Form #2)" subtitle={`Remaining allowable weight: ${Math.max(0, 100 - totalWeight)}%`}>
        <div className="space-y-3 text-xs">
          <FormInput label="Strategic Objective *" value={plObj} onChange={(e) => setPlObj(e.target.value)} />
          <FormInput label="Activity Name *" value={plAct} onChange={(e) => setPlAct(e.target.value)} />
          <FormSelect label="Linked KPI *" value={plKpiId} onChange={(e) => setPlKpiId(e.target.value)} options={db.kpis.map((k) => ({ value: k.id, label: `${k.kpiCode} — ${k.nameEn}` }))} />
          <div className="grid grid-cols-3 gap-2">
            <FormInput label="Weight (%)" type="number" min="1" max="100" value={plWeight} onChange={(e) => setPlWeight(e.target.value)} />
            <FormInput label="Target Value" type="number" value={plTarget} onChange={(e) => setPlTarget(e.target.value)} />
            <FormInput label="Unit" value={plUnit} onChange={(e) => setPlUnit(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPlanOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!plObj.trim() || !plAct.trim()) { toast.error("Objective and activity are required."); return; }
                const res = savePlanItem(
                  {
                    frameworkType: framework,
                    fiscalYear: db.settings.defaultFiscalYear,
                    strategicObjective: plObj.trim(),
                    activityName: plAct.trim(),
                    kpiId: plKpiId,
                    weight: Number(plWeight) || 0,
                    targetValue: Number(plTarget) || 0,
                    achievedValue: 0,
                    responsibleUnit: plUnit.trim(),
                    evidenceType: "SYSTEM_AUTO",
                    status: "GREY_NO_DATA",
                  },
                  profile.nameEn,
                  activeRole,
                );
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Added plan activity.");
                setPlanOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Activity
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #3: Quarterly Evidence */}
      <ViewModal open={evOpen} onOpenChange={(o) => !o && setEvOpen(false)} title="Submit Quarterly Progress & Evidence (Form #3)">
        <div className="space-y-3 text-xs">
          <FormSelect label="Plan Activity *" value={evPlanId} onChange={(e) => setEvPlanId(e.target.value)} options={db.plans.map((p) => ({ value: p.id, label: p.activityName }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Quarter" value={evQuarter} onChange={(e) => setEvQuarter(e.target.value as QuarterlyEvidence["quarter"])} options={[{ value: "Q1", label: "Q1" }, { value: "Q2", label: "Q2" }, { value: "Q3", label: "Q3" }, { value: "Q4", label: "Q4" }]} />
            <FormInput label="Achieved Value" type="number" value={evAchieved} onChange={(e) => setEvAchieved(e.target.value)} />
          </div>
          <FormInput label="Evidence File Ref" value={evFile} onChange={(e) => setEvFile(e.target.value)} placeholder="e.g. Q2_Verification_Report.pdf" />
          <FormTextarea label="Explanation / Note" value={evExpl} onChange={(e) => setEvExpl(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEvOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({ title: `Submit ${evQuarter} evidence?`, confirmLabel: "Yes, Submit" });
                if (!ok) return;
                const entry: QuarterlyEvidence = {
                  id: `ev-${Date.now()}`,
                  planItemId: evPlanId,
                  quarter: evQuarter,
                  achievedValue: Number(evAchieved) || 0,
                  evidenceFileName: evFile.trim() || undefined,
                  explanation: evExpl.trim() || undefined,
                  status: "SUBMITTED",
                  submittedBy: profile.nameEn,
                  submittedAt: new Date().toISOString().slice(0, 10),
                };
                updateMisDb((curr) =>
                  appendMisAuditLog(
                    { ...curr, evidences: [entry, ...curr.evidences] },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "EVIDENCE_SUBMITTED", category: "GOVERNANCE", entityRef: evQuarter, summary: `Submitted ${evQuarter} evidence (${entry.achievedValue}).` },
                  ),
                );
                toast.success("Evidence submitted.");
                setEvOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Submit Evidence
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Official Printable Strategic Plan Activity View */}
      <GovRecordViewModal
        open={Boolean(viewPlan)}
        onClose={() => setViewPlan(null)}
        title="Official GPMS / APA Plan Activity"
        formTitle="বার্ষিক কর্মসম্পাদন কার্যক্রম / Strategic Plan Sheet (Form #2)"
        refNo={viewPlan ? `GPMS-${viewPlan.fiscalYear}-${viewPlan.id.toUpperCase()}` : "—"}
        classification="PUBLIC"
        sections={
          viewPlan
            ? [
                {
                  title: "Activity & Weighting Specification",
                  fields: [
                    { label: "Framework", value: viewPlan.frameworkType === "GPMS_3YEAR" ? "GPMS 2026 (3-Year Strategic)" : "APA (Legacy Annual)" },
                    { label: "Fiscal Year", value: `FY ${viewPlan.fiscalYear}` },
                    { label: "Strategic Objective", value: viewPlan.strategicObjective, fullWidth: true },
                    { label: "Activity Name", value: viewPlan.activityName, fullWidth: true },
                    { label: "Weight Allocation", value: `${viewPlan.weight}%` },
                    { label: "Responsible Unit", value: viewPlan.responsibleUnit },
                    { label: "Target / Achieved", value: `${viewPlan.achievedValue} / ${viewPlan.targetValue}` },
                    { label: "Evidence Type", value: viewPlan.evidenceType.replace(/_/g, " ") },
                    { label: "Inter-Ministry Dependency", value: viewPlan.interMinistryDependency || "None", fullWidth: true },
                  ],
                },
              ]
            : []
        }
        preparedBy="Planning / GPMS Officer"
      />

      {/* Official Printable Quarterly Evidence View */}
      <GovRecordViewModal
        open={Boolean(viewEvidence)}
        onClose={() => setViewEvidence(null)}
        title="Official Quarterly Evidence Verification Slip"
        formTitle="ত্রৈমাসিক প্রমাণপত্র / Quarterly Review Evidence (Form #3)"
        refNo={viewEvidence ? `EV-${viewEvidence.quarter}-${viewEvidence.id.slice(-4)}` : "—"}
        date={viewEvidence?.submittedAt}
        classification="INTERNAL"
        sections={
          viewEvidence
            ? [
                {
                  title: "Progress & Evidence Record",
                  fields: [
                    { label: "Quarter", value: viewEvidence.quarter },
                    { label: "Status", value: viewEvidence.status },
                    { label: "Achieved Value", value: String(viewEvidence.achievedValue) },
                    { label: "Submitted By", value: viewEvidence.submittedBy },
                    { label: "Evidence File", value: viewEvidence.evidenceFileName || "System Auto Verified", fullWidth: true, mono: true },
                    { label: "Corrective Action", value: viewEvidence.correctiveAction || "N/A", fullWidth: true },
                    { label: "Recovery Target Date", value: viewEvidence.recoveryTargetDate || "N/A" },
                  ],
                },
              ]
            : []
        }
        notesTitle="Official Explanation"
        notes={viewEvidence?.explanation}
        preparedBy={viewEvidence?.submittedBy || profile.nameEn}
      />
    </div>
  );
}
