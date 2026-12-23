import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { useCspDb } from "../../hooks/useCspDb";
import { appendCspAuditLog, updateCspDb } from "../../services/mockCspDb";
import type { DynamicFieldDef, ServiceDefinition } from "../../types/cspTypes";
import { useAppStore } from "@/stores/useAppStore";

export type CspCatalogueMode =
  | "SERVICES"
  | "CATEGORIES"
  | "CHARTER"
  | "FORM_BUILDER"
  | "CHECKLISTS"
  | "FEES";

const META: Record<CspCatalogueMode, { en: string; bn: string }> = {
  SERVICES: { en: "All Services", bn: "সব সেবা" },
  CATEGORIES: { en: "Service Categories", bn: "সেবার শ্রেণি" },
  CHARTER: { en: "Citizen Charter (7-Column)", bn: "সেবা প্রদান প্রতিশ্রুতি (৭ কলাম)" },
  FORM_BUILDER: { en: "Service Forms (Form Builder)", bn: "সেবা ফরম বিল্ডার" },
  CHECKLISTS: { en: "Document Checklists", bn: "কাগজপত্রের তালিকা" },
  FEES: { en: "Fee Schedule", bn: "ফি তালিকা" },
};

interface ServiceCataloguePageProps {
  mode: CspCatalogueMode;
  onNavigate: (to: string) => void;
}

