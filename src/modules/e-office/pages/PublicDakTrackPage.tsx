import { useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Clock, Search } from "lucide-react";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { useAppStore } from "@/stores/useAppStore";

interface PublicDakTrackPageProps {
  onBackToLogin: () => void;
}

export function PublicDakTrackPage({ onBackToLogin }: PublicDakTrackPageProps) {
  const { language, toggleLanguage } = useAppStore();
  const isBn = language === "bn";
  const { db } = useEOfficeDb();
  const [trackingNo, setTrackingNo] = useState("");
  const [mobileInput, setMobileInput] = useState("");
  const [searched, setSearched] = useState(false);

  // Privacy safeguard: public lookup requires BOTH Citizen Tracking ID (TRK-*)
  // AND registered mobile number (full or last 4 digits) as a second factor.
  const normalizeDigits = (s: string) => s.replace(/\D/g, "");
  const match = db.daks.find((d) => {
    if (d.category !== "CITIZEN" || !d.trackingNo) return false;
    if (d.trackingNo.toLowerCase() !== trackingNo.trim().toLowerCase()) return false;
    const saved = normalizeDigits(d.senderContact || "");
    const entered = normalizeDigits(mobileInput);
    if (!saved || entered.length < 4) return false;
    return saved === entered || saved.endsWith(entered);
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearched(true);
  };

  const steps = [
    { key: "RECEIVED", en: "Received", bn: "গৃহীত", done: Boolean(match) },
    {
      key: "ASSIGNED",
      en: "Assigned",
      bn: "শাখায় প্রেরিত",
      done: Boolean(match && match.status !== "UNASSIGNED"),
    },
    {
      key: "IN_NOTHI",
      en: "In Nothi",
      bn: "নথিতে প্রক্রিয়াধীন",
      done: Boolean(match && (match.status === "IN_NOTHI" || match.status === "CLOSED")),
    },
    {
      key: "DISPOSED",
      en: "Disposed",
      bn: "নিষ্পত্তিকৃত",
      done: Boolean(match && match.status === "CLOSED"),
    },
  ];

  return (
    <div className="min-h-dvh bg-[#f5f7fb] dark:bg-background text-foreground flex flex-col">
      <header className="h-14 px-5 bg-card border-b border-border/70 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/images/bangladesh-gov-logo.png"
            alt="Bangladesh Government"
            className="size-8.5 object-contain"
          />
          <div className="leading-tight">
            <div className="text-[13px] font-extrabold">
              {isBn ? "নাগরিক ডাক ট্র্যাকিং পোর্টাল" : "Public Citizen Dak Tracking"}
            </div>
            <div className="text-[10px] text-muted-foreground font-semibold">
              {isBn ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার • পাকিজা গভ৩৬০" : "Pakiza Gov360 • Public Lookup"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="h-8.5 px-3 rounded-lg border border-border bg-muted/40 text-xs font-bold cursor-pointer"
          >
            {isBn ? "EN" : "বাং"}
          </button>
          <button
            type="button"
            onClick={onBackToLogin}
            className="h-8.5 px-3 rounded-lg bg-primary/10 text-primary text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="size-3.5" />
            <span>{isBn ? "লগইন" : "Back to Login"}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10 space-y-6">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-card border border-border/80 p-6 shadow-xs space-y-4"
        >
          <div className="text-center space-y-1">
            <h1 className="text-lg font-extrabold text-foreground">
              {isBn ? "আপনার আবেদনের বর্তমান অবস্থা জানুন" : "Track Your Submitted Application"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isBn
                ? "নিরাপত্তার জন্য ট্র্যাকিং আইডি এবং নিবন্ধিত মোবাইল নম্বর (বা শেষ ৪ সংখ্যা) দিন।"
                : "Enter both your Tracking ID and registered mobile number (full or last 4 digits) to verify."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="pub-track-id" className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                {isBn ? "ট্র্যাকিং আইডি" : "Tracking ID"}
              </label>
              <div className="relative">
                <Search className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="pub-track-id"
                  value={trackingNo}
                  onChange={(e) => setTrackingNo(e.target.value)}
                  placeholder="TRK-2026-88421"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-muted/40 border border-border focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/20 outline-none text-xs font-bold"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="pub-track-mobile" className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                {isBn ? "নিবন্ধিত মোবাইল (বা শেষ ৪ সংখ্যা)" : "Registered Mobile (or Last 4 Digits)"}
              </label>
              <input
                id="pub-track-mobile"
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder={isBn ? "মোবাইল নম্বর বা শেষ ৪ সংখ্যা" : "Mobile number or last 4 digits"}
                className="w-full h-11 px-4 rounded-xl bg-muted/40 border border-border focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/20 outline-none text-xs font-bold"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-11 px-6 rounded-xl bg-[#006A4E] hover:brightness-110 text-white text-xs font-extrabold cursor-pointer shrink-0 w-full sm:w-auto"
            >
              {isBn ? "যাচাই ও খুঁজুন" : "Verify & Track Status"}
            </button>
          </div>
        </form>

        {searched && !match && (
          <div className="rounded-2xl bg-card border border-destructive/25 p-6 text-center text-xs font-semibold text-destructive">
            {isBn
              ? "ট্র্যাকিং আইডি ও মোবাইল নম্বর মেলেনি। অনুগ্রহ করে স্লিপের তথ্য যাচাই করুন।"
              : "No application matched this Tracking ID and mobile number combination."}
          </div>
        )}

        {match && (
          <div className="rounded-2xl bg-card border border-border/80 p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border/70">
              <div>
                <div className="text-[11px] font-extrabold text-primary tabular-nums">
                  {match.trackingNo || match.diaryNo}
                </div>
                <h2 className="text-sm font-extrabold text-foreground mt-0.5">{match.subject}</h2>
                <div className="text-[11px] text-muted-foreground mt-1 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
                  <span>{isBn ? "জমার তারিখ:" : "Submitted:"} {match.receivedDate}</span>
                  <span>{isBn ? "সম্ভাব্য নিষ্পত্তি (SLA):" : "Expected SLA:"} {match.dueDate}</span>
                </div>
              </div>
              <StatusPill status={match.status} language={language} />
            </div>

            {/* Public Progress Stepper (no confidential internal officer names) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {steps.map((step) => (
                <div
                  key={step.key}
                  className={`rounded-xl border p-3 text-center space-y-1.5 ${
                    step.done
                      ? "bg-success/10 border-success/30 text-success"
                      : "bg-muted/30 border-border/60 text-muted-foreground"
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="size-4.5 mx-auto" />
                  ) : (
                    <Clock className="size-4.5 mx-auto opacity-60" />
                  )}
                  <div className="text-[11px] font-bold">{isBn ? step.bn : step.en}</div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-muted/30 border border-border/65 px-4 py-3 text-[11px] text-muted-foreground flex flex-wrap items-center justify-between gap-2">
              <span>
                {isBn
                  ? "সহায়তা ডেস্ক: কেন্দ্রীয় ডাক গ্রহণ শাখা (রবি–বৃহঃ, সকাল ৯টা–বিকাল ৫টা)"
                  : "Helpdesk: Central Registry & Dak Receipt Section (Sun–Thu, 9:00 AM–5:00 PM)"}
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {isBn ? "হেল্পলাইন: ১৬১২২ (ডেমো)" : "Helpline: 16122 (Demo)"}
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
