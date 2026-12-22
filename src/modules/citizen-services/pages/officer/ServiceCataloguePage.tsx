import { useState } from "react";
import { Plus, Printer, Trash2 } from "lucide-react";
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
import { updateCspDb } from "../../services/mockCspDb";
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
  const [addFieldOpen, setAddFieldOpen] = useState(false);
  const [fieldLabelEn, setFieldLabelEn] = useState("");
  const [fieldLabelBn, setFieldLabelBn] = useState("");
  const [fieldKey, setFieldKey] = useState("");
  const [fieldType, setFieldType] = useState<DynamicFieldDef["type"]>("text");
  const [fieldRequired, setFieldRequired] = useState(true);

  const selectedService = db.services.find((s) => s.id === selectedServiceId) || db.services[0];
  const meta = META[mode];

  const handleAddField = () => {
    if (!canEdit || !selectedService) return;
    if (!fieldLabelEn.trim() || !fieldKey.trim()) {
      toast.error("Field label and key are required.");
      return;
    }
    const newField: DynamicFieldDef = {
      id: `cf-${Date.now()}`,
      key: fieldKey.trim().replace(/\s+/g, "_"),
      labelEn: fieldLabelEn.trim(),
      labelBn: fieldLabelBn.trim() || fieldLabelEn.trim(),
      type: fieldType,
      required: fieldRequired,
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
    setAddFieldOpen(false);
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
            : mode === "FORM_BUILDER" && canEdit
              ? { label: isBn ? "নতুন ফিল্ড যোগ" : "Add Form Field", icon: Plus, onClick: () => setAddFieldOpen(true) }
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
        <div className="space-y-4">
          <div className="max-w-md">
            <FormSelect
              label={isBn ? "সেবা নির্বাচন করুন" : "Select Service to Configure"}
              value={selectedServiceId}
              onChange={(e) => setSelectedServiceId(e.target.value)}
              options={db.services.map((s) => ({ value: s.id, label: isBn ? s.nameBn : s.nameEn }))}
            />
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
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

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
              { value: "textarea", label: "Multi-line Text" },
              { value: "checkbox", label: "Checkbox" },
            ]}
          />
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={fieldRequired} onChange={(e) => setFieldRequired(e.target.checked)} className="size-4 accent-primary" />
            <span>Required field</span>
          </label>
        </div>
      </ViewModal>
    </div>
  );
}
