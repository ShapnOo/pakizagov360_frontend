import { AlertTriangle, UserCheck } from "lucide-react";

interface CoiWarningBannerProps {
  message: string;
  suggestedOfficerName?: string;
  onSelectSuggested?: () => void;
  language?: "en" | "bn";
}

export function CoiWarningBanner({
  message,
  suggestedOfficerName,
  onSelectSuggested,
  language = "en",
}: CoiWarningBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-100"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600 dark:text-rose-400" />
        <div className="space-y-0.5">
          <p className="text-xs font-extrabold uppercase tracking-wide">
            {language === "bn" ? "স্বার্থের সংঘাত (COI) প্রতিরোধ" : "Conflict-of-Interest (COI) Hard Guard"}
          </p>
          <p className="text-xs leading-relaxed">{message}</p>
        </div>
      </div>
      {suggestedOfficerName && onSelectSuggested && (
        <button
          type="button"
          onClick={onSelectSuggested}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-rose-700 px-3 text-xs font-bold text-white transition-colors hover:bg-rose-800 cursor-pointer"
        >
          <UserCheck className="size-3.5" />
          <span>
            {language === "bn"
              ? `বিকল্প নির্বাচন: ${suggestedOfficerName}`
              : `Use Alternate: ${suggestedOfficerName}`}
          </span>
        </button>
      )}
    </div>
  );
}
