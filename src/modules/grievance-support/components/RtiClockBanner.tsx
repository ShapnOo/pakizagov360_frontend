import { Clock, ShieldAlert } from "lucide-react";
import { RTI_STATUTORY_CLOCKS } from "../constants/grievanceConstants";
import type { RtiClockType } from "../types/sensitive.types";

interface RtiClockBannerProps {
  clockType?: RtiClockType;
  dueDate?: string;
  compact?: boolean;
  language?: "en" | "bn";
}

const CLOCK_META: Record<RtiClockType, { en: string; bn: string; tone: string }> = {
  STANDARD_20D: {
    en: "Standard RTI (20 Working Days — Sec 9(1))",
    bn: "সাধারণ RTI (২০ কর্মদিবস — ধারা ৯(১))",
    tone: "border-sky-300 bg-sky-50 text-sky-900",
  },
  MULTI_UNIT_30D: {
    en: "Multi-Unit RTI (30 Working Days — Sec 9(2))",
    bn: "একাধিক ইউনিট RTI (৩০ কর্মদিবস — ধারা ৯(২))",
    tone: "border-indigo-300 bg-indigo-50 text-indigo-900",
  },
  LIFE_LIBERTY_24H: {
    en: "EMERGENCY: Life or Liberty (24 Hours — Sec 9(4))",
    bn: "জরুরি: জীবন বা স্বাধীনতা (২৪ ঘণ্টা — ধারা ৯(৪))",
    tone: "border-rose-400 bg-rose-50 text-rose-900",
  },
  APPEAL_15D: {
    en: "RTI Appeal Decision (15 Days — Sec 24(3))",
    bn: "RTI আপিল সিদ্ধান্ত (১৫ দিন — ধারা ২৪(৩))",
    tone: "border-amber-300 bg-amber-50 text-amber-900",
  },
  INFO_COMMISSION: {
    en: "Information Commission (45–75 Days — Sec 27)",
    bn: "তথ্য কমিশন (৪৫–৭৫ দিন — ধারা ২৭)",
    tone: "border-purple-300 bg-purple-50 text-purple-900",
  },
};

export function RtiClockBanner({
  clockType,
  dueDate,
  compact = false,
  language = "en",
}: RtiClockBannerProps) {
  const isBn = language === "bn";

  if (!clockType) {
    return (
      <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-3.5 text-sky-950">
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <Clock className="size-4 text-sky-700" />
          <span>
            {isBn
              ? "তথ্য অধিকার আইন ২০০৯ — বহু-ঘড়ি বিধিবদ্ধ সময়সীমা"
              : "RTI Act 2009 — Multi-Clock Statutory Engine"}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-5">
          <div className="rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 font-semibold">
            Standard: <span className="font-extrabold">{RTI_STATUTORY_CLOCKS.STANDARD_WORKING_DAYS}d</span>
          </div>
          <div className="rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 font-semibold">
            Multi-Unit: <span className="font-extrabold">{RTI_STATUTORY_CLOCKS.MULTI_UNIT_WORKING_DAYS}d</span>
          </div>
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-800">
            Life/Liberty: <span className="font-extrabold">{RTI_STATUTORY_CLOCKS.LIFE_LIBERTY_HOURS}h</span>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-800">
            Refusal: <span className="font-extrabold">{RTI_STATUTORY_CLOCKS.REFUSAL_NOTICE_WORKING_DAYS}d</span>
          </div>
          <div className="rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 font-semibold text-purple-800">
            Appeal: <span className="font-extrabold">{RTI_STATUTORY_CLOCKS.APPEAL_DECISION_DAYS}d</span>
          </div>
        </div>
        <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-sky-900/90">
          <ShieldAlert className="size-3.5 shrink-0 text-amber-700" />
          {isBn
            ? "ধারা ২ অনুযায়ী অভ্যন্তরীণ নোট-শিট প্রকাশযোগ্য নয় এবং ইচ্ছাকৃত বিলম্বে দৈনিক ৳৫০ (সর্বোচ্চ ৳৫,০০০) জরিমানা প্রযোজ্য।"
            : "Section 2 excludes internal Note-Sheets from citizen disclosure. Willful delay attracts BDT 50/day penalty (max BDT 5,000, Sec 27)."}
        </p>
      </div>
    );
  }

  const meta = CLOCK_META[clockType];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold whitespace-nowrap ${
        compact ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"
      } ${meta.tone}`}
    >
      <Clock className={compact ? "size-3" : "size-3.5"} />
      <span>{isBn ? meta.bn : meta.en}</span>
      {dueDate ? <span className="font-mono opacity-80">• Due {dueDate.slice(0, 10)}</span> : null}
    </span>
  );
}
