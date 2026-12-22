import { useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Eye,
  FilePlus2,
  FileText,
  Printer,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { useAppStore } from "@/stores/useAppStore";
import { useCspDb } from "../../hooks/useCspDb";
import { appendCspAuditLog, updateCspDb } from "../../services/mockCspDb";
import {
  recordMockPayment,
  submitCitizenApplication,
} from "../../services/cspService";
import { calculateServiceFee } from "../../utils/feeCalculator";
import { addWorkingDays } from "../../utils/slaWorkingDays";
import { StepperWizard } from "../../components/shared/StepperWizard";
import { DynamicFormRenderer } from "../../components/shared/DynamicFormRenderer";
import { MaskedValue } from "../../components/shared/MaskedValue";
import { QrCodeDisplay } from "../../components/shared/QrCodeDisplay";
import { SlaCountdownBadge } from "../../components/shared/SlaCountdownBadge";
import { FileUploadPicker } from "../../components/shared/FileUploadPicker";
import type {
  CitizenProfile,
  PaymentMethod,
  PaymentRecord,
  ServiceApplication,
  UploadedDocItem,
} from "../../types/cspTypes";

export type CspCounterMode =
  | "NEW"
  | "DRAFTS"
  | "PAYMENT"
  | "ACKNOWLEDGEMENT"
  | "CITIZEN_SEARCH";

const META: Record<
  CspCounterMode,
  { en: string; bn: string; descEn: string; descBn: string }
> = {
  NEW: {
    en: "New Counter Application",
    bn: "নতুন কাউন্টার আবেদন",
    descEn:
      "Assisted walk-in intake for citizens at the Service Counter / UDC desk.",
    descBn:
      "সেবা কাউন্টার / ইউডিসি ডেস্কে আগত নাগরিকদের সহায়তাকৃত আবেদন এন্ট্রি।",
  },
  DRAFTS: {
    en: "Counter Drafts",
    bn: "কাউন্টার খসড়া",
    descEn: "Incomplete counter-assisted applications saved for later submission.",
    descBn: "পরবর্তীতে দাখিলের জন্য সংরক্ষিত অসম্পূর্ণ কাউন্টার আবেদনসমূহ।",
  },
  PAYMENT: {
    en: "Payment At Counter",
    bn: "কাউন্টারে ফি গ্রহণ",
    descEn:
      "Collect application fees and demand notes via Counter Cash, Card, MFS, or A-Challan.",
    descBn:
      "কাউন্টার নগদ, কার্ড, এমএফএস বা এ-চালানের মাধ্যমে আবেদন ফি ও ডিমান্ড নোট গ্রহণ।",
  },
  ACKNOWLEDGEMENT: {
    en: "Print Acknowledgement",
    bn: "প্রাপ্তিস্বীকার প্রিন্ট",
    descEn:
      "Reprint official acknowledgement slips with Tracking No, Linked Dak, and QR code.",
    descBn:
      "ট্র্যাকিং নম্বর, লিঙ্কড ডাক এবং কিউআর কোডসহ প্রাপ্তিস্বীকার স্লিপ পুনরায় প্রিন্ট করুন।",
  },
  CITIZEN_SEARCH: {
    en: "Citizen Search",
    bn: "নাগরিক অনুসন্ধান",
    descEn:
      "Look up citizen profiles by name, mobile, or NID (masked) and view history.",
    descBn:
      "নাম, মোবাইল বা এনআইডি (মাস্ককৃত) দিয়ে নাগরিক প্রোফাইল ও আবেদনের ইতিহাস খুঁজুন।",
  },
};

const WIZARD_STEPS = [
  { labelEn: "Citizen & Service", labelBn: "নাগরিক ও সেবা" },
  { labelEn: "Service Details", labelBn: "সেবার বিবরণ" },
  { labelEn: "Documents & Fee", labelBn: "কাগজপত্র ও ফি" },
  { labelEn: "Review & Submit", labelBn: "যাচাই ও দাখিল" },
];

const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "COUNTER", label: "Counter Cash / POS" },
  { value: "A_CHALLAN", label: "A-Challan (Treasury)" },
  { value: "MFS", label: "MFS (bKash / Nagad / Rocket)" },
  { value: "CARD", label: "Debit / Credit Card" },
  { value: "BANK", label: "Bank Draft / Pay Order" },
  { value: "EKPAY", label: "ekPay Online Reference" },
];

interface AssistedCounterPageProps {
  mode: CspCounterMode;
  onNavigate: (to: string) => void;
}

