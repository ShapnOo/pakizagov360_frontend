import { Check, Copy, Lock, Printer, ShieldCheck } from "lucide-react";
import { useState } from "react";

interface AnonymousReceiptCardProps {
  trackingNo: string;
  pin?: string;
  submittedAt: string;
  subject: string;
  language?: "en" | "bn";
}

export function AnonymousReceiptCard({
  trackingNo,
  pin,
  submittedAt,
  subject,
  language = "en",
}: AnonymousReceiptCardProps) {
  const [copied, setCopied] = useState(false);
  const isBn = language === "bn";

  const handleCopy = async () => {
    const text = pin
      ? `Tracking No: ${trackingNo}\nPIN: ${pin}\nDate: ${submittedAt}`
      : `Tracking No: ${trackingNo}\nDate: ${submittedAt}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="rounded-xl border-2 border-emerald-600/30 bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              {isBn ? "গোপন ও এককালীন প্রাপ্তিস্বীকারপত্র" : "One-Time Confidential Receipt"}
            </p>
            <h3 className="text-base font-extrabold text-slate-900">
              {isBn ? "অভিযোগ সফলভাবে জমা হয়েছে" : "Grievance Successfully Lodged"}
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
            <span>{copied ? (isBn ? "কপি হয়েছে" : "Copied") : isBn ? "কপি করুন" : "Copy"}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="size-3.5" />
            <span>{isBn ? "প্রিন্ট স্লিপ" : "Print Slip"}</span>
          </button>
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-600">
        <span className="font-bold text-slate-800">{isBn ? "বিষয়:" : "Subject:"}</span> {subject}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
            {isBn ? "ট্র্যাকিং নম্বর" : "Tracking Number"}
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-slate-900">
            {trackingNo}
          </p>
        </div>
        {pin ? (
          <div className="rounded-xl border border-violet-300 bg-violet-50 p-4">
            <p className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-violet-800">
              <Lock className="size-3" />
              {isBn ? "৬-সংখ্যার গোপন পিন" : "6-Digit Tracking PIN"}
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tracking-widest text-violet-950">
              {pin}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              {isBn ? "জমার তারিখ" : "Submitted On"}
            </p>
            <p className="mt-1 font-mono text-lg font-extrabold text-slate-900">{submittedAt}</p>
          </div>
        )}
      </div>

      {pin && (
        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
          {isBn
            ? "গুরুত্বপূর্ণ: আপনার কোনো ফোন বা এনআইডি সংরক্ষিত হয়নি। পরবর্তীতে অবস্থা দেখতে ট্র্যাকিং নম্বর ও এই ৬-সংখ্যার পিন সংরক্ষণ করুন।"
            : "Important: No phone or NID was stored. Save BOTH the Tracking Number and this 6-digit PIN safely — lost PINs cannot be recovered."}
        </p>
      )}
    </div>
  );
}