export function ServiceCataloguePage({ mode, onNavigate }: ServiceCataloguePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useCspDb();
  const canEdit = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";

  const [selectedServiceId, setSelectedServiceId] = useState(db.services[0]?.id || "");
  const [builderEditingId, setBuilderEditingId] = useState<string | null>(null);
  const [previewFormSrv, setPreviewFormSrv] = useState<ServiceDefinition | null>(null);
  const [addFieldOpen, setAddFieldOpen] = useState(false);
  const [fieldLabelEn, setFieldLabelEn] = useState("");
  const [fieldLabelBn, setFieldLabelBn] = useState("");
  const [fieldKey, setFieldKey] = useState("");
  const [fieldType, setFieldType] = useState<DynamicFieldDef["type"]>("text");
  const [fieldRequired, setFieldRequired] = useState(true);
  const [fieldOptionsRaw, setFieldOptionsRaw] = useState("");
  // Phase 9: Create Service, Category & Checklist modal states
  const [addServiceOpen, setAddServiceOpen] = useState(false);
  const [srvCode, setSrvCode] = useState("");
  const [srvNameEn, setSrvNameEn] = useState("");
  const [srvNameBn, setSrvNameBn] = useState("");
  const [srvCategoryId, setSrvCategoryId] = useState(db.categories[0]?.id || "");
  const [srvSla, setSrvSla] = useState("7");
  const [srvBaseFee, setSrvBaseFee] = useState("500");
  const [srvVat, setSrvVat] = useState("15");
  const [srvTiming, setSrvTiming] = useState<ServiceDefinition["paymentTiming"]>("AT_APPLICATION");
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [catCode, setCatCode] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catNameBn, setCatNameBn] = useState("");
  const [addCheckOpen, setAddCheckOpen] = useState(false);
  const [checkNameEn, setCheckNameEn] = useState("");
  const [checkNameBn, setCheckNameBn] = useState("");
  const [checkRequired, setCheckRequired] = useState(true);

  const selectedService = db.services.find((s) => s.id === selectedServiceId) || db.services[0];
  const meta = META[mode];

  const handleAddField = () => {
    if (!canEdit || !selectedService) return;
    if (!fieldLabelEn.trim() || !fieldKey.trim()) {
      toast.error("Field label and key are required.");
      return;
    }
    const normalizedKey = fieldKey.trim().replace(/\s+/g, "_");
    if (selectedService.customFields.some((f) => f.key === normalizedKey)) {
      toast.error(`Field key "${normalizedKey}" already exists on this service.`);
      return;
    }
    const options =
      fieldType === "select"
        ? fieldOptionsRaw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .map((label) => ({
              value: label.toUpperCase().replace(/\s+/g, "_"),
              labelEn: label,
              labelBn: label,
            }))
        : undefined;
    if (fieldType === "select" && (!options || options.length === 0)) {
      toast.error("Please provide at least one option for a Dropdown (Select) field.");
      return;
    }
    const newField: DynamicFieldDef = {
      id: `cf-${Date.now()}`,
      key: fieldKey.trim().replace(/\s+/g, "_"),
      labelEn: fieldLabelEn.trim(),
      labelBn: fieldLabelBn.trim() || fieldLabelEn.trim(),
      type: fieldType,
      required: fieldRequired,
      options,
    };
    updateCspDb((curr) => ({
      ...curr,
      services: curr.services.map((s) =>
        s.id === selectedService.id
          ? { ...s, customFields: [...s.customFields, newField] }
          : s,
      ),
    }));
    toast.success(`Added field "${newField.labelEn}" to ${selectedService.nameEn}.`);
    setFieldLabelEn("");
    setFieldLabelBn("");
    setFieldKey("");
    setFieldOptionsRaw("");
    setAddFieldOpen(false);
  };

  const handleMoveField = (idx: number, dir: -1 | 1) => {
    if (!canEdit || !selectedService) return;
    const target = idx + dir;
    if (target < 0 || target >= selectedService.customFields.length) return;
    updateCspDb((curr) => ({
      ...curr,
      services: curr.services.map((s) => {
        if (s.id !== selectedService.id) return s;
        const copy = [...s.customFields];
        const [item] = copy.splice(idx, 1);
        copy.splice(target, 0, item);
        return { ...s, customFields: copy };
      }),
    }));
  };

  const handleAddService = () => {
    if (!canEdit) return;
    if (!srvCode.trim() || !srvNameEn.trim()) {
      toast.error("Service code and English name are required.");
      return;
    }
    const normalizedCode = srvCode.trim().toUpperCase();
    if (db.services.some((s) => s.code.toUpperCase() === normalizedCode)) {
      toast.error(`Service code "${normalizedCode}" already exists.`);
      return;
    }
    const baseFee = Number(srvBaseFee);
    const slaDays = Number(srvSla);
    const vat = Number(srvVat);
    if (Number.isNaN(baseFee) || baseFee < 0) {
      toast.error("Base fee cannot be negative.");
      return;
    }
    if (Number.isNaN(vat) || vat < 0 || vat > 100) {
      toast.error("VAT must be between 0% and 100%.");
      return;
    }
    if (Number.isNaN(slaDays) || slaDays < 1) {
      toast.error("SLA working days must be at least 1.");
      return;
    }
    const newSrv: ServiceDefinition = {
      id: `srv-${Date.now()}`,
      code: srvCode.trim().toUpperCase(),
      nameEn: srvNameEn.trim(),
      nameBn: srvNameBn.trim() || srvNameEn.trim(),
      categoryId: srvCategoryId || db.categories[0]?.id || "cat-general",
      recipientTypes: ["G2C"],
      descriptionEn: `${srvNameEn.trim()} service configured via Admin Catalogue.`,
      descriptionBn: `${srvNameBn.trim() || srvNameEn.trim()} সেবা।`,
      eligibilityRulesEn: ["Valid NID holder within service jurisdiction."],
      eligibilityRulesBn: ["বৈধ জাতীয় পরিচয়পত্রধারী নাগরিক।"],
      feeType: baseFee > 0 ? "FIXED" : "FREE",
      baseFee,
      vatPercent: vat,
      paymentTiming: srvTiming,
      slaWorkingDays: slaDays,
      pauseSlaOnQuery: true,
      inspectionRequired: false,
      customFields: [],
      documentChecklist: [],
      charter: {
        serviceId: "",
        deliveryMethodEn: "Online / Counter",
        deliveryMethodBn: "অনলাইন / কাউন্টার",
        requiredDocsAndSourceEn: "As per checklist",
        requiredDocsAndSourceBn: "চেকলিস্ট অনুযায়ী",
        feeAndPaymentMethodEn: baseFee > 0 ? `BDT ${baseFee} + ${vat}% VAT` : "Free",
        feeAndPaymentMethodBn: baseFee > 0 ? `৳${baseFee} + ${vat}% ভ্যাট` : "বিনামূল্যে",
        timeLimitTextEn: `${slaDays} Working Days`,
        timeLimitTextBn: `${slaDays} কর্মদিবস`,
        responsibleOfficerName: "Section Officer",
        designationEn: "Section Officer",
        designationBn: "শাখা কর্মকর্তা",
        phone: "333",
        email: "support@gov360.local",
        grievanceContact: "Joint Secretary (Admin) • 333",
      },
      status: "ACTIVE",
      effectiveFrom: new Date().toISOString().slice(0, 10),
    };
    newSrv.charter.serviceId = newSrv.id;
    updateCspDb((curr) =>
      appendCspAuditLog(
        { ...curr, services: [newSrv, ...curr.services] },
        {
          actorName: activeRole,
          actorRole: activeRole,
          action: "SERVICE_CREATED",
          entityType: "SERVICE",
          entityRef: newSrv.code,
          summary: `Created service "${newSrv.nameEn}" (SLA: ${slaDays}d, Fee: BDT ${baseFee}).`,
        },
      ),
    );
    toast.success(`Created service "${newSrv.nameEn}".`);
    setSrvCode("");
    setSrvNameEn("");
    setSrvNameBn("");
    setAddServiceOpen(false);
  };

  const handleAddCategory = () => {
    if (!canEdit) return;
    if (!catCode.trim() || !catNameEn.trim()) {
      toast.error("Category code and name are required.");
      return;
    }
    updateCspDb((curr) => ({
      ...curr,
      categories: [
        ...curr.categories,
        {
          id: `cat-${Date.now()}`,
          code: catCode.trim().toUpperCase(),
          nameEn: catNameEn.trim(),
          nameBn: catNameBn.trim() || catNameEn.trim(),
          descriptionEn: `${catNameEn.trim()} category`,
          descriptionBn: `${catNameBn.trim() || catNameEn.trim()} শ্রেণি`,
        },
      ],
    }));
    toast.success(`Created category "${catNameEn.trim()}".`);
    setCatCode("");
    setCatNameEn("");
    setCatNameBn("");
    setAddCatOpen(false);
  };

  const handleAddChecklist = () => {
    if (!canEdit || !selectedService) return;
    if (!checkNameEn.trim()) {
      toast.error("Document name is required.");
      return;
    }
    updateCspDb((curr) => ({
      ...curr,
      services: curr.services.map((s) =>
        s.id === selectedService.id
          ? {
              ...s,
              documentChecklist: [
                ...s.documentChecklist,
                {
                  id: `doc-${Date.now()}`,
                  nameEn: checkNameEn.trim(),
                  nameBn: checkNameBn.trim() || checkNameEn.trim(),
                  required: checkRequired,
                  allowedTypes: "PDF/JPG/PNG ≤ 2MB",
                  maxSizeMb: 2,
                },
              ],
            }
          : s,
      ),
    }));
    toast.success(`Added checklist item "${checkNameEn.trim()}".`);
    setCheckNameEn("");
    setCheckNameBn("");
    setAddCheckOpen(false);
  };

  const serviceCols: DataTableColumn<ServiceDefinition>[] = [
    { key: "code", label: "Code", accessor: (s) => s.code, render: (s) => <span className="font-bold text-primary tabular-nums">{s.code}</span> },
    { key: "name", label: isBn ? "সেবার নাম" : "Service Name", accessor: (s) => s.nameEn, render: (s) => <span className="font-bold text-foreground">{isBn ? s.nameBn : s.nameEn}</span> },
    { key: "recipient", label: "Type", accessor: (s) => s.recipientTypes.join(", "), render: (s) => <span className="text-[10.5px] font-bold">{s.recipientTypes.join(" / ")}</span> },
    { key: "sla", label: "SLA", accessor: (s) => s.slaWorkingDays, render: (s) => <span className="tabular-nums">{s.slaWorkingDays}d</span> },
    { key: "fee", label: "Base Fee", accessor: (s) => s.baseFee, render: (s) => <span className="tabular-nums font-semibold">৳ {s.baseFee.toLocaleString()}</span> },
    { key: "status", label: "Status", accessor: (s) => s.status, render: (s) => <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">{s.status}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "নাগরিক সেবা" : "Citizen Services", onClick: () => onNavigate("/citizen-services/dashboard") },
          { label: isBn ? "সেবার তালিকা" : "Service Catalogue" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          mode === "CHARTER"
            ? { label: isBn ? "প্রিন্ট প্রতিশ্রুতি" : "Print Charter", icon: Printer, onClick: () => window.print() }
            : mode === "FORM_BUILDER" && builderEditingId && canEdit
              ? { label: isBn ? "নতুন ফিল্ড যোগ" : "Add Form Field", icon: Plus, onClick: () => setAddFieldOpen(true) }
              : mode === "SERVICES" && canEdit
                ? { label: isBn ? "নতুন সেবা" : "Create Service", icon: Plus, onClick: () => setAddServiceOpen(true) }
                : mode === "CATEGORIES" && canEdit
                  ? { label: isBn ? "নতুন শ্রেণি" : "Add Category", icon: Plus, onClick: () => setAddCatOpen(true) }
                  : mode === "CHECKLISTS" && canEdit
                    ? { label: isBn ? "নতুন কাগজপত্র" : "Add Checklist Item", icon: Plus, onClick: () => setAddCheckOpen(true) }
                    : undefined
        }
      />

      {mode === "SERVICES" && (
        <DataTable columns={serviceCols} data={db.services} exportFilename="csp-services" />
      )}

      {mode === "CATEGORIES" && (
        <DataTable
          columns={[
            { key: "code", label: "Code", accessor: (c) => c.code, render: (c) => <span className="font-bold text-primary">{c.code}</span> },
            { key: "name", label: "Category Name", accessor: (c) => c.nameEn, render: (c) => <span className="font-bold">{isBn ? c.nameBn : c.nameEn}</span> },
            { key: "desc", label: "Description", accessor: (c) => c.descriptionEn, render: (c) => <span className="text-muted-foreground">{isBn ? c.descriptionBn : c.descriptionEn}</span> },
          ]}
          data={db.categories}
          exportFilename="csp-categories"
        />
      )}

      {mode === "CHARTER" && (
        <div className="a4-printable rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-border/70 text-center space-y-1">
            <img src="/images/bangladesh-gov-logo.png" alt="BD Gov" className="size-11 mx-auto object-contain" />
            <h2 className="text-sm font-extrabold text-foreground">
              {isBn ? "নাগরিক সেবা প্রদান প্রতিশ্রুতি (৭ কলাম ছক)" : "Official Citizen Charter (Cabinet Division 7-Column Format)"}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] border-collapse">
              <thead className="bg-muted/50 text-[10px] font-extrabold uppercase tracking-wider text-foreground">
                <tr>
                  <th className="border border-border/70 p-2.5 text-center w-10">SL</th>
                  <th className="border border-border/70 p-2.5 text-left">{isBn ? "সেবার নাম" : "Service Name"}</th>
                  <th className="border border-border/70 p-2.5 text-left">{isBn ? "সেবা প্রদান পদ্ধতি" : "Delivery Method"}</th>
                  <th className="border border-border/70 p-2.5 text-left">{isBn ? "প্রয়োজনীয় কাগজপত্র ও প্রাপ্তিস্থান" : "Required Docs & Source"}</th>
                  <th className="border border-border/70 p-2.5 text-left">{isBn ? "সেবার মূল্য ও পরিশোধ পদ্ধতি" : "Fee & Payment Method"}</th>
                  <th className="border border-border/70 p-2.5 text-left">{isBn ? "সময়সীমা (কার্যদিবস)" : "SLA Time Limit"}</th>
                  <th className="border border-border/70 p-2.5 text-left">{isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা ও যোগাযোগ" : "Responsible Officer & Contact"}</th>
                </tr>
              </thead>
              <tbody>
                {db.services.map((srv, idx) => (
                  <tr key={srv.id} className="align-top even:bg-muted/15">
                    <td className="border border-border/70 p-2.5 text-center font-bold">{idx + 1}</td>
                    <td className="border border-border/70 p-2.5 font-bold text-primary">{isBn ? srv.nameBn : srv.nameEn}</td>
                    <td className="border border-border/70 p-2.5">{isBn ? srv.charter.deliveryMethodBn : srv.charter.deliveryMethodEn}</td>
                    <td className="border border-border/70 p-2.5">{isBn ? srv.charter.requiredDocsAndSourceBn : srv.charter.requiredDocsAndSourceEn}</td>
                    <td className="border border-border/70 p-2.5">{isBn ? srv.charter.feeAndPaymentMethodBn : srv.charter.feeAndPaymentMethodEn}</td>
                    <td className="border border-border/70 p-2.5 font-semibold">{isBn ? srv.charter.timeLimitTextBn : srv.charter.timeLimitTextEn}</td>
                    <td className="border border-border/70 p-2.5">
                      <div className="font-bold">{srv.charter.responsibleOfficerName}</div>
                      <div className="text-muted-foreground">{isBn ? srv.charter.designationBn : srv.charter.designationEn}</div>
                      <div className="tabular-nums">{srv.charter.phone} • {srv.charter.email}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 text-[10.5px] text-muted-foreground border-t border-border/70">
            <strong>GRS Focal Point:</strong> Joint Secretary (Admin) • Helpline: 333
            <PrintMetaFooter classification="PUBLIC CITIZEN CHARTER" />
          </div>
        </div>
      )}

      {mode === "FORM_BUILDER" && (
        !builderEditingId ? (
          <DataTable
            columns={[
              { key: "code", label: "Code", accessor: (s) => s.code, render: (s) => <span className="font-bold text-primary tabular-nums">{s.code}</span> },
              { key: "name", label: isBn ? "ফরম / সেবার নাম" : "Service Form Name", accessor: (s) => s.nameEn, render: (s) => <span className="font-bold text-foreground">{isBn ? s.nameBn : s.nameEn}</span> },
              { key: "fields", label: isBn ? "মোট ফিল্ড" : "Total Fields", accessor: (s) => s.customFields.length, render: (s) => <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold tabular-nums">{s.customFields.length} fields</span> },
              { key: "status", label: "Status", accessor: (s) => s.status, render: (s) => <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">{s.status}</span> },
              {
                key: "actions",
                label: isBn ? "কার্যক্রম" : "Actions",
                accessor: (s) => s.id,
                render: (s) => (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewFormSrv(s);
                      }}
                      className="h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="size-3" />
                      {isBn ? "ভিউ" : "View"}
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedServiceId(s.id);
                          setBuilderEditingId(s.id);
                        }}
                        className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="size-3" />
                        {isBn ? "এডিট" : "Edit"}
                      </button>
                    )}
                  </div>
                ),
              },
            ]}
            data={db.services}
            exportFilename="csp-service-forms"
          />
        ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setBuilderEditingId(null)}
              className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="size-3.5" />
              {isBn ? "ফর্ম তালিকায় ফিরুন" : "Back to Forms List"}
            </button>
            {selectedService && (
              <button
                type="button"
                onClick={() => {
                  setPreviewFormSrv(selectedService);
                }}
                className="h-8 px-3 rounded-lg border border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="size-3.5" />
                {isBn ? "ফর্ম প্রিভিউ" : "Preview Form"}
              </button>
            )}
          </div>
          {selectedService && (
            <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
              <div className="px-5 py-3 border-b border-border/70 bg-muted/35 text-xs font-extrabold">
                {selectedService.nameEn} — {selectedService.customFields.length} Custom Field(s)
              </div>
              <div className="divide-y divide-border/60">
                {selectedService.customFields.map((f, i) => (
                  <div key={f.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-bold text-foreground">
                        {i + 1}. {isBn ? f.labelBn : f.labelEn}
                      </span>
                      {f.required && <span className="text-destructive ml-1">*</span>}
                      <span className="block text-[10px] text-muted-foreground font-mono">
                        key: {f.key} • type: {f.type}
                      </span>
                    </div>
                    {canEdit && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveField(i, -1)}
                          disabled={i === 0}
                          className="size-7 rounded-md border border-border hover:bg-muted grid place-items-center cursor-pointer disabled:opacity-40"
                          aria-label="Move up"
                        >
                          <ArrowUp className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveField(i, 1)}
                          disabled={i === selectedService.customFields.length - 1}
                          className="size-7 rounded-md border border-border hover:bg-muted grid place-items-center cursor-pointer disabled:opacity-40"
                          aria-label="Move down"
                        >
                          <ArrowDown className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateCspDb((curr) => ({
                              ...curr,
                              services: curr.services.map((s) =>
                                s.id === selectedService.id
                                  ? { ...s, customFields: s.customFields.filter((x) => x.id !== f.id) }
                                  : s,
                              ),
                            }));
                            toast.success(`Removed field "${f.labelEn}".`);
                          }}
                          className="size-7 rounded-md border border-destructive/25 text-destructive hover:bg-destructive/10 grid place-items-center cursor-pointer"
                          aria-label={`Remove ${f.labelEn}`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        )
      )}

      {/* Authentic Government of Bangladesh Printable A4 Form Preview */}
      <ViewModal
        open={Boolean(previewFormSrv)}
        onOpenChange={(open) => !open && setPreviewFormSrv(null)}
        title={previewFormSrv ? (isBn ? previewFormSrv.nameBn : previewFormSrv.nameEn) : "Form Preview"}
        subtitle={
          previewFormSrv
            ? `${previewFormSrv.code} • ${previewFormSrv.customFields.length} field(s) • Official Printable Application Form`
            : undefined
        }
        size="xl"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="size-3.5" />
              {isBn ? "ফর্ম প্রিন্ট করুন" : "Print Form"}
            </button>
            <button
              type="button"
              onClick={() => setPreviewFormSrv(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              {isBn ? "বন্ধ করুন" : "Close"}
            </button>
          </div>
        }
      >
        {previewFormSrv && (
          <div className="printable-a4 bg-white text-slate-900 border border-slate-300 shadow-sm rounded-sm p-6 sm:p-8 max-w-4xl mx-auto space-y-5 text-[11.5px] leading-snug">
            {/* Official Government Header + Attach Photograph Box */}
            <div className="relative flex items-start justify-center min-h-[100px]">
              <div className="text-center space-y-0.5 px-24">
                <img
                  src="/images/bangladesh-gov-logo.png"
                  alt="Government of Bangladesh"
                  className="size-12 mx-auto object-contain mb-1"
                />
                <div className="text-[14px] font-extrabold tracking-tight text-slate-900">
                  {isBn ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার" : "Government of the People's Republic of Bangladesh"}
                </div>
                <div className="text-[11px] font-semibold text-slate-700">
                  {isBn ? "পাকিজা গভ৩৬০ • নাগরিক সেবা পোর্টাল" : "Pakiza Gov360 • Citizen Services Portal"}
                </div>
                <div className="text-[10px] text-slate-500">
                  Form Code: <span className="font-mono font-bold text-slate-800">{previewFormSrv.code}</span> • SLA: {previewFormSrv.slaWorkingDays} Working Days
                </div>
                <div className="text-[12.5px] font-extrabold uppercase tracking-wide text-slate-900 pt-1 underline underline-offset-4">
                  {isBn ? `${previewFormSrv.nameBn} — আবেদন ফরম` : `${previewFormSrv.nameEn} — Application Form`}
                </div>
              </div>
              <div className="absolute right-0 top-0 w-[86px] h-[102px] border-[1.5px] border-slate-800 flex items-center justify-center text-center text-[9.5px] font-semibold text-slate-600 p-1.5 leading-tight">
                {isBn ? "পাসপোর্ট সাইজের ছবি সংযুক্ত করুন" : "Attach Photograph"}
              </div>
            </div>

            {/* Section 1: Applicant & Address Information */}
            <div className="border-[1.5px] border-slate-800">
              <div className="border-b-[1.5px] border-slate-800 bg-slate-100 px-3 py-1 font-extrabold text-[11px] uppercase tracking-wide">
                {isBn ? "১. আবেদনকারীর সাধারণ তথ্য ও ঠিকানা" : "1. Applicant Information & Address"}
              </div>
              <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {[
                  [isBn ? "পূর্ণ নাম" : "Applicant Name", ""],
                  [isBn ? "জাতীয় পরিচয়পত্র (NID)" : "National ID (NID)", ""],
                  [isBn ? "পিতার নাম" : "Father's Name", ""],
                  [isBn ? "মাতার নাম" : "Mother's Name", ""],
                  [isBn ? "জন্ম তারিখ" : "Date of Birth", ""],
                  [isBn ? "মোবাইল নম্বর" : "Mobile Number", ""],
                  [isBn ? "ই-মেইল" : "Email Address", ""],
                  [isBn ? "বিভাগ / জেলা" : "Division / District", ""],
                  [isBn ? "থানা / উপজেলা" : "Thana / Upazila", ""],
                  [isBn ? "ওয়ার্ড / ইউনিয়ন" : "Ward / Union", ""],
                ].map(([label]) => (
                  <div key={label} className="flex items-end gap-2">
                    <span className="font-semibold text-slate-800 shrink-0 min-w-[115px]">
                      {label}
                    </span>
                    <span className="font-bold">:</span>
                    <span className="flex-1 border-b border-dotted border-slate-600 h-4" />
                  </div>
                ))}
                <div className="sm:col-span-2 flex items-end gap-2 pt-0.5">
                  <span className="font-semibold text-slate-800 shrink-0 min-w-[115px]">
                    {isBn ? "পূর্ণ ঠিকানা" : "Full Address"}
                  </span>
                  <span className="font-bold">:</span>
                  <span className="flex-1 border-b border-dotted border-slate-600 h-4" />
                </div>
              </div>
            </div>

            {/* Section 2: Service-Specific Information (dynamic from Form Builder) */}
            <div className="border-[1.5px] border-slate-800">
              <div className="border-b-[1.5px] border-slate-800 bg-slate-100 px-3 py-1 font-extrabold text-[11px] uppercase tracking-wide">
                {isBn ? "২. সেবা সংক্রান্ত নির্দিষ্ট তথ্য" : "2. Service-Specific Details"}
              </div>
              {previewFormSrv.customFields.length === 0 ? (
                <div className="p-4 text-center text-slate-500 italic">
                  {isBn ? "কোনো অতিরিক্ত ফিল্ড যোগ করা হয়নি।" : "No service-specific fields configured yet."}
                </div>
              ) : (
                <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                  {previewFormSrv.customFields.map((f) => {
                    const label = isBn ? f.labelBn : f.labelEn;
                    const isWide = f.type === "textarea" || (f.type === "select" && (f.options?.length || 0) > 2);
                    return (
                      <div
                        key={f.id}
                        className={`${isWide ? "sm:col-span-2" : ""} ${f.type === "textarea" ? "space-y-1.5" : "flex items-end gap-2"}`}
                      >
                        <div className={`font-semibold text-slate-800 ${f.type === "textarea" ? "" : "shrink-0 min-w-[135px] max-w-[175px]"}`}>
                          {label}
                          {f.required && <span className="text-red-600 ml-0.5">*</span>}
                          {f.type === "textarea" && <span className="font-bold ml-1">:</span>}
                        </div>
                        {f.type !== "textarea" && <span className="font-bold">:</span>}
                        {f.type === "select" ? (
                          <div className="flex flex-wrap items-center gap-3 pb-0.5">
                            {(f.options || []).map((opt) => (
                              <span key={opt.value} className="inline-flex items-center gap-1.5 text-[11px]">
                                <span className="size-3.5 border-[1.5px] border-slate-800 inline-block bg-white" />
                                <span>{isBn ? opt.labelBn : opt.labelEn}</span>
                              </span>
                            ))}
                          </div>
                        ) : f.type === "checkbox" ? (
                          <div className="flex items-center gap-4 pb-0.5">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="size-3.5 border-[1.5px] border-slate-800 inline-block bg-white" />
                              {isBn ? "হ্যাঁ" : "Yes"}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="size-3.5 border-[1.5px] border-slate-800 inline-block bg-white" />
                              {isBn ? "না" : "No"}
                            </span>
                          </div>
                        ) : f.type === "textarea" ? (
                          <div className="space-y-3 pt-1">
                            <div className="border-b border-dotted border-slate-600 h-3" />
                            <div className="border-b border-dotted border-slate-600 h-3" />
                          </div>
                        ) : (
                          <span className="flex-1 border-b border-dotted border-slate-600 h-4 text-[10px] text-slate-400">
                            {f.type === "date" ? "DD / MM / YYYY" : f.placeholderEn || ""}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Section 3: Required Documents Table */}
            <div className="border-[1.5px] border-slate-800">
              <div className="border-b-[1.5px] border-slate-800 bg-slate-100 px-3 py-1 font-extrabold text-[11px] uppercase tracking-wide">
                {isBn ? "৩. সংযুক্ত প্রয়োজনীয় কাগজপত্রের তালিকা" : "3. Required Documents Checklist"}
              </div>
              <table className="w-full border-collapse text-[10.5px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="border border-slate-700 px-2 py-1 text-center w-10">SL</th>
                    <th className="border border-slate-700 px-2 py-1 text-left">{isBn ? "কাগজপত্রের নাম" : "DOCUMENT NAME"}</th>
                    <th className="border border-slate-700 px-2 py-1 text-center w-24">{isBn ? "বাধ্যতামূলক" : "REQUIRED"}</th>
                    <th className="border border-slate-700 px-2 py-1 text-center w-20">{isBn ? "সংযুক্ত" : "ATTACHED"}</th>
                  </tr>
                </thead>
                <tbody>
                  {previewFormSrv.documentChecklist.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="border border-slate-700 px-2 py-2 text-center text-slate-500">
                        No documents listed.
                      </td>
                    </tr>
                  ) : (
                    previewFormSrv.documentChecklist.map((doc, idx) => (
                      <tr key={doc.id}>
                        <td className="border border-slate-700 px-2 py-1 text-center">{idx + 1}</td>
                        <td className="border border-slate-700 px-2 py-1">{isBn ? doc.nameBn : doc.nameEn}</td>
                        <td className="border border-slate-700 px-2 py-1 text-center">{doc.required ? (isBn ? "হ্যাঁ" : "Yes") : (isBn ? "ঐচ্ছিক" : "Optional")}</td>
                        <td className="border border-slate-700 px-2 py-1 text-center">
                          <span className="size-3.5 border-[1.5px] border-slate-800 inline-block" />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Section 4: Declaration & Signature */}
            <div className="pt-2 space-y-5">
              <p className="text-[10.5px] text-slate-700 italic">
                {isBn
                  ? "ঘোষণা: আমি এতদ্বারা ঘোষণা করছি যে, এই ফরমে প্রদত্ত সকল তথ্য ও সংযুক্ত কাগজপত্র আমার জ্ঞান ও বিশ্বাসমতে সম্পূর্ণ সত্য ও সঠিক।"
                  : "Declaration: I hereby declare that all information provided in this form and all attached documents are true and accurate to the best of my knowledge."}
              </p>
              <div className="flex items-end justify-between gap-8 pt-4">
                <div className="w-44 text-center">
                  <div className="border-t border-dotted border-slate-700 pt-1 text-[10.5px] font-semibold">
                    {isBn ? "তারিখ" : "Date"}
                  </div>
                </div>
                <div className="w-56 text-center">
                  <div className="border-t border-dotted border-slate-700 pt-1 text-[10.5px] font-semibold">
                    {isBn ? "আবেদনকারীর স্বাক্ষর" : "Applicant's Signature"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </ViewModal>

      {mode === "CHECKLISTS" && (
        <DataTable
          columns={[
            { key: "service", label: "Service", accessor: (r) => r.serviceName, render: (r) => <span className="font-semibold text-primary">{r.serviceName}</span> },
            { key: "doc", label: "Document Name", accessor: (r) => r.nameEn, render: (r) => <span className="font-bold">{isBn ? r.nameBn : r.nameEn}</span> },
            { key: "req", label: "Required", accessor: (r) => String(r.required), render: (r) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.required ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>{r.required ? "Mandatory" : "Optional"}</span> },
            { key: "fmt", label: "Format / Limit", accessor: (r) => r.allowedTypes, render: (r) => <span className="text-muted-foreground">{r.allowedTypes}</span> },
          ]}
          data={db.services.flatMap((s) =>
            s.documentChecklist.map((d) => ({ ...d, serviceName: isBn ? s.nameBn : s.nameEn })),
          )}
          exportFilename="csp-document-checklists"
        />
      )}

      {mode === "FEES" && (
        <DataTable
          columns={[
            { key: "service", label: "Service", accessor: (s) => s.nameEn, render: (s) => <span className="font-bold text-foreground">{isBn ? s.nameBn : s.nameEn}</span> },
            { key: "feeType", label: "Fee Type", accessor: (s) => s.feeType, render: (s) => <span className="text-[10.5px] font-bold text-primary">{s.feeType}</span> },
            { key: "base", label: "Base Fee", accessor: (s) => s.baseFee, render: (s) => <span className="tabular-nums font-bold">৳ {s.baseFee.toLocaleString()}</span> },
            { key: "vat", label: "VAT %", accessor: (s) => s.vatPercent, render: (s) => <span className="tabular-nums">{s.vatPercent}%</span> },
            { key: "timing", label: "Payment Timing", accessor: (s) => s.paymentTiming, render: (s) => <span className="text-[10.5px] text-muted-foreground">{s.paymentTiming.replace(/_/g, " ")}</span> },
          ]}
          data={db.services}
          exportFilename="csp-fee-schedule"
        />
      )}

      <ViewModal
        open={addFieldOpen}
        onOpenChange={setAddFieldOpen}
        title="Add Custom Form Field"
        subtitle={selectedService?.nameEn}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setAddFieldOpen(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleAddField} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Add Field</button>
          </>
        }
      >
        <div className="space-y-3.5">
          <FormInput label="Field Label (EN)" required value={fieldLabelEn} onChange={(e) => setFieldLabelEn(e.target.value)} placeholder="e.g. Trade License Category" />
          <FormInput label="Field Label (BN)" value={fieldLabelBn} onChange={(e) => setFieldLabelBn(e.target.value)} placeholder="যেমন: ট্রেড লাইসেন্সের ধরন" />
          <FormInput label="Field Key" required value={fieldKey} onChange={(e) => setFieldKey(e.target.value)} placeholder="e.g. licenceCategory" />
          <FormSelect
            label="Field Type"
            value={fieldType}
            onChange={(e) => setFieldType(e.target.value as DynamicFieldDef["type"])}
            options={[
              { value: "text", label: "Text Input" },
              { value: "number", label: "Number Input" },
              { value: "date", label: "Date Picker" },
              { value: "select", label: "Dropdown (Select)" },
              { value: "textarea", label: "Multi-line Text" },
              { value: "checkbox", label: "Checkbox" },
            ]}
          />
          {fieldType === "select" && (
            <FormInput
              label="Dropdown Options (comma-separated)"
              value={fieldOptionsRaw}
              onChange={(e) => setFieldOptionsRaw(e.target.value)}
              placeholder="e.g. Proprietorship, Partnership, Limited Company"
            />
          )}
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={fieldRequired} onChange={(e) => setFieldRequired(e.target.checked)} className="size-4 accent-primary" />
            <span>Required field</span>
          </label>
        </div>
      </ViewModal>

      {/* Create Service Modal */}
      <ViewModal
        open={addServiceOpen}
        onOpenChange={setAddServiceOpen}
        title="Create New Service"
        size="lg"
        footer={
          <>
            <button type="button" onClick={() => setAddServiceOpen(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleAddService} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Create Service</button>
          </>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <FormInput label="Service Code" required value={srvCode} onChange={(e) => setSrvCode(e.target.value)} placeholder="e.g. SRV-HOLDING" />
          <FormSelect label="Category" value={srvCategoryId} onChange={(e) => setSrvCategoryId(e.target.value)} options={db.categories.map((c) => ({ value: c.id, label: c.nameEn }))} />
          <FormInput label="Service Name (EN)" required value={srvNameEn} onChange={(e) => setSrvNameEn(e.target.value)} />
          <FormInput label="Service Name (BN)" value={srvNameBn} onChange={(e) => setSrvNameBn(e.target.value)} />
          <FormInput label="SLA Working Days" type="number" value={srvSla} onChange={(e) => setSrvSla(e.target.value)} />
          <FormInput label="Base Fee (BDT, 0 = Free)" type="number" value={srvBaseFee} onChange={(e) => setSrvBaseFee(e.target.value)} />
          <FormInput label="VAT (%)" type="number" value={srvVat} onChange={(e) => setSrvVat(e.target.value)} />
          <FormSelect
            label="Payment Timing"
            value={srvTiming}
            onChange={(e) => setSrvTiming(e.target.value as ServiceDefinition["paymentTiming"])}
            options={[
              { value: "AT_APPLICATION", label: "At Application" },
              { value: "POST_VERIFICATION", label: "Post Verification (Demand Note)" },
              { value: "POST_APPROVAL", label: "Post Approval" },
            ]}
          />
        </div>
      </ViewModal>

      {/* Create Category Modal */}
      <ViewModal
        open={addCatOpen}
        onOpenChange={setAddCatOpen}
        title="Add Service Category"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setAddCatOpen(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleAddCategory} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Save Category</button>
          </>
        }
      >
        <div className="space-y-3">
          <FormInput label="Category Code" required value={catCode} onChange={(e) => setCatCode(e.target.value)} placeholder="e.g. TAX" />
          <FormInput label="Category Name (EN)" required value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} />
          <FormInput label="Category Name (BN)" value={catNameBn} onChange={(e) => setCatNameBn(e.target.value)} />
        </div>
      </ViewModal>

      {/* Add Checklist Item Modal */}
      <ViewModal
        open={addCheckOpen}
        onOpenChange={setAddCheckOpen}
        title="Add Document Checklist Item"
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setAddCheckOpen(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleAddChecklist} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Add Item</button>
          </>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Service" value={selectedServiceId} onChange={(e) => setSelectedServiceId(e.target.value)} options={db.services.map((s) => ({ value: s.id, label: s.nameEn }))} />
          <FormInput label="Document Name (EN)" required value={checkNameEn} onChange={(e) => setCheckNameEn(e.target.value)} />
          <FormInput label="Document Name (BN)" value={checkNameBn} onChange={(e) => setCheckNameBn(e.target.value)} />
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={checkRequired} onChange={(e) => setCheckRequired(e.target.checked)} className="size-4 accent-primary" />
            <span>Mandatory document</span>
          </label>
        </div>
      </ViewModal>
    </div>
  );
}
