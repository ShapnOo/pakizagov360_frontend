import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { scoreToAcrGrade } from "../constants/hrmisConstants";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { saveAcrRecord, saveAssetDeclaration } from "../services/hrmisService";
import type { AcrRecord, AssetDeclarationRecord, TrainingRecord } from "../types";

export type AcrSection = "cycles" | "review" | "training" | "asset-declaration";

const META: Record<AcrSection, { en: string; bn: string }> = {
  cycles: { en: "ACR / APAR Cycles", bn: "এসিআর / এপিএআর চক্র" },
  review: { en: "ACR Review & Countersign", bn: "এসিআর মূল্যায়ন ও প্রতিস্বাক্ষর" },
  training: { en: "Training Calendar & Records", bn: "প্রশিক্ষণ ও রেকর্ড" },
  "asset-declaration": { en: "Asset Declaration (সম্পদ বিবরণী)", bn: "সম্পদ বিবরণী" },
};

export function HrmisAcrCompliancePage({ section }: { section: AcrSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [acrOpen, setAcrOpen] = useState(false);
  const [assetOpen, setAssetOpen] = useState(false);

  // Form #12: ACR / APAR (canonical 0–100 score, RO !== Emp !== CS)
  const [acrEmpId, setAcrEmpId] = useState(db.employees[0]?.id ?? "");
  const [acrRoId, setAcrRoId] = useState(db.employees[1]?.id ?? "");
  const [acrCsId, setAcrCsId] = useState(db.employees[2]?.id ?? "");
  const [acrYear, setAcrYear] = useState("2026");
  const [acrScore, setAcrScore] = useState("86");
  // Multi-criteria breakdown (sum = 100)
  const [cIntegrity, setCIntegrity] = useState("18");
  const [cEfficiency, setCEfficiency] = useState("22");
  const [cPunctuality, setCPunctuality] = useState("17");
  const [cDiscipline, setCDiscipline] = useState("15");
  const [cLeadership, setCLeadership] = useState("14");
  const criteriaTotal = Math.min(
    100,
    (Number(cIntegrity) || 0) +
      (Number(cEfficiency) || 0) +
      (Number(cPunctuality) || 0) +
      (Number(cDiscipline) || 0) +
      (Number(cLeadership) || 0),
  );
  const [acrIntegrity, setAcrIntegrity] = useState("Satisfactory integrity & punctuality.");
  const [acrAdverse, setAcrAdverse] = useState(false);

  // Form #13: Asset Declaration
  const [adEmpId, setAdEmpId] = useState(db.employees[0]?.id ?? "");
  const [adFy, setAdFy] = useState("2025-26");
  const [adImmovable, setAdImmovable] = useState("4500000");
  const [adMovable, setAdMovable] = useState("1200000");
  const [adLiabilities, setAdLiabilities] = useState("350000");
  const [adNotes, setAdNotes] = useState("");

  const handleSaveAcr = async () => {
    const emp = db.employees.find((e) => e.id === acrEmpId);
    const ro = db.employees.find((e) => e.id === acrRoId);
    const cs = db.employees.find((e) => e.id === acrCsId);
    if (!emp || !ro || !cs) {
      toast.error("Select Employee, Reporting Officer, and Countersigning Officer.");
      return;
    }
    const score = Math.max(0, Math.min(100, criteriaTotal || Number(acrScore) || 0));
    const ok = await confirm({
      title: `Submit ACR ${acrYear} for ${emp.fullNameEn}?`,
      description: `Score: ${score}/100 (${scoreToAcrGrade(score)}) • BR-14 distinct RO/CS guard applies.`,
      confirmLabel: "Yes, Submit ACR",
    });
    if (!ok) return;
    const res = saveAcrRecord({
      assessmentYear: acrYear,
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullNameEn,
      reportingOfficerId: ro.id,
      reportingOfficerName: ro.fullNameEn,
      countersigningOfficerId: cs.id,
      countersigningOfficerName: cs.fullNameEn,
      scoreNumeric: score,
      integrityRemarks: acrIntegrity.trim() || "Satisfactory.",
      hasAdverseRemark: acrAdverse,
      status: "COUNTERSIGN_PENDING",
    });
    if (res.ok) {
      toast.success(`ACR recorded (${scoreToAcrGrade(score)}).`);
      setAcrOpen(false);
    } else {
      toast.error(res.error ?? "ACR validation failed.");
    }
  };

  const handleSaveAsset = async () => {
    const emp = db.employees.find((e) => e.id === adEmpId) ?? db.employees[0];
    if (!emp) return;
    const ok = await confirm({
      title: `Submit Asset Declaration FY ${adFy} for ${emp.fullNameEn}?`,
      description: `Net Assets: ৳${((Number(adImmovable) || 0) + (Number(adMovable) || 0) - (Number(adLiabilities) || 0)).toLocaleString("en-IN")}`,
      confirmLabel: "Yes, Submit Declaration",
    });
    if (!ok) return;
    const res = saveAssetDeclaration({
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullNameEn,
      fiscalYear: adFy,
      immovableValueBdt: Number(adImmovable) || 0,
      movableValueBdt: Number(adMovable) || 0,
      liabilitiesBdt: Number(adLiabilities) || 0,
      submittedAt: new Date().toISOString().slice(0, 10),
      status: "SUBMITTED",
      notes: adNotes.trim() || undefined,
    });
    if (res.ok) {
      toast.success("Asset declaration submitted.");
      setAssetOpen(false);
    }
  };

  const acrCols: DataTableColumn<AcrRecord>[] = [
    { key: "assessmentYear", label: "Year", render: (r) => <span className="font-mono text-xs font-bold">{r.assessmentYear}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    { key: "reportingOfficerName", label: "RO / CS", render: (r) => <span className="text-[11px]">{r.reportingOfficerName} → {r.countersigningOfficerName}</span> },
    {
      key: "scoreNumeric",
      label: "Score (0–100)",
      render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.scoreNumeric}/100 ({r.overallGrade})</span>,
    },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
  ];

  const trnCols: DataTableColumn<TrainingRecord>[] = [
    { key: "title", label: "Program", render: (r) => <div><p className="text-xs font-bold">{r.title}</p><p className="text-[10.5px] text-muted-foreground">{r.institute}</p></div> },
    { key: "employeeName", label: "Officer", render: (r) => <span className="text-xs font-medium">{r.employeeName}</span> },
    {
      key: "locationType",
      label: "Type",
      render: (r) => (
        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
          {r.locationType}{r.isMandatoryFtc ? " • FTC" : ""}
        </span>
      ),
    },
    { key: "startDate", label: "Period", render: (r) => <span className="font-mono text-[11px]">{r.startDate} → {r.endDate}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.status}</span> },
  ];

  const adCols: DataTableColumn<AssetDeclarationRecord>[] = [
    { key: "fiscalYear", label: "FY", render: (r) => <span className="font-mono text-xs font-bold">{r.fiscalYear}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    {
      key: "immovableValueBdt",
      label: "Immovable / Movable",
      render: (r) => <span className="font-mono text-[11px]">৳{r.immovableValueBdt.toLocaleString("en-IN")} / ৳{r.movableValueBdt.toLocaleString("en-IN")}</span>,
    },
    { key: "liabilitiesBdt", label: "Liabilities", render: (r) => <span className="font-mono text-xs text-rose-700">৳{r.liabilitiesBdt.toLocaleString("en-IN")}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.status}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "এসিআর, প্রশিক্ষণ ও সম্পদ" : "ACR, Training & Assets" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          {
            label: "Records",
            value:
              section === "training"
                ? db.trainings.length
                : section === "asset-declaration"
                  ? db.assetDeclarations.length
                  : db.acrRecords.length,
            tone: "primary",
          },
        ]}
        primaryAction={
          section === "cycles" || section === "review"
            ? { label: "Record ACR / APAR (Form #12)", icon: Plus, onClick: () => setAcrOpen(true) }
            : section === "asset-declaration"
              ? { label: "Submit Asset Decl. (Form #13)", icon: Plus, onClick: () => setAssetOpen(true) }
              : undefined
        }
      />

      {(section === "cycles" || section === "review" || section === "asset-declaration") && (
        <div className="space-y-3">
          {(section === "cycles" || section === "review") && (
            <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">3-Part ACR / APAR Statutory Workflow</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 font-bold text-primary">Part 1: Officer Self-Assessment</div>
                <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 font-bold text-sky-800">Part 2: Reporting Officer (RO) Scoring</div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 font-bold text-emerald-800">Part 3: Countersigning Officer (CS)</div>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/50 px-4 py-2.5 text-xs text-amber-950">
            <SensitivityBadge level="SENSITIVE" />
            <span className="font-medium">
              {section === "asset-declaration"
                ? "Annual Asset Declarations (সম্পদ বিবরণী) are restricted to HR, Legal, Authority, and Audit roles."
                : "ACR / APAR scores use canonical 0–100 multi-criteria scale. BR-14 enforces Reporting Officer ≠ Employee ≠ Countersigning Officer."}
            </span>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {(section === "cycles" || section === "review") && (
          <DataTable data={db.acrRecords} columns={acrCols} exportFilename="hrmis-acr-records" />
        )}
        {section === "training" && (
          <DataTable data={db.trainings} columns={trnCols} exportFilename="hrmis-training-records" />
        )}
        {section === "asset-declaration" && (
          <DataTable data={db.assetDeclarations} columns={adCols} exportFilename="hrmis-asset-declarations" />
        )}
      </div>

      {/* Form #12: ACR / APAR */}
      <ViewModal
        open={acrOpen}
        onOpenChange={setAcrOpen}
        title="Record ACR / APAR Evaluation (Form #12)"
        subtitle="BR-14 Guard: Employee, Reporting Officer, and Countersigning Officer must be distinct"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setAcrOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveAcr} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Submit ACR</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Assessment Year" value={acrYear} onChange={(e) => setAcrYear(e.target.value)} />
            <FormInput label={`Total Score (0–100) → ${scoreToAcrGrade(criteriaTotal)}`} type="number" value={String(criteriaTotal)} onChange={(e) => setAcrScore(e.target.value)} />
          </div>
          <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2">
            <p className="text-[10.5px] font-extrabold uppercase text-primary">Multi-Criteria Breakdown (Max 20/25/20/15/20 = 100)</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <FormInput label="Integrity /20" type="number" value={cIntegrity} onChange={(e) => setCIntegrity(e.target.value)} />
              <FormInput label="Efficiency /25" type="number" value={cEfficiency} onChange={(e) => setCEfficiency(e.target.value)} />
              <FormInput label="Punctuality /20" type="number" value={cPunctuality} onChange={(e) => setCPunctuality(e.target.value)} />
              <FormInput label="Discipline /15" type="number" value={cDiscipline} onChange={(e) => setCDiscipline(e.target.value)} />
              <FormInput label="Leadership /20" type="number" value={cLeadership} onChange={(e) => setCLeadership(e.target.value)} />
            </div>
          </div>
          <FormSelect label="Employee Evaluated" value={acrEmpId} onChange={(e) => setAcrEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Reporting Officer (RO)" value={acrRoId} onChange={(e) => setAcrRoId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: e.fullNameEn }))} />
            <FormSelect label="Countersigning Officer (CS)" value={acrCsId} onChange={(e) => setAcrCsId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: e.fullNameEn }))} />
          </div>
          <FormInput label="Integrity Remarks" value={acrIntegrity} onChange={(e) => setAcrIntegrity(e.target.value)} />
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={acrAdverse} onChange={(e) => setAcrAdverse(e.target.checked)} className="size-4 accent-rose-600" />
            Contains Adverse Remark (triggers communication notice)
          </label>
        </div>
      </ViewModal>

      {/* Form #13: Asset Declaration */}
      <ViewModal
        open={assetOpen}
        onOpenChange={setAssetOpen}
        title="Submit Annual Asset Declaration (Form #13)"
        subtitle="সম্পদ বিবরণী — Immovable, Movable & Liabilities"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setAssetOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveAsset} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Submit Declaration</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Employee" value={adEmpId} onChange={(e) => setAdEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))} />
            <FormInput label="Fiscal Year" value={adFy} onChange={(e) => setAdFy(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="Immovable (BDT)" type="number" value={adImmovable} onChange={(e) => setAdImmovable(e.target.value)} />
            <FormInput label="Movable (BDT)" type="number" value={adMovable} onChange={(e) => setAdMovable(e.target.value)} />
            <FormInput label="Liabilities (BDT)" type="number" value={adLiabilities} onChange={(e) => setAdLiabilities(e.target.value)} />
          </div>
          <FormInput label="Notes / Remarks" value={adNotes} onChange={(e) => setAdNotes(e.target.value)} />
        </div>
      </ViewModal>
    </div>
  );
}
