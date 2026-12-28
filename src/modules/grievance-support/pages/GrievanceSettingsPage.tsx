import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import {
  addHoliday,
  deleteHoliday,
  saveFocalPoint,
  saveGrievanceType,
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

  // Type form
  const [typeCode, setTypeCode] = useState("");
  const [typeNameEn, setTypeNameEn] = useState("");
  const [typeSla, setTypeSla] = useState("20");

  // Focal form
  const [fpOffice, setFpOffice] = useState("");
  const [fpGro, setFpGro] = useState("");
  const [fpEmail, setFpEmail] = useState("");

  // Template form
  const [tplCode, setTplCode] = useState("");
  const [tplTitle, setTplTitle] = useState("");
  const [tplBody, setTplBody] = useState("");

  // Holiday form
  const [holDate, setHolDate] = useState("2027-04-14");
  const [holNameEn, setHolNameEn] = useState("");

  const handleSave = async () => {
    const ok = await confirm({ title: `Save changes to ${META[section].en}?`, confirmLabel: "Yes, Save" });
    if (!ok) return;
    if (section === "types") {
      if (!typeCode.trim() || !typeNameEn.trim()) return toast.error("Code and Name are required.");
      saveGrievanceType({
        code: typeCode.toUpperCase(),
        nameEn: typeNameEn,
        nameBn: typeNameEn,
        defaultSlaWorkingDays: Number(typeSla) || 20,
        defaultSensitivity: "NORMAL",
        requiresRemedyVerification: true,
        active: true,
      });
      toast.success("Grievance type saved.");
      setTypeCode("");
      setTypeNameEn("");
    } else if (section === "focal-points") {
      if (!fpOffice.trim() || !fpGro.trim()) return toast.error("Office and GRO name are required.");
      saveFocalPoint({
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
      toast.success("Focal point added.");
      setFpOffice("");
      setFpGro("");
      setFpEmail("");
    } else if (section === "templates") {
      if (!tplCode.trim() || !tplTitle.trim()) return toast.error("Code and Title are required.");
      saveTemplate({
        code: tplCode.toUpperCase(),
        titleEn: tplTitle,
        titleBn: tplTitle,
        channel: "NOTICE",
        subjectEn: tplTitle,
        bodyEn: tplBody || tplTitle,
        bodyBn: tplBody || tplTitle,
        active: true,
      });
      toast.success("Template saved.");
      setTplCode("");
      setTplTitle("");
      setTplBody("");
    } else if (section === "holidays") {
      if (!holDate || !holNameEn.trim()) return toast.error("Date and Holiday name required.");
      addHoliday({ date: holDate, nameEn: holNameEn, nameBn: holNameEn, type: "PUBLIC" });
      toast.success("Holiday added.");
      setHolNameEn("");
    }
    setModalOpen(false);
  };

  const canAdd = ["types", "focal-points", "templates", "holidays"].includes(section);

  const typeCols: DataTableColumn<GrievanceTypeConfig>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.code}</span> },
    { key: "nameEn", label: "Category", render: (r) => <span className="text-xs font-bold">{isBn ? r.nameBn : r.nameEn}</span> },
    { key: "defaultSlaWorkingDays", label: "Default SLA", render: (r) => <span className="font-mono text-xs">{r.defaultSlaWorkingDays}d</span> },
    { key: "defaultSensitivity", label: "Sensitivity", render: (r) => <SensitivityBadge level={r.defaultSensitivity} compact /> },
  ];

  const slaCols: DataTableColumn<SlaPolicyConfig>[] = [
    { key: "trackCode", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackCode}</span> },
    { key: "trackName", label: "Track", render: (r) => <span className="text-xs font-bold">{r.trackName}</span> },
    { key: "primaryDays", label: "Primary", render: (r) => <span className="font-mono text-xs">{r.primaryDays}d ({r.workingDaysOnly ? "Working" : "Calendar"})</span> },
    { key: "statutoryRef", label: "Statutory Basis", render: (r) => <span className="text-xs text-muted-foreground">{r.statutoryRef}</span> },
  ];

  const focalCols: DataTableColumn<FocalPointConfig>[] = [
    { key: "officeName", label: "Office", render: (r) => <span className="text-xs font-bold">{r.officeName}</span> },
    { key: "groOfficerName", label: "GRO", render: (r) => <span className="text-xs">{r.groOfficerName} ({r.groEmail})</span> },
    { key: "appellateOfficerName", label: "Appellate", render: (r) => <span className="text-xs">{r.appellateOfficerName}</span> },
    { key: "seaShFocalName", label: "SEA/SH Focal", render: (r) => <span className="text-xs text-rose-700 font-semibold">{r.seaShFocalName}</span> },
  ];

  const chainCols: DataTableColumn<ApprovalChainConfig>[] = [
    { key: "name", label: "Chain Name", render: (r) => <span className="text-xs font-bold">{r.name}</span> },
    { key: "appliesTo", label: "Applies To", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.appliesTo}</span> },
    { key: "steps", label: "Steps", render: (r) => <span className="text-xs">{r.steps.map((s) => `${s.stepNo}. ${s.role}`).join(" → ")}</span> },
  ];

  const tplCols: DataTableColumn<TemplateConfig>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.code}</span> },
    { key: "titleEn", label: "Title", render: (r) => <span className="text-xs font-bold">{isBn ? r.titleBn : r.titleEn}</span> },
    { key: "channel", label: "Channel", render: (r) => <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{r.channel}</span> },
    { key: "bodyEn", label: "Preview", render: (r) => <span className="text-xs text-muted-foreground line-clamp-1">{isBn ? r.bodyBn : r.bodyEn}</span> },
  ];

  const groundCols: DataTableColumn<NonMaintainableGroundConfig>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.code}</span> },
    { key: "labelEn", label: "Statutory Ground", render: (r) => <span className="text-xs font-bold">{isBn ? r.labelBn : r.labelEn}</span> },
    { key: "statutoryClause", label: "Clause", render: (r) => <span className="text-xs text-muted-foreground">{r.statutoryClause}</span> },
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
        primaryAction={
          canAdd
            ? { label: "Add New", icon: Plus, onClick: () => setModalOpen(true) }
            : undefined
        }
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
        title={META[section].en}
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
          {section === "focal-points" && (
            <>
              <FormInput label="Office Name *" value={fpOffice} onChange={(e) => setFpOffice(e.target.value)} />
              <FormInput label="GRO Officer Name *" value={fpGro} onChange={(e) => setFpGro(e.target.value)} />
              <FormInput label="GRO Email" value={fpEmail} onChange={(e) => setFpEmail(e.target.value)} />
            </>
          )}
          {section === "templates" && (
            <>
              <FormInput label="Code *" value={tplCode} onChange={(e) => setTplCode(e.target.value)} placeholder="e.g. TPL-CLOSE" />
              <FormInput label="Title *" value={tplTitle} onChange={(e) => setTplTitle(e.target.value)} />
              <FormTextarea label="Body *" value={tplBody} onChange={(e) => setTplBody(e.target.value)} rows={3} />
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
