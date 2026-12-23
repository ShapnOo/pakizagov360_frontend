import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  Calculator,
  Calendar,
  CheckSquare,
  ChevronDownSquare,
  Copy,
  Download,
  FileText,
  Grid3x3,
  GripVertical,
  Hash,
  Heading2,
  Info,
  Monitor,
  Plus,
  Printer,
  QrCode,
  Redo2,
  RotateCcw,
  Scissors,
  Smartphone,
  Sparkles,
  Table2,
  Trash2,
  Type,
  Undo2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { QrCodeDisplay } from "../shared/QrCodeDisplay";
import { formatFieldNumber } from "../../utils/formLogic";
import type {
  DocChecklistItem,
  DynamicFieldDef,
  FormPaperLayout,
} from "../../types/cspTypes";

export const DEFAULT_FORM_LAYOUT: FormPaperLayout = {
  govTitleEn: "Government of the People's Republic of Bangladesh",
  govTitleBn: "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার",
  officeNameEn: "Pakiza Gov360 • Citizen Services Portal",
  officeNameBn: "পাকিজা গভ৩৬০ • নাগরিক সেবা পোর্টাল",
  showLogo: true,
  showPhotoBox: true,
  showApplicantSection: true,
  showDocumentsSection: true,
  showDeclaration: true,
  declarationEn:
    "Declaration: I hereby declare that all information provided in this form and all attached documents are true and accurate to the best of my knowledge.",
  declarationBn:
    "ঘোষণা: আমি এতদ্বারা ঘোষণা করছি যে, এই ফরমে প্রদত্ত সকল তথ্য ও সংযুক্ত কাগজপত্র আমার জ্ঞান ও বিশ্বাসমতে সম্পূর্ণ সত্য ও সঠিক।",
  leftSignLabelEn: "Date",
  leftSignLabelBn: "তারিখ",
  rightSignLabelEn: "Applicant's Signature",
  rightSignLabelBn: "আবেদনকারীর স্বাক্ষর",
  photoBoxPosition: "RIGHT",
  photoBoxLabelEn: "Attach Photograph",
  photoBoxLabelBn: "পাসপোর্ট ছবি সংযুক্ত করুন",
  accentColor: "slate",
  borderStyle: "bold",
  fontDensity: "standard",
  sec1TitleEn: "1. Applicant Information & Address",
  sec1TitleBn: "১. আবেদনকারীর সাধারণ তথ্য ও ঠিকানা",
  sec2TitleEn: "2. Service-Specific Details",
  sec2TitleBn: "২. সেবা সংক্রান্ত নির্দিষ্ট তথ্য",
  sec3TitleEn: "3. Required Documents Checklist",
  sec3TitleBn: "৩. সংযুক্ত প্রয়োজনীয় কাগজপত্র",
  applicantFields: [
    { id: "af-1", labelEn: "Applicant Name", labelBn: "পূর্ণ নাম" },
    { id: "af-2", labelEn: "National ID (NID)", labelBn: "জাতীয় পরিচয়পত্র (NID)" },
    { id: "af-3", labelEn: "Father's Name", labelBn: "পিতার নাম" },
    { id: "af-4", labelEn: "Mother's Name", labelBn: "মাতার নাম" },
    { id: "af-5", labelEn: "Date of Birth", labelBn: "জন্ম তারিখ" },
    { id: "af-6", labelEn: "Mobile Number", labelBn: "মোবাইল নম্বর" },
    { id: "af-7", labelEn: "Email Address", labelBn: "ই-মেইল" },
    { id: "af-8", labelEn: "Division / District", labelBn: "বিভাগ / জেলা" },
  ],
  footerNoteEn: "Official Government Form • Submit online or at the nearest UDC Service Counter",
  footerNoteBn: "সরকারি আবেদন ফরম • অনলাইন অথবা নিকটস্থ ইউডিসি কাউন্টারে দাখিল করুন",
  watermarkText: "",
  websiteUrl: "",
  numberFormat: "en",
  showMemoBar: false,
  memoLabelEn: "Memo No:",
  memoLabelBn: "স্মারক নং-",
  memoDefaultValue: "",
  showSubjectLine: false,
  subjectTextEn: "",
  subjectTextBn: "",
  showIntroParagraph: false,
  introParagraphEn: "",
  introParagraphBn: "",
  clauses: [],
  showSealBox: false,
  sealLabelEn: "Official Seal",
  sealLabelBn: "দাপ্তরিক সীলমোহর",
  showOfficerSignBlock: false,
  officerSignFields: [
    { id: "os-1", labelEn: "Signature", labelBn: "স্বাক্ষর" },
    { id: "os-2", labelEn: "Name", labelBn: "নাম" },
    { id: "os-3", labelEn: "Designation", labelBn: "পদবি" },
    { id: "os-4", labelEn: "Telephone", labelBn: "টেলিফোন নম্বর" },
    { id: "os-5", labelEn: "Email", labelBn: "ই-মেইল" },
    { id: "os-6", labelEn: "Website", labelBn: "ওয়েবসাইট" },
  ],
  showRecipientBlock: false,
  recipientTitleEn: "To",
  recipientTitleBn: "প্রাপক",
  recipientTextEn: "",
  recipientTextBn: "",
  customLogoUrl: "",
  showFieldNumbers: false,
  showQrBlock: false,
  qrLabelEn: "Scan to verify",
  qrLabelBn: "যাচাই করতে স্ক্যান করুন",
  showCcBlock: false,
  ccTitleEn: "Copy to (CC)",
  ccTitleBn: "অনুলিপি (সদয় অবগতি ও প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য)",
  ccItems: [],
};

const ACCENT_STYLES: Record<string, { border: string; headerBg: string; text: string }> = {
  slate: { border: "border-slate-800", headerBg: "bg-slate-100", text: "text-slate-900" },
  green: { border: "border-[#006A4E]", headerBg: "bg-[#006A4E]/10", text: "text-[#006A4E]" },
  navy: { border: "border-[#0B4F6C]", headerBg: "bg-[#0B4F6C]/10", text: "text-[#0B4F6C]" },
  blue: { border: "border-[#1D4ED8]", headerBg: "bg-[#1D4ED8]/10", text: "text-[#1D4ED8]" },
};

const BORDER_WIDTH: Record<string, string> = {
  bold: "border-[1.5px]",
  thin: "border",
  soft: "border border-slate-300 rounded-md",
};

const DENSITY_CLASS: Record<string, string> = {
  compact: "text-[10px] leading-tight",
  standard: "text-[11px] leading-snug",
  spacious: "text-[12px] leading-relaxed",
};

interface DynamicFormBuilderProps {
  serviceCode: string;
  serviceNameEn: string;
  serviceNameBn: string;
  slaWorkingDays: number;
  fields: DynamicFieldDef[];
  layout?: FormPaperLayout;
  checklist?: DocChecklistItem[];
  language?: "en" | "bn";
  readOnly?: boolean;
  onChange: (nextFields: DynamicFieldDef[]) => void;
  onLayoutChange?: (nextLayout: FormPaperLayout) => void;
  onChecklistChange?: (nextChecklist: DocChecklistItem[]) => void;
}

const PALETTE: Array<{
  type: DynamicFieldDef["type"];
  labelEn: string;
  labelBn: string;
  icon: typeof Type;
  defaultSpan: 3 | 4 | 6 | 12;
}> = [
  { type: "text", labelEn: "Text Input", labelBn: "টেক্সট ইনপুট", icon: Type, defaultSpan: 6 },
  { type: "number", labelEn: "Number", labelBn: "সংখ্যা", icon: Hash, defaultSpan: 6 },
  { type: "date", labelEn: "Date Picker", labelBn: "তারিখ", icon: Calendar, defaultSpan: 6 },
  { type: "select", labelEn: "Dropdown", labelBn: "ড্রপডাউন", icon: ChevronDownSquare, defaultSpan: 6 },
  { type: "textarea", labelEn: "Long Text", labelBn: "বড় টেক্সট", icon: AlignLeft, defaultSpan: 12 },
  { type: "checkbox", labelEn: "Checkbox", labelBn: "চেকবক্স", icon: CheckSquare, defaultSpan: 12 },
  { type: "digit_boxes", labelEn: "Digit Boxes", labelBn: "ঘরভিত্তিক ইনপুট", icon: Grid3x3, defaultSpan: 12 },
  { type: "table", labelEn: "Table Block", labelBn: "টেবিল ব্লক", icon: Table2, defaultSpan: 12 },
  { type: "section_heading", labelEn: "Sub-Heading", labelBn: "উপ-শিরোনাম", icon: Heading2, defaultSpan: 12 },
  { type: "note_block", labelEn: "Note / Hint", labelBn: "নির্দেশনা নোট", icon: Info, defaultSpan: 12 },
  { type: "calculated", labelEn: "Calculated", labelBn: "স্বয়ংক্রিয় হিসাব", icon: Calculator, defaultSpan: 6 },
  { type: "page_break", labelEn: "Page Break", labelBn: "পেজ ব্রেক", icon: Scissors, defaultSpan: 12 },
];

const SPAN_CLASS: Record<number, string> = {
  3: "sm:col-span-3",
  4: "sm:col-span-4",
  6: "sm:col-span-6",
  12: "sm:col-span-12",
};

const SPAN_OPTIONS: Array<{ span: 3 | 4 | 6 | 12; label: string }> = [
  { span: 3, label: "1/4" },
  { span: 4, label: "1/3" },
  { span: 6, label: "1/2" },
  { span: 12, label: "Full" },
];

type SelectionTarget =
  | { kind: "HEADER" }
  | { kind: "APPLICANT" }
  | { kind: "DOCUMENTS" }
  | { kind: "FOOTER" }
  | { kind: "FIELD"; id: string };

