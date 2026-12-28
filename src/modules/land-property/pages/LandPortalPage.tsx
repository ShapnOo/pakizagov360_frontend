import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  FilePlus2,
  FileSearch,
  FileText,
  Megaphone,
  PhoneCall,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { CitizenPortalShell } from "@/modules/citizen-services/components/citizen/CitizenPortalShell";
import { useAppStore } from "@/stores/useAppStore";
import { useLandDb } from "../hooks/useLandDb";
import { issueCorrespondenceItem, payTaxRecord } from "../services/landService";
import type { CorrespondenceItem } from "../types/landTypes";

type LandPortalTab =
  | "NOTICES"
  | "APPLY"
  | "MY_APPS"
  | "TRACK"
  | "PAY"
  | "CHARTER";

const PORTAL_TABS: Array<{
  id: LandPortalTab;
  to: string;
  en: string;
  bn: string;
  icon: typeof Megaphone;
}> = [
  { id: "NOTICES", to: "/portal/land/notices", en: "Public Notices", bn: "গণবিজ্ঞপ্তি", icon: Megaphone },
  { id: "APPLY", to: "/portal/land/apply", en: "Apply Online", bn: "অনলাইন আবেদন", icon: FilePlus2 },
  { id: "MY_APPS", to: "/portal/land/my-applications", en: "My Applications", bn: "আমার আবেদন", icon: FileText },
  { id: "TRACK", to: "/portal/land/track", en: "Track Status", bn: "অবস্থা যাচাই", icon: FileSearch },
  { id: "PAY", to: "/portal/land/pay", en: "Pay Rent / Tax", bn: "খাজনা / ভাড়া পরিশোধ", icon: CreditCard },
  { id: "CHARTER", to: "/portal/land/charter", en: "Citizen Charter", bn: "সিটিজেন চার্টার", icon: BookOpen },
];

const CHARTER_ITEMS = [
  {
    serviceEn: "Certified Copy of Khatian / Deed",
    serviceBn: "খতিয়ান / দলিলের সত্যায়িত অনুলিপি",
    sla: "7 working days",
    fee: "BDT 250",
    docs: "Application, NID, Khatian / Dag No",
  },
  {
    serviceEn: "Mutation Proposal Inquiry / Status",
    serviceBn: "নামজারি প্রস্তাবের তথ্য / অবস্থা",
    sla: "28 working days",
    fee: "BDT 1,170 (App + DCR)",
    docs: "Deed, CS/SA/RS Khatian, LD Tax Receipt",
  },
  {
    serviceEn: "Lease / Renewal Application",
    serviceBn: "ইজারা / নবায়ন আবেদন",
    sla: "30 working days",
    fee: "As per approved schedule",
    docs: "Trade Licence/NID, Previous Lease, Clearance",
  },
  {
    serviceEn: "Boundary Demarcation Request",
    serviceBn: "সীমানা চিহ্নিতকরণ আবেদন",
    sla: "15 working days",
    fee: "BDT 500",
    docs: "Plot ID, Khatian, Mouza Map Sheet No",
  },
  {
    serviceEn: "Encroachment / Land Complaint",
    serviceBn: "অবৈধ দখল / ভূমি অভিযোগ",
    sla: "10 working days (preliminary)",
    fee: "Free",
    docs: "Mouza, Dag No, Description & Contact",
  },
];

interface LandPortalPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function LandPortalPage({ currentPath, onNavigate }: LandPortalPageProps) {
  const { language, toggleLanguage } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const { db } = useLandDb();

  const tabMap: Record<string, LandPortalTab> = {
    "/portal/land": "NOTICES",
    "/portal/land/notices": "NOTICES",
    "/portal/land/apply": "APPLY",
    "/portal/land/my-applications": "MY_APPS",
    "/portal/land/track": "TRACK",
    "/portal/land/pay": "PAY",
    "/portal/land/charter": "CHARTER",
  };
  const activeTab: LandPortalTab = tabMap[currentPath] || "NOTICES";

  // Form #20: Portal Land Application
  const [appType, setAppType] = useState("LEASE_INQUIRY");
  const [applicantName, setApplicantName] = useState("");
  const [applicantNid, setApplicantNid] = useState("");
  const [applicantMobile, setApplicantMobile] = useState("");
  const [selectedLandId, setSelectedLandId] = useState(db.lands[0]?.id || "");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [declared, setDeclared] = useState(false);
  const [submittedSlip, setSubmittedSlip] = useState<CorrespondenceItem | null>(null);

