import { useState } from "react";
import { Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import {
  NPS_2015_BASE_PAY,
  type InstitutionType,
  type PensionSchemeType,
} from "../constants/hrmisConstants";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { saveOpeningBalance, updateInstitutionProfile } from "../services/hrmisService";
import type { OpeningBalanceEntry, ProxyDelegation } from "../types";

export type SettingsSection = "institution" | "pay-scale" | "service-rules" | "workflows" | "integrations";

const META: Record<SettingsSection, { en: string; bn: string }> = {
  institution: { en: "Institution & Rules Profile", bn: "প্রতিষ্ঠান ও বিধি প্রোফাইল" },
  "pay-scale": { en: "Grade, Pay Scale & Components", bn: "গ্রেড, বেতন স্কেল ও ভাতা" },
  "service-rules": { en: "Leave, GPF & Pension Rules", bn: "ছুটি, জিপিএফ ও পেনশন বিধি" },
  workflows: { en: "Approval Chains & Templates", bn: "অনুমোদন চেইন ও টেমপ্লেট" },
  integrations: { en: "GEMS / iBAS++ & Cutover", bn: "জেমস / আইবাস++ ও প্রারম্ভিক জের" },
};

export function HrmisSettingsPage({ section }: { section: SettingsSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  // Form #22: Institution Profile
  const [instType, setInstType] = useState<InstitutionType>(db.institution.institutionType);
  const [pensionScheme, setPensionScheme] = useState<PensionSchemeType>(db.institution.pensionScheme);
  const [retGeneral, setRetGeneral] = useState(String(db.institution.retirementAgeGeneral));
  const [retFF, setRetFF] = useState(String(db.institution.retirementAgeFF));
  const [surrenderRate, setSurrenderRate] = useState(String(db.institution.pensionSurrenderRate));
  const [chargeCap, setChargeCap] = useState(String(db.institution.chargeAllowanceCapBdt));

  // Form #25: Opening Balance Cutover Import
  const [obOpen, setObOpen] = useState(false);
  const [obEmpId, setObEmpId] = useState(db.employees[0]?.id ?? "");
  const [obAsOf, setObAsOf] = useState("2026-07-01");
  const [obElFull, setObElFull] = useState("120");
  const [obElHalf, setObElHalf] = useState("60");
  const [obGpf, setObGpf] = useState("1850000");
  const [obSource, setObSource] = useState("Legacy Register Cutover CSV");

  const handleSaveInstitution = async () => {
    const ok = await confirm({
      title: "Save Universal Institution & Statutory Rules (Form #22)?",
      description: `Scheme: ${pensionScheme} • Retirement: ${retGeneral}/${retFF} yrs • Surrender Rate: ৳${surrenderRate}`,
      confirmLabel: "Yes, Save Rules",
    });
    if (!ok) return;
    updateInstitutionProfile({
      institutionType: instType,
      pensionScheme,
      retirementAgeGeneral: Number(retGeneral) || 59,
      retirementAgeFF: Number(retFF) || 60,
      pensionSurrenderRate: Number(surrenderRate) || 230,
      chargeAllowanceCapBdt: Number(chargeCap) || 1500,
    });
    toast.success("Institution profile & rules updated.");
  };

  const handleSaveOpeningBalance = async () => {
    const emp = db.employees.find((e) => e.id === obEmpId) ?? db.employees[0];
    if (!emp) return;
    const ok = await confirm({
      title: `Import Opening Balance (Form #25) for ${emp.fullNameEn}?`,
      description: `EL Full: ${obElFull}d • GPF: ৳${Number(obGpf || 0).toLocaleString("en-IN")} (As of ${obAsOf})`,
      confirmLabel: "Yes, Import Balance",
    });
    if (!ok) return;
    saveOpeningBalance({
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      asOfDate: obAsOf,
      openingElFullDays: Number(obElFull) || 0,
      openingElHalfDays: Number(obElHalf) || 0,
      openingGpfBalanceBdt: Number(obGpf) || 0,
      activeHouseLoanBalanceBdt: 0,
      activeCarLoanBalanceBdt: 0,
      sourceFileRef: obSource.trim() || "Manual Cutover",
      verifiedByAccounts: true,
    });
    toast.success(`Opening balance imported for ${emp.employeeCode}.`);
    setObOpen(false);
  };

  const payScaleRows = Object.entries(NPS_2015_BASE_PAY).map(([grade, v]) => ({
    id: `g-${grade}`,
    grade: Number(grade),
    ...v,
  }));

  const obCols: DataTableColumn<OpeningBalanceEntry>[] = [
    { key: "employeeCode", label: "Emp ID", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.employeeCode}</span> },
    { key: "asOfDate", label: "As Of", render: (r) => <span className="font-mono text-xs">{r.asOfDate}</span> },
    { key: "openingElFullDays", label: "EL Full / Half", render: (r) => <span className="font-mono text-xs">{r.openingElFullDays}d / {r.openingElHalfDays}d</span> },
    { key: "openingGpfBalanceBdt", label: "GPF Balance", render: (r) => <span className="font-mono text-xs font-bold">৳{r.openingGpfBalanceBdt.toLocaleString("en-IN")}</span> },
    { key: "sourceFileRef", label: "Source", render: (r) => <span className="text-xs">{r.sourceFileRef}</span> },
    { key: "verifiedByAccounts", label: "Verified", render: (r) => <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.verifiedByAccounts ? "Verified ✓" : "Pending"}</span> },
  ];

  const proxyCols: DataTableColumn<ProxyDelegation>[] = [
    { key: "principalOfficerName", label: "Principal", render: (r) => <span className="text-xs font-bold">{r.principalOfficerName}</span> },
    { key: "delegateOfficerName", label: "Delegate (Acting)", render: (r) => <span className="text-xs font-bold text-primary">{r.delegateOfficerName}</span> },
    { key: "fromDate", label: "Period", render: (r) => <span className="font-mono text-xs">{r.fromDate} → {r.toDate}</span> },
    { key: "reason", label: "Reason", render: (r) => <span className="text-xs">{r.reason}</span> },
    { key: "isActive", label: "Status", render: (r) => <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${r.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{r.isActive ? "ACTIVE" : "ENDED"}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "সেটিংস ও প্রশাসন" : "Settings & Admin" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={
          section === "integrations"
            ? { label: "Import Opening Balance (Form #25)", icon: Plus, onClick: () => setObOpen(true) }
            : undefined
        }
      />

      {(section === "institution" || section === "service-rules") && (
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4 max-w-3xl">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Universal Institution & Statutory Rules (Form #22)</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormSelect
              label="Institution Type"
              value={instType}
              onChange={(e) => setInstType(e.target.value as InstitutionType)}
              options={[
                { value: "MINISTRY_DIVISION", label: "Ministry / Division" },
                { value: "DIRECTORATE_DEPARTMENT", label: "Directorate / Department" },
                { value: "AUTONOMOUS_STATUTORY", label: "Autonomous / Statutory Body" },
                { value: "DEVELOPMENT_PROJECT", label: "Development Project" },
              ]}
            />
            <FormSelect
              label="Pension Scheme"
              value={pensionScheme}
              onChange={(e) => setPensionScheme(e.target.value as PensionSchemeType)}
              options={[
                { value: "GOVT_PENSION_GPF", label: "Govt Pension & GPF" },
                { value: "CPF_GRATUITY", label: "CPF & Gratuity" },
                { value: "UNIVERSAL_PENSION_PROTTOY", label: "Universal Pension (Prottoy)" },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <FormInput label="Retire Age (Gen)" type="number" value={retGeneral} onChange={(e) => setRetGeneral(e.target.value)} />
            <FormInput label="Retire Age (FF)" type="number" value={retFF} onChange={(e) => setRetFF(e.target.value)} />
            <FormInput label="Pension Surrender" type="number" value={surrenderRate} onChange={(e) => setSurrenderRate(e.target.value)} />
            <FormInput label="Charge Cap (BDT)" type="number" value={chargeCap} onChange={(e) => setChargeCap(e.target.value)} />
          </div>
          <button
            type="button"
            onClick={handleSaveInstitution}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer"
          >
            <Save className="size-3.5" /> Save Institution Rules
          </button>
        </div>
      )}

      {section === "pay-scale" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable
            data={payScaleRows}
            columns={[
              { key: "grade", label: "Grade", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">Grade {r.grade}</span> },
              { key: "classLabel", label: "Class", render: (r) => <span className="text-xs font-bold">{r.classLabel}</span> },
              { key: "min", label: "Starting Basic (BDT)", render: (r) => <span className="font-mono text-xs">৳{r.min.toLocaleString("en-IN")}</span> },
              { key: "max", label: "Max Basic (BDT)", render: (r) => <span className="font-mono text-xs font-bold">৳{r.max.toLocaleString("en-IN")}</span> },
            ]}
            exportFilename="hrmis-nps-2015-pay-scale"
          />
        </div>
      )}

      {section === "workflows" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Active Proxy / Acting Approver Delegations (Form #24)</h3>
            <DataTable data={db.proxyDelegations} columns={proxyCols} exportFilename="hrmis-proxy-delegations" />
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3 overflow-x-auto">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Field & Column Permission Matrix (PII & Statutory Privacy)</h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-left text-[10.5px] uppercase text-muted-foreground">
                  <th className="py-2 pr-3 font-bold">Sensitive Field</th>
                  <th className="py-2 px-2 text-center font-bold">SUPER_ADMIN / ADMIN</th>
                  <th className="py-2 px-2 text-center font-bold">SO (HR/RO)</th>
                  <th className="py-2 px-2 text-center font-bold">FIN (Accounts)</th>
                  <th className="py-2 px-2 text-center font-bold">LEGAL</th>
                  <th className="py-2 px-2 text-center font-bold">AUD (Audit)</th>
                  <th className="py-2 px-2 text-center font-bold">UDC / FIELD</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["NID / Birth Reg. / Passport", "Reveal (Audit)", "Reveal (Audit)", "Masked", "Reveal (Audit)", "Masked", "Masked"],
                  ["Bank A/C & Routing No", "Reveal (Audit)", "Masked", "Full", "Masked", "Read-Only", "Hidden"],
                  ["Basic Pay & Net Salary", "Full", "Read-Only", "Full", "Hidden", "Read-Only", "Hidden"],
                  ["ACR / APAR Score (0–100)", "Full", "Scoped", "Hidden", "Hidden", "Read-Only", "Hidden"],
                  ["Asset Declaration (সম্পদ)", "Full", "HR Only", "Hidden", "Full", "Read-Only", "Hidden"],
                  ["Disciplinary History", "Full", "HR Only", "Hidden", "Full", "Read-Only", "Hidden"],
                ].map((row) => (
                  <tr key={row[0]} className="border-b border-border/40 last:border-b-0">
                    <td className="py-2 pr-3 font-bold">{row[0]}</td>
                    {row.slice(1).map((cell, i) => (
                      <td key={i} className="py-2 px-2 text-center">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${cell === "Full" ? "bg-emerald-50 text-emerald-700" : cell.includes("Reveal") || cell === "Scoped" ? "bg-primary/10 text-primary" : cell === "Hidden" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}>
                          {cell}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === "integrations" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Legacy Opening Balance Cutover Register (Form #25)</h3>
          <DataTable data={db.openingBalances} columns={obCols} exportFilename="hrmis-opening-balances" />
        </div>
      )}

      {/* Form #25: Opening Balance Cutover Import */}
      <ViewModal
        open={obOpen}
        onOpenChange={setObOpen}
        title="Legacy Opening Balance Import (Form #25)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setObOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveOpeningBalance} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Import Balance</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Employee" value={obEmpId} onChange={(e) => setObEmpId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))} />
            <FormInput label="As Of Date" type="date" value={obAsOf} onChange={(e) => setObAsOf(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="Opening EL Full (d)" type="number" value={obElFull} onChange={(e) => setObElFull(e.target.value)} />
            <FormInput label="Opening EL Half (d)" type="number" value={obElHalf} onChange={(e) => setObElHalf(e.target.value)} />
            <FormInput label="Opening GPF (BDT)" type="number" value={obGpf} onChange={(e) => setObGpf(e.target.value)} />
          </div>
          <FormInput label="Source File / Memo Ref" value={obSource} onChange={(e) => setObSource(e.target.value)} />
        </div>
      </ViewModal>
    </div>
  );
}