export function DynamicFormBuilder({
  serviceCode,
  serviceNameEn,
  serviceNameBn,
  slaWorkingDays,
  fields,
  layout,
  checklist = [],
  language = "en",
  readOnly = false,
  onChange,
  onLayoutChange,
  onChecklistChange,
}: DynamicFormBuilderProps) {
  const isBn = language === "bn";
  const paper: FormPaperLayout = { ...DEFAULT_FORM_LAYOUT, ...(layout || {}) };
  const [selection, setSelection] = useState<SelectionTarget>({ kind: "HEADER" });
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragPaletteType, setDragPaletteType] = useState<DynamicFieldDef["type"] | null>(null);
  const [newOptionText, setNewOptionText] = useState("");
  const [newDocEn, setNewDocEn] = useState("");
  const [newDocReq, setNewDocReq] = useState(true);
  const [newApplicantField, setNewApplicantField] = useState("");
  const [newColText, setNewColText] = useState("");
  const [newClauseText, setNewClauseText] = useState("");
  const [newCcText, setNewCcText] = useState("");
  const [viewMode, setViewMode] = useState<"paper" | "mobile">("paper");
  const [past, setPast] = useState<DynamicFieldDef[][]>([]);
  const [future, setFuture] = useState<DynamicFieldDef[][]>([]);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const commitFields = (next: DynamicFieldDef[]) => {
    setPast((p) => [...p.slice(-19), fields]);
    setFuture([]);
    onChange(next);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [fields, ...f.slice(0, 19)]);
    onChange(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-19), fields]);
    onChange(next);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (readOnly) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const applyPreset = (preset: "NOC" | "TRADE" | "CERT") => {
    if (readOnly || !onLayoutChange) return;
    if (preset === "NOC") {
      onLayoutChange({
        ...paper,
        govTitleBn: "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার",
        formTitleEn: "NO OBJECTION CERTIFICATE (NOC)",
        formTitleBn: "অনাপত্তি সনদ (NOC)",
        showLogo: true,
        showPhotoBox: false,
        showMemoBar: true,
        showSubjectLine: true,
        subjectTextEn: "No Objection Certificate (NOC) for Passport / Official Purpose",
        subjectTextBn: "পাসপোর্ট / দাপ্তরিক প্রয়োজনে অনাপত্তি সনদ (NOC) প্রদান",
        showIntroParagraph: true,
        introParagraphEn: "This is to certify that the applicant is permanently employed at this office and there is no adverse record against him/her.",
        introParagraphBn: "প্রত্যয়ন করা যাচ্ছে যে, আবেদনকারী অত্র কার্যালয়ে স্থায়ী ভিত্তিতে নিযুক্ত আছেন এবং তাঁর বিরুদ্ধে বিরূপ কোনো তথ্য নেই।",
        showFieldNumbers: true,
        numberFormat: "bn",
        showSealBox: true,
        showOfficerSignBlock: true,
        showRecipientBlock: true,
        showCcBlock: true,
        showQrBlock: true,
        clauses: [
          { id: "cl-1", textEn: "The applicant is a citizen of Bangladesh.", textBn: "আবেদনকারী বাংলাদেশের নাগরিক। তাঁকে পাসপোর্ট প্রদানে আপত্তি নাই।" },
          { id: "cl-2", textEn: "This NOC is valid for 06 (six) months from issue date.", textBn: "অনাপত্তি সনদ (NOC) একবার ব্যবহারযোগ্য এবং ইস্যুর তারিখ হতে ০৬ (ছয়) মাস পর্যন্ত কার্যকর থাকবে।" },
        ],
      });
      toast.success("Applied BD Govt NOC preset!");
    } else if (preset === "TRADE") {
      onLayoutChange({
        ...paper,
        accentColor: "green",
        showPhotoBox: true,
        showMemoBar: false,
        showSubjectLine: false,
        showIntroParagraph: false,
        showSealBox: true,
        showQrBlock: true,
        showRecipientBlock: false,
        showCcBlock: false,
        showFieldNumbers: true,
        numberFormat: "en",
      });
      toast.success("Applied Trade Licence preset!");
    } else {
      onLayoutChange({
        ...paper,
        accentColor: "navy",
        showPhotoBox: true,
        showMemoBar: true,
        showSealBox: true,
        showOfficerSignBlock: true,
        showQrBlock: true,
        showCcBlock: false,
        showFieldNumbers: false,
      });
      toast.success("Applied Citizen Certificate preset!");
    }
  };

  const accent = ACCENT_STYLES[paper.accentColor || "slate"] || ACCENT_STYLES.slate;
  const borderW = BORDER_WIDTH[paper.borderStyle || "bold"] || BORDER_WIDTH.bold;
  const density = DENSITY_CLASS[paper.fontDensity || "standard"] || DENSITY_CLASS.standard;
  const applicantRows = paper.applicantFields || DEFAULT_FORM_LAYOUT.applicantFields!;

  const handleExportJson = () => {
    const payload = {
      serviceCode,
      serviceNameEn,
      serviceNameBn,
      formLayout: paper,
      customFields: fields,
      documentChecklist: checklist,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${serviceCode.toLowerCase()}-form-schema.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${serviceCode} dynamic form schema JSON.`);
  };

  const selectedField =
    selection.kind === "FIELD"
      ? fields.find((f) => f.id === selection.id) || null
      : null;

  const patchLayout = (patch: Partial<FormPaperLayout>) => {
    if (readOnly || !onLayoutChange) return;
    onLayoutChange({ ...paper, ...patch });
  };

  const createField = (type: DynamicFieldDef["type"]): DynamicFieldDef => {
    const meta = PALETTE.find((p) => p.type === type)!;
    const suffix = Date.now().toString().slice(-4);
    return {
      id: `cf-${Date.now()}-${Math.floor(Math.random() * 99)}`,
      key: `${type}_${suffix}`,
      labelEn: `New ${meta.labelEn}`,
      labelBn: `নতুন ${meta.labelBn}`,
      type,
      required: false,
      colSpan: meta.defaultSpan,
      placeholderEn: type === "textarea" || type === "date" ? "" : `Enter ${meta.labelEn.toLowerCase()}...`,
      options:
        type === "select"
          ? [
              { value: "OPTION_1", labelEn: "Option 1", labelBn: "বিকল্প ১" },
              { value: "OPTION_2", labelEn: "Option 2", labelBn: "বিকল্প ২" },
            ]
          : undefined,
      inputStyle: type === "digit_boxes" ? "boxes" : "dotted",
      boxCount: type === "digit_boxes" ? 10 : undefined,
      formula: type === "calculated" ? "" : undefined,
      tableColumns:
        type === "table"
          ? [
              { id: "col-1", labelEn: "SL", labelBn: "ক্রমিক নং", type: "text" },
              { id: "col-2", labelEn: "Name", labelBn: "নাম", type: "text" },
              { id: "col-3", labelEn: "Relation", labelBn: "সম্পর্ক", type: "text" },
              { id: "col-4", labelEn: "Date of Birth", labelBn: "জন্ম তারিখ", type: "date" },
              { id: "col-5", labelEn: "NID / Birth Reg No", labelBn: "জাতীয় পরিচয়পত্র/জন্ম নিবন্ধন নম্বর", type: "text" },
            ]
          : undefined,
      tableRows: type === "table" ? 2 : undefined,
    };
  };

  const addFieldAt = (type: DynamicFieldDef["type"], index?: number) => {
    if (readOnly) return;
    const next = [...fields];
    const item = createField(type);
    if (index === undefined || index < 0 || index > next.length) {
      next.push(item);
    } else {
      next.splice(index, 0, item);
    }
    commitFields(next);
    setSelection({ kind: "FIELD", id: item.id });
    toast.success(`Added "${item.labelEn}"`);
  };

  const updateField = (id: string, patch: Partial<DynamicFieldDef>) => {
    if (readOnly) return;
    commitFields(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const duplicateField = (field: DynamicFieldDef) => {
    if (readOnly) return;
    const idx = fields.findIndex((f) => f.id === field.id);
    const copy: DynamicFieldDef = {
      ...field,
      id: `cf-${Date.now()}`,
      key: `${field.key}_copy_${Date.now().toString().slice(-3)}`,
      labelEn: `${field.labelEn} (Copy)`,
      labelBn: `${field.labelBn} (কপি)`,
    };
    const next = [...fields];
    next.splice(idx + 1, 0, copy);
    commitFields(next);
    setSelection({ kind: "FIELD", id: copy.id });
  };

  const removeField = (id: string) => {
    if (readOnly) return;
    const next = fields.filter((f) => f.id !== id);
    commitFields(next);
    setSelection(next[0] ? { kind: "FIELD", id: next[0].id } : { kind: "HEADER" });
    toast.success("Field removed.");
  };

  const addQuickBlock = (kind: "CONTACT" | "ADDRESS" | "NID_BOX" | "FAMILY_TABLE") => {
    if (readOnly) return;
    const ts = Date.now().toString().slice(-4);
    const items: DynamicFieldDef[] =
      kind === "CONTACT"
        ? [
            { id: `cf-q1-${ts}`, key: `contact_nid_${ts}`, labelEn: "National ID (NID)", labelBn: "জাতীয় পরিচয়পত্র", type: "text", required: true, colSpan: 6 },
            { id: `cf-q2-${ts}`, key: `contact_mob_${ts}`, labelEn: "Mobile Number", labelBn: "মোবাইল নম্বর", type: "text", required: true, colSpan: 6 },
          ]
        : kind === "NID_BOX"
          ? [
              { id: `cf-q6-${ts}`, key: `nid_boxes_${ts}`, labelEn: "National ID (NID)", labelBn: "জাতীয় পরিচয়পত্র", type: "digit_boxes", required: true, colSpan: 12, inputStyle: "boxes", boxCount: 17 },
              { id: `cf-q7-${ts}`, key: `ret_date_${ts}`, labelEn: "Date (DDMMYYYY)", labelBn: "তারিখ (দিন/মাস/বছর)", type: "digit_boxes", required: false, colSpan: 12, inputStyle: "boxes", boxCount: 8 },
            ]
          : kind === "FAMILY_TABLE"
            ? [
                {
                  id: `cf-q8-${ts}`,
                  key: `family_members_${ts}`,
                  labelEn: "Family Members Details",
                  labelBn: "আবেদনকারীর পরিবারবর্গের বিবরণ",
                  type: "table",
                  required: false,
                  colSpan: 12,
                  tableRows: 2,
                  tableColumns: [
                    { id: "col-1", labelEn: "SL", labelBn: "ক্রমিক নং" },
                    { id: "col-2", labelEn: "Name", labelBn: "নাম" },
                    { id: "col-3", labelEn: "Relation", labelBn: "সম্পর্ক" },
                    { id: "col-4", labelEn: "Date of Birth", labelBn: "জন্ম তারিখ" },
                    { id: "col-5", labelEn: "NID / Birth Reg No", labelBn: "এনআইডি / জন্ম নিবন্ধন" },
                  ],
                },
              ]
            : [
                { id: `cf-q3-${ts}`, key: `addr_dist_${ts}`, labelEn: "District", labelBn: "জেলা", type: "text", required: true, colSpan: 6 },
                { id: `cf-q4-${ts}`, key: `addr_ward_${ts}`, labelEn: "Ward / Union", labelBn: "ওয়ার্ড / ইউনিয়ন", type: "text", required: true, colSpan: 6 },
                { id: `cf-q5-${ts}`, key: `addr_full_${ts}`, labelEn: "Full Address", labelBn: "পূর্ণ ঠিকানা", type: "textarea", required: true, colSpan: 12 },
              ];
    onChange([...fields, ...items]);
    setSelection({ kind: "FIELD", id: items[0].id });
    toast.success(
      kind === "CONTACT"
        ? "Added NID + Mobile pair!"
        : kind === "NID_BOX"
          ? "Added 17-box NID + 8-box Date!"
          : kind === "FAMILY_TABLE"
            ? "Added repeating table block!"
            : "Added Address block!",
    );
  };

  const handleDropOnField = (targetIdx: number) => {
    if (readOnly) return;
    if (dragPaletteType) {
      addFieldAt(dragPaletteType, targetIdx);
    } else if (dragIndex !== null && dragIndex !== targetIdx) {
      const next = [...fields];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIdx, 0, moved);
      onChange(next);
      setSelection({ kind: "FIELD", id: moved.id });
    }
    setDragIndex(null);
    setDragOverIndex(null);
    setDragPaletteType(null);
  };

  const defaultFormTitle = isBn
    ? `${serviceNameBn} — আবেদন ফরম`
    : `${serviceNameEn} — Application Form`;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start w-full max-w-full overflow-x-hidden">
      {/* LEFT: Field Palette & Quick Blocks */}
      <div className="xl:col-span-2 min-w-0 rounded-xl bg-card border border-border/80 p-3 shadow-xs space-y-3 print:hidden">
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground px-1">
            {isBn ? "ফিল্ড প্যালেট" : "Add Field"}
          </div>
          <div className="grid grid-cols-2 xl:grid-cols-1 gap-1.5">
            {PALETTE.map((p) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.type}
                  type="button"
                  disabled={readOnly}
                  draggable={!readOnly}
                  onDragStart={() => {
                    setDragPaletteType(p.type);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragPaletteType(null);
                    setDragOverIndex(null);
                  }}
                  onClick={() => addFieldAt(p.type)}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg border border-border bg-background hover:border-primary/60 hover:bg-primary/5 hover:translate-x-0.5 active:scale-[0.97] text-xs font-semibold text-foreground cursor-grab active:cursor-grabbing disabled:opacity-50 transition-all duration-150"
                >
                  <Icon className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">{isBn ? p.labelBn : p.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {!readOnly && (
          <div className="pt-2 border-t border-border space-y-1.5">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground px-1">
              Quick Blocks
            </div>
            <button
              type="button"
              onClick={() => addQuickBlock("CONTACT")}
              className="w-full h-8 px-2.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/15 text-primary text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Sparkles className="size-3" />
              + NID / Mobile
            </button>
            <button
              type="button"
              onClick={() => addQuickBlock("ADDRESS")}
              className="w-full h-8 px-2.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/15 text-primary text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Sparkles className="size-3" />
              + Address Block
            </button>
            <button
              type="button"
              onClick={() => addQuickBlock("NID_BOX")}
              className="w-full h-8 px-2.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/15 text-primary text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Grid3x3 className="size-3" />
              + 17-Box NID / Date
            </button>
            <button
              type="button"
              onClick={() => addQuickBlock("FAMILY_TABLE")}
              className="w-full h-8 px-2.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/15 text-primary text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <Table2 className="size-3" />
              + Repeating Table
            </button>
          </div>
        )}

        <div className="pt-2 border-t border-border space-y-1">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground px-1">
            Form Sections
          </div>
          {(
            [
              ["HEADER", "Header & Theme"],
              ["APPLICANT", "Applicant Info"],
              ["DOCUMENTS", "Documents Table"],
              ["FOOTER", "Footer & Sign"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setSelection({ kind: k })}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                selection.kind === k
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <FileText className="size-3" />
              {lbl}
            </button>
          ))}
        </div>

        <div className="space-y-1.5 pt-1 border-t border-border">
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="size-3.5" />
            Print A4 Form
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="w-full h-7 px-3 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="size-3" />
            Export JSON Schema
          </button>
          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                onLayoutChange?.({ ...DEFAULT_FORM_LAYOUT });
                toast.info("Form layout reset to default.");
              }}
              className="w-full h-7 px-3 rounded-lg border border-border/70 text-muted-foreground hover:text-foreground text-[10.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="size-3" />
              Reset Layout
            </button>
          )}
        </div>
      </div>

      {/* CENTER: WYSIWYG Printable Government of Bangladesh A4 Paper Canvas */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => {
          if (dragPaletteType) addFieldAt(dragPaletteType);
          setDragPaletteType(null);
          setDragIndex(null);
          setDragOverIndex(null);
        }}
        className="xl:col-span-7 min-w-0 rounded-xl bg-slate-200/70 dark:bg-slate-900/60 p-3 sm:p-5 overflow-x-auto space-y-2.5"
      >
        {/* Canvas Toolbar: Undo/Redo, Paper/Mobile toggle, Presets */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-2 bg-card/90 border border-border/80 rounded-lg px-2.5 py-1.5 shadow-2xs">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={readOnly || past.length === 0}
              onClick={handleUndo}
              className="h-7 px-2 rounded border border-border bg-background hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="size-3" /> Undo
            </button>
            <button
              type="button"
              disabled={readOnly || future.length === 0}
              onClick={handleRedo}
              className="h-7 px-2 rounded border border-border bg-background hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="size-3" /> Redo
            </button>
          </div>

          {!readOnly && (
            <div className="inline-flex items-center gap-1">
              <span className="text-[10px] font-bold text-muted-foreground mr-0.5">Presets:</span>
              {(["NOC", "TRADE", "CERT"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="h-6 px-2 rounded bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-bold cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex items-center rounded-md border border-border overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode("paper")}
              className={`h-7 px-2 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                viewMode === "paper" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"
              }`}
            >
              <Monitor className="size-3" /> A4
            </button>
            <button
              type="button"
              onClick={() => setViewMode("mobile")}
              className={`h-7 px-2 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                viewMode === "mobile" ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"
              }`}
            >
              <Smartphone className="size-3" /> Mobile
            </button>
          </div>
        </div>

        <div className={`printable-a4 relative overflow-hidden bg-white text-slate-900 border border-slate-300 shadow-lg rounded-sm p-5 sm:p-7 space-y-4 transition-all duration-200 ${density} ${viewMode === "mobile" ? "max-w-[390px] mx-auto" : ""}`}>
          {paper.watermarkText && (
            <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center">
              <span className="text-4xl sm:text-5xl font-black uppercase tracking-[0.25em] text-slate-900/[0.06] -rotate-24 whitespace-nowrap">
                {paper.watermarkText}
              </span>
            </div>
          )}
          {/* CLICKABLE HEADER */}
          <div
            onClick={() => setSelection({ kind: "HEADER" })}
            className={`relative flex items-start justify-center min-h-[96px] p-2 rounded transition-all cursor-pointer border-2 ${
              selection.kind === "HEADER"
                ? "border-primary bg-primary/5"
                : "border-transparent hover:border-dashed hover:border-primary/40"
            }`}
            title="Click to edit Header, Logo & Photo Box"
          >
            <div className="text-center space-y-0.5 px-20">
              {paper.showLogo && (
                <img
                  src={paper.customLogoUrl || "/images/bangladesh-gov-logo.png"}
                  alt="Government Logo"
                  className="size-11 mx-auto object-contain mb-1"
                />
              )}
              <div className="text-[13.5px] font-extrabold text-slate-900">
                {isBn ? paper.govTitleBn : paper.govTitleEn}
              </div>
              <div className="text-[10.5px] font-semibold text-slate-700">
                {isBn ? paper.officeNameBn : paper.officeNameEn}
              </div>
              {paper.websiteUrl && (
                <div className="text-[9.5px] font-medium text-slate-700">
                  {isBn ? "ওয়েবসাইট:" : "Website:"} {paper.websiteUrl}
                </div>
              )}
              <div className="text-[9.5px] text-slate-500">
                Form Code: <strong className="font-mono text-slate-800">{serviceCode}</strong> • SLA: {slaWorkingDays} Working Days
              </div>
              <div className="text-[12px] font-extrabold uppercase tracking-wide text-slate-900 pt-1 underline underline-offset-4">
                {(isBn ? paper.formTitleBn : paper.formTitleEn) || defaultFormTitle}
              </div>
            </div>
            {paper.showPhotoBox && (
              <div
                className={`absolute top-2 w-[78px] h-[92px] border-[1.5px] ${accent.border} flex items-center justify-center text-center text-[9px] font-semibold text-slate-600 p-1 leading-tight bg-white ${
                  paper.photoBoxPosition === "LEFT" ? "left-2" : "right-2"
                }`}
              >
                {isBn ? paper.photoBoxLabelBn || "পাসপোর্ট ছবি সংযুক্ত করুন" : paper.photoBoxLabelEn || "Attach Photograph"}
              </div>
            )}
          </div>

          {/* OFFICIAL MEMO NO & BOXED DATE BAR */}
          {paper.showMemoBar && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-[10.5px] px-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <span>{isBn ? paper.memoLabelBn || "স্মারক নং-" : paper.memoLabelEn || "Memo No:"}</span>
                <span className="inline-block min-w-[140px] border-b border-dotted border-slate-700 h-4 px-1 font-mono text-[10px]">
                  {paper.memoDefaultValue || ""}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <span>{isBn ? "তারিখ :" : "Date:"}</span>
                <span className="inline-flex items-center gap-0.5">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="size-4 border border-slate-800 inline-block bg-white" />
                  ))}
                </span>
              </div>
            </div>
          )}

          {/* SUBJECT LINE & INTRO PARAGRAPH */}
          {(paper.showSubjectLine || paper.showIntroParagraph) && (
            <div className="space-y-2 px-1 text-[10.5px]">
              {paper.showSubjectLine && (
                <div className="font-bold text-slate-900">
                  <span className="underline">{isBn ? "বিষয়:" : "Subject:"}</span>{" "}
                  {(isBn ? paper.subjectTextBn : paper.subjectTextEn) ||
                    (isBn ? "অনাপত্তি সনদ / সেবা প্রদানের আবেদন।" : "Application subject line...")}
                </div>
              )}
              {paper.showIntroParagraph && (
                <p className="text-slate-800 leading-relaxed text-justify indent-6">
                  {(isBn ? paper.introParagraphBn : paper.introParagraphEn) ||
                    (isBn
                      ? "এখানে দাপ্তরিক বিবরণ বা প্রারম্ভিক অনুচ্ছেদ লিখুন..."
                      : "Write the official narrative / introduction paragraph here...")}
                </p>
              )}
            </div>
          )}

          {/* SECTION 1: CLICKABLE Applicant Information (Toggleable & Dynamic Rows) */}
          {paper.showApplicantSection && (
            <div
              onClick={() => setSelection({ kind: "APPLICANT" })}
              className={`${borderW} ${accent.border} transition-all cursor-pointer ${
                selection.kind === "APPLICANT" ? "ring-2 ring-primary/25" : "hover:border-primary/60"
              }`}
              title="Click to edit Applicant Info fields"
            >
              <div className={`border-b ${accent.border} ${accent.headerBg} ${accent.text} px-3 py-1 flex items-center justify-between font-extrabold text-[10.5px] uppercase tracking-wide`}>
                <span>{isBn ? paper.sec1TitleBn : paper.sec1TitleEn}</span>
                <span className="text-[9.5px] font-semibold opacity-70 normal-case print:hidden">
                  Click to edit ({applicantRows.length})
                </span>
              </div>
              <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 text-[10.5px]">
                {applicantRows.map((row) => (
                  <div key={row.id} className="flex items-end gap-1.5">
                    <span className="font-semibold text-slate-800 shrink-0 min-w-[105px]">
                      {isBn ? row.labelBn : row.labelEn}
                    </span>
                    <span className="font-bold">:</span>
                    <span className="flex-1 border-b border-dotted border-slate-600 h-3.5" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 2: DRAGGABLE, RESIZABLE SERVICE-SPECIFIC FIELDS */}
          <div className={`${borderW} ${accent.border}`}>
            <div className={`border-b ${accent.border} ${accent.headerBg} ${accent.text} px-3 py-1 flex items-center justify-between font-extrabold text-[10.5px] uppercase tracking-wide`}>
              <span>{isBn ? paper.sec2TitleBn : paper.sec2TitleEn}</span>
              <span className="text-[9.5px] font-semibold opacity-70 normal-case print:hidden">
                {fields.length} field(s) • Drag &amp; resize
              </span>
            </div>
            {fields.length === 0 ? (
              <div className="p-8 text-center text-slate-400 italic text-xs">
                Drag a field here from the left palette or click a field type to add.
              </div>
            ) : (
              <div className="p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-x-3 gap-y-2.5">
                {fields.map((f, idx) => {
                  const defaultSpan =
                    f.type === "textarea" ||
                    f.type === "checkbox" ||
                    f.type === "table" ||
                    f.type === "digit_boxes" ||
                    f.type === "section_heading" ||
                    f.type === "note_block" ||
                    f.type === "page_break"
                      ? 12
                      : 6;
                  const span = f.colSpan || defaultSpan;
                  const isLayoutBlock =
                    f.type === "section_heading" || f.type === "note_block" || f.type === "page_break";
                  const seqNum = !isLayoutBlock
                    ? fields
                        .slice(0, idx + 1)
                        .filter(
                          (x) =>
                            x.type !== "section_heading" &&
                            x.type !== "note_block" &&
                            x.type !== "page_break",
                        ).length
                    : 0;
                  const isSelected = selection.kind === "FIELD" && selection.id === f.id;
                  const isDragOver = dragOverIndex === idx;
                  const label = isBn ? f.labelBn : f.labelEn;

                  return (
                    <div
                      key={f.id}
                      draggable={!readOnly}
                      onDragStart={(e) => {
                        e.stopPropagation();
                        setDragIndex(idx);
                        setDragPaletteType(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDragOverIndex(idx);
                      }}
                      onDragLeave={() => {
                        if (dragOverIndex === idx) setDragOverIndex(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDropOnField(idx);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelection({ kind: "FIELD", id: f.id });
                      }}
                      className={`${SPAN_CLASS[span]} min-w-0 group relative rounded p-1.5 transition-all duration-200 cursor-pointer border ${
                        dragIndex === idx
                          ? "opacity-40 scale-[0.97] border-primary"
                          : isDragOver
                            ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                            : isSelected
                              ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                              : "border-transparent hover:border-dashed hover:border-primary/50"
                      }`}
                    >
                      {/* Floating Mini Actions on Hover / Selected (Hidden on Print) */}
                      {!readOnly && (
                        <div
                          className={`print:hidden flex items-center justify-between gap-1 mb-1 ${
                            isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                          } transition-opacity`}
                        >
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-primary">
                            <GripVertical className="size-3 cursor-grab" />
                            {SPAN_OPTIONS.map((o) => (
                              <button
                                key={o.span}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateField(f.id, { colSpan: o.span });
                                }}
                                className={`px-1 rounded text-[8.5px] cursor-pointer ${
                                  span === o.span ? "bg-primary text-white" : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {o.label}
                              </button>
                            ))}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                duplicateField(f);
                              }}
                              className="p-0.5 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                              title="Duplicate"
                            >
                              <Copy className="size-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeField(f.id);
                              }}
                              className="p-0.5 rounded hover:bg-red-100 text-red-600 cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="size-2.5" />
                            </button>
                          </span>
                        </div>
                      )}

                      {/* Authentic Paper Field Rendering */}
                      {f.type === "section_heading" ? (
                        <div className={`border-b ${accent.border} pb-0.5 text-[11px] font-extrabold uppercase tracking-wide ${accent.text}`}>
                          {label}
                        </div>
                      ) : f.type === "note_block" ? (
                        <div className="rounded border border-dashed border-slate-400 bg-slate-50 px-2.5 py-1.5 text-[10px] italic text-slate-700">
                          {label}
                        </div>
                      ) : f.type === "page_break" ? (
                        <div className="flex items-center gap-2 py-1 text-[9.5px] font-bold uppercase tracking-widest text-primary">
                          <span className="flex-1 border-t-2 border-dashed border-primary/50" />
                          <span className="inline-flex items-center gap-1">
                            <Scissors className="size-3" /> Page Break (Print)
                          </span>
                          <span className="flex-1 border-t-2 border-dashed border-primary/50" />
                        </div>
                      ) : (
                      <div className={f.type === "textarea" || f.type === "table" ? "space-y-1.5" : "flex flex-wrap items-end gap-x-1.5 gap-y-1"}>
                        <span className="font-semibold text-slate-800">
                          {paper.showFieldNumbers && seqNum > 0 && (
                            <span className="mr-1 font-bold">{formatFieldNumber(seqNum, paper.numberFormat || "en")}</span>
                          )}
                          {label}
                          {f.required && <span className="text-red-600 ml-0.5">*</span>}
                          {f.conditionalOn?.fieldKey && (
                            <span className="print:hidden ml-1 text-[8.5px] px-1 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                              IF {f.conditionalOn.fieldKey}
                            </span>
                          )}
                        </span>
                        {f.type !== "table" && <span className="font-bold">:</span>}
                        {f.type === "calculated" ? (
                          <span className="flex-1 min-w-[80px] border-b border-dotted border-slate-600 px-1 text-[10px] font-mono text-emerald-700">
                            = {f.formula || "{field1} + {field2}"}
                          </span>
                        ) : f.type === "table" ? (
                          <table className="w-full border-collapse text-[9.5px]">
                            <thead>
                              <tr className="bg-slate-50">
                                {(f.tableColumns || []).map((col) => (
                                  <th key={col.id} className="border border-slate-800 px-1.5 py-1 text-center font-bold">
                                    {isBn ? col.labelBn : col.labelEn}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {Array.from({ length: f.tableRows || 2 }).map((_, rIdx) => (
                                <tr key={rIdx}>
                                  {(f.tableColumns || []).map((col, cIdx) => (
                                    <td key={col.id} className="border border-slate-800 px-1.5 py-2 text-center text-slate-400">
                                      {cIdx === 0 && col.labelEn.toLowerCase().includes("sl") ? rIdx + 1 : ""}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : f.type === "digit_boxes" || f.inputStyle === "boxes" ? (
                          <span className="inline-flex flex-wrap items-center gap-[2px]">
                            {Array.from({ length: Math.min(20, Math.max(2, f.boxCount || 10)) }).map((_, bIdx) => (
                              <span key={bIdx} className="size-4 border border-slate-800 inline-block bg-white" />
                            ))}
                          </span>
                        ) : f.type === "select" ? (
                          <span className="inline-flex flex-wrap items-center gap-2.5 pb-0.5">
                            {(f.options || []).map((opt) => (
                              <span key={opt.value} className="inline-flex items-center gap-1 text-[10.5px]">
                                <span className="size-3 border-[1.5px] border-slate-800 inline-block bg-white" />
                                <span>{isBn ? opt.labelBn : opt.labelEn}</span>
                              </span>
                            ))}
                          </span>
                        ) : f.type === "checkbox" ? (
                          <span className="inline-flex items-center gap-3 pb-0.5 text-[10.5px]">
                            <span className="inline-flex items-center gap-1">
                              <span className="size-3 border-[1.5px] border-slate-800 inline-block bg-white" />
                              {isBn ? "হ্যাঁ" : "Yes"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <span className="size-3 border-[1.5px] border-slate-800 inline-block bg-white" />
                              {isBn ? "না" : "No"}
                            </span>
                          </span>
                        ) : f.type === "textarea" ? (
                          <div className="space-y-2.5 pt-0.5">
                            <div className="border-b border-dotted border-slate-600 h-2.5" />
                            <div className="border-b border-dotted border-slate-600 h-2.5" />
                          </div>
                        ) : (
                          <span className="flex-1 min-w-[70px] border-b border-dotted border-slate-600 h-3.5" />
                        )}
                      </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* SECTION 3: CLICKABLE Documents Checklist Table (Toggleable & Live-Editable) */}
          {paper.showDocumentsSection && (
            <div
              onClick={() => setSelection({ kind: "DOCUMENTS" })}
              className={`border-[1.5px] transition-all cursor-pointer ${
                selection.kind === "DOCUMENTS"
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-slate-800 hover:border-primary/60"
              }`}
              title="Click to add, toggle required, or remove documents"
            >
              <div className="border-b-[1.5px] border-slate-800 bg-slate-100 px-3 py-1 flex items-center justify-between font-extrabold text-[10.5px] uppercase tracking-wide">
                <span>{isBn ? "৩. সংযুক্ত প্রয়োজনীয় কাগজপত্র" : "3. Required Documents Checklist"}</span>
                <span className="text-[9.5px] font-semibold text-primary normal-case print:hidden">
                  Click to edit ({checklist.length})
                </span>
              </div>
              <table className="w-full border-collapse text-[10px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="border border-slate-700 px-2 py-1 text-center w-8">SL</th>
                    <th className="border border-slate-700 px-2 py-1 text-left">DOCUMENT NAME</th>
                    <th className="border border-slate-700 px-2 py-1 text-center w-16">REQ.</th>
                    <th className="border border-slate-700 px-2 py-1 text-center w-16">✓</th>
                  </tr>
                </thead>
                <tbody>
                  {checklist.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="border border-slate-700 px-2 py-1.5 text-center text-slate-500">
                        No checklist items configured.
                      </td>
                    </tr>
                  ) : (
                    checklist.map((doc, idx) => (
                      <tr key={doc.id}>
                        <td className="border border-slate-700 px-2 py-0.5 text-center">{idx + 1}</td>
                        <td className="border border-slate-700 px-2 py-0.5">{isBn ? doc.nameBn : doc.nameEn}</td>
                        <td className="border border-slate-700 px-2 py-0.5 text-center">{doc.required ? "Yes" : "Opt"}</td>
                        <td className="border border-slate-700 px-2 py-0.5 text-center">
                          <span className="size-3 border-[1.5px] border-slate-800 inline-block" />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* NUMBERED OFFICIAL CLAUSES (e.g. 06. Applicant is a citizen...) */}
          {(paper.clauses || []).length > 0 && (
            <div className="px-1 space-y-1 text-[10.5px] text-slate-800">
              {(paper.clauses || []).map((c, idx) => (
                <div key={c.id} className="flex items-start gap-2">
                  <span className="font-bold shrink-0">
                    {paper.numberFormat === "bn"
                      ? `${String(idx + 1).padStart(2, "0").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])}।`
                      : `${String(idx + 1).padStart(2, "0")}.`}
                  </span>
                  <span>{isBn ? c.textBn : c.textEn}</span>
                </div>
              ))}
            </div>
          )}

          {/* CLICKABLE FOOTER, OFFICIAL SEAL, OFFICER SIGN BLOCK & RECIPIENT */}
          <div
            onClick={() => setSelection({ kind: "FOOTER" })}
            className={`p-2 rounded transition-all cursor-pointer border-2 space-y-5 ${
              selection.kind === "FOOTER"
                ? "border-primary bg-primary/5"
                : "border-transparent hover:border-dashed hover:border-primary/40"
            }`}
            title="Click to edit Declaration, Seal, Authority & Recipient blocks"
          >
            {paper.showDeclaration && (
              <p className="text-[10px] text-slate-700 italic">
                {isBn ? paper.declarationBn : paper.declarationEn}
              </p>
            )}

            {(paper.showSealBox || paper.showOfficerSignBlock) && (
              <div className="flex flex-wrap items-center justify-between gap-6 pt-2">
                {paper.showSealBox ? (
                  <div className="size-24 rounded-full border-2 border-dashed border-slate-700 flex items-center justify-center text-center text-[9px] font-bold text-slate-600 p-2 leading-tight">
                    {isBn ? paper.sealLabelBn || "দাপ্তরিক সীলমোহর" : paper.sealLabelEn || "Official Seal"}
                  </div>
                ) : (
                  <div />
                )}
                {paper.showOfficerSignBlock && (
                  <div className="border-l-2 border-slate-700 pl-3 space-y-1 text-[10px] min-w-[240px]">
                    {(paper.officerSignFields || DEFAULT_FORM_LAYOUT.officerSignFields!).map((sf) => (
                      <div key={sf.id} className="flex items-end gap-1.5">
                        <span className="font-semibold w-20 shrink-0">{isBn ? sf.labelBn : sf.labelEn}</span>
                        <span className="font-bold">:</span>
                        <span className="flex-1 border-b border-dotted border-slate-600 h-3" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-end justify-between gap-6 pt-3">
              <div className="w-40 text-center">
                <div className="border-t border-dotted border-slate-700 pt-1 text-[10px] font-semibold">
                  {isBn ? paper.leftSignLabelBn : paper.leftSignLabelEn}
                </div>
              </div>
              <div className="w-52 text-center">
                <div className="border-t border-dotted border-slate-700 pt-1 text-[10px] font-semibold">
                  {isBn ? paper.rightSignLabelBn : paper.rightSignLabelEn}
                </div>
              </div>
            </div>

            {paper.showRecipientBlock && (
              <div className="pt-2 border-t border-dotted border-slate-300 text-[10px] space-y-0.5">
                <div className="font-bold text-slate-900">
                  {isBn ? paper.recipientTitleBn || "প্রাপক" : paper.recipientTitleEn || "To"}
                </div>
                <div className="whitespace-pre-line text-slate-700">
                  {(isBn ? paper.recipientTextBn : paper.recipientTextEn) ||
                    (isBn ? "বিভাগীয় পাসপোর্ট ও ভিসা অফিস / সংশ্লিষ্ট কর্তৃপক্ষ" : "Concerned Authority / Recipient Address")}
                </div>
              </div>
            )}

            {paper.showCcBlock && (paper.ccItems || []).length > 0 && (
              <div className="pt-2 border-t border-dotted border-slate-300 text-[10px] space-y-0.5">
                <div className="font-bold text-slate-900">
                  {isBn ? paper.ccTitleBn || "অনুলিপি:" : paper.ccTitleEn || "Copy to (CC):"}
                </div>
                <ol className="list-decimal pl-5 space-y-0.5 text-slate-700">
                  {(paper.ccItems || []).map((item) => (
                    <li key={item.id}>{isBn ? item.textBn : item.textEn}</li>
                  ))}
                </ol>
              </div>
            )}

            {paper.showQrBlock && (
              <div className="flex justify-end pt-1">
                <div className="inline-flex flex-col items-center gap-0.5 p-1.5 border border-slate-300 rounded bg-white">
                  <QrCodeDisplay value={`https://gov360.local/portal/apply?code=${serviceCode}`} size={54} />
                  <span className="text-[8.5px] font-bold text-slate-600 inline-flex items-center gap-0.5">
                    <QrCode className="size-2.5" />
                    {isBn ? paper.qrLabelBn || "যাচাই করতে স্ক্যান করুন" : paper.qrLabelEn || "Scan to verify"}
                  </span>
                </div>
              </div>
            )}

            {(paper.footerNoteEn || paper.footerNoteBn) && (
              <div className="pt-2 border-t border-dotted border-slate-300 text-center text-[9.5px] text-slate-500">
                {isBn ? paper.footerNoteBn : paper.footerNoteEn}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT: Contextual Inspector (Header / Footer / Field) */}
      <div className="xl:col-span-3 min-w-0 rounded-xl bg-card border border-border/80 p-4 shadow-xs space-y-3.5 overflow-hidden print:hidden">
        <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary border-b border-border pb-2">
          {selection.kind === "HEADER"
            ? "Header & Paper Settings"
            : selection.kind === "DOCUMENTS"
              ? "Documents Checklist Editor"
              : selection.kind === "FOOTER"
                ? "Footer & Signature Settings"
                : "Field Properties"}
        </div>

        {selection.kind === "DOCUMENTS" && (
          <div className="space-y-3 text-xs animate-in fade-in duration-150">
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {checklist.length === 0 ? (
                <div className="text-muted-foreground italic py-3 text-center">No documents yet.</div>
              ) : (
                checklist.map((doc, idx) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-foreground truncate">
                        {idx + 1}. {isBn ? doc.nameBn : doc.nameEn}
                      </div>
                      <button
                        type="button"
                        disabled={readOnly || !onChecklistChange}
                        onClick={() =>
                          onChecklistChange?.(
                            checklist.map((d) =>
                              d.id === doc.id ? { ...d, required: !d.required } : d,
                            ),
                          )
                        }
                        className={`text-[10px] font-bold cursor-pointer ${
                          doc.required ? "text-destructive" : "text-muted-foreground"
                        }`}
                      >
                        {doc.required ? "Required (click to toggle)" : "Optional (click to toggle)"}
                      </button>
                    </div>
                    {!readOnly && onChecklistChange && (
                      <button
                        type="button"
                        onClick={() => {
                          onChecklistChange(checklist.filter((d) => d.id !== doc.id));
                          toast.success(`Removed "${doc.nameEn}".`);
                        }}
                        className="text-destructive hover:bg-destructive/10 p-1 rounded cursor-pointer shrink-0"
                        aria-label="Remove document"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
            {!readOnly && onChecklistChange && (
              <div className="rounded-lg border border-border bg-muted/20 p-2.5 space-y-2">
                <FormInput
                  label="Add New Document"
                  value={newDocEn}
                  onChange={(e) => setNewDocEn(e.target.value)}
                  placeholder="e.g. Fire Safety Clearance"
                />
                <label className="flex items-center gap-2 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDocReq}
                    onChange={(e) => setNewDocReq(e.target.checked)}
                    className="size-3.5 accent-primary"
                  />
                  <span>Mandatory document</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (!newDocEn.trim()) return;
                    const name = newDocEn.trim();
                    onChecklistChange([
                      ...checklist,
                      {
                        id: `doc-${Date.now()}`,
                        nameEn: name,
                        nameBn: name,
                        required: newDocReq,
                        allowedTypes: "PDF/JPG/PNG ≤ 2MB",
                        maxSizeMb: 2,
                      },
                    ]);
                    setNewDocEn("");
                    toast.success(`Added "${name}" to checklist.`);
                  }}
                  className="w-full h-8 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Add Document Row
                </button>
              </div>
            )}
          </div>
        )}

        {selection.kind === "APPLICANT" && (
          <div className="space-y-3 text-xs animate-in fade-in duration-150">
            <FormInput
              label="Section 1 Title (EN)"
              disabled={readOnly}
              value={paper.sec1TitleEn || ""}
              onChange={(e) => patchLayout({ sec1TitleEn: e.target.value })}
            />
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {applicantRows.map((row, idx) => (
                <div key={row.id} className="flex items-center gap-1.5 rounded border border-border bg-background px-2 py-1">
                  <span className="text-[10px] font-bold text-muted-foreground shrink-0">{idx + 1}.</span>
                  <input
                    type="text"
                    disabled={readOnly}
                    value={isBn ? row.labelBn : row.labelEn}
                    onChange={(e) =>
                      patchLayout({
                        applicantFields: applicantRows.map((r) =>
                          r.id === row.id
                            ? isBn
                              ? { ...r, labelBn: e.target.value }
                              : { ...r, labelEn: e.target.value }
                            : r,
                        ),
                      })
                    }
                    className="flex-1 min-w-0 bg-transparent outline-none text-[11px] font-medium"
                  />
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() =>
                        patchLayout({
                          applicantFields: applicantRows.filter((r) => r.id !== row.id),
                        })
                      }
                      className="text-destructive cursor-pointer shrink-0"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {!readOnly && (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newApplicantField}
                  onChange={(e) => setNewApplicantField(e.target.value)}
                  placeholder="Add applicant row..."
                  className="flex-1 h-8 px-2.5 rounded-lg border border-border bg-card text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newApplicantField.trim()) return;
                    const lbl = newApplicantField.trim();
                    patchLayout({
                      applicantFields: [
                        ...applicantRows,
                        { id: `af-${Date.now()}`, labelEn: lbl, labelBn: lbl },
                      ],
                    });
                    setNewApplicantField("");
                  }}
                  className="h-8 px-2.5 rounded-lg bg-primary text-primary-foreground cursor-pointer"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {selection.kind === "HEADER" && (
          <div className="space-y-3 text-xs animate-in fade-in duration-150">
            <FormInput label="Gov Title (EN)" disabled={readOnly} value={paper.govTitleEn} onChange={(e) => patchLayout({ govTitleEn: e.target.value })} />
            <FormInput label="Gov Title (BN)" disabled={readOnly} value={paper.govTitleBn} onChange={(e) => patchLayout({ govTitleBn: e.target.value })} />
            <FormInput label="Office / Portal (EN)" disabled={readOnly} value={paper.officeNameEn} onChange={(e) => patchLayout({ officeNameEn: e.target.value })} />
            <FormInput label="Website URL (Optional)" disabled={readOnly} value={paper.websiteUrl || ""} placeholder="e.g. www.gov.bd" onChange={(e) => patchLayout({ websiteUrl: e.target.value })} />
            <FormInput label="Custom Form Title (EN)" disabled={readOnly} value={paper.formTitleEn || ""} placeholder={serviceNameEn} onChange={(e) => patchLayout({ formTitleEn: e.target.value })} />
            <div className="space-y-1.5 pt-1 border-t border-border">
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showMemoBar)} onChange={(e) => patchLayout({ showMemoBar: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Memo No &amp; Boxed Date Bar</span>
              </label>
              {paper.showMemoBar && (
                <FormInput label="Memo Prefix / Default" disabled={readOnly} value={paper.memoDefaultValue || ""} onChange={(e) => patchLayout({ memoDefaultValue: e.target.value })} />
              )}
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showSubjectLine)} onChange={(e) => patchLayout({ showSubjectLine: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Subject Line (বিষয়)</span>
              </label>
              {paper.showSubjectLine && (
                <FormInput label="Subject Text" disabled={readOnly} value={paper.subjectTextEn || ""} onChange={(e) => patchLayout({ subjectTextEn: e.target.value, subjectTextBn: e.target.value })} />
              )}
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showIntroParagraph)} onChange={(e) => patchLayout({ showIntroParagraph: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Intro Narrative Paragraph</span>
              </label>
              {paper.showIntroParagraph && (
                <FormTextarea label="Intro Paragraph" disabled={readOnly} value={paper.introParagraphEn || ""} onChange={(e) => patchLayout({ introParagraphEn: e.target.value, introParagraphBn: e.target.value })} />
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border">
              <FormSelect
                label="Accent Theme"
                disabled={readOnly}
                value={paper.accentColor || "slate"}
                onChange={(e) => patchLayout({ accentColor: e.target.value as FormPaperLayout["accentColor"] })}
                options={[
                  { value: "slate", label: "Classic Slate" },
                  { value: "green", label: "BD Green" },
                  { value: "navy", label: "Cabinet Navy" },
                  { value: "blue", label: "Royal Blue" },
                ]}
              />
              <FormSelect
                label="Border Style"
                disabled={readOnly}
                value={paper.borderStyle || "bold"}
                onChange={(e) => patchLayout({ borderStyle: e.target.value as FormPaperLayout["borderStyle"] })}
                options={[
                  { value: "bold", label: "Classic Bold" },
                  { value: "thin", label: "Thin Line" },
                  { value: "soft", label: "Soft Rounded" },
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <FormSelect
                label="Text Density"
                disabled={readOnly}
                value={paper.fontDensity || "standard"}
                onChange={(e) => patchLayout({ fontDensity: e.target.value as FormPaperLayout["fontDensity"] })}
                options={[
                  { value: "compact", label: "Compact" },
                  { value: "standard", label: "Standard" },
                  { value: "spacious", label: "Spacious" },
                ]}
              />
              <FormSelect
                label="Photo Position"
                disabled={readOnly}
                value={paper.photoBoxPosition || "RIGHT"}
                onChange={(e) => patchLayout({ photoBoxPosition: e.target.value as "LEFT" | "RIGHT" })}
                options={[
                  { value: "RIGHT", label: "Right" },
                  { value: "LEFT", label: "Left" },
                ]}
              />
            </div>
            <FormInput label="Watermark Text (Optional)" disabled={readOnly} value={paper.watermarkText || ""} placeholder="e.g. DRAFT / OFFICIAL" onChange={(e) => patchLayout({ watermarkText: e.target.value })} />
            <FormInput label="Footer Note (EN)" disabled={readOnly} value={paper.footerNoteEn || ""} onChange={(e) => patchLayout({ footerNoteEn: e.target.value })} />
            <div className="space-y-1.5 pt-1 border-t border-border">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold">Custom Logo Image</span>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string") {
                        patchLayout({ customLogoUrl: reader.result, showLogo: true });
                        toast.success("Custom logo uploaded!");
                      }
                    };
                    reader.readAsDataURL(file);
                    e.target.value = "";
                  }}
                />
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => logoInputRef.current?.click()}
                    className="h-6 px-2 rounded border border-border bg-background hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="size-3" /> Upload
                  </button>
                  {paper.customLogoUrl && !readOnly && (
                    <button
                      type="button"
                      onClick={() => patchLayout({ customLogoUrl: "" })}
                      className="h-6 px-1.5 rounded border border-destructive/30 text-destructive text-[10px] font-bold cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={paper.showLogo} onChange={(e) => patchLayout({ showLogo: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Government Logo</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showFieldNumbers)} onChange={(e) => patchLayout({ showFieldNumbers: e.target.checked })} className="size-4 accent-primary" />
                <span>Number Section 2 Fields (০১।, ০২।)</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showQrBlock)} onChange={(e) => patchLayout({ showQrBlock: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Verification QR Code Block</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={paper.showPhotoBox} onChange={(e) => patchLayout({ showPhotoBox: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Attach Photograph Box</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={paper.showApplicantSection} onChange={(e) => patchLayout({ showApplicantSection: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Section 1 (Applicant Info)</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={paper.showDocumentsSection} onChange={(e) => patchLayout({ showDocumentsSection: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Section 3 (Documents Table)</span>
              </label>
            </div>
          </div>
        )}

        {selection.kind === "FOOTER" && (
          <div className="space-y-3 text-xs animate-in fade-in duration-150">
            <div className="space-y-1.5 pb-2 border-b border-border">
              <div className="text-[11px] font-bold">Numbered Clauses (০৬, ০৭...)</div>
              {(paper.clauses || []).map((c, idx) => (
                <div key={c.id} className="flex items-start justify-between gap-1.5 rounded border border-border bg-background px-2 py-1">
                  <span className="text-[10.5px] leading-snug">{idx + 1}. {isBn ? c.textBn : c.textEn}</span>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => patchLayout({ clauses: (paper.clauses || []).filter((x) => x.id !== c.id) })}
                      className="text-destructive cursor-pointer shrink-0"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              ))}
              {!readOnly && (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={newClauseText}
                    onChange={(e) => setNewClauseText(e.target.value)}
                    placeholder="Add clause line..."
                    className="flex-1 h-7 px-2 rounded border border-border bg-card text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newClauseText.trim()) return;
                      const txt = newClauseText.trim();
                      patchLayout({
                        clauses: [...(paper.clauses || []), { id: `cl-${Date.now()}`, textEn: txt, textBn: txt }],
                      });
                      setNewClauseText("");
                    }}
                    className="h-7 px-2 rounded bg-primary text-primary-foreground cursor-pointer"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>
              )}
              <FormSelect
                label="Clause Numbering"
                disabled={readOnly}
                value={paper.numberFormat || "en"}
                onChange={(e) => patchLayout({ numberFormat: e.target.value as "en" | "bn" })}
                options={[
                  { value: "en", label: "01. 02. (English)" },
                  { value: "bn", label: "০১। ০২। (Bangla)" },
                ]}
              />
            </div>

            <div className="space-y-1.5 pb-2 border-b border-border">
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showSealBox)} onChange={(e) => patchLayout({ showSealBox: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Round Official Seal</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showOfficerSignBlock)} onChange={(e) => patchLayout({ showOfficerSignBlock: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Issuing Authority Block</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showRecipientBlock)} onChange={(e) => patchLayout({ showRecipientBlock: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Recipient Block (প্রাপক)</span>
              </label>
              {paper.showRecipientBlock && (
                <FormTextarea
                  label="Recipient Address (প্রাপক)"
                  disabled={readOnly}
                  value={paper.recipientTextEn || ""}
                  onChange={(e) => patchLayout({ recipientTextEn: e.target.value, recipientTextBn: e.target.value })}
                />
              )}
              <label className="flex items-center gap-2 font-semibold cursor-pointer pt-1">
                <input type="checkbox" disabled={readOnly} checked={Boolean(paper.showCcBlock)} onChange={(e) => patchLayout({ showCcBlock: e.target.checked })} className="size-4 accent-primary" />
                <span>Show Copy To / অনুলিপি (CC)</span>
              </label>
              {paper.showCcBlock && (
                <div className="space-y-1.5 pl-1">
                  {(paper.ccItems || []).map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-1 rounded border border-border bg-background px-2 py-1">
                      <span className="text-[10px] font-bold text-muted-foreground">{idx + 1}.</span>
                      <input
                        type="text"
                        disabled={readOnly}
                        value={isBn ? item.textBn : item.textEn}
                        onChange={(e) =>
                          patchLayout({
                            ccItems: (paper.ccItems || []).map((x) =>
                              x.id === item.id ? { ...x, textEn: e.target.value, textBn: e.target.value } : x,
                            ),
                          })
                        }
                        className="flex-1 min-w-0 bg-transparent outline-none text-[10.5px]"
                      />
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => patchLayout({ ccItems: (paper.ccItems || []).filter((x) => x.id !== item.id) })}
                          className="text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  ))}
                  {!readOnly && (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={newCcText}
                        onChange={(e) => setNewCcText(e.target.value)}
                        placeholder="Add CC office..."
                        className="flex-1 h-7 px-2 rounded border border-border bg-card text-[10.5px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCcText.trim()) return;
                          const txt = newCcText.trim();
                          patchLayout({ ccItems: [...(paper.ccItems || []), { id: `cc-${Date.now()}`, textEn: txt, textBn: txt }] });
                          setNewCcText("");
                        }}
                        className="h-7 px-2 rounded bg-primary text-primary-foreground cursor-pointer"
                      >
                        <Plus className="size-3" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 font-semibold cursor-pointer">
              <input type="checkbox" disabled={readOnly} checked={paper.showDeclaration} onChange={(e) => patchLayout({ showDeclaration: e.target.checked })} className="size-4 accent-primary" />
              <span>Show Declaration Paragraph</span>
            </label>
            <FormTextarea label="Declaration (EN)" disabled={readOnly} value={paper.declarationEn} onChange={(e) => patchLayout({ declarationEn: e.target.value })} />
            <FormTextarea label="Declaration (BN)" disabled={readOnly} value={paper.declarationBn} onChange={(e) => patchLayout({ declarationBn: e.target.value })} />
            <FormInput label="Left Signature Label (EN)" disabled={readOnly} value={paper.leftSignLabelEn} onChange={(e) => patchLayout({ leftSignLabelEn: e.target.value })} />
            <FormInput label="Right Signature Label (EN)" disabled={readOnly} value={paper.rightSignLabelEn} onChange={(e) => patchLayout({ rightSignLabelEn: e.target.value })} />
          </div>
        )}

        {selection.kind === "FIELD" && selectedField && (
          <div key={selectedField.id} className="space-y-3 text-xs animate-in fade-in slide-in-from-right-2 duration-150">
            <FormInput label="Label (English)" disabled={readOnly} value={selectedField.labelEn} onChange={(e) => updateField(selectedField.id, { labelEn: e.target.value })} />
            <FormInput label="Label (Bangla)" disabled={readOnly} value={selectedField.labelBn} onChange={(e) => updateField(selectedField.id, { labelBn: e.target.value })} />
            <FormInput label="Field Key" disabled={readOnly} value={selectedField.key} onChange={(e) => updateField(selectedField.id, { key: e.target.value.replace(/\s+/g, "_") })} />
            <FormSelect
              label="Field Type"
              disabled={readOnly}
              value={selectedField.type}
              onChange={(e) => {
                const nextType = e.target.value as DynamicFieldDef["type"];
                updateField(selectedField.id, {
                  type: nextType,
                  options:
                    nextType === "select" && !selectedField.options?.length
                      ? [
                          { value: "OPTION_1", labelEn: "Option 1", labelBn: "বিকল্প ১" },
                          { value: "OPTION_2", labelEn: "Option 2", labelBn: "বিকল্প ২" },
                        ]
                      : selectedField.options,
                });
              }}
              options={PALETTE.map((p) => ({ value: p.type, label: p.labelEn }))}
            />
            <div className="space-y-1">
              <label className="text-[11px] font-bold">Field Width</label>
              <div className="grid grid-cols-4 gap-1">
                {SPAN_OPTIONS.map((opt) => {
                  const active = (selectedField.colSpan || (selectedField.type === "textarea" || selectedField.type === "checkbox" ? 12 : 6)) === opt.span;
                  return (
                    <button
                      key={opt.span}
                      type="button"
                      disabled={readOnly}
                      onClick={() => updateField(selectedField.id, { colSpan: opt.span })}
                      className={`h-8 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                        active ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <FormInput label="Placeholder (EN)" disabled={readOnly} value={selectedField.placeholderEn || ""} onChange={(e) => updateField(selectedField.id, { placeholderEn: e.target.value })} />
            {(selectedField.type === "text" || selectedField.type === "number" || selectedField.type === "date" || selectedField.type === "digit_boxes") && (
              <div className="rounded-lg border border-border bg-muted/20 p-2.5 space-y-2">
                <FormSelect
                  label="Input Style"
                  disabled={readOnly}
                  value={selectedField.type === "digit_boxes" ? "boxes" : selectedField.inputStyle || "dotted"}
                  onChange={(e) =>
                    updateField(selectedField.id, {
                      inputStyle: e.target.value as "dotted" | "boxes",
                      boxCount: e.target.value === "boxes" ? selectedField.boxCount || 10 : selectedField.boxCount,
                    })
                  }
                  options={[
                    { value: "dotted", label: "Dotted Line (.........)" },
                    { value: "boxes", label: "Digit Boxes ([][][])" },
                  ]}
                />
                {(selectedField.type === "digit_boxes" || selectedField.inputStyle === "boxes") && (
                  <FormInput
                    label="Number of Boxes (2–20)"
                    type="number"
                    disabled={readOnly}
                    value={String(selectedField.boxCount || 10)}
                    onChange={(e) =>
                      updateField(selectedField.id, {
                        boxCount: Math.min(20, Math.max(2, Number(e.target.value) || 10)),
                      })
                    }
                  />
                )}
              </div>
            )}
            {selectedField.type === "table" && (
              <div className="rounded-lg border border-border bg-muted/20 p-2.5 space-y-2">
                <FormInput
                  label="Blank Rows Count"
                  type="number"
                  disabled={readOnly}
                  value={String(selectedField.tableRows || 2)}
                  onChange={(e) =>
                    updateField(selectedField.id, {
                      tableRows: Math.min(10, Math.max(1, Number(e.target.value) || 2)),
                    })
                  }
                />
                <div className="text-[11px] font-bold">Table Columns</div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {(selectedField.tableColumns || []).map((col, idx) => (
                    <div key={col.id} className="rounded border border-border/70 bg-card p-1.5 space-y-1">
                      <div className="flex items-center gap-1 text-[11px]">
                        <span className="text-[10px] font-bold text-muted-foreground">{idx + 1}.</span>
                        <input
                          type="text"
                          disabled={readOnly}
                          value={isBn ? col.labelBn : col.labelEn}
                          onChange={(e) =>
                            updateField(selectedField.id, {
                              tableColumns: (selectedField.tableColumns || []).map((c) =>
                                c.id === col.id ? { ...c, labelEn: e.target.value, labelBn: e.target.value } : c,
                              ),
                            })
                          }
                          className="flex-1 min-w-0 bg-transparent outline-none font-medium"
                        />
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField(selectedField.id, {
                                tableColumns: (selectedField.tableColumns || []).filter((c) => c.id !== col.id),
                              })
                            }
                            className="text-destructive cursor-pointer"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <div className="inline-flex items-center gap-1">
                          {(["text", "number", "date"] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              disabled={readOnly}
                              onClick={() =>
                                updateField(selectedField.id, {
                                  tableColumns: (selectedField.tableColumns || []).map((c) =>
                                    c.id === col.id ? { ...c, type: t } : c,
                                  ),
                                })
                              }
                              className={`px-1.5 py-0.5 rounded capitalize cursor-pointer ${
                                (col.type || "text") === t ? "bg-primary text-primary-foreground font-bold" : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                        {col.type === "number" && (
                          <label className="inline-flex items-center gap-1 font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              disabled={readOnly}
                              checked={Boolean(col.showSum)}
                              onChange={(e) =>
                                updateField(selectedField.id, {
                                  tableColumns: (selectedField.tableColumns || []).map((c) =>
                                    c.id === col.id ? { ...c, showSum: e.target.checked } : c,
                                  ),
                                })
                              }
                              className="size-3 accent-primary"
                            />
                            Sum
                          </label>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {!readOnly && (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newColText}
                      onChange={(e) => setNewColText(e.target.value)}
                      placeholder="Add column..."
                      className="flex-1 h-7 px-2 rounded border border-border bg-card text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newColText.trim()) return;
                        const lbl = newColText.trim();
                        updateField(selectedField.id, {
                          tableColumns: [
                            ...(selectedField.tableColumns || []),
                            { id: `col-${Date.now()}`, labelEn: lbl, labelBn: lbl },
                          ],
                        });
                        setNewColText("");
                      }}
                      className="h-7 px-2 rounded bg-primary text-primary-foreground cursor-pointer"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>
                )}
              </div>
            )}
            {selectedField.type === "select" && (
              <div className="rounded-lg border border-border bg-muted/20 p-2.5 space-y-2">
                <div className="text-[11px] font-bold">Options</div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {(selectedField.options || []).map((opt, idx) => (
                    <div key={`${opt.value}-${idx}`} className="flex items-center justify-between gap-2 text-[11px] bg-card px-2 py-1 rounded border border-border/70">
                      <span className="truncate">{opt.labelEn}</span>
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField(selectedField.id, {
                              options: (selectedField.options || []).filter((_, i) => i !== idx),
                            })
                          }
                          className="text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {!readOnly && (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newOptionText}
                      onChange={(e) => setNewOptionText(e.target.value)}
                      placeholder="Add option..."
                      className="flex-1 h-7 px-2 rounded border border-border bg-card text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newOptionText.trim()) return;
                        const val = newOptionText.trim();
                        updateField(selectedField.id, {
                          options: [
                            ...(selectedField.options || []),
                            { value: val.toUpperCase().replace(/\s+/g, "_"), labelEn: val, labelBn: val },
                          ],
                        });
                        setNewOptionText("");
                      }}
                      className="h-7 px-2 rounded bg-primary text-primary-foreground cursor-pointer"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>
                )}
              </div>
            )}
            <label className="flex items-center gap-2 p-2 rounded-lg border border-border bg-muted/20 font-semibold cursor-pointer">
              <input
                type="checkbox"
                disabled={readOnly}
                checked={selectedField.required}
                onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                className="size-4 accent-primary"
              />
              <span>Required field</span>
            </label>

            {selectedField.type === "calculated" && (
              <div className="rounded-lg border border-border bg-muted/20 p-2.5 space-y-1.5">
                <FormInput
                  label="Formula Expression"
                  disabled={readOnly}
                  value={selectedField.formula || ""}
                  placeholder="e.g. {shopSizeSqft} * 10"
                  onChange={(e) => updateField(selectedField.id, { formula: e.target.value })}
                />
                <p className="text-[10px] text-muted-foreground">
                  Use <code>{"{fieldKey}"}</code> placeholders with <code>+ - * /</code>.
                </p>
              </div>
            )}

            {/* Conditional Visibility (Show If) */}
            {selectedField.type !== "page_break" && (
              <div className="rounded-lg border border-border bg-muted/20 p-2.5 space-y-2">
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Conditional Logic (Show If)
                </div>
                <FormSelect
                  label="Depends On Field"
                  disabled={readOnly}
                  value={selectedField.conditionalOn?.fieldKey || ""}
                  onChange={(e) =>
                    updateField(selectedField.id, {
                      conditionalOn: e.target.value
                        ? {
                            fieldKey: e.target.value,
                            operator: selectedField.conditionalOn?.operator || "equals",
                            value: selectedField.conditionalOn?.value || "",
                          }
                        : undefined,
                    })
                  }
                  options={[
                    { value: "", label: "Always show" },
                    ...fields
                      .filter(
                        (x) =>
                          x.id !== selectedField.id &&
                          x.type !== "section_heading" &&
                          x.type !== "note_block" &&
                          x.type !== "page_break",
                      )
                      .map((x) => ({ value: x.key, label: x.labelEn })),
                  ]}
                />
                {selectedField.conditionalOn?.fieldKey && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <FormSelect
                      label="Rule"
                      disabled={readOnly}
                      value={selectedField.conditionalOn.operator || "equals"}
                      onChange={(e) =>
                        updateField(selectedField.id, {
                          conditionalOn: {
                            ...selectedField.conditionalOn!,
                            operator: e.target.value as "equals" | "not_equals" | "contains" | "not_empty",
                          },
                        })
                      }
                      options={[
                        { value: "equals", label: "Equals" },
                        { value: "not_equals", label: "Not Equals" },
                        { value: "contains", label: "Contains" },
                        { value: "not_empty", label: "Not Empty" },
                      ]}
                    />
                    {selectedField.conditionalOn.operator !== "not_empty" && (
                      <FormInput
                        label="Value"
                        disabled={readOnly}
                        value={selectedField.conditionalOn.value || ""}
                        onChange={(e) =>
                          updateField(selectedField.id, {
                            conditionalOn: { ...selectedField.conditionalOn!, value: e.target.value },
                          })
                        }
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Validation Rules */}
            {(selectedField.type === "text" ||
              selectedField.type === "number" ||
              selectedField.type === "textarea" ||
              selectedField.type === "digit_boxes") && (
              <div className="rounded-lg border border-border bg-muted/20 p-2.5 space-y-2">
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Validation Rules
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <FormInput
                    label={selectedField.type === "number" ? "Min Value" : "Min Length"}
                    type="number"
                    disabled={readOnly}
                    value={selectedField.validation?.min !== undefined ? String(selectedField.validation.min) : ""}
                    onChange={(e) =>
                      updateField(selectedField.id, {
                        validation: {
                          ...selectedField.validation,
                          min: e.target.value === "" ? undefined : Number(e.target.value),
                        },
                      })
                    }
                  />
                  <FormInput
                    label={selectedField.type === "number" ? "Max Value" : "Max Length"}
                    type="number"
                    disabled={readOnly}
                    value={selectedField.validation?.max !== undefined ? String(selectedField.validation.max) : ""}
                    onChange={(e) =>
                      updateField(selectedField.id, {
                        validation: {
                          ...selectedField.validation,
                          max: e.target.value === "" ? undefined : Number(e.target.value),
                        },
                      })
                    }
                  />
                </div>
                <FormInput
                  label="Regex Pattern"
                  disabled={readOnly}
                  value={selectedField.validation?.pattern || ""}
                  placeholder="e.g. ^01[3-9]\d{8}$"
                  onChange={(e) =>
                    updateField(selectedField.id, {
                      validation: { ...selectedField.validation, pattern: e.target.value },
                    })
                  }
                />
                {!readOnly && (
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ["BD Mobile", "^01[3-9]\\d{8}$"],
                        ["NID 10/17", "^(\\d{10}|\\d{13}|\\d{17})$"],
                        ["e-TIN 12", "^\\d{12}$"],
                      ] as const
                    ).map(([lbl, pat]) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() =>
                          updateField(selectedField.id, {
                            validation: { ...selectedField.validation, pattern: pat },
                          })
                        }
                        className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[9.5px] font-bold cursor-pointer"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                )}
                <FormInput
                  label="Custom Error Message"
                  disabled={readOnly}
                  value={selectedField.validation?.customError || ""}
                  onChange={(e) =>
                    updateField(selectedField.id, {
                      validation: { ...selectedField.validation, customError: e.target.value },
                    })
                  }
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