  // Track Status
  const [trackRef, setTrackRef] = useState("");
  const [trackVerify, setTrackVerify] = useState("");
  const [trackResult, setTrackResult] = useState<CorrespondenceItem | null>(null);
  const [trackError, setTrackError] = useState("");

  // Pay Rent / Tax
  const [payLookup, setPayLookup] = useState("");
  const [payMethod, setPayMethod] = useState("BKASH");
  const [payerMobile, setPayerMobile] = useState("");
  const [paidReceipt, setPaidReceipt] = useState<{ ref: string; amount: number; label: string; method: string } | null>(null);

  const publicNotices = useMemo(
    () => db.correspondence.filter((c) => c.kind === "NOTICE" && c.publishToPortal !== false),
    [db.correspondence],
  );

  const myApplications = useMemo(
    () => db.correspondence.filter((c) => c.kind === "APPLICATION"),
    [db.correspondence],
  );

  const dueTaxes = useMemo(() => db.taxes.filter((t) => t.status === "DUE"), [db.taxes]);
  const dueLeases = useMemo(() => db.leases.filter((l) => l.duesBdt > 0), [db.leases]);

  const handleSubmitApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim()) {
      toast.error(isBn ? "আবেদনকারীর নাম দিন।" : "Applicant name is required.");
      return;
    }
    if (!/^(?:\d{10}|\d{13}|\d{17})$/.test(applicantNid.trim())) {
      toast.error(isBn ? "সঠিক NID নম্বর (১০, ১৩ বা ১৭ অঙ্ক) দিন।" : "Enter a valid NID (10, 13, or 17 digits).");
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(applicantMobile.trim())) {
      toast.error(isBn ? "সঠিক ১১ অঙ্কের মোবাইল নম্বর দিন।" : "Enter a valid 11-digit BD mobile (01XXXXXXXXX).");
      return;
    }
    const ok = await confirm({
      title: isBn ? "আপনার আবেদনটি জমা দিতে নিশ্চিত?" : "Submit your land application?",
      confirmLabel: isBn ? "হ্যাঁ, জমা দিন" : "Yes, Submit",
    });
    if (!ok) return;
    if (subject.trim().length < 5 || details.trim().length < 15) {
      toast.error(isBn ? "বিষয় ও বিস্তারিত বিবরণ সঠিকভাবে লিখুন।" : "Provide subject and details (min 15 chars).");
      return;
    }
    if (!declared) {
      toast.error(isBn ? "অঙ্গীকারনামায় টিক দিন।" : "Please accept the accuracy declaration.");
      return;
    }

    const res = issueCorrespondenceItem(
      {
        kind: "APPLICATION",
        landOrCaseId: selectedLandId,
        subject: `[${appType}] ${subject.trim()}`,
        body: `${details.trim()}\nApplicant: ${applicantName.trim()} | NID: ${applicantNid.trim().slice(0, 4)}****${applicantNid.trim().slice(-2)} | Mobile: ${applicantMobile.trim()}`,
        counterparty: `${applicantName.trim()} (${applicantMobile.trim()})`,
        expectedReplyDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        replyReceived: false,
        publishToPortal: false,
        priority: appType === "ENCROACHMENT_COMPLAINT" ? "URGENT" : "ORDINARY",
      },
      applicantName.trim(),
      "CITIZEN_PORTAL",
    );

    if (!res.ok || !res.data) {
      toast.error(res.error || "Could not submit application.");
      return;
    }

    setSubmittedSlip(res.data);
    setSubject("");
    setDetails("");
    setDeclared(false);
    toast.success(isBn ? "আবেদন সফলভাবে জমা হয়েছে!" : `Application submitted! Ref: ${res.data.smarokNo}`);
  };

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError("");
    setTrackResult(null);
    const ref = trackRef.trim().toLowerCase();
    const ver = trackVerify.trim().toLowerCase();
    if (!ref || !ver) {
      setTrackError(isBn ? "স্মারক নম্বর এবং মোবাইল/নাম উভয়ই দিন।" : "Enter both Reference/Smarok No and Mobile or Name.");
      return;
    }
    const found = db.correspondence.find((c) => c.smarokNo.toLowerCase() === ref);
    if (!found) {
      setTrackError(isBn ? "কোনো আবেদন পাওয়া যায়নি।" : "No application found for this Reference No.");
      return;
    }
    const matchesOwner =
      found.counterparty.toLowerCase().includes(ver) ||
      found.body.toLowerCase().includes(ver);
    if (!matchesOwner) {
      setTrackError(isBn ? "মোবাইল বা নামের তথ্য মেলেনি (গোপনীয়তা সুরক্ষা)।" : "Mobile or Name does not match our record (privacy check).");
      return;
    }
    setTrackResult(found);
  };

  const handlePayTax = (taxId: string, amount: number, label: string) => {
    if (!/^01[3-9]\d{8}$/.test(payerMobile.trim())) {
      toast.error(isBn ? "পেমেন্টের আগে সঠিক ১১ অঙ্কের মোবাইল নম্বর দিন।" : "Enter a valid 11-digit payer mobile number first.");
      return;
    }
    const dakhilaNo = `EDK-PORTAL-${Date.now().toString().slice(-6)}`;
    const res = payTaxRecord({
      taxId,
      dakhilaNo,
      actorName: `Citizen (${payerMobile.trim()})`,
      actorRole: "CITIZEN_PORTAL",
    });
    if (!res.ok) {
      toast.error(res.error || "Payment failed.");
      return;
    }
    setPaidReceipt({ ref: dakhilaNo, amount, label, method: payMethod });
    toast.success(`Payment successful! Receipt: ${dakhilaNo}`);
  };

  return (
    <CitizenPortalShell
      currentPath={currentPath}
      onNavigate={onNavigate}
      portalLang={isBn ? "bn" : "en"}
      onTogglePortalLang={toggleLanguage}
    >
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        {/* Hero Banner */}
        <div className="rounded-2xl bg-primary text-primary-foreground p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-85">
              {isBn ? "পাকিজা গভ৩৬০ • ভূমি ও সম্পত্তি নাগরিক পোর্টাল" : "Pakiza Gov360 • Public Land Services Portal"}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {isBn ? "সরকারি ভূমি ও সম্পত্তি সেবা" : "Government Land & Property Services"}
            </h1>
            <p className="text-xs opacity-90 max-w-2xl">
              {isBn
                ? "গণবিজ্ঞপ্তি দেখুন, অনলাইনে ভূমি আবেদন জমা দিন, অবস্থা যাচাই করুন এবং খাজনা/ভাড়া পরিশোধ করুন — কোনো দপ্তরে যাওয়া ছাড়াই।"
                : "Browse public notices, submit online land applications, track status securely, and pay LD Tax or lease rent online."}
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white/15 border border-white/20 rounded-xl px-3.5 py-2 text-xs font-bold">
            <PhoneCall className="size-4" />
            <span>{isBn ? "হেল্পলাইন: ৩৩৩" : "Helpline: 333"}</span>
          </div>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="flex flex-wrap gap-2">
          {PORTAL_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onNavigate(t.to)}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-card text-foreground border-border hover:bg-muted"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{isBn ? t.bn : t.en}</span>
              </button>
            );
          })}
        </div>

        {/* 1. NOTICES */}
        {activeTab === "NOTICES" && (
          <div className="space-y-3">
            {publicNotices.length === 0 ? (
              <div className="rounded-2xl bg-card border border-border p-10 text-center text-xs text-muted-foreground">
                {isBn ? "বর্তমানে কোনো প্রকাশিত গণবিজ্ঞপ্তি নেই।" : "No public land notices published right now."}
              </div>
            ) : (
              publicNotices.map((n) => (
                <div key={n.id} className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                        {n.noticeType || "GENERAL"}
                      </span>
                      <span className="font-mono text-xs font-bold text-primary">{n.smarokNo}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground tabular-nums">{n.issuedAt}</span>
                  </div>
                  <h2 className="text-sm font-extrabold text-foreground">{n.subject}</h2>
                  <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">{n.body}</p>
                  <div className="pt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{isBn ? "প্রাপক:" : "Issued to:"} {n.counterparty}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate("/portal/land/apply")}
                      className="text-primary font-bold hover:underline cursor-pointer"
                    >
                      {isBn ? "আবেদন করুন →" : "Apply / Respond →"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 2. APPLY (Form #20) */}
        {activeTab === "APPLY" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form onSubmit={handleSubmitApp} className="lg:col-span-8 rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-foreground">
                  {isBn ? "অনলাইন ভূমি সেবা আবেদন (ফরম ২০)" : "Online Land Service Application (Form #20)"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isBn ? "সব তারকা (*) চিহ্নিত ঘর পূরণ করা বাধ্যতামূলক।" : "All required (*) fields are validated before submission."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormSelect
                  label={isBn ? "আবেদনের ধরন *" : "Application Type *"}
                  value={appType}
                  onChange={(e) => setAppType(e.target.value)}
                  options={[
                    { value: "LEASE_INQUIRY", label: isBn ? "ইজারা / নবায়ন আবেদন" : "Lease / Renewal Inquiry" },
                    { value: "ALLOTMENT_REQUEST", label: isBn ? "সরকারি বরাদ্দ আবেদন" : "Allotment Request" },
                    { value: "CERTIFIED_COPY", label: isBn ? "খতিয়ান / দলিলের অনুলিপি" : "Certified Copy Request" },
                    { value: "DEMARCATION", label: isBn ? "সীমানা চিহ্নিতকরণ" : "Boundary Demarcation" },
                    { value: "ENCROACHMENT_COMPLAINT", label: isBn ? "অবৈধ দখল অভিযোগ" : "Encroachment Complaint" },
                  ]}
                />
                <FormSelect
                  label={isBn ? "সংশ্লিষ্ট প্লট / মৌজা" : "Related Plot / Mouza"}
                  value={selectedLandId}
                  onChange={(e) => setSelectedLandId(e.target.value)}
                  options={db.lands.map((l) => ({
                    value: l.id,
                    label: `${l.propertyNo} — ${l.geo.mouza} (${l.totalAreaDecimal} dec)`,
                  }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormInput label={isBn ? "আবেদনকারীর নাম *" : "Full Name *"} value={applicantName} onChange={(e) => setApplicantName(e.target.value)} placeholder="e.g. Md. Rafiqul Islam" />
                <FormInput label={isBn ? "জাতীয় পরিচয়পত্র (NID) *" : "NID Number *"} value={applicantNid} onChange={(e) => setApplicantNid(e.target.value)} placeholder="10/13/17 digits" />
                <FormInput label={isBn ? "মোবাইল নম্বর *" : "Mobile Number *"} value={applicantMobile} onChange={(e) => setApplicantMobile(e.target.value)} placeholder="01XXXXXXXXX" />
              </div>

              <FormInput label={isBn ? "আবেদনের বিষয় *" : "Subject *"} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief subject of your application" />

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {isBn ? "বিস্তারিত বিবরণ *" : "Details / Purpose *"}
                </label>
                <textarea
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Describe your request, Dag/Khatian references, and reason..."
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={declared}
                  onChange={(e) => setDeclared(e.target.checked)}
                  className="mt-0.5 accent-primary"
                />
                <span>
                  {isBn
                    ? "আমি ঘোষণা করছি যে প্রদত্ত সকল তথ্য আমার জ্ঞানমতে সত্য ও সঠিক।"
                    : "I declare that all information provided in this application is true and accurate to the best of my knowledge."}
                </span>
              </label>

              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="size-4" />
                <span>{isBn ? "আবেদন জমা দিন" : "Submit Application"}</span>
              </button>
            </form>

            <div className="lg:col-span-4 space-y-4">
              {submittedSlip ? (
                <div className="rounded-2xl bg-success/10 border border-success/30 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-success font-extrabold text-sm">
                    <CheckCircle2 className="size-5" />
                    <span>{isBn ? "প্রাপ্তিস্বীকার রসিদ" : "Acknowledgement Slip"}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div><span className="text-muted-foreground">Tracking / Smarok No:</span> <strong className="font-mono text-primary">{submittedSlip.smarokNo}</strong></div>
                    <div><span className="text-muted-foreground">Submitted On:</span> <strong className="tabular-nums">{submittedSlip.issuedAt}</strong></div>
                    <div><span className="text-muted-foreground">Expected Response:</span> <strong className="tabular-nums">{submittedSlip.expectedReplyDate}</strong></div>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-8 px-3 rounded-lg bg-card border border-border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="size-3.5" /> Print Slip
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-card border border-border/80 p-5 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 font-extrabold text-foreground">
                    <ShieldCheck className="size-4 text-primary" />
                    <span>{isBn ? "গুরুত্বপূর্ণ নির্দেশনা" : "Before You Apply"}</span>
                  </div>
                  <ul className="space-y-1.5 text-muted-foreground list-disc pl-4">
                    <li>{isBn ? "আপনার NID নম্বর স্বয়ংক্রিয়ভাবে মাস্ক করে সংরক্ষণ করা হয়।" : "Your NID is masked automatically for privacy."}</li>
                    <li>{isBn ? "জমা দেওয়ার পর তাৎক্ষণিক স্মারক নম্বর পাবেন।" : "You receive an instant Smarok/Tracking No upon submission."}</li>
                    <li>{isBn ? "হালনাগাদ অবস্থা জানতে মোবাইল নম্বর ও স্মারক নম্বর সংরক্ষণ করুন।" : "Save your Smarok No and Mobile to track status later."}</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. MY APPLICATIONS */}
        {activeTab === "MY_APPS" && (
          <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
            <div className="px-5 py-3 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-foreground">
                {isBn ? "জমাকৃত ভূমি আবেদনসমূহ" : "Submitted Land Applications"}
              </h2>
              <span className="text-xs text-muted-foreground">{myApplications.length} application(s)</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-bold">Smarok No</th>
                    <th className="px-4 py-2.5 text-left font-bold">Subject</th>
                    <th className="px-4 py-2.5 text-left font-bold">Date</th>
                    <th className="px-4 py-2.5 text-left font-bold">Status</th>
                    <th className="px-4 py-2.5 text-left font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {myApplications.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        {isBn ? "কোনো আবেদন জমা হয়নি।" : "No applications yet. Submit one under Apply Online."}
                      </td>
                    </tr>
                  ) : (
                    myApplications.map((a) => (
                      <tr key={a.id} className="hover:bg-muted/30">
                        <td className="px-4 py-2.5 font-mono font-bold text-primary">{a.smarokNo}</td>
                        <td className="px-4 py-2.5 font-semibold text-foreground">{a.subject}</td>
                        <td className="px-4 py-2.5 tabular-nums text-muted-foreground">{a.issuedAt}</td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.replyReceived ? "bg-success/15 text-success" : "bg-warning/15 text-amber-800"}`}>
                            {a.replyReceived ? "REPLIED" : "UNDER REVIEW"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTrackRef(a.smarokNo);
                              onNavigate("/portal/land/track");
                            }}
                            className="text-primary font-bold hover:underline cursor-pointer"
                          >
                            Track →
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. TRACK */}
        {activeTab === "TRACK" && (
          <div className="max-w-2xl space-y-4">
            <form onSubmit={handleTrack} className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-extrabold text-foreground">
                {isBn ? "আবেদনের অবস্থা যাচাই (গোপনীয়তা সুরক্ষিত)" : "Track Application Status (Privacy Protected)"}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormInput label="Reference / Smarok No *" value={trackRef} onChange={(e) => setTrackRef(e.target.value)} placeholder="e.g. SMR-LP-2026-002" />
                <FormInput label="Registered Mobile or Name *" value={trackVerify} onChange={(e) => setTrackVerify(e.target.value)} placeholder="e.g. 017XXXXXXXX" />
              </div>
              {trackError && <p className="text-xs font-semibold text-destructive">{trackError}</p>}
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSearch className="size-3.5" /> {isBn ? "খুঁজুন" : "Check Status"}
              </button>
            </form>

            {trackResult && (
              <div className="rounded-2xl bg-card border border-primary/30 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-primary text-sm">{trackResult.smarokNo}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${trackResult.replyReceived ? "bg-success/15 text-success" : "bg-warning/15 text-amber-800"}`}>
                    {trackResult.replyReceived ? "COMPLETED / REPLIED" : "IN PROGRESS"}
                  </span>
                </div>
                <div className="text-sm font-bold text-foreground">{trackResult.subject}</div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div>Submitted: <strong className="text-foreground">{trackResult.issuedAt}</strong></div>
                  <div>Target Date: <strong className="text-foreground">{trackResult.expectedReplyDate || "—"}</strong></div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. PAY */}
        {activeTab === "PAY" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormInput label={isBn ? "খুঁজুন (প্লট বা ইজারা নং)" : "Search Plot or Lease No"} value={payLookup} onChange={(e) => setPayLookup(e.target.value)} placeholder="e.g. LP-2026" />
              <FormSelect
                label={isBn ? "পেমেন্ট মাধ্যম" : "Payment Method"}
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                options={[
                  { value: "BKASH", label: "bKash" },
                  { value: "NAGAD", label: "Nagad" },
                  { value: "E_CHALLAN", label: "Sonali Bank e-Challan" },
                ]}
              />
              <FormInput label={isBn ? "প্রদানকারীর মোবাইল *" : "Payer Mobile *"} value={payerMobile} onChange={(e) => setPayerMobile(e.target.value)} placeholder="01XXXXXXXXX" />
            </div>

            {paidReceipt && (
              <div className="rounded-2xl bg-success/10 border border-success/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-extrabold text-success">Payment Confirmed ({paidReceipt.method})</div>
                  <div>Receipt: <strong className="font-mono">{paidReceipt.ref}</strong> • {paidReceipt.label} • <strong>৳{paidReceipt.amount.toLocaleString()}</strong></div>
                </div>
                <button type="button" onClick={() => window.print()} className="h-8 px-3 rounded-lg bg-card border border-border font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Printer className="size-3.5" /> Print Receipt
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
                <div className="px-4 py-3 border-b border-border font-extrabold text-xs">
                  {isBn ? "বকেয়া ভূমি উন্নয়ন কর (খাজনা)" : "Due LD Tax Assessments"}
                </div>
                <div className="divide-y divide-border/60">
                  {dueTaxes.filter((t) => {
                    if (!payLookup.trim()) return true;
                    const pNo = db.lands.find((l) => l.id === t.landId)?.propertyNo || t.landId;
                    return pNo.toLowerCase().includes(payLookup.toLowerCase());
                  }).map((t) => {
                    const pNo = db.lands.find((l) => l.id === t.landId)?.propertyNo || t.landId;
                    return (
                      <div key={t.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold font-mono text-primary">{pNo} • FY {t.fiscalYear}</div>
                          <div className="text-[11px] text-muted-foreground">Base ৳{t.baseDemandBdt.toLocaleString()} + Penalty ৳{t.penaltyBdt.toLocaleString()}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePayTax(t.id, t.totalDemandBdt, `${pNo} FY ${t.fiscalYear}`)}
                          className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Pay ৳{t.totalDemandBdt.toLocaleString()}
                        </button>
                      </div>
                    );
                  })}
                  {dueTaxes.length === 0 && <div className="p-6 text-center text-xs text-muted-foreground">No due taxes found.</div>}
                </div>
              </div>

              <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
                <div className="px-4 py-3 border-b border-border font-extrabold text-xs">
                  {isBn ? "বকেয়া ইজারা ভাড়া" : "Due Lease Rent"}
                </div>
                <div className="divide-y divide-border/60">
                  {dueLeases.filter((l) => !payLookup.trim() || l.leaseNo.toLowerCase().includes(payLookup.toLowerCase())).map((l) => (
                    <div key={l.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold font-mono text-violet">{l.leaseNo}</div>
                        <div className="text-[11px] text-muted-foreground">{l.lesseeName}</div>
                      </div>
                      <span className="font-bold text-rose tabular-nums">৳{l.duesBdt.toLocaleString()}</span>
                    </div>
                  ))}
                  {dueLeases.length === 0 && <div className="p-6 text-center text-xs text-muted-foreground">No lease dues pending.</div>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 6. CHARTER */}
        {activeTab === "CHARTER" && (
          <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-border">
              <h2 className="text-sm font-extrabold text-foreground">
                {isBn ? "ভূমি ও সম্পত্তি সেবা সিটিজেন চার্টার" : "Land & Property Citizen Charter"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isBn ? "সেবার সময়সীমা, সরকারি ফি ও প্রয়োজনীয় কাগজপত্র" : "Service delivery timelines (SLA), statutory fees, and required documents"}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-bold">Service</th>
                    <th className="px-4 py-2.5 text-left font-bold">SLA Timeline</th>
                    <th className="px-4 py-2.5 text-left font-bold">Official Fee</th>
                    <th className="px-4 py-2.5 text-left font-bold">Required Documents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {CHARTER_ITEMS.map((c) => (
                    <tr key={c.serviceEn}>
                      <td className="px-4 py-3 font-bold text-foreground">{isBn ? c.serviceBn : c.serviceEn}</td>
                      <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">{c.sla}</span></td>
                      <td className="px-4 py-3 font-semibold tabular-nums">{c.fee}</td>
                      <td className="px-4 py-3 text-muted-foreground">{c.docs}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </CitizenPortalShell>
  );
}
