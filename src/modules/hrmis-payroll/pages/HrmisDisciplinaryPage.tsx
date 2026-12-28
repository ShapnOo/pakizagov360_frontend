import { useState } from "react";
import { Gavel, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { saveProceeding } from "../services/hrmisService";
import type {
  DepartmentalProceeding,
  DisciplinaryAppeal,
  TribunalCourtCase,
} from "../types";

export type DisciplinarySection = "proceedings" | "appeals" | "court-cases";

const META: Record<DisciplinarySection, { en: string; bn: string }> = {
  proceedings: { en: "Departmental Proceedings", bn: "বিভাগীয় মামলা" },
  appeals: { en: "Appeal & Review", bn: "আপিল ও পুনর্বিবেচনা" },
  "court-cases": { en: "Tribunal & Court Cases", bn: "ট্রাইব্যুনাল ও আদালত মামলা" },
};

export function HrmisDisciplinaryPage({ section }: { section: DisciplinarySection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [procOpen, setProcOpen] = useState(false);
  const [printProc, setPrintProc] = useState<DepartmentalProceeding | null>(null);

  // Form #20: Departmental Proceeding
  const [empId, setEmpId] = useState(db.employees[0]?.id ?? "");
  const [ground, setGround] = useState<DepartmentalProceeding["allegationGround"]>("MISCONDUCT");
  const [penaltyCat, setPenaltyCat] = useState<"EXONERATED" | "MINOR" | "MAJOR">("MINOR");
  const [inquiryOfficer, setInquiryOfficer] = useState("");
  const [hearingDate, setHearingDate] = useState("");
  const [isSuspended, setIsSuspended] = useState(false);
  const [specificPenalty, setSpecificPenalty] = useState("Censure");

  const handleSaveProceeding = async () => {
    const emp = db.employees.find((e) => e.id === empId) ?? db.employees[0];
    if (!emp) return;
    const subsistence = isSuspended ? Math.round(emp.basicPay * 0.5) : 0;
    const ok = await confirm({
      title: `Log Departmental Proceeding for ${emp.fullNameEn}?`,
      description: `Ground: ${ground} • Penalty: ${penaltyCat}${isSuspended ? ` • Suspended (50% subsistence ৳${subsistence.toLocaleString("en-IN")}/mo)` : ""}`,
      confirmLabel: "Yes, Log Proceeding",
    });
    if (!ok) return;
    const today = new Date().toISOString().slice(0, 10);
    const deadline = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);
    const res = saveProceeding({
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullNameEn,
      allegationGround: ground,
      chargeFramingDate: today,
      showCauseIssuedDate: today,
      replyDeadline: deadline,
      isSuspended,
      suspensionDate: isSuspended ? today : undefined,
      subsistenceAllowanceMonthlyBdt: subsistence,
      inquiryOfficerName: inquiryOfficer.trim() || undefined,
      hearingDate: hearingDate || undefined,
      penaltyCategory: penaltyCat,
      specificPenalty: specificPenalty.trim() || undefined,
      appealFiled: false,
      status: penaltyCat === "MAJOR" ? "INQUIRY" : "SHOW_CAUSE",
    });
    if (res.ok) {
      toast.success("Departmental proceeding logged.");
      setProcOpen(false);
      setInquiryOfficer("");
      setHearingDate("");
    } else {
      toast.error(res.error ?? "Rules 2018 procedural gate blocked submission.");
    }
  };

  const procCols: DataTableColumn<DepartmentalProceeding>[] = [
    { key: "caseNo", label: "Case No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.caseNo}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    { key: "allegationGround", label: "Ground", render: (r) => <span className="rounded bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">{r.allegationGround}</span> },
    {
      key: "isSuspended",
      label: "Suspension / Subsistence",
      render: (r) =>
        r.isSuspended ? (
          <span className="font-mono text-[11px] font-bold text-rose-700">Suspended • ৳{r.subsistenceAllowanceMonthlyBdt.toLocaleString("en-IN")}/mo</span>
        ) : (
          <span className="text-xs text-muted-foreground">Active Duty</span>
        ),
    },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
    {
      key: "actions",
      label: "Notice / Order",
      render: (r) => (
        <button type="button" onClick={() => setPrintProc(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-900 px-2 text-[10.5px] font-bold text-white cursor-pointer">
          <Printer className="size-3" /> Print
        </button>
      ),
    },
  ];

  const appCols: DataTableColumn<DisciplinaryAppeal>[] = [
    { key: "appealNo", label: "Appeal No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.appealNo}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <span className="text-xs font-bold">{r.employeeName}</span> },
    { key: "grounds", label: "Grounds", render: (r) => <span className="text-xs">{r.grounds}</span> },
    { key: "filedAt", label: "Filed", render: (r) => <span className="font-mono text-xs">{r.filedAt}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">{r.status}</span> },
  ];

  const courtCols: DataTableColumn<TribunalCourtCase>[] = [
    { key: "refNo", label: "Ref No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.refNo}</span> },
    { key: "employeeName", label: "Petitioner", render: (r) => <span className="text-xs font-bold">{r.employeeName}</span> },
    { key: "courtName", label: "Court / Case #", render: (r) => <span className="text-xs">{r.courtName} ({r.caseNumber})</span> },
    { key: "nextDate", label: "Next Date", render: (r) => <span className="font-mono text-xs">{r.nextDate}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{r.status}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "শৃঙ্খলা ও আইন" : "Disciplinary & Legal" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          {
            label: "Records",
            value:
              section === "proceedings"
                ? db.proceedings.length
                : section === "appeals"
                  ? db.discAppeals.length
                  : db.courtCases.length,
            tone: "primary",
          },
        ]}
        primaryAction={
          section === "proceedings"
            ? { label: "Log Proceeding (Form #20)", icon: Plus, onClick: () => setProcOpen(true) }
            : undefined
        }
      />

      <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-2.5 text-xs text-rose-950">
        <SensitivityBadge level="SENSITIVE" />
        <span className="font-medium">
          Discipline & Appeal Rules 2018: BR-11 enforces Inquiry Officer + Hearing Date before any Major Penalty order. Suspended officers draw 50% Basic subsistence allowance.
        </span>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "proceedings" && <DataTable data={db.proceedings} columns={procCols} exportFilename="hrmis-proceedings" />}
        {section === "appeals" && <DataTable data={db.discAppeals} columns={appCols} exportFilename="hrmis-appeals" />}
        {section === "court-cases" && <DataTable data={db.courtCases} columns={courtCols} exportFilename="hrmis-court-cases" />}
      </div>

      {/* Form #20: Departmental Proceeding */}
      <ViewModal
        open={procOpen}
        onOpenChange={setProcOpen}
        title="Log Departmental Proceeding (Form #20 — Rules 2018)"
        subtitle="BR-11 Guard: Major Penalty requires Inquiry Officer & Hearing Date"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setProcOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveProceeding} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-700 px-4 text-xs font-bold text-white cursor-pointer">
              <Gavel className="size-3.5" /> Save Proceeding
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Employee" value={empId} onChange={(e) => setEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Allegation Ground"
              value={ground}
              onChange={(e) => setGround(e.target.value as DepartmentalProceeding["allegationGround"])}
              options={[
                { value: "INEFFICIENCY", label: "Inefficiency" },
                { value: "MISCONDUCT", label: "Misconduct" },
                { value: "DESERTION", label: "Desertion" },
                { value: "CORRUPTION", label: "Corruption" },
                { value: "SUBVERSION", label: "Subversion" },
              ]}
            />
            <FormSelect
              label="Proposed Penalty Category"
              value={penaltyCat}
              onChange={(e) => setPenaltyCat(e.target.value as "EXONERATED" | "MINOR" | "MAJOR")}
              options={[
                { value: "EXONERATED", label: "Exonerated" },
                { value: "MINOR", label: "Minor Penalty" },
                { value: "MAJOR", label: "Major Penalty (Inquiry Req.)" },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Inquiry Officer Name (Req. for Major)" value={inquiryOfficer} onChange={(e) => setInquiryOfficer(e.target.value)} />
            <FormInput label="Hearing Date (Req. for Major)" type="date" value={hearingDate} onChange={(e) => setHearingDate(e.target.value)} />
          </div>
          <FormInput label="Specific Penalty / Charge Summary" value={specificPenalty} onChange={(e) => setSpecificPenalty(e.target.value)} />
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={isSuspended} onChange={(e) => setIsSuspended(e.target.checked)} className="size-4 accent-rose-600" />
            Place Officer Under Suspension (50% Basic Subsistence Allowance)
          </label>
        </div>
      </ViewModal>

      {printProc && (
        <GovRecordViewModal
          open={Boolean(printProc)}
          onClose={() => setPrintProc(null)}
          title={`Show-Cause / Order — ${printProc.caseNo}`}
          formTitle="DISCIPLINE & APPEAL RULES 2018 — SHOW-CAUSE / PENALTY ORDER"
          refNo={printProc.caseNo}
          date={printProc.showCauseIssuedDate}
          wingName="Disciplinary & Legal Wing • Confidential Sealed Record"
          sections={[
            {
              title: "Proceeding Particulars",
              fields: [
                { label: "Officer Name", value: printProc.employeeName },
                { label: "Employee ID", value: printProc.employeeCode, mono: true },
                { label: "Allegation Ground", value: printProc.allegationGround },
                { label: "Show-Cause Issued / Deadline", value: `${printProc.showCauseIssuedDate} → ${printProc.replyDeadline}`, mono: true },
                { label: "Penalty Category", value: printProc.penaltyCategory ?? "Under Review" },
                { label: "Suspension / Subsistence", value: printProc.isSuspended ? `Suspended • ৳${printProc.subsistenceAllowanceMonthlyBdt.toLocaleString("en-IN")}/mo` : "Not Suspended" },
                { label: "Inquiry Officer / Hearing", value: `${printProc.inquiryOfficerName ?? "—"} / ${printProc.hearingDate ?? "—"}` },
                { label: "Status", value: printProc.status },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
