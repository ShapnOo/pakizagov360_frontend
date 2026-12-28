import type { ReactNode } from "react";
import { Printer } from "lucide-react";
import { ViewModal } from "./ViewModal";

export interface GovViewField {
  label: string;
  value: ReactNode;
  fullWidth?: boolean;
  mono?: boolean;
}

export interface GovViewSection {
  title: string;
  fields: GovViewField[];
}

interface GovRecordViewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  formTitle: string;
  refNo: string;
  date?: string;
  classification?: string;
  wingName?: string;
  banner?: ReactNode;
  sections: GovViewSection[];
  notesTitle?: string;
  notes?: string;
  preparedBy?: string;
  verifiedBy?: string;
  approvedBy?: string;
  extraFooter?: ReactNode;
  size?: "md" | "lg" | "xl";
}

/**
 * Standardized Bangladesh Government printable official record / dossier View modal.
 * Used across MIS & Analytics (and reusable by all ERP modules) for formal A4 output.
 */
export function GovRecordViewModal({
  open,
  onClose,
  title,
  formTitle,
  refNo,
  date,
  classification = "INTERNAL",
  wingName = "Ministry of Public Infrastructure & Estates • MIS & Planning Cell",
  banner,
  sections,
  notesTitle,
  notes,
  preparedBy = "Tahmid Afsar Shapno",
  verifiedBy = "Data Steward / Focal Point",
  approvedBy = "Approving Authority",
  extraFooter,
  size = "lg",
}: GovRecordViewModalProps) {
  const clsStyle =
    classification === "CONFIDENTIAL"
      ? "bg-red-50 text-red-800 border-red-400"
      : classification === "PUBLIC"
        ? "bg-emerald-50 text-emerald-800 border-emerald-400"
        : "bg-sky-50 text-sky-800 border-sky-400";

  return (
    <ViewModal
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={title}
      size={size}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full print:hidden">
          <div className="flex items-center gap-2">{extraFooter}</div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="size-3.5" /> Print Official A4
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      }
    >
      <div className="rounded-xl border-2 border-slate-300 bg-white text-slate-900 p-5 sm:p-6 space-y-4 text-xs">
        {/* Official BD Govt Letterhead */}
        <div className="text-center border-b-2 border-slate-800 pb-3.5 space-y-0.5">
          <div className="mx-auto size-10 rounded-full bg-emerald-700 text-white font-black text-xs flex items-center justify-center ring-4 ring-emerald-700/15">
            BD
          </div>
          <div className="text-sm font-extrabold tracking-tight pt-1">
            গণপ্রজাতন্ত্রী বাংলাদেশ সরকার
          </div>
          <div className="text-[11px] font-bold text-slate-700">
            Government of the People&apos;s Republic of Bangladesh
          </div>
          <div className="text-[10.5px] text-slate-600">{wingName}</div>
          <div className="inline-block mt-2 px-3.5 py-0.5 border border-slate-800 font-extrabold uppercase tracking-wider text-[10.5px]">
            {formTitle}
          </div>
        </div>

        {/* Ref / Date / Classification Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
          <div>
            স্মারক / Ref No:{" "}
            <span className="font-mono font-extrabold text-blue-800">{refNo}</span>
          </div>
          <div className="flex items-center gap-2">
            {date && (
              <span>
                Date: <strong className="tabular-nums">{date}</strong>
              </span>
            )}
            <span className={`px-2 py-0.5 rounded border text-[9.5px] font-extrabold uppercase ${clsStyle}`}>
              {classification}
            </span>
          </div>
        </div>

        {banner}

        {/* Structured Official Bordered Sections */}
        {sections.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1">
              {section.title}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 border-l border-t border-slate-300">
              {section.fields.map((f) => (
                <div
                  key={f.label}
                  className={`border-r border-b border-slate-300 px-3 py-2 ${f.fullWidth ? "sm:col-span-2" : ""}`}
                >
                  <div className="text-[9.5px] font-bold uppercase tracking-wide text-slate-500">
                    {f.label}
                  </div>
                  <div className={`text-[11.5px] font-semibold text-slate-900 mt-0.5 ${f.mono ? "font-mono" : ""}`}>
                    {f.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {notes && (
          <div className="rounded-lg border border-slate-300 bg-slate-50 p-3 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
              {notesTitle || "Official Remarks / Justification"}
            </div>
            <p className="text-[11.5px] leading-relaxed text-slate-800 whitespace-pre-line">{notes}</p>
          </div>
        )}

        {/* Official 3-Column Signature Block */}
        <div className="grid grid-cols-3 gap-5 pt-9 text-center text-[10px]">
          <div className="border-t border-slate-700 pt-1.5">
            <div className="font-bold text-slate-900">{preparedBy}</div>
            <div className="text-slate-600">প্রস্তুতকারী / Prepared By</div>
          </div>
          <div className="border-t border-slate-700 pt-1.5">
            <div className="font-bold text-slate-900">{verifiedBy}</div>
            <div className="text-slate-600">যাচাইকারী / Verified By</div>
          </div>
          <div className="border-t border-slate-700 pt-1.5">
            <div className="font-bold text-slate-900">{approvedBy}</div>
            <div className="text-slate-600">অনুমোদনকারী / Approving Authority</div>
          </div>
        </div>
      </div>
    </ViewModal>
  );
}