export function AssistedCounterPage({
  mode,
  onNavigate,
}: AssistedCounterPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const isReadOnly = activeRole === "AUD";
  const { db } = useCspDb();
  const meta = META[mode];

  // --- Shared Ack Slip Modal ---
  const [ackApp, setAckApp] = useState<ServiceApplication | null>(null);

  // --- NEW mode wizard state ---
  const [step, setStep] = useState(0);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [selectedCitizenId, setSelectedCitizenId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [applicantName, setApplicantName] = useState("");
  const [applicantMobile, setApplicantMobile] = useState("");
  const [applicantNid, setApplicantNid] = useState("");
  const [division, setDivision] = useState("Dhaka");
  const [district, setDistrict] = useState("Dhaka");
  const [zone, setZone] = useState("Zone-01");
  const [ward, setWard] = useState("Ward-04");
  const [purpose, setPurpose] = useState("");
  const [deliveryMethod, setDeliveryMethod] =
    useState<ServiceApplication["deliveryMethod"]>("COUNTER");
  const [formValues, setFormValues] = useState<
    Record<string, string | number | boolean>
  >({});
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDocItem[]>([]);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  // Phase 11: Representative / UDC Operator Mode
  const [intakeChannel, setIntakeChannel] = useState<"COUNTER" | "REPRESENTATIVE">("COUNTER");
  const [repName, setRepName] = useState("");
  const [repNid, setRepNid] = useState("");
  const [operatorDeclared, setOperatorDeclared] = useState(false);

  // --- DRAFTS mode state ---
  const [deleteDraft, setDeleteDraft] = useState<ServiceApplication | null>(
    null,
  );

  // --- PAYMENT mode state ---
  const [collectTarget, setCollectTarget] = useState<PaymentRecord | null>(
    null,
  );
  const [payMethod, setPayMethod] = useState<PaymentMethod>("COUNTER");
  const [payRef, setPayRef] = useState("");
  const [payChallan, setPayChallan] = useState("");
  const [payMobile, setPayMobile] = useState("");
  const [receiptPaid, setReceiptPaid] = useState<PaymentRecord | null>(null);

  // --- CITIZEN_SEARCH mode state ---
  const [profileTarget, setProfileTarget] = useState<CitizenProfile | null>(
    null,
  );

  const selectedService = useMemo(
    () => db.services.find((s) => s.id === serviceId),
    [db.services, serviceId],
  );

  const feeBreakdown = useMemo(
    () => (selectedService ? calculateServiceFee(selectedService, formValues) : null),
    [selectedService, formValues],
  );

  const counterDrafts = useMemo(
    () =>
      db.applications.filter(
        (a) => a.channel === "COUNTER" && a.status === "DRAFT",
      ),
    [db.applications],
  );

  const pendingPayments = useMemo(
    () => db.payments.filter((p) => p.status === "PENDING"),
    [db.payments],
  );

  const submittedApps = useMemo(
    () => db.applications.filter((a) => a.status !== "DRAFT"),
    [db.applications],
  );

  const getServiceName = (id: string) => {
    const svc = db.services.find((s) => s.id === id);
    if (!svc) return id;
    return isBn ? svc.nameBn : svc.nameEn;
  };

  const resetForm = () => {
    setStep(0);
    setEditingDraftId(null);
    setSelectedCitizenId("");
    setServiceId("");
    setApplicantName("");
    setApplicantMobile("");
    setApplicantNid("");
    setDivision("Dhaka");
    setDistrict("Dhaka");
    setZone("Zone-01");
    setWard("Ward-04");
    setPurpose("");
    setDeliveryMethod("COUNTER");
    setFormValues({});
    setUploadedDocs([]);
    setFormErrors({});
  };

  const applyCitizenPreset = (citizenId: string) => {
    setSelectedCitizenId(citizenId);
    const citizen = db.citizens.find((c) => c.id === citizenId);
    if (!citizen) return;
    setApplicantName(isBn ? citizen.fullNameBn : citizen.fullNameEn);
    setApplicantMobile(citizen.mobile);
    setApplicantNid(citizen.nidNumber);
    setDivision(citizen.division);
    setDistrict(citizen.district);
    setWard(citizen.ward);
  };

  const validateStep0 = () => {
    const errs: Record<string, string> = {};
    if (!serviceId) errs.serviceId = "Please select a service.";
    if (applicantName.trim().length < 2)
      errs.applicantName = "Applicant name is required.";
    if (!/^01[3-9]\d{8}$/.test(applicantMobile.trim()))
      errs.applicantMobile = "Enter valid 11-digit BD mobile (01XXXXXXXXX).";
    const nidClean = applicantNid.trim();
    if (!/^\d{10}$|^\d{13}$|^\d{17}$/.test(nidClean))
      errs.applicantNid = "NID must be 10, 13, or 17 digits.";
    if (purpose.trim().length < 3) errs.purpose = "Purpose is required.";
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep1 = () => {
    if (!selectedService) return false;
    const errs: Record<string, string> = {};
    for (const f of selectedService.customFields) {
      if (f.required) {
        const v = formValues[f.key];
        if (v === undefined || v === "" || v === null) {
          errs[f.key] = `${isBn ? f.labelBn : f.labelEn} is required.`;
        }
      }
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNextStep = () => {
    if (step === 0 && !validateStep0()) {
      toast.error("Please fix the highlighted fields before continuing.");
      return;
    }
    if (step === 1 && !validateStep1()) {
      toast.error("Please complete all required service details.");
      return;
    }
    setFormErrors({});
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSaveDraft = () => {
    if (isReadOnly) {
      toast.error("Viewer/Auditor role is read-only.");
      return;
    }
    if (!serviceId || !applicantName.trim()) {
      toast.error("Select a service and enter applicant name to save a draft.");
      return;
    }
    const now = new Date().toISOString();
    const slaDue = addWorkingDays(
      now.slice(0, 10),
      selectedService?.slaWorkingDays || 7,
    );
    const draftId = editingDraftId || `csp-draft-${Date.now()}`;
    const draft: ServiceApplication = {
      id: draftId,
      trackingNo: `DRF-${Date.now().toString().slice(-6)}`,
      serviceId,
      channel: "COUNTER",
      citizenId: selectedCitizenId || `walkin-${Date.now()}`,
      applicantName: applicantName.trim(),
      applicantMobile: applicantMobile.trim() || "01700000000",
      applicantNid: applicantNid.trim() || "0000000000",
      serviceArea: { division, district, zone, ward },
      purpose: purpose.trim() || "Counter draft in progress",
      deliveryMethod,
      formValues,
      documents: uploadedDocs,
      status: "DRAFT",
      submittedAt: now.slice(0, 10),
      slaDueDate: slaDue,
      slaPaused: false,
      queries: [],
      history: [
        {
          id: `h-${Date.now()}`,
          timestamp: now,
          actorName: "Counter Officer",
          actorRole: activeRole,
          action: "DRAFT_SAVED",
          toStatus: "DRAFT",
          remark: "Saved at Assisted Counter desk.",
        },
      ],
    };

    updateCspDb((curr) =>
      appendCspAuditLog(
        {
          ...curr,
          applications: editingDraftId
            ? curr.applications.map((a) => (a.id === editingDraftId ? draft : a))
            : [draft, ...curr.applications],
        },
        {
          actorName: "Counter Officer",
          actorRole: activeRole,
          action: "COUNTER_DRAFT_SAVED",
          entityType: "APPLICATION",
          entityRef: draft.trackingNo,
          summary: `Counter draft saved for ${draft.applicantName}.`,
        },
      ),
    );
    toast.success(`Counter draft saved (${draft.trackingNo}).`);
    resetForm();
    onNavigate("/citizen-services/counter/drafts");
  };

  const handleSubmitCounterApp = () => {
    if (isReadOnly) {
      toast.error("Viewer/Auditor role is read-only.");
      return;
    }
    if (!validateStep0() || !validateStep1()) {
      toast.error("Please complete required fields before submitting.");
      return;
    }
    if (intakeChannel === "REPRESENTATIVE" && (!repName.trim() || repNid.trim().length < 10)) {
      toast.error("Representative name and valid NID are required in Representative mode.");
      return;
    }
    if (!operatorDeclared) {
      toast.error("Please confirm the Operator Declaration before submitting.");
      return;
    }
    const res = submitCitizenApplication({
      serviceId,
      citizenId: selectedCitizenId || `walkin-${Date.now()}`,
      applicantName: applicantName.trim(),
      applicantMobile: applicantMobile.trim(),
      applicantNid: applicantNid.trim(),
      serviceArea: { division, district, zone, ward },
      purpose:
        intakeChannel === "REPRESENTATIVE"
          ? `${purpose.trim()} [Filed via Representative: ${repName.trim()}]`
          : purpose.trim(),
      deliveryMethod,
      formValues,
      documents: uploadedDocs,
      channel: intakeChannel,
    });

    if (!res.ok || !res.application) {
      toast.error(res.error || "Failed to submit application.");
      return;
    }

    if (editingDraftId) {
      updateCspDb((curr) => ({
        ...curr,
        applications: curr.applications.filter((a) => a.id !== editingDraftId),
      }));
    }

    toast.success(
      `Submitted ${res.application.trackingNo} (linked Dak: ${res.application.linkedDakNo}).`,
    );
    setAckApp(res.application);
    resetForm();
  };

  const handleSubmitSavedDraft = (draft: ServiceApplication) => {
    if (isReadOnly) {
      toast.error("Viewer/Auditor role is read-only.");
      return;
    }
    const res = submitCitizenApplication({
      serviceId: draft.serviceId,
      citizenId: draft.citizenId,
      applicantName: draft.applicantName,
      applicantMobile: draft.applicantMobile,
      applicantNid: draft.applicantNid,
      serviceArea: draft.serviceArea,
      purpose: draft.purpose,
      deliveryMethod: draft.deliveryMethod,
      formValues: draft.formValues,
      documents: draft.documents,
      channel: "COUNTER",
    });
    if (!res.ok || !res.application) {
      toast.error(res.error || "Failed to submit draft.");
      return;
    }
    updateCspDb((curr) => ({
      ...curr,
      applications: curr.applications.filter((a) => a.id !== draft.id),
    }));
    toast.success(`Draft promoted to ${res.application.trackingNo}.`);
    setAckApp(res.application);
  };

  const handleConfirmDeleteDraft = () => {
    if (!deleteDraft || isReadOnly) return;
    updateCspDb((curr) =>
      appendCspAuditLog(
        {
          ...curr,
          applications: curr.applications.filter((a) => a.id !== deleteDraft.id),
        },
        {
          actorName: "Counter Officer",
          actorRole: activeRole,
          action: "COUNTER_DRAFT_DELETED",
          entityType: "APPLICATION",
          entityRef: deleteDraft.trackingNo,
          summary: `Deleted counter draft ${deleteDraft.trackingNo}.`,
        },
      ),
    );
    toast.success(`Deleted draft ${deleteDraft.trackingNo}.`);
    setDeleteDraft(null);
  };

  const handleCollectPayment = () => {
    if (!collectTarget || isReadOnly) return;
    const res = recordMockPayment({
      paymentId: collectTarget.id,
      method: payMethod,
      transactionRef: payRef.trim() || undefined,
      challanNo: payChallan.trim() || undefined,
      payerMobile: payMobile.trim() || undefined,
      actorName: `Counter Officer (${activeRole})`,
    });
    if (!res.ok) {
      toast.error(res.error || "Could not record payment.");
      return;
    }
    toast.success(`Payment collected for ${collectTarget.trackingNo}.`);
    setReceiptPaid({
      ...collectTarget,
      status: "PAID",
      method: payMethod,
      transactionRef: payRef.trim() || `TXN-${Date.now().toString().slice(-6)}`,
      challanNo: payChallan.trim() || undefined,
      paidAt: new Date().toISOString().slice(0, 10),
    });
    setCollectTarget(null);
    setPayRef("");
    setPayChallan("");
    setPayMobile("");
  };

  const handleStartForCitizen = (citizen: CitizenProfile) => {
    applyCitizenPreset(citizen.id);
    setProfileTarget(null);
    onNavigate("/citizen-services/counter/new");
  };

  // --- Columns ---
  const draftColumns: DataTableColumn<ServiceApplication>[] = [
    {
      key: "trackingNo",
      label: isBn ? "খসড়া নম্বর" : "Draft Ref",
      accessor: (a) => a.trackingNo,
      render: (a) => (
        <span className="font-bold text-primary tabular-nums">{a.trackingNo}</span>
      ),
    },
    {
      key: "applicant",
      label: isBn ? "আবেদনকারী" : "Applicant",
      accessor: (a) => a.applicantName,
      render: (a) => (
        <div>
          <div className="font-semibold text-foreground">{a.applicantName}</div>
          <div className="text-[11px] text-muted-foreground">
            <MaskedValue value={a.applicantMobile} kind="PHONE" />
          </div>
        </div>
      ),
    },
    {
      key: "service",
      label: isBn ? "সেবা" : "Service",
      accessor: (a) => getServiceName(a.serviceId),
      render: (a) => <span className="text-xs">{getServiceName(a.serviceId)}</span>,
    },
    {
      key: "date",
      label: isBn ? "সংরক্ষণের তারিখ" : "Saved On",
      accessor: (a) => a.submittedAt,
      render: (a) => <span className="tabular-nums text-xs">{a.submittedAt}</span>,
    },
    {
      key: "actions",
      label: isBn ? "কার্যক্রম" : "Actions",
      accessor: (a) => a.id,
      render: (a) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isReadOnly}
            onClick={() => handleSubmitSavedDraft(a)}
            className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <Send className="size-3" />
            {isBn ? "দাখিল" : "Submit"}
          </button>
          <button
            type="button"
            disabled={isReadOnly}
            onClick={() => setDeleteDraft(a)}
            className="h-7 px-2 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-[11px] font-bold inline-flex items-center cursor-pointer disabled:opacity-50"
            title="Delete Draft"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const paymentColumns: DataTableColumn<PaymentRecord>[] = [
    {
      key: "receiptNo",
      label: isBn ? "রসিদ / ডিমান্ড নোট" : "Receipt / Demand No",
      accessor: (p) => p.demandNoteNo || p.receiptNo,
      render: (p) => (
        <div>
          <div className="font-bold text-primary tabular-nums">{p.receiptNo}</div>
          {p.demandNoteNo && (
            <div className="text-[10.5px] font-semibold text-amber-600">
              {p.demandNoteNo}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "trackingNo",
      label: isBn ? "ট্র্যাকিং নম্বর" : "Tracking No",
      accessor: (p) => p.trackingNo,
      render: (p) => <span className="font-semibold tabular-nums">{p.trackingNo}</span>,
    },
    {
      key: "service",
      label: isBn ? "সেবা ও পর্যায়" : "Service & Stage",
      accessor: (p) => p.serviceNameEn,
      render: (p) => (
        <div>
          <div className="text-xs font-semibold">
            {isBn ? p.serviceNameBn : p.serviceNameEn}
          </div>
          <div className="text-[10.5px] text-muted-foreground">
            {p.stage === "DEMAND_NOTE" ? "Demand Note" : "Application Fee"}
          </div>
        </div>
      ),
    },
    {
      key: "amount",
      label: isBn ? "মোট টাকা" : "Total (BDT)",
      accessor: (p) => p.totalAmount,
      render: (p) => (
        <span className="font-extrabold tabular-nums text-foreground">
          ৳{p.totalAmount.toLocaleString()}
        </span>
      ),
    },
    {
      key: "action",
      label: isBn ? "কার্যক্রম" : "Action",
      accessor: (p) => p.id,
      render: (p) => (
        <button
          type="button"
          disabled={isReadOnly}
          onClick={() => {
            setCollectTarget(p);
            setPayMethod("COUNTER");
          }}
          className="h-7 px-3 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <CreditCard className="size-3" />
          {isBn ? "ফি গ্রহণ" : "Collect Fee"}
        </button>
      ),
    },
  ];

  const ackColumns: DataTableColumn<ServiceApplication>[] = [
    {
      key: "trackingNo",
      label: isBn ? "ট্র্যাকিং নম্বর" : "Tracking No",
      accessor: (a) => a.trackingNo,
      render: (a) => (
        <div>
          <div className="font-bold text-primary tabular-nums">{a.trackingNo}</div>
          {a.linkedDakNo && (
            <div className="text-[10.5px] text-muted-foreground">
              Dak: {a.linkedDakNo}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "applicant",
      label: isBn ? "আবেদনকারী" : "Applicant",
      accessor: (a) => a.applicantName,
      render: (a) => (
        <div>
          <div className="font-semibold">{a.applicantName}</div>
          <div className="text-[11px] text-muted-foreground">
            <MaskedValue value={a.applicantNid} kind="NID" />
          </div>
        </div>
      ),
    },
    {
      key: "service",
      label: isBn ? "সেবা" : "Service",
      accessor: (a) => getServiceName(a.serviceId),
      render: (a) => <span className="text-xs">{getServiceName(a.serviceId)}</span>,
    },
    {
      key: "sla",
      label: isBn ? "সময়সীমা (SLA)" : "SLA",
      accessor: (a) => a.slaDueDate,
      render: (a) => (
        <SlaCountdownBadge
          dueDateIso={a.slaDueDate}
          paused={a.slaPaused}
          language={isBn ? "bn" : "en"}
        />
      ),
    },
    {
      key: "print",
      label: isBn ? "স্লিপ" : "Slip",
      accessor: (a) => a.id,
      render: (a) => (
        <button
          type="button"
          onClick={() => setAckApp(a)}
          className="h-7 px-3 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Printer className="size-3" />
          {isBn ? "স্লিপ প্রিন্ট" : "Print Slip"}
        </button>
      ),
    },
  ];

  const citizenColumns: DataTableColumn<CitizenProfile>[] = [
    {
      key: "name",
      label: isBn ? "নাগরিকের নাম" : "Citizen Name",
      accessor: (c) => `${c.fullNameEn} ${c.fullNameBn}`,
      render: (c) => (
        <div>
          <div className="font-bold text-foreground">
            {isBn ? c.fullNameBn : c.fullNameEn}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {c.district}, {c.division} • {c.ward}
          </div>
        </div>
      ),
    },
    {
      key: "mobile",
      label: isBn ? "মোবাইল" : "Mobile",
      accessor: (c) => c.mobile,
      render: (c) => (
        <MaskedValue value={c.mobile} kind="PHONE" canReveal={!isReadOnly} />
      ),
    },
    {
      key: "nid",
      label: isBn ? "এনআইডি" : "NID",
      accessor: (c) => c.nidNumber,
      render: (c) => (
        <MaskedValue value={c.nidNumber} kind="NID" canReveal={!isReadOnly} />
      ),
    },
    {
      key: "apps",
      label: isBn ? "মোট আবেদন" : "Apps",
      accessor: (c) =>
        db.applications.filter((a) => a.citizenId === c.id).length,
      render: (c) => {
        const count = db.applications.filter((a) => a.citizenId === c.id).length;
        return (
          <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold tabular-nums">
            {count}
          </span>
        );
      },
    },
    {
      key: "actions",
      label: isBn ? "কার্যক্রম" : "Actions",
      accessor: (c) => c.id,
      render: (c) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProfileTarget(c)}
            className="h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" />
            {isBn ? "প্রোফাইল" : "Profile"}
          </button>
          <button
            type="button"
            disabled={isReadOnly}
            onClick={() => handleStartForCitizen(c)}
            className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <FilePlus2 className="size-3" />
            {isBn ? "আবেদন" : "Apply"}
          </button>
        </div>
      ),
    },
  ];

  const citizenApps = profileTarget
    ? db.applications.filter((a) => a.citizenId === profileTarget.id)
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "নাগরিক সেবা" : "Citizen Services" },
          { label: isBn ? "সহায়তা কাউন্টার" : "Assisted Counter" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          mode !== "NEW" && !isReadOnly
            ? {
                label: isBn ? "নতুন কাউন্টার আবেদন" : "New Counter App",
                icon: FilePlus2,
                onClick: () => onNavigate("/citizen-services/counter/new"),
              }
            : undefined
        }
      />

      {isReadOnly && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="size-4 shrink-0" />
          {isBn
            ? "ভিউয়ার/অডিটর রোলে এই পৃষ্ঠাটি শুধুমাত্র দেখার জন্য।"
            : "Read-only mode: Auditor/Viewer role cannot submit applications, collect fees, or delete drafts."}
        </div>
      )}

      {/* === MODE 1: NEW COUNTER APPLICATION === */}
      {mode === "NEW" && (
        <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-5">
          <StepperWizard
            steps={WIZARD_STEPS}
            currentStep={step}
            language={isBn ? "bn" : "en"}
            onStepClick={(idx) => setStep(idx)}
          />

          {step === 0 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormSelect
                  label={
                    isBn
                      ? "নিবন্ধিত নাগরিক নির্বাচন (ঐচ্ছিক)"
                      : "Select Registered Citizen (Optional)"
                  }
                  value={selectedCitizenId}
                  onChange={(e) => applyCitizenPreset(e.target.value)}
                  placeholder={
                    isBn ? "ওয়াক-ইন নাগরিক / খুঁজুন..." : "Walk-in citizen / search..."
                  }
                  options={db.citizens.map((c) => ({
                    value: c.id,
                    label: `${isBn ? c.fullNameBn : c.fullNameEn} — ${c.mobile}`,
                  }))}
                />
                <FormSelect
                  label={isBn ? "সেবা নির্বাচন করুন" : "Select Service"}
                  required
                  value={serviceId}
                  error={formErrors.serviceId}
                  onChange={(e) => {
                    setServiceId(e.target.value);
                    setFormValues({});
                    setUploadedDocs([]);
                  }}
                  placeholder={isBn ? "সেবা বেছে নিন..." : "Choose a service..."}
                  options={db.services
                    .filter((s) => s.status === "ACTIVE")
                    .map((s) => ({
                      value: s.id,
                      label: `${s.code} — ${isBn ? s.nameBn : s.nameEn}`,
                    }))}
                />
                <FormInput
                  label={isBn ? "আবেদনকারীর পূর্ণ নাম" : "Applicant Full Name"}
                  required
                  value={applicantName}
                  error={formErrors.applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="e.g. Md. Rafiqul Islam"
                />
                <FormInput
                  label={isBn ? "মোবাইল নম্বর" : "Mobile Number"}
                  required
                  value={applicantMobile}
                  error={formErrors.applicantMobile}
                  onChange={(e) => setApplicantMobile(e.target.value)}
                  placeholder="017XXXXXXXX"
                />
                <FormInput
                  label={isBn ? "জাতীয় পরিচয়পত্র (NID)" : "National ID (NID)"}
                  required
                  value={applicantNid}
                  error={formErrors.applicantNid}
                  onChange={(e) => setApplicantNid(e.target.value)}
                  placeholder="10 / 13 / 17 digits"
                />
                <FormSelect
                  label={isBn ? "সনদ গ্রহণের মাধ্যম" : "Certificate Delivery"}
                  value={deliveryMethod}
                  onChange={(e) =>
                    setDeliveryMethod(
                      e.target.value as ServiceApplication["deliveryMethod"],
                    )
                  }
                  options={[
                    { value: "COUNTER", label: isBn ? "কাউন্টার সংগ্রহ" : "Counter Pickup" },
                    { value: "ONLINE", label: isBn ? "অনলাইন ডাউনলোড" : "Online Download" },
                    { value: "POST", label: isBn ? "ডাকযোগে প্রেরণ" : "By Post" },
                  ]}
                />
                <FormInput
                  label={isBn ? "বিভাগ" : "Division"}
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                />
                <FormInput
                  label={isBn ? "জেলা" : "District"}
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                />
                <FormInput
                  label={isBn ? "জোন / উপজেলা" : "Zone / Upazila"}
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                />
                <FormInput
                  label={isBn ? "ওয়ার্ড / ইউনিয়ন" : "Ward / Union"}
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                />
                <FormTextarea
                  label={isBn ? "আবেদনের উদ্দেশ্য" : "Purpose of Application"}
                  required
                  colSpan={2}
                  value={purpose}
                  error={formErrors.purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Briefly describe the purpose of this application..."
                />
              </div>
            </div>
          )}

          {step === 1 && selectedService && (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted/40 border border-border/70 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-foreground">
                    {isBn ? selectedService.nameBn : selectedService.nameEn}
                  </span>
                  <span className="text-muted-foreground ml-2">
                    ({selectedService.code})
                  </span>
                </div>
                <span className="font-bold text-primary">
                  SLA: {selectedService.slaWorkingDays} working days
                </span>
              </div>
              {selectedService.customFields.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  No additional custom fields configured for this service.
                </p>
              ) : (
                <DynamicFormRenderer
                  fields={selectedService.customFields}
                  values={formValues}
                  errors={formErrors}
                  language={isBn ? "bn" : "en"}
                  onChange={(key, value) =>
                    setFormValues((prev) => ({ ...prev, [key]: value }))
                  }
                />
              )}
            </div>
          )}

          {step === 2 && selectedService && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                  {isBn ? "প্রয়োজনীয় কাগজপত্র" : "Document Checklist"}
                </h3>
                {selectedService.documentChecklist.map((doc) => {
                  const attached = uploadedDocs.find(
                    (u) => u.checklistItemId === doc.id,
                  );
                  return (
                    <FileUploadPicker
                      key={doc.id}
                      checklistItemId={doc.id}
                      documentName={isBn ? doc.nameBn : doc.nameEn}
                      required={doc.required}
                      allowedTypes={doc.allowedTypes}
                      maxSizeMb={doc.maxSizeMb}
                      currentFile={attached}
                      onUpload={(uploaded) =>
                        setUploadedDocs((prev) => [
                          ...prev.filter((d) => d.checklistItemId !== doc.id),
                          uploaded,
                        ])
                      }
                      onRemove={() =>
                        setUploadedDocs((prev) =>
                          prev.filter((d) => d.checklistItemId !== doc.id),
                        )
                      }
                    />
                  );
                })}
              </div>

              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3 h-fit">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  {isBn ? "ফি হিসাব" : "Fee Breakdown"}
                </h3>
                {feeBreakdown ? (
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Base Fee</span>
                      <span className="font-semibold tabular-nums">
                        ৳{feeBreakdown.baseAmount.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        VAT ({selectedService.vatPercent}%)
                      </span>
                      <span className="font-semibold tabular-nums">
                        ৳{feeBreakdown.vatAmount.toLocaleString()}
                      </span>
                    </div>
                    {feeBreakdown.otherTaxAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Other / Signboard Tax
                        </span>
                        <span className="font-semibold tabular-nums">
                          ৳{feeBreakdown.otherTaxAmount.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-border flex justify-between text-sm font-extrabold">
                      <span>Total</span>
                      <span className="text-primary tabular-nums">
                        ৳{feeBreakdown.totalAmount.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Timing: {selectedService.paymentTiming.replace(/_/g, " ")}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Select a service.</p>
                )}
              </div>
            </div>
          )}

          {step === 3 && selectedService && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-border p-4 space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Citizen & Intake Details
                  </div>
                  <div><strong>Name:</strong> {applicantName}</div>
                  <div><strong>Mobile:</strong> {applicantMobile}</div>
                  <div><strong>NID:</strong> <MaskedValue value={applicantNid} kind="NID" canReveal /></div>
                  <div><strong>Area:</strong> {ward}, {zone}, {district}, {division}</div>
                  <div><strong>Delivery:</strong> {deliveryMethod}</div>
                  <div><strong>Purpose:</strong> {purpose}</div>
                </div>
                <div className="rounded-lg border border-border p-4 space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Service & Fee Summary
                  </div>
                  <div><strong>Service:</strong> {isBn ? selectedService.nameBn : selectedService.nameEn}</div>
                  <div><strong>SLA:</strong> {selectedService.slaWorkingDays} working days</div>
                  <div><strong>Attached Docs:</strong> {uploadedDocs.length} / {selectedService.documentChecklist.length}</div>
                  <div>
                    <strong>Payable Total:</strong>{" "}
                    <span className="text-primary font-extrabold">
                      ৳{(feeBreakdown?.totalAmount || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground pt-1">
                    Submitting will auto-create a linked e-Office Dak entry and open the printable Acknowledgement Slip.
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-primary/25 bg-primary/5 p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-extrabold text-primary">Filing Mode:</span>
                  <button
                    type="button"
                    onClick={() => setIntakeChannel("COUNTER")}
                    className={`h-7 px-3 rounded-full text-[11px] font-bold cursor-pointer ${
                      intakeChannel === "COUNTER" ? "bg-primary text-primary-foreground" : "border border-border bg-card"
                    }`}
                  >
                    Self (Walk-in Citizen)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntakeChannel("REPRESENTATIVE")}
                    className={`h-7 px-3 rounded-full text-[11px] font-bold cursor-pointer ${
                      intakeChannel === "REPRESENTATIVE" ? "bg-primary text-primary-foreground" : "border border-border bg-card"
                    }`}
                  >
                    Representative / UDC Assisted
                  </button>
                </div>
                {intakeChannel === "REPRESENTATIVE" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormInput label="Representative Full Name" required value={repName} onChange={(e) => setRepName(e.target.value)} />
                    <FormInput label="Representative NID" required value={repNid} onChange={(e) => setRepNid(e.target.value)} placeholder="10 / 13 / 17 digits" />
                  </div>
                )}
                <label className="flex items-start gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={operatorDeclared}
                    onChange={(e) => setOperatorDeclared(e.target.checked)}
                    className="size-4 accent-primary mt-0.5"
                  />
                  <span>Operator Declaration: I have verified citizen identity / authorization and original documents presented at the counter.</span>
                </label>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
                >
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={resetForm}
                className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                Reset
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isReadOnly}
                onClick={handleSaveDraft}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="size-3.5" />
                {isBn ? "খসড়া সংরক্ষণ" : "Save Draft"}
              </button>
              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={handleSubmitCounterApp}
                  className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="size-3.5" />
                  {isBn ? "দাখিল ও স্লিপ প্রিন্ট" : "Submit & Print Ack"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === MODE 2: COUNTER DRAFTS === */}
      {mode === "DRAFTS" && (
        <DataTable
          data={counterDrafts}
          columns={draftColumns}
          searchPlaceholder="Search drafts by ref, name, or service..."
          emptyTitle="No counter drafts saved"
          emptyDescription="Save an incomplete walk-in application from New Counter Application to resume later."
          exportFilename="csp-counter-drafts"
        />
      )}

      {/* === MODE 3: PAYMENT AT COUNTER === */}
      {mode === "PAYMENT" && (
        <DataTable
          data={pendingPayments}
          columns={paymentColumns}
          searchPlaceholder="Search by receipt, demand note, or tracking no..."
          emptyTitle="No pending payments"
          emptyDescription="All application fees and demand notes are currently settled."
          exportFilename="csp-pending-payments"
        />
      )}

      {/* === MODE 4: PRINT ACKNOWLEDGEMENT === */}
      {mode === "ACKNOWLEDGEMENT" && (
        <DataTable
          data={submittedApps}
          columns={ackColumns}
          searchPlaceholder="Search by tracking no, Dak no, applicant, or service..."
          emptyTitle="No submitted applications"
          exportFilename="csp-acknowledgements"
        />
      )}

      {/* === MODE 5: CITIZEN SEARCH === */}
      {mode === "CITIZEN_SEARCH" && (
        <DataTable
          data={db.citizens}
          columns={citizenColumns}
          searchPlaceholder="Search citizen by name, mobile, NID, or district..."
          emptyTitle="No citizens found"
          exportFilename="csp-citizens"
        />
      )}

      {/* --- Printable Acknowledgement Slip Modal --- */}
      <ViewModal
        open={Boolean(ackApp)}
        onOpenChange={(open) => !open && setAckApp(null)}
        title={isBn ? "প্রাপ্তিস্বীকার স্লিপ" : "Acknowledgement Slip"}
        subtitle={
          ackApp
            ? `${ackApp.trackingNo}${ackApp.linkedDakNo ? ` • Linked Dak: ${ackApp.linkedDakNo}` : ""}`
            : undefined
        }
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="size-3.5" />
              Print Slip
            </button>
            <button
              type="button"
              onClick={() => setAckApp(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        }
      >
        {ackApp && (
          <div className="space-y-4 printable-a4">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div className="space-y-1 text-xs">
                <div className="text-sm font-extrabold text-foreground">
                  {getServiceName(ackApp.serviceId)}
                </div>
                <div>
                  <span className="text-muted-foreground">Tracking No: </span>
                  <span className="font-extrabold text-primary tabular-nums">
                    {ackApp.trackingNo}
                  </span>
                </div>
                {ackApp.linkedDakNo && (
                  <div>
                    <span className="text-muted-foreground">e-Office Dak: </span>
                    <span className="font-bold tabular-nums">
                      {ackApp.linkedDakNo}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-muted-foreground">Submitted: </span>
                  <span className="font-semibold tabular-nums">
                    {ackApp.submittedAt}
                  </span>
                  {" • "}
                  <span className="text-muted-foreground">SLA Due: </span>
                  <span className="font-bold text-primary tabular-nums">
                    {ackApp.slaDueDate}
                  </span>
                </div>
              </div>
              <QrCodeDisplay value={ackApp.trackingNo} size={84} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-muted/30 border border-border/70 p-3">
                <div className="text-[10.5px] font-bold uppercase text-muted-foreground">
                  Applicant
                </div>
                <div className="font-bold text-foreground mt-0.5">
                  {ackApp.applicantName}
                </div>
                <div className="text-muted-foreground mt-0.5">
                  <MaskedValue value={ackApp.applicantMobile} kind="PHONE" />
                </div>
              </div>
              <div className="rounded-lg bg-muted/30 border border-border/70 p-3">
                <div className="text-[10.5px] font-bold uppercase text-muted-foreground">
                  NID & Delivery
                </div>
                <div className="font-semibold mt-0.5">
                  <MaskedValue value={ackApp.applicantNid} kind="NID" />
                </div>
                <div className="text-muted-foreground mt-0.5">
                  Channel: {ackApp.channel} • Delivery: {ackApp.deliveryMethod}
                </div>
              </div>
            </div>

            <PrintMetaFooter classification="CITIZEN RECEIPT" />
          </div>
        )}
      </ViewModal>

      {/* --- Collect Counter Payment Modal --- */}
      <ViewModal
        open={Boolean(collectTarget)}
        onOpenChange={(open) => !open && setCollectTarget(null)}
        title="Collect Counter Payment"
        subtitle={
          collectTarget
            ? `${collectTarget.receiptNo} • ${collectTarget.trackingNo}`
            : undefined
        }
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCollectTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCollectPayment}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Payment
            </button>
          </div>
        }
      >
        {collectTarget && (
          <div className="space-y-4">
            <div className="rounded-lg bg-primary/5 border border-primary/20 p-3.5 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-foreground">
                  {collectTarget.serviceNameEn}
                </div>
                <div className="text-muted-foreground">
                  {collectTarget.stage === "DEMAND_NOTE"
                    ? `Demand Note ${collectTarget.demandNoteNo || ""}`
                    : "Application Fee"}
                </div>
              </div>
              <div className="text-lg font-extrabold text-primary tabular-nums">
                ৳{collectTarget.totalAmount.toLocaleString()}
              </div>
            </div>

            <FormSelect
              label="Payment Method"
              required
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              options={PAYMENT_METHOD_OPTIONS}
            />
            <FormInput
              label="Transaction / POS Reference (Optional)"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="Auto-generated if left blank"
            />
            <FormInput
              label="A-Challan No (if applicable)"
              value={payChallan}
              onChange={(e) => setPayChallan(e.target.value)}
              placeholder="e.g. CHL-2026-00912"
            />
            <FormInput
              label="Payer Mobile (Optional)"
              value={payMobile}
              onChange={(e) => setPayMobile(e.target.value)}
              placeholder="01XXXXXXXXX"
            />
          </div>
        )}
      </ViewModal>

      {/* --- Payment Receipt Modal --- */}
      <ViewModal
        open={Boolean(receiptPaid)}
        onOpenChange={(open) => !open && setReceiptPaid(null)}
        title="Payment Receipt"
        subtitle={receiptPaid ? receiptPaid.receiptNo : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="size-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={() => setReceiptPaid(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        }
      >
        {receiptPaid && (
          <div className="space-y-3 text-xs printable-a4">
            <div className="flex items-center gap-2 text-success font-extrabold text-sm">
              <CheckCircle2 className="size-4" />
              Payment Received Successfully
            </div>
            <div className="rounded-lg border border-border p-3 space-y-1.5">
              <div><strong>Receipt No:</strong> {receiptPaid.receiptNo}</div>
              <div><strong>Tracking No:</strong> {receiptPaid.trackingNo}</div>
              <div><strong>Service:</strong> {receiptPaid.serviceNameEn}</div>
              <div><strong>Method:</strong> {receiptPaid.method}</div>
              <div><strong>TXN Ref:</strong> {receiptPaid.transactionRef}</div>
              <div><strong>Paid Date:</strong> {receiptPaid.paidAt}</div>
              <div className="text-sm font-extrabold text-primary pt-1 border-t border-border">
                Total Paid: ৳{receiptPaid.totalAmount.toLocaleString()}
              </div>
            </div>
            <PrintMetaFooter classification="PAYMENT RECEIPT" />
          </div>
        )}
      </ViewModal>

      {/* --- Citizen Profile Modal --- */}
      <ViewModal
        open={Boolean(profileTarget)}
        onOpenChange={(open) => !open && setProfileTarget(null)}
        title={
          profileTarget
            ? isBn
              ? profileTarget.fullNameBn
              : profileTarget.fullNameEn
            : "Citizen Profile"
        }
        subtitle={
          profileTarget
            ? `${profileTarget.district}, ${profileTarget.division} • ${profileTarget.ward}`
            : undefined
        }
        size="xl"
        footer={
          profileTarget ? (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isReadOnly}
                onClick={() => handleStartForCitizen(profileTarget)}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FilePlus2 className="size-3.5" />
                Start Counter Application
              </button>
              <button
                type="button"
                onClick={() => setProfileTarget(null)}
                className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : undefined
        }
      >
        {profileTarget && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-lg border border-border p-3 space-y-1">
                <div className="text-[10.5px] font-bold uppercase text-muted-foreground">
                  Identity
                </div>
                <div className="font-bold flex items-center gap-1">
                  <UserCheck className="size-3.5 text-success" />
                  {profileTarget.nidVerified ? "NID Verified" : "Unverified"}
                </div>
                <div>NID: <MaskedValue value={profileTarget.nidNumber} kind="NID" canReveal={!isReadOnly} /></div>
                <div>DOB: {profileTarget.dob}</div>
              </div>
              <div className="rounded-lg border border-border p-3 space-y-1">
                <div className="text-[10.5px] font-bold uppercase text-muted-foreground">
                  Contact
                </div>
                <div>Mobile: <MaskedValue value={profileTarget.mobile} kind="PHONE" canReveal={!isReadOnly} /></div>
                <div>Email: <MaskedValue value={profileTarget.email} kind="EMAIL" canReveal={!isReadOnly} /></div>
                <div>Address: {profileTarget.address}</div>
              </div>
              <div className="rounded-lg border border-border p-3 space-y-1">
                <div className="text-[10.5px] font-bold uppercase text-muted-foreground">
                  Vault Documents
                </div>
                <div className="font-bold text-primary">
                  {profileTarget.vaultDocuments.length} saved documents
                </div>
                {profileTarget.vaultDocuments.slice(0, 2).map((d) => (
                  <div key={d.id} className="truncate text-muted-foreground flex items-center gap-1">
                    <FileText className="size-3 shrink-0" />
                    {d.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Application History ({citizenApps.length})
              </div>
              {citizenApps.length === 0 ? (
                <p className="text-muted-foreground py-3">
                  No applications filed yet for this citizen.
                </p>
              ) : (
                <div className="rounded-lg border border-border divide-y divide-border">
                  {citizenApps.map((a) => (
                    <div
                      key={a.id}
                      className="p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-primary tabular-nums">
                          {a.trackingNo}
                        </div>
                        <div className="text-muted-foreground">
                          {getServiceName(a.serviceId)} • {a.submittedAt}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-muted text-foreground text-[10.5px] font-bold">
                        {a.status.replace(/_/g, " ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </ViewModal>

      {/* --- Confirm Delete Draft --- */}
      <ConfirmDialog
        open={Boolean(deleteDraft)}
        onOpenChange={(open) => !open && setDeleteDraft(null)}
        title="Delete Counter Draft?"
        description={
          deleteDraft
            ? `Permanently remove counter draft ${deleteDraft.trackingNo} for ${deleteDraft.applicantName}?`
            : ""
        }
        variant="destructive"
        confirmLabel="Delete Draft"
        onConfirm={handleConfirmDeleteDraft}
      />
    </div>
  );
}
