import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import {
  addHoliday,
  deleteHoliday,
  saveApprovalChain,
  saveFocalPoint,
  saveGrievanceType,
  saveNonMaintainableGround,
  saveSlaPolicy,
  saveTemplate,
} from "../services/grievanceService";
import type {
  ApprovalChainConfig,
  FocalPointConfig,
  GrievanceTypeConfig,
  HolidayEntry,
  NonMaintainableGroundConfig,
  SlaPolicyConfig,
  TemplateConfig,
} from "../types";

export type SettingsSection =
  | "types"
  | "sla-rules"
  | "focal-points"
  | "approval-chains"
  | "templates"
  | "grounds"
  | "holidays";

const META: Record<SettingsSection, { en: string; bn: string }> = {
  types: { en: "Grievance Types & Categories (Form #1)", bn: "অভিযোগের ধরন ও শ্রেণি" },
  "sla-rules": { en: "SLA, RTI Clocks & Escalation (Form #19)", bn: "এসএলএ, RTI ও এসকেলেশন নিয়ম" },
  "focal-points": { en: "Focal Points — GRO & Appellate (Form #20)", bn: "ফোকাল পয়েন্ট (GRO ও আপিল)" },
  "approval-chains": { en: "Approval Chain Configuration (Form #22)", bn: "অনুমোদন চেইন সেটআপ" },
  templates: { en: "Notice, Letter & SMS Templates (Form #21)", bn: "নোটিশ, পত্র ও এসএমএস টেমপ্লেট" },
  grounds: { en: "Non-Maintainable Grounds & Tags", bn: "অগ্রহণযোগ্যতার ভিত্তি ও ট্যাগ" },
  holidays: { en: "Holiday Calendar & Working Days", bn: "ছুটির তালিকা ও কর্মদিবস" },
};

