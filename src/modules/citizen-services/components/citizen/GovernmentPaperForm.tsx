import { useRef, useState } from "react";
import { CheckCircle2, Eye, Plus, QrCode, Save, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { QrCodeDisplay } from "../shared/QrCodeDisplay";
import {
  evalSimpleFormula,
  formatFieldNumber,
  isFieldVisible,
  normalizeDigits,
  validateDynamicField,
} from "../../utils/formLogic";
import type {
  CitizenProfile,
  ServiceApplication,
  ServiceDefinition,
  UploadedDocItem,
} from "../../types/cspTypes";
import { DEFAULT_FORM_LAYOUT } from "../officer/DynamicFormBuilder";

interface GovernmentPaperFormProps {
  service: ServiceDefinition;
  citizen?: CitizenProfile;
  values?: Record<string, string | number | boolean>;
  errors?: Record<string, string>;
  purpose?: string;
  deliveryMethod?: ServiceApplication["deliveryMethod"];
  uploadedDocs?: UploadedDocItem[];
  declared?: boolean;
  signature?: string;
  feeSummary?: { baseAmount: number; vatAmount: number; totalAmount: number };
  language?: "en" | "bn";
  /** Render as a clean blank printable form preview (hides Save/Submit action bar). */
  previewOnly?: boolean;
  onValueChange?: (key: string, value: string | number | boolean) => void;
  onPurposeChange?: (val: string) => void;
  onDeliveryChange?: (val: ServiceApplication["deliveryMethod"]) => void;
  onUploadDoc?: (doc: UploadedDocItem) => void;
  onRemoveDoc?: (checklistItemId: string) => void;
  onDeclaredChange?: (val: boolean) => void;
  onSignatureChange?: (val: string) => void;
  onSubmit?: () => void;
}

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
  compact: "text-[10.5px] leading-tight",
  standard: "text-[11.5px] leading-snug",
  spacious: "text-[12.5px] leading-relaxed",
};

const SPAN_CLASS: Record<number, string> = {
  3: "sm:col-span-3",
  4: "sm:col-span-4",
  6: "sm:col-span-6",
  12: "sm:col-span-12",
};

/**
 * Interactive fillable Government of Bangladesh A4 Paper Form
 * rendered identically to the officer's DynamicFormBuilder canvas.
 */