export function GrievanceSettingsPage({ section }: { section: SettingsSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  // Type form
  const [typeCode, setTypeCode] = useState("");
  const [typeNameEn, setTypeNameEn] = useState("");
  const [typeSla, setTypeSla] = useState("20");

  // SLA Policy form (Form #19)
  const [slaCode, setSlaCode] = useState("");
  const [slaName, setSlaName] = useState("");
  const [slaPrimary, setSlaPrimary] = useState("20");
  const [slaInterim, setSlaInterim] = useState("15");
  const [slaRef, setSlaRef] = useState("");

  // Focal form (Form #20)
  const [fpOffice, setFpOffice] = useState("");
  const [fpGro, setFpGro] = useState("");
  const [fpEmail, setFpEmail] = useState("");

  // Approval chain form (Form #22)
  const [chainName, setChainName] = useState("");
  const [chainApplies, setChainApplies] = useState<ApprovalChainConfig["appliesTo"]>("NORMAL");
  const [chainStepsText, setChainStepsText] = useState("CO, GRO, AUTH");

  // Template form (Form #21)
  const [tplCode, setTplCode] = useState("");
  const [tplTitle, setTplTitle] = useState("");
  const [tplBody, setTplBody] = useState("");

  // Non-maintainable ground form
  const [gCode, setGCode] = useState("");
  const [gLabelEn, setGLabelEn] = useState("");
  const [gClause, setGClause] = useState("");

  // Holiday form
  const [holDate, setHolDate] = useState("2027-04-14");
  const [holNameEn, setHolNameEn] = useState("");

  const openAdd = () => {
    setEditingId(undefined);
    setTypeCode(""); setTypeNameEn(""); setTypeSla("20");
    setSlaCode(""); setSlaName(""); setSlaPrimary("20"); setSlaInterim("15"); setSlaRef("");
    setFpOffice(""); setFpGro(""); setFpEmail("");
    setChainName(""); setChainApplies("NORMAL"); setChainStepsText("CO, GRO, AUTH");
    setTplCode(""); setTplTitle(""); setTplBody("");
    setGCode(""); setGLabelEn(""); setGClause("");
    setHolNameEn("");
    setModalOpen(true);
  };

  const handleSave = async () => {
    const ok = await confirm({ title: `Save changes to ${META[section].en}?`, confirmLabel: "Yes, Save" });
    if (!ok) return;

    if (section === "types") {
      if (!typeCode.trim() || !typeNameEn.trim()) return toast.error("Code and Name are required.");
      saveGrievanceType({
        id: editingId,
        code: typeCode.toUpperCase(),
        nameEn: typeNameEn,
        nameBn: typeNameEn,
        defaultSlaWorkingDays: Number(typeSla) || 20,
        defaultSensitivity: "NORMAL",
        requiresRemedyVerification: true,
        active: true,
      });
    } else if (section === "sla-rules") {
      if (!slaCode.trim() || !slaName.trim()) return toast.error("Track code and name are required.");
      saveSlaPolicy({
        id: editingId ?? `sla-${Date.now().toString(36)}`,
        trackCode: slaCode.toUpperCase(),
        trackName: slaName,
        primaryDays: Number(slaPrimary) || 20,
        interimReplyTriggerDays: Number(slaInterim) || 15,
        escalationLevel1Days: Number(slaPrimary) || 20,
        escalationLevel2Days: (Number(slaPrimary) || 20) + 15,
        workingDaysOnly: true,
        statutoryRef: slaRef || "Cabinet Division GRS 2018",
        active: true,
      });
    } else if (section === "focal-points") {
      if (!fpOffice.trim() || !fpGro.trim()) return toast.error("Office and GRO name are required.");
      saveFocalPoint({
        id: editingId,
        officeId: `OFF-${Date.now().toString().slice(-3)}`,
        officeName: fpOffice,
        groOfficerName: fpGro,
        groEmail: fpEmail || "gro@gov360.gov.bd",
        groPhone: "02-9551100",
        appellateOfficerName: "Dr. Ashraful Haque",
        appellateEmail: "appellate@gov360.gov.bd",
        seaShFocalName: "Adv. Sabina Yasmin",
        active: true,
      });
    } else if (section === "approval-chains") {
      if (!chainName.trim()) return toast.error("Chain name is required.");
      const roles = chainStepsText
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);
      saveApprovalChain({
        id: editingId,
        name: chainName,
        appliesTo: chainApplies,
        steps: roles.map((r, i) => ({
          stepNo: i + 1,
          role: (r as ApprovalChainConfig["steps"][number]["role"]) || "GRO",
          label: `${r} Review`,
          slaHours: 48,
          mandatory: true,
        })),
        active: true,
      });
    } else if (section === "templates") {
      if (!tplCode.trim() || !tplTitle.trim()) return toast.error("Code and Title are required.");
      saveTemplate({
        id: editingId,
        code: tplCode.toUpperCase(),
        titleEn: tplTitle,
        titleBn: tplTitle,
        channel: "NOTICE",
        subjectEn: tplTitle,
        bodyEn: tplBody || tplTitle,
        bodyBn: tplBody || tplTitle,
        active: true,
      });
    } else if (section === "grounds") {
      if (!gCode.trim() || !gLabelEn.trim()) return toast.error("Code and Ground label are required.");
      saveNonMaintainableGround({
        id: editingId,
        code: gCode.toUpperCase(),
        labelEn: gLabelEn,
        labelBn: gLabelEn,
        statutoryClause: gClause || "Cabinet Division GRS Guidelines 2018",
        active: true,
      });
    } else if (section === "holidays") {
      if (!holDate || !holNameEn.trim()) return toast.error("Date and Holiday name required.");
      addHoliday({ date: holDate, nameEn: holNameEn, nameBn: holNameEn, type: "PUBLIC" });
    }
    toast.success("Configuration saved.");
    setModalOpen(false);
    setEditingId(undefined);
  };

  const editBtn = (onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
      title="Edit"
    >
      <Pencil className="size-3.5" />
    </button>
  );

  const typeCols: DataTableColumn<GrievanceTypeConfig>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.code}</span> },
    { key: "nameEn", label: "Category", render: (r) => <span className="text-xs font-bold">{isBn ? r.nameBn : r.nameEn}</span> },
    { key: "defaultSlaWorkingDays", label: "Default SLA", render: (r) => <span className="font-mono text-xs">{r.defaultSlaWorkingDays}d</span> },
    { key: "defaultSensitivity", label: "Sensitivity", render: (r) => <SensitivityBadge level={r.defaultSensitivity} compact /> },
    { key: "actions", label: "Edit", render: (r) => editBtn(() => { setEditingId(r.id); setTypeCode(r.code); setTypeNameEn(r.nameEn); setTypeSla(String(r.defaultSlaWorkingDays)); setModalOpen(true); }) },
  ];

  const slaCols: DataTableColumn<SlaPolicyConfig>[] = [
    { key: "trackCode", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackCode}</span> },
    { key: "trackName", label: "Track", render: (r) => <span className="text-xs font-bold">{r.trackName}</span> },
    { key: "primaryDays", label: "Primary", render: (r) => <span className="font-mono text-xs">{r.primaryDays}d ({r.workingDaysOnly ? "Working" : "Calendar"})</span> },
    { key: "statutoryRef", label: "Statutory Basis", render: (r) => <span className="text-xs text-muted-foreground">{r.statutoryRef}</span> },
    { key: "actions", label: "Edit", render: (r) => editBtn(() => { setEditingId(r.id); setSlaCode(r.trackCode); setSlaName(r.trackName); setSlaPrimary(String(r.primaryDays)); setSlaInterim(String(r.interimReplyTriggerDays)); setSlaRef(r.statutoryRef); setModalOpen(true); }) },
  ];

  const focalCols: DataTableColumn<FocalPointConfig>[] = [
    { key: "officeName", label: "Office", render: (r) => <span className="text-xs font-bold">{r.officeName}</span> },
    { key: "groOfficerName", label: "GRO", render: (r) => <span className="text-xs">{r.groOfficerName} ({r.groEmail})</span> },
    { key: "appellateOfficerName", label: "Appellate", render: (r) => <span className="text-xs">{r.appellateOfficerName}</span> },
    { key: "seaShFocalName", label: "SEA/SH Focal", render: (r) => <span className="text-xs text-rose-700 font-semibold">{r.seaShFocalName}</span> },
    { key: "actions", label: "Edit", render: (r) => editBtn(() => { setEditingId(r.id); setFpOffice(r.officeName); setFpGro(r.groOfficerName); setFpEmail(r.groEmail); setModalOpen(true); }) },
  ];

  const chainCols: DataTableColumn<ApprovalChainConfig>[] = [
    { key: "name", label: "Chain Name", render: (r) => <span className="text-xs font-bold">{r.name}</span> },
    { key: "appliesTo", label: "Applies To", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.appliesTo}</span> },
    { key: "steps", label: "Steps", render: (r) => <span className="text-xs">{r.steps.map((s) => `${s.stepNo}. ${s.role}`).join(" → ")}</span> },
    { key: "actions", label: "Edit", render: (r) => editBtn(() => { setEditingId(r.id); setChainName(r.name); setChainApplies(r.appliesTo); setChainStepsText(r.steps.map((s) => s.role).join(", ")); setModalOpen(true); }) },
  ];

  const tplCols: DataTableColumn<TemplateConfig>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.code}</span> },
    { key: "titleEn", label: "Title", render: (r) => <span className="text-xs font-bold">{isBn ? r.titleBn : r.titleEn}</span> },
    { key: "channel", label: "Channel", render: (r) => <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{r.channel}</span> },
    { key: "bodyEn", label: "Preview", render: (r) => <span className="text-xs text-muted-foreground line-clamp-1">{isBn ? r.bodyBn : r.bodyEn}</span> },
    { key: "actions", label: "Edit", render: (r) => editBtn(() => { setEditingId(r.id); setTplCode(r.code); setTplTitle(r.titleEn); setTplBody(r.bodyEn); setModalOpen(true); }) },
  ];

  const groundCols: DataTableColumn<NonMaintainableGroundConfig>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.code}</span> },
    { key: "labelEn", label: "Statutory Ground", render: (r) => <span className="text-xs font-bold">{isBn ? r.labelBn : r.labelEn}</span> },
    { key: "statutoryClause", label: "Clause", render: (r) => <span className="text-xs text-muted-foreground">{r.statutoryClause}</span> },
    { key: "actions", label: "Edit", render: (r) => editBtn(() => { setEditingId(r.id); setGCode(r.code); setGLabelEn(r.labelEn); setGClause(r.statutoryClause); setModalOpen(true); }) },
  ];

  const holCols: DataTableColumn<HolidayEntry>[] = [
    { key: "date", label: "Date", render: (r) => <span className="font-mono text-xs font-bold">{r.date}</span> },
    { key: "nameEn", label: "Holiday", render: (r) => <span className="text-xs font-bold">{isBn ? r.nameBn : r.nameEn}</span> },
    { key: "type", label: "Type", render: (r) => <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.type}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <button
          type="button"
          onClick={async () => {
            const ok = await confirm({ title: `Delete holiday "${r.nameEn}" (${r.date})?`, confirmLabel: "Yes, Delete", variant: "destructive" });
            if (!ok) return;
            deleteHoliday(r.id);
            toast.info("Holiday removed.");
          }}
          className="inline-flex size-7 items-center justify-center rounded-lg bg-rose-50 text-rose-700 cursor-pointer"
          title="Delete"
        >
          <Trash2 className="size-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "সেটিংস ও প্রশাসন" : "Settings & Admin" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={{ label: "Add New", icon: Plus, onClick: openAdd }}
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "types" && <DataTable data={db.grievanceTypes} columns={typeCols} exportFilename="grievance-types" />}
        {section === "sla-rules" && <DataTable data={db.slaPolicies} columns={slaCols} exportFilename="sla-policies" />}
        {section === "focal-points" && <DataTable data={db.focalPoints} columns={focalCols} exportFilename="focal-points" />}
        {section === "approval-chains" && <DataTable data={db.approvalChains} columns={chainCols} exportFilename="approval-chains" />}
        {section === "templates" && <DataTable data={db.templates} columns={tplCols} exportFilename="templates" />}
        {section === "grounds" && <DataTable data={db.nonMaintainableGrounds} columns={groundCols} exportFilename="non-maintainable-grounds" />}
        {section === "holidays" && <DataTable data={db.holidays} columns={holCols} exportFilename="holidays" />}
      </div>

      <ViewModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={`${editingId ? "Edit" : "Add"} — ${META[section].en}`}
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSave} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save</button>
          </div>
        }
      >
        <div className="space-y-3">
          {section === "types" && (
            <>
              <FormInput label="Code *" value={typeCode} onChange={(e) => setTypeCode(e.target.value)} placeholder="e.g. UTILITY_DELAY" />
              <FormInput label="Name (EN) *" value={typeNameEn} onChange={(e) => setTypeNameEn(e.target.value)} />
              <FormSelect label="Default SLA Working Days" value={typeSla} onChange={(e) => setTypeSla(e.target.value)} options={["10", "15", "20", "30", "45"].map((d) => ({ value: d, label: `${d} working days` }))} />
            </>
          )}
          {section === "sla-rules" && (
            <>
              <FormInput label="Track Code *" value={slaCode} onChange={(e) => setSlaCode(e.target.value)} placeholder="e.g. GRS_FAST" />
              <FormInput label="Track Name *" value={slaName} onChange={(e) => setSlaName(e.target.value)} />
              <div className="grid grid-cols-2 gap-3">
                <FormInput label="Primary Days *" type="number" value={slaPrimary} onChange={(e) => setSlaPrimary(e.target.value)} />
                <FormInput label="Interim Trigger Days" type="number" value={slaInterim} onChange={(e) => setSlaInterim(e.target.value)} />
              </div>
              <FormInput label="Statutory Reference" value={slaRef} onChange={(e) => setSlaRef(e.target.value)} />
            </>
          )}
          {section === "focal-points" && (
            <>
              <FormInput label="Office Name *" value={fpOffice} onChange={(e) => setFpOffice(e.target.value)} />
              <FormInput label="GRO Officer Name *" value={fpGro} onChange={(e) => setFpGro(e.target.value)} />
              <FormInput label="GRO Email" value={fpEmail} onChange={(e) => setFpEmail(e.target.value)} />
            </>
          )}
          {section === "approval-chains" && (
            <>
              <FormInput label="Chain Name *" value={chainName} onChange={(e) => setChainName(e.target.value)} />
              <FormSelect label="Applies To" value={chainApplies} onChange={(e) => setChainApplies(e.target.value as ApprovalChainConfig["appliesTo"])} options={["NORMAL", "SENSITIVE", "WHISTLEBLOWER_2011", "SEA_SH_CONFIDENTIAL", "APPEAL"].map((v) => ({ value: v, label: v }))} />
              <FormInput label="Ordered Role Steps (comma-separated) *" value={chainStepsText} onChange={(e) => setChainStepsText(e.target.value)} placeholder="CO, GRO, AUTH" />
            </>
          )}
          {section === "templates" && (
            <>
              <FormInput label="Code *" value={tplCode} onChange={(e) => setTplCode(e.target.value)} placeholder="e.g. TPL-CLOSE" />
              <FormInput label="Title *" value={tplTitle} onChange={(e) => setTplTitle(e.target.value)} />
              <FormTextarea label="Body *" value={tplBody} onChange={(e) => setTplBody(e.target.value)} rows={3} />
            </>
          )}
          {section === "grounds" && (
            <>
              <FormInput label="Code *" value={gCode} onChange={(e) => setGCode(e.target.value)} placeholder="e.g. OUTSIDE_SCOPE" />
              <FormInput label="Ground Label *" value={gLabelEn} onChange={(e) => setGLabelEn(e.target.value)} />
              <FormInput label="Statutory Clause" value={gClause} onChange={(e) => setGClause(e.target.value)} />
            </>
          )}
          {section === "holidays" && (
            <>
              <FormInput label="Date *" type="date" value={holDate} onChange={(e) => setHolDate(e.target.value)} />
              <FormInput label="Holiday Name (EN) *" value={holNameEn} onChange={(e) => setHolNameEn(e.target.value)} />
            </>
          )}
        </div>
      </ViewModal>
    </div>
  );
}