export function GovernmentPaperForm({
  service,
  citizen,
  values = {},
  errors = {},
  purpose = "",
  deliveryMethod = "ONLINE",
  uploadedDocs = [],
  declared = false,
  signature = "",
  feeSummary = { baseAmount: 0, vatAmount: 0, totalAmount: 0 },
  language = "bn",
  previewOnly = false,
  onValueChange = () => {},
  onPurposeChange = () => {},
  onDeliveryChange = () => {},
  onUploadDoc = () => {},
  onRemoveDoc = () => {},
  onDeclaredChange = () => {},
  onSignatureChange = () => {},
  onSubmit = () => {},
}: GovernmentPaperFormProps) {
  const isBn = language === "bn";
  const paper = { ...DEFAULT_FORM_LAYOUT, ...(service.formLayout || {}) };
  const accent = ACCENT_STYLES[paper.accentColor || "slate"] || ACCENT_STYLES.slate;
  const borderW = BORDER_WIDTH[paper.borderStyle || "bold"] || BORDER_WIDTH.bold;
  const density = DENSITY_CLASS[paper.fontDensity || "standard"] || DENSITY_CLASS.standard;
  const applicantRows = paper.applicantFields || DEFAULT_FORM_LAYOUT.applicantFields!;
  const [previewDoc, setPreviewDoc] = useState<UploadedDocItem | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const defaultFormTitle = isBn
    ? `${service.nameBn} — আবেদন ফরম`
    : `${service.nameEn} — Application Form`;

  const prefillApplicantValue = (labelEn: string): string => {
    if (!citizen) return "";
    const k = labelEn.toLowerCase();
    if (k.includes("applicant name") || k === "name") return isBn ? citizen.fullNameBn : citizen.fullNameEn;
    if (k.includes("nid")) return citizen.nidNumber;
    if (k.includes("father")) return citizen.fatherName || "";
    if (k.includes("mother")) return citizen.motherName || "";
    if (k.includes("birth") || k.includes("dob")) return citizen.dob;
    if (k.includes("mobile") || k.includes("phone")) return citizen.mobile;
    if (k.includes("email")) return citizen.email || "";
    if (k.includes("division") || k.includes("district")) return `${citizen.division} / ${citizen.district}`;
    if (k.includes("address")) return citizen.address;
    return "";
  };

  const handleRealUpload = (docId: string, docName: string, maxMb: number, file?: File) => {
    if (!file) return;
    if (file.size > maxMb * 1024 * 1024) {
      toast.error(`File exceeds ${maxMb} MB limit.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onUploadDoc({
        checklistItemId: docId,
        documentName: docName,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        url: typeof reader.result === "string" ? reader.result : "",
        uploadedAt: new Date().toISOString(),
        verificationStatus: "PENDING",
      });
      toast.success(`Attached "${file.name}".`);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className={`printable-a4 relative overflow-hidden bg-white text-slate-900 border border-slate-300 shadow-lg rounded-sm max-w-4xl mx-auto p-5 sm:p-8 space-y-5 ${density}`}>
      {paper.watermarkText && (
        <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center">
          <span className="text-5xl font-black uppercase tracking-[0.25em] text-slate-900/[0.05] -rotate-24 whitespace-nowrap">
            {paper.watermarkText}
          </span>
        </div>
      )}

      {/* Official Header */}
      <div className="relative flex items-start justify-center min-h-[100px]">
        <div className="text-center space-y-0.5 px-24">
          {paper.showLogo && (
            <img
              src={paper.customLogoUrl || "/images/bangladesh-gov-logo.png"}
              alt="Government Logo"
              className="size-12 mx-auto object-contain mb-1"
            />
          )}
          <div className="text-[14.5px] font-extrabold text-slate-900">
            {isBn ? paper.govTitleBn : paper.govTitleEn}
          </div>
          <div className="text-[11px] font-semibold text-slate-700">
            {isBn ? paper.officeNameBn : paper.officeNameEn}
          </div>
          {paper.websiteUrl && (
            <div className="text-[10px] font-medium text-slate-700">
              {isBn ? "ওয়েবসাইট:" : "Website:"} {paper.websiteUrl}
            </div>
          )}
          <div className="text-[10px] text-slate-500">
            Form Code: <strong className="font-mono text-slate-800">{service.code}</strong> • SLA: {service.slaWorkingDays} Working Days
          </div>
          <div className="text-[13px] font-extrabold uppercase tracking-wide text-slate-900 pt-1 underline underline-offset-4">
            {(isBn ? paper.formTitleBn : paper.formTitleEn) || defaultFormTitle}
          </div>
        </div>
        {paper.showPhotoBox && (
          <div
            className={`absolute top-0 w-[82px] h-[98px] border-[1.5px] ${accent.border} flex items-center justify-center text-center text-[9px] font-semibold text-slate-600 p-1.5 leading-tight bg-white ${
              paper.photoBoxPosition === "LEFT" ? "left-0" : "right-0"
            }`}
          >
            {isBn ? paper.photoBoxLabelBn || "পাসপোর্ট ছবি সংযুক্ত করুন" : paper.photoBoxLabelEn || "Attach Photograph"}
          </div>
        )}
      </div>

      {/* Official Memo No & Boxed Date Bar */}
      {paper.showMemoBar && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] px-1">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
            <span>{isBn ? paper.memoLabelBn || "স্মারক নং-" : paper.memoLabelEn || "Memo No:"}</span>
            <span className="inline-block min-w-[140px] border-b border-dotted border-slate-700 px-1 font-mono text-[10.5px]">
              {paper.memoDefaultValue || " "}
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
            <span>{isBn ? "তারিখ :" : "Date:"}</span>
            <span className="inline-flex items-center gap-[2px]">
              {new Date()
                .toLocaleDateString("en-GB")
                .replace(/\//g, "")
                .slice(0, 8)
                .split("")
                .map((ch, i) => (
                  <span key={i} className="size-4 border border-slate-800 inline-grid place-items-center bg-white text-[10px] font-bold">
                    {ch}
                  </span>
                ))}
            </span>
          </div>
        </div>
      )}

      {/* Subject Line & Intro Narrative Paragraph */}
      {(paper.showSubjectLine || paper.showIntroParagraph) && (
        <div className="space-y-2 px-1 text-[11px]">
          {paper.showSubjectLine && (
            <div className="font-bold text-slate-900">
              <span className="underline">{isBn ? "বিষয়:" : "Subject:"}</span>{" "}
              {isBn ? paper.subjectTextBn || paper.subjectTextEn : paper.subjectTextEn || paper.subjectTextBn}
            </div>
          )}
          {paper.showIntroParagraph && (
            <p className="text-slate-800 leading-relaxed text-justify indent-6">
              {isBn ? paper.introParagraphBn || paper.introParagraphEn : paper.introParagraphEn || paper.introParagraphBn}
            </p>
          )}
        </div>
      )}

      {/* Section 1: Applicant Info + Purpose & Delivery */}
      {paper.showApplicantSection && (
        <div className={`${borderW} ${accent.border}`}>
          <div className={`border-b ${accent.border} ${accent.headerBg} ${accent.text} px-3 py-1 font-extrabold text-[11px] uppercase tracking-wide`}>
            {isBn ? paper.sec1TitleBn : paper.sec1TitleEn}
          </div>
          <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {applicantRows.map((row) => (
              <div key={row.id} className="flex items-end gap-2">
                <span className="font-semibold text-slate-800 shrink-0 min-w-[115px]">
                  {isBn ? row.labelBn : row.labelEn}
                </span>
                <span className="font-bold">:</span>
                <span className="flex-1 border-b border-dotted border-slate-600 pb-0.5 text-slate-900 font-medium min-h-[18px]">
                  {prefillApplicantValue(row.labelEn)}
                </span>
              </div>
            ))}
            <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-1">
              <span className="font-semibold text-slate-800 min-w-[115px]">
                {isBn ? "সনদ গ্রহণের মাধ্যম" : "Delivery Method"} <span className="font-bold">:</span>
              </span>
              {(
                [
                  ["ONLINE", isBn ? "অনলাইন ডাউনলোড" : "Online"],
                  ["COUNTER", isBn ? "কাউন্টার" : "Counter"],
                  ["POST", isBn ? "ডাকযোগে" : "By Post"],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onDeliveryChange(val)}
                  className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-medium"
                >
                  <span
                    className={`size-3.5 border-[1.5px] border-slate-800 inline-grid place-items-center bg-white ${
                      deliveryMethod === val ? "text-slate-900 font-black" : ""
                    }`}
                  >
                    {deliveryMethod === val ? "✓" : ""}
                  </span>
                  <span>{lbl}</span>
                </button>
              ))}
            </div>
            <div className="sm:col-span-2 flex items-end gap-2">
              <span className="font-semibold text-slate-800 shrink-0 min-w-[115px]">
                {isBn ? "আবেদনের উদ্দেশ্য" : "Purpose"} <span className="text-red-600">*</span>
              </span>
              <span className="font-bold">:</span>
              <input
                type="text"
                value={purpose}
                onChange={(e) => onPurposeChange(e.target.value)}
                className="flex-1 border-b border-dotted border-slate-700 bg-transparent outline-none focus:border-b-2 focus:border-primary px-1 py-0.5 text-slate-900 font-medium"
              />
            </div>
          </div>
        </div>
      )}

      {/* Section 2: Fillable Dynamic Fields Right Inside the Paper Form */}
      <div className={paper.showMemoBar && !paper.showApplicantSection ? "" : `${borderW} ${accent.border}`}>
        {!(paper.showMemoBar && !paper.showApplicantSection) && (
          <div className={`border-b ${accent.border} ${accent.headerBg} ${accent.text} px-3 py-1 font-extrabold text-[11px] uppercase tracking-wide`}>
            {isBn ? paper.sec2TitleBn : paper.sec2TitleEn}
          </div>
        )}
        <div className={`${paper.showMemoBar && !paper.showApplicantSection ? "px-1 py-1" : "p-3"} grid grid-cols-1 sm:grid-cols-12 gap-x-5 gap-y-3`}>
          {(() => {
            let visibleSeq = 0;
            return service.customFields.map((f) => {
              if (!isFieldVisible(f, values)) return null;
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
              const label = isBn ? f.labelBn : f.labelEn;
              const val = values[f.key];
              const liveErr = validateDynamicField(f, val, isBn);
              const err = errors[f.key] || (val !== undefined && String(val).length > 0 ? liveErr || undefined : undefined);

              if (f.type === "section_heading") {
                return (
                  <div key={f.id} className="sm:col-span-12 pt-1">
                    <div className={`border-b ${accent.border} pb-0.5 text-[11.5px] font-extrabold uppercase tracking-wide ${accent.text}`}>
                      {label}
                    </div>
                  </div>
                );
              }
              if (f.type === "note_block") {
                return (
                  <div key={f.id} className="sm:col-span-12">
                    <div className="rounded border border-dashed border-slate-400 bg-slate-50 px-3 py-1.5 text-[10.5px] italic text-slate-700">
                      {label}
                    </div>
                  </div>
                );
              }
              if (f.type === "page_break") {
                return (
                  <div key={f.id} className="sm:col-span-12 print:break-after-page">
                    <div className="print:hidden flex items-center gap-2 py-1 text-[9.5px] font-bold uppercase tracking-widest text-slate-400">
                      <span className="flex-1 border-t border-dashed border-slate-300" />
                      <span>Page Break</span>
                      <span className="flex-1 border-t border-dashed border-slate-300" />
                    </div>
                  </div>
                );
              }

              visibleSeq += 1;
              const seqNum = visibleSeq;

              return (
                <div key={f.id} className={`${SPAN_CLASS[span]} min-w-0 space-y-0.5`}>
                  <div className={f.type === "textarea" || f.type === "table" ? "space-y-1.5" : "flex flex-wrap items-end gap-x-2 gap-y-1"}>
                    <span className="font-semibold text-slate-800 shrink-0">
                      {paper.showFieldNumbers && (
                        <span className="mr-1 font-bold">{formatFieldNumber(seqNum, paper.numberFormat || "en")}</span>
                      )}
                      {label}
                      {f.required && <span className="text-red-600 ml-0.5">*</span>}
                    </span>
                    {f.type !== "table" && <span className="font-bold">:</span>}

                    {f.type === "calculated" ? (
                      <span className="flex-1 min-w-[90px] border-b border-dotted border-slate-700 px-1 py-0.5 font-mono font-bold text-[#006A4E]">
                        {evalSimpleFormula(f.formula, values) || "0"}
                      </span>
                    ) : f.type === "table" ? (() => {
                    const cols = f.tableColumns || [];
                    let rows: Array<Record<string, string>> = [];
                    try {
                      const parsed = val ? JSON.parse(String(val)) : null;
                      if (Array.isArray(parsed)) rows = parsed;
                    } catch {
                      rows = [];
                    }
                    if (rows.length === 0) {
                      rows = Array.from({ length: f.tableRows || 2 }).map(() => ({}));
                    }
                    const updateTable = (nextRows: Array<Record<string, string>>) => {
                      onValueChange(f.key, JSON.stringify(nextRows));
                    };
                    const hasSumCol = cols.some((c) => c.type === "number" && c.showSum);
                    return (
                      <div className="space-y-1.5">
                        <table className="w-full border-collapse text-[10.5px]">
                          <thead>
                            <tr className="bg-slate-50">
                              {cols.map((col) => (
                                <th key={col.id} className="border border-slate-800 px-2 py-1 text-center font-bold">
                                  {isBn ? col.labelBn : col.labelEn}
                                </th>
                              ))}
                              <th className="border border-slate-800 px-1 py-1 w-8 print:hidden" />
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {cols.map((col, cIdx) => (
                                  <td key={col.id} className="border border-slate-800 p-0">
                                    {cIdx === 0 && col.labelEn.toLowerCase().includes("sl") ? (
                                      <div className="px-2 py-1 text-center text-slate-700 font-semibold">{rIdx + 1}</div>
                                    ) : (
                                      <input
                                        type={col.type === "number" ? "number" : col.type === "date" ? "date" : "text"}
                                        value={row[col.id] || ""}
                                        onChange={(e) => {
                                          const next = rows.map((r, i) =>
                                            i === rIdx ? { ...r, [col.id]: e.target.value } : r,
                                          );
                                          updateTable(next);
                                        }}
                                        className="w-full px-1.5 py-1 bg-transparent outline-none focus:bg-primary/5 text-[10.5px]"
                                      />
                                    )}
                                  </td>
                                ))}
                                <td className="border border-slate-800 text-center print:hidden">
                                  <button
                                    type="button"
                                    onClick={() => updateTable(rows.filter((_, i) => i !== rIdx))}
                                    className="text-red-600 p-1 cursor-pointer"
                                    title="Remove row"
                                  >
                                    <Trash2 className="size-3" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {hasSumCol && (
                              <tr className="bg-slate-50 font-bold">
                                {cols.map((col, cIdx) => {
                                  if (col.type === "number" && col.showSum) {
                                    const total = rows.reduce(
                                      (acc, r) => acc + (Number(normalizeDigits(r[col.id] || "0")) || 0),
                                      0,
                                    );
                                    return (
                                      <td key={col.id} className="border border-slate-800 px-2 py-1 text-right tabular-nums">
                                        {total}
                                      </td>
                                    );
                                  }
                                  return (
                                    <td key={col.id} className="border border-slate-800 px-2 py-1 text-center text-[10px]">
                                      {cIdx === 0 ? (isBn ? "মোট" : "Total") : ""}
                                    </td>
                                  );
                                })}
                                <td className="border border-slate-800 print:hidden" />
                              </tr>
                            )}
                          </tbody>
                        </table>
                        <button
                          type="button"
                          onClick={() => updateTable([...rows, {}])}
                          className="print:hidden h-6 px-2.5 rounded border border-slate-400 hover:bg-slate-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="size-3" />
                          {isBn ? "নতুন সারি যোগ করুন" : "Add Row"}
                        </button>
                      </div>
                    );
                  })() : f.type === "digit_boxes" || f.inputStyle === "boxes" ? (() => {
                    const count = Math.min(20, Math.max(2, f.boxCount || 10));
                    const raw = String(val ?? "");
                    return (
                      <span className="inline-flex flex-wrap items-center gap-[2px]">
                        {Array.from({ length: count }).map((_, bIdx) => (
                          <input
                            key={bIdx}
                            type="text"
                            maxLength={1}
                            value={raw[bIdx] || ""}
                            onPaste={(e) => {
                              const pasted = normalizeDigits(e.clipboardData.getData("text")).replace(/\s+/g, "");
                              if (pasted.length > 1) {
                                e.preventDefault();
                                onValueChange(f.key, pasted.slice(0, count));
                              }
                            }}
                            onChange={(e) => {
                              const ch = e.target.value.slice(-1);
                              const arr = Array.from({ length: count }).map((__, i) => raw[i] || "");
                              arr[bIdx] = ch;
                              onValueChange(f.key, arr.join("").trimEnd());
                              if (ch) {
                                const next = e.currentTarget.nextElementSibling as HTMLInputElement | null;
                                next?.focus();
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Backspace" && !raw[bIdx]) {
                                const prev = e.currentTarget.previousElementSibling as HTMLInputElement | null;
                                prev?.focus();
                              }
                            }}
                            className="size-5 border border-slate-800 bg-white text-center text-[11px] font-bold outline-none focus:border-2 focus:border-primary"
                          />
                        ))}
                      </span>
                    );
                  })() : f.type === "select" ? (
                    <span className="inline-flex flex-wrap items-center gap-3 pb-0.5">
                      {(f.options || []).map((opt) => {
                        const checked = String(val ?? "") === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => onValueChange(f.key, opt.value)}
                            className="inline-flex items-center gap-1.5 cursor-pointer text-[11px]"
                          >
                            <span className="size-3.5 border-[1.5px] border-slate-800 inline-grid place-items-center bg-white font-black text-[10px]">
                              {checked ? "✓" : ""}
                            </span>
                            <span className={checked ? "font-bold text-slate-900" : ""}>
                              {isBn ? opt.labelBn : opt.labelEn}
                            </span>
                          </button>
                        );
                      })}
                    </span>
                  ) : f.type === "checkbox" ? (
                    <button
                      type="button"
                      onClick={() => onValueChange(f.key, !Boolean(val))}
                      className="inline-flex items-center gap-3 pb-0.5 cursor-pointer text-[11px]"
                    >
                      <span className="inline-flex items-center gap-1">
                        <span className="size-3.5 border-[1.5px] border-slate-800 inline-grid place-items-center bg-white font-black text-[10px]">
                          {Boolean(val) ? "✓" : ""}
                        </span>
                        {isBn ? "হ্যাঁ" : "Yes"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="size-3.5 border-[1.5px] border-slate-800 inline-grid place-items-center bg-white font-black text-[10px]">
                          {!Boolean(val) && val !== undefined ? "✓" : ""}
                        </span>
                        {isBn ? "না" : "No"}
                      </span>
                    </button>
                  ) : f.type === "textarea" ? (
                    <textarea
                      rows={2}
                      value={String(val ?? "")}
                      onChange={(e) => onValueChange(f.key, e.target.value)}
                      className="w-full border border-dotted border-slate-600 bg-transparent outline-none focus:border-solid focus:border-primary px-2 py-1 text-slate-900 font-medium resize-none"
                    />
                  ) : (
                    <input
                      type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                      value={String(val ?? "")}
                      onChange={(e) =>
                        onValueChange(
                          f.key,
                          f.type === "number"
                            ? e.target.value === ""
                              ? ""
                              : Number(e.target.value)
                            : e.target.value,
                        )
                      }
                      className="flex-1 min-w-[90px] border-b border-dotted border-slate-700 bg-transparent outline-none focus:border-b-2 focus:border-primary px-1 py-0.5 text-slate-900 font-medium"
                    />
                  )}
                </div>
                {err && <div className="text-[10px] font-bold text-red-600">{err}</div>}
              </div>
              );
            });
          })()}
        </div>
      </div>

      {/* Section 3: Inline Documents Checklist Upload Table */}
      {paper.showDocumentsSection && (
        <div className={`${borderW} ${accent.border}`}>
          <div className={`border-b ${accent.border} ${accent.headerBg} ${accent.text} px-3 py-1 font-extrabold text-[11px] uppercase tracking-wide`}>
            {isBn ? paper.sec3TitleBn : paper.sec3TitleEn}
          </div>
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-700 px-2 py-1 text-center w-9">SL</th>
                <th className="border border-slate-700 px-2 py-1 text-left">{isBn ? "কাগজপত্রের নাম" : "DOCUMENT NAME"}</th>
                <th className="border border-slate-700 px-2 py-1 text-center w-16">{isBn ? "ধরন" : "REQ."}</th>
                <th className="border border-slate-700 px-2 py-1 text-center w-44 print:hidden">{isBn ? "ফাইল সংযুক্ত করুন" : "UPLOAD"}</th>
                <th className="border border-slate-700 px-2 py-1 text-center w-12 hidden print:table-cell">✓</th>
              </tr>
            </thead>
            <tbody>
              {service.documentChecklist.map((doc, idx) => {
                const attached = uploadedDocs.find((d) => d.checklistItemId === doc.id);
                const canPreview =
                  attached &&
                  (attached.url.startsWith("data:image/") || attached.url.startsWith("data:application/pdf"));
                return (
                  <tr key={doc.id}>
                    <td className="border border-slate-700 px-2 py-1 text-center">{idx + 1}</td>
                    <td className="border border-slate-700 px-2 py-1">
                      <span className="font-medium">{isBn ? doc.nameBn : doc.nameEn}</span>
                      {attached && (
                        <span className="block text-[9.5px] text-emerald-700 font-semibold truncate max-w-[260px]">
                          ✓ {attached.fileName}
                        </span>
                      )}
                    </td>
                    <td className="border border-slate-700 px-2 py-1 text-center font-semibold">
                      {doc.required ? (isBn ? "আবশ্যক" : "Req") : (isBn ? "ঐচ্ছিক" : "Opt")}
                    </td>
                    <td className="border border-slate-700 px-2 py-1 text-center print:hidden">
                      <input
                        ref={(el) => { fileRefs.current[doc.id] = el; }}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        className="hidden"
                        onChange={(e) => {
                          handleRealUpload(doc.id, isBn ? doc.nameBn : doc.nameEn, doc.maxSizeMb, e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => fileRefs.current[doc.id]?.click()}
                          className="h-6 px-2 rounded border border-slate-400 hover:bg-slate-100 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="size-3" />
                          {attached ? "Replace" : "Upload"}
                        </button>
                        {canPreview && (
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(attached!)}
                            className="h-6 px-1.5 rounded border border-slate-300 hover:bg-slate-100 cursor-pointer"
                            title="Preview"
                          >
                            <Eye className="size-3" />
                          </button>
                        )}
                        {attached && (
                          <button
                            type="button"
                            onClick={() => onRemoveDoc(doc.id)}
                            className="h-6 px-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="border border-slate-700 px-2 py-1 text-center hidden print:table-cell">
                      <span className="size-3.5 border-[1.5px] border-slate-800 inline-grid place-items-center text-[10px] font-bold">
                        {attached ? "✓" : ""}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Numbered Official Clauses */}
      {(paper.clauses || []).length > 0 && (
        <div className="px-1 space-y-1 text-[11px] text-slate-800">
          {(paper.clauses || []).map((c, idx) => (
            <div key={c.id} className="flex items-start gap-2">
              <span className="font-bold shrink-0">
                {paper.numberFormat === "bn"
                  ? `${String(idx + 1).padStart(2, "0").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])}।`
                  : `${String(idx + 1).padStart(2, "0")}.`}
              </span>
              <span>{isBn ? c.textBn || c.textEn : c.textEn || c.textBn}</span>
            </div>
          ))}
        </div>
      )}

      {/* Declaration, Seal, Officer Block, Signature, Recipient & Fee Summary */}
      <div className="space-y-4 pt-1">
        {paper.showDeclaration && (
          <label className="flex items-start gap-2.5 text-[11px] text-slate-800 italic cursor-pointer">
            <input
              type="checkbox"
              checked={declared}
              onChange={(e) => onDeclaredChange(e.target.checked)}
              className="size-4 accent-[#006A4E] mt-0.5 shrink-0"
            />
            <span>{isBn ? paper.declarationBn : paper.declarationEn}</span>
          </label>
        )}

        {(paper.showSealBox || paper.showOfficerSignBlock) && (
          <div className="flex flex-wrap items-center justify-between gap-6 pt-2">
            {paper.showSealBox ? (
              <div className="size-24 rounded-full border-2 border-dashed border-slate-700 flex items-center justify-center text-center text-[9.5px] font-bold text-slate-600 p-2 leading-tight">
                {isBn ? paper.sealLabelBn || "দাপ্তরিক সীলমোহর" : paper.sealLabelEn || "Official Seal"}
              </div>
            ) : (
              <div />
            )}
            {paper.showOfficerSignBlock && (
              <div className="border-l-2 border-slate-700 pl-3 space-y-1 text-[10.5px] min-w-[240px]">
                {(paper.officerSignFields || DEFAULT_FORM_LAYOUT.officerSignFields!).map((sf) => (
                  <div key={sf.id} className="flex items-end gap-1.5">
                    <span className="font-semibold w-24 shrink-0">{isBn ? sf.labelBn : sf.labelEn}</span>
                    <span className="font-bold">:</span>
                    <span className="flex-1 border-b border-dotted border-slate-600 h-3.5" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-6 pt-3">
          <div className="w-44 text-center">
            <div className="text-[11px] font-semibold pb-0.5">{new Date().toISOString().slice(0, 10)}</div>
            <div className="border-t border-dotted border-slate-700 pt-1 text-[10.5px] font-semibold">
              {isBn ? paper.leftSignLabelBn : paper.leftSignLabelEn}
            </div>
          </div>
          <div className="w-60 text-center">
            <input
              type="text"
              value={signature}
              onChange={(e) => onSignatureChange(e.target.value)}
              className="w-full text-center bg-transparent outline-none pb-0.5 text-[11.5px] font-bold italic text-slate-900"
            />
            <div className="border-t border-dotted border-slate-700 pt-1 text-[10.5px] font-semibold">
              {isBn ? paper.rightSignLabelBn : paper.rightSignLabelEn}
            </div>
          </div>
        </div>

        {paper.showRecipientBlock && (
          <div className="pt-2 border-t border-dotted border-slate-300 text-[10.5px] space-y-0.5">
            <div className="font-bold text-slate-900">
              {isBn ? paper.recipientTitleBn || "প্রাপক" : paper.recipientTitleEn || "To"}
            </div>
            <div className="whitespace-pre-line text-slate-700">
              {isBn ? paper.recipientTextBn || paper.recipientTextEn : paper.recipientTextEn || paper.recipientTextBn}
            </div>
          </div>
        )}

        {paper.showCcBlock && (paper.ccItems || []).length > 0 && (
          <div className="pt-2 border-t border-dotted border-slate-300 text-[10.5px] space-y-0.5">
            <div className="font-bold text-slate-900">
              {isBn ? paper.ccTitleBn || "অনুলিপি:" : paper.ccTitleEn || "Copy to (CC):"}
            </div>
            <ol className="list-decimal pl-5 space-y-0.5 text-slate-700">
              {(paper.ccItems || []).map((item) => (
                <li key={item.id}>{isBn ? item.textBn || item.textEn : item.textEn || item.textBn}</li>
              ))}
            </ol>
          </div>
        )}

        {paper.showQrBlock && (
          <div className="flex justify-end pt-1">
            <div className="inline-flex flex-col items-center gap-0.5 p-1.5 border border-slate-300 rounded bg-white">
              <QrCodeDisplay value={`https://gov360.local/portal/apply?code=${service.code}`} size={58} />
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

      {/* Action Bar (hidden when printing or in preview mode) */}
      {!previewOnly && (
      <div className="print:hidden pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-700">
          {isBn ? "মোট প্রদেয় ফি:" : "Total Payable:"}{" "}
          <strong className="text-sm text-[#006A4E] tabular-nums">
            ৳{feeSummary.totalAmount.toLocaleString()}
          </strong>{" "}
          <span className="text-[10.5px] text-slate-500">
            (Base ৳{feeSummary.baseAmount} + VAT ৳{feeSummary.vatAmount})
          </span>
        </div>
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.setItem(
                  `csp_draft_${service.id}`,
                  JSON.stringify({ values, purpose, deliveryMethod, signature, savedAt: new Date().toISOString() }),
                );
                toast.success(isBn ? "খসড়া সংরক্ষিত হয়েছে!" : "Draft saved locally!");
              } catch {
                toast.error("Could not save draft.");
              }
            }}
            className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="size-3.5" />
            {isBn ? "খসড়া সংরক্ষণ" : "Save Draft"}
          </button>
          <button
            type="button"
            onClick={onSubmit}
            className="h-10 px-6 rounded-lg bg-[#006A4E] hover:bg-[#00553e] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="size-4" />
            {isBn ? "আবেদন দাখিল করুন" : "Submit Application"}
          </button>
        </div>
      </div>
      )}

      <ViewModal
        open={Boolean(previewDoc)}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
        title={previewDoc?.documentName || "Preview"}
        subtitle={previewDoc?.fileName}
        size="lg"
      >
        {previewDoc?.mimeType.startsWith("image/") ? (
          <img src={previewDoc.url} alt={previewDoc.fileName} className="max-h-[65vh] mx-auto rounded-lg border border-border" />
        ) : (
          <iframe src={previewDoc?.url} title={previewDoc?.fileName || "Preview"} className="w-full h-[65vh] rounded-lg border border-border bg-white" />
        )}
      </ViewModal>
    </div>
  );
}
