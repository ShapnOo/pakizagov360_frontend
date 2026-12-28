import { useState } from "react";
import { FileQuestion, Globe2, Lock, MessageSquarePlus, Scale, Search, ShieldCheck, Star } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { useAppStore } from "@/stores/useAppStore";
import { AnonymousReceiptCard } from "../components/AnonymousReceiptCard";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import {
  BD_DIVISIONS,
  DEFAULT_GRIEVANCE_CATEGORIES,
  GRIEVANCE_OFFICES,
} from "../constants/grievanceConstants";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import {
  addCallbackRequest,
  addCorrespondence,
  createComplaint,
  createRtiRequest,
  fileAppeal,
  submitCsatFeedback,
} from "../services/grievanceService";
import type { ComplaintRecord, RtiClockType } from "../types";

export type CitizenGrievanceTab =
  | "home"
  | "submit"
  | "anonymous"
  | "track"
  | "my-complaints"
  | "reply"
  | "appeal"
  | "rti"
  | "help"
  | "feedback";

const PORTAL_NAV: Array<{ id: CitizenGrievanceTab; labelEn: string; labelBn: string; icon: typeof Globe2 }> = [
  { id: "home", labelEn: "Portal Home", labelBn: "হোম", icon: Globe2 },
  { id: "submit", labelEn: "Lodge Complaint", labelBn: "অভিযোগ দাখিল", icon: MessageSquarePlus },
  { id: "anonymous", labelEn: "Anonymous (PIN)", labelBn: "বেনামী অভিযোগ", icon: Lock },
  { id: "track", labelEn: "Track Status", labelBn: "অবস্থা দেখুন", icon: Search },
  { id: "my-complaints", labelEn: "My Complaints", labelBn: "আমার অভিযোগ", icon: ShieldCheck },
  { id: "reply", labelEn: "Reply to Query", labelBn: "জবাব দিন", icon: MessageSquarePlus },
  { id: "appeal", labelEn: "File Appeal", labelBn: "আপিল করুন", icon: Scale },
  { id: "rti", labelEn: "RTI 2009", labelBn: "তথ্য অধিকার", icon: FileQuestion },
  { id: "help", labelEn: "Help & Callback", labelBn: "সহায়তা ও কলব্যাক", icon: ShieldCheck },
  { id: "feedback", labelEn: "Feedback (CSAT)", labelBn: "মতামত", icon: Star },
];

export function GrievanceCitizenPortalPage({
  initialTab = "home",
}: {
  initialTab?: CitizenGrievanceTab;
}) {
  const db = useGrievanceDb();
  const { language, toggleLanguage } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [tab, setTab] = useState<CitizenGrievanceTab>(initialTab);
  const [receipt, setReceipt] = useState<{ trackingNo: string; pin?: string; submittedAt: string; subject: string } | null>(null);

  // Complaint Form (#2 / #3)
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [categoryCode, setCategoryCode] = useState("SERVICE_DELAY");
  const [division, setDivision] = useState("Dhaka");
  const [officeId, setOfficeId] = useState("OFF-HQ-01");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");

  // Track (#4)
  const [trackNo, setTrackNo] = useState("");
  const [trackPin, setTrackPin] = useState("");
  const [trackedCase, setTrackedCase] = useState<ComplaintRecord | null>(null);
  const [trackError, setTrackError] = useState("");

  // Appeal (#14)
  const [appTrackNo, setAppTrackNo] = useState("");
  const [appReason, setAppReason] = useState("");

  // RTI (#16)
  const [rtiName, setRtiName] = useState("");
  const [rtiMobile, setRtiMobile] = useState("");
  const [rtiInfo, setRtiInfo] = useState("");
  const [rtiClock, setRtiClock] = useState<RtiClockType>("STANDARD_20D");

  // Feedback (#18)
  const [fbTrack, setFbTrack] = useState("");
  const [fbRating, setFbRating] = useState("5");
  const [fbComment, setFbComment] = useState("");
  const [fbRemedyReceived, setFbRemedyReceived] = useState("YES_FULLY");

  // Callback request (Help)
  const [cbName, setCbName] = useState("");
  const [cbMobile, setCbMobile] = useState("");
  const [cbTopic, setCbTopic] = useState("");
  const [cbSlot, setCbSlot] = useState("Today 02:00 PM – 04:00 PM");

  // Citizen Reply to Officer Query
  const [replyTrackNo, setReplyTrackNo] = useState("GRS-2026-00116");
  const [replyText, setReplyText] = useState("");

  const handleCitizenReply = async () => {
    const found = db.complaints.find((c) => c.trackingNo.toUpperCase() === replyTrackNo.trim().toUpperCase());
    if (!found) return toast.error("Tracking number not found.");
    if (!replyText.trim()) return toast.error("Please enter your reply message.");
    const ok = await confirm({ title: `Submit reply for ${found.trackingNo}?`, confirmLabel: "Yes, Submit Reply" });
    if (!ok) return;
    addCorrespondence({
      complaintId: found.id,
      trackingNo: found.trackingNo,
      type: "QUERY_TO_CITIZEN",
      direction: "INBOUND",
      subject: `Citizen Reply — ${found.trackingNo}`,
      body: replyText.trim(),
      recipientName: "Grievance Redress Officer",
      sentBy: found.complainant.fullName ?? "Citizen",
      status: "REPLIED",
    });
    toast.success(`Reply recorded for ${found.trackingNo}.`);
    setReplyText("");
  };

  const handleCallbackRequest = async () => {
    if (!cbName.trim() || !cbMobile.trim()) return toast.error("Name and mobile number required.");
    const ok = await confirm({ title: "Submit callback request?", confirmLabel: "Yes, Request Callback" });
    if (!ok) return;
    addCallbackRequest({
      citizenName: cbName.trim(),
      mobile: cbMobile.trim(),
      preferredSlot: cbSlot,
      topic: cbTopic.trim() || "General Grievance Inquiry",
      language,
    });
    toast.success("Callback request logged. Helpline 333 agent will call you.");
    setCbName(""); setCbMobile(""); setCbTopic("");
  };

  const handleLodge = async (anonymous: boolean) => {
    if (!subject.trim() || !description.trim()) {
      toast.error("Please fill in subject and description.");
      return;
    }
    const ok = await confirm({
      title: anonymous ? "Submit anonymous complaint?" : "Submit your complaint?",
      description: anonymous ? "You will receive a one-time Tracking Number and 6-digit PIN." : "Your complaint will be routed to the designated officer.",
      confirmLabel: "Yes, Submit",
    });
    if (!ok) return;
    const res = createComplaint({
      subject,
      description,
      categoryCode,
      priority: "NORMAL",
      sensitivity: anonymous ? "WHISTLEBLOWER_2011" : "NORMAL",
      channel: anonymous ? "ANONYMOUS_PORTAL" : "CITIZEN_PORTAL",
      officeId,
      division,
      isAnonymous: anonymous,
      isWhistleblowerProtected: anonymous,
      complainantName: anonymous ? undefined : name,
      complainantMobile: anonymous ? undefined : mobile,
      actorRole: "CITIZEN",
    });
    if (res.ok && res.data) {
      setReceipt({
        trackingNo: res.data.complaint.trackingNo,
        pin: res.data.pin,
        submittedAt: res.data.complaint.submittedAt,
        subject: res.data.complaint.subject,
      });
      setSubject("");
      setDescription("");
      toast.success("Grievance submitted!");
    }
  };

  const handleTrack = () => {
    setTrackError("");
    const found = db.complaints.find(
      (c) => c.trackingNo.toUpperCase() === trackNo.trim().toUpperCase(),
    );
    if (!found) {
      setTrackedCase(null);
      setTrackError("No complaint found with that Tracking Number.");
      return;
    }
    if (found.complainant.isAnonymous && found.pinHash && found.pinHash !== trackPin.trim()) {
      setTrackedCase(null);
      setTrackError("This is an anonymous complaint. Enter the valid 6-digit PIN from your receipt.");
      return;
    }
    setTrackedCase(found);
  };

  const handleAppeal = async () => {
    const found = db.complaints.find((c) => c.trackingNo.toUpperCase() === appTrackNo.trim().toUpperCase());
    if (!found) return toast.error("Tracking number not found.");
    if (!appReason.trim()) return toast.error("Please state your appeal grounds.");
    const ok = await confirm({ title: `File appeal for ${found.trackingNo}?`, confirmLabel: "Yes, Submit Appeal" });
    if (!ok) return;
    const res = fileAppeal(found.id, appReason, "Re-review of decision", found.complainant.fullName ?? "Citizen", found.complainant.isAnonymous);
    if (res.ok) {
      toast.success(`Appeal filed: ${res.data?.appealNo}`);
      setAppTrackNo("");
      setAppReason("");
    }
  };

  const handleRti = async () => {
    if (!rtiName.trim() || !rtiInfo.trim()) return toast.error("Name and requested info required.");
    const ok = await confirm({ title: "Submit RTI Act 2009 request?", confirmLabel: "Yes, Submit RTI" });
    if (!ok) return;
    const res = createRtiRequest({
      applicantName: rtiName,
      mobile: rtiMobile || "017XX-XXXXXX",
      officeId: "OFF-HQ-01",
      informationRequested: rtiInfo,
      clockType: rtiClock,
      feePaidBdt: rtiClock === "LIFE_LIBERTY_24H" ? 0 : 20,
    });
    if (res.ok) {
      toast.success(`RTI submitted: ${res.data?.rtiNo}`);
      setRtiName("");
      setRtiMobile("");
      setRtiInfo("");
    }
  };

  const handleFeedback = async () => {
    if (!fbComment.trim()) return toast.error("Please add a brief comment.");
    const ok = await confirm({ title: "Submit your satisfaction feedback?", confirmLabel: "Yes, Submit" });
    if (!ok) return;
    submitCsatFeedback({
      trackingNo: fbTrack || undefined,
      citizenName: "Portal Citizen",
      isAnonymous: false,
      rating: Number(fbRating) as 1 | 2 | 3 | 4 | 5,
      comment: fbComment,
      serviceArea: "Citizen Portal",
    });
    toast.success("Thank you for your feedback!");
    setFbTrack("");
    setFbComment("");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Public Portal Top Bar — Zero ERP Navigation Leaks */}
      <header className="border-b border-emerald-800/20 bg-gradient-to-r from-[#006A4E] to-[#0B4F6C] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-widest text-emerald-100">
              {isBn ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার • নাগরিক সেবা" : "Government of Bangladesh • Public Grievance Portal"}
            </p>
            <h1 className="text-lg font-extrabold tracking-tight">
              {isBn ? "অভিযোগ প্রতিকার ও নাগরিক সহায়তা পোর্টাল" : "Grievance Redress & Citizen Support Portal"}
            </h1>
          </div>
          <button
            type="button"
            onClick={toggleLanguage}
            className="h-8 rounded-lg bg-white/15 px-3 text-xs font-bold hover:bg-white/25 cursor-pointer"
          >
            {isBn ? "English" : "বাংলা"}
          </button>
        </div>
        <nav className="mx-auto flex max-w-6xl flex-wrap gap-1 px-4 pb-3">
          {PORTAL_NAV.map((n) => {
            const Icon = n.icon;
            const active = tab === n.id;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  setTab(n.id);
                  setReceipt(null);
                }}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                  active ? "bg-white text-[#006A4E]" : "text-white/90 hover:bg-white/15"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{isBn ? n.labelBn : n.labelEn}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        {receipt && (
          <AnonymousReceiptCard
            trackingNo={receipt.trackingNo}
            pin={receipt.pin}
            submittedAt={receipt.submittedAt}
            subject={receipt.subject}
            language={language}
          />
        )}

        {tab === "home" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { title: isBn ? "নতুন অভিযোগ দাখিল" : "Lodge Complaint", desc: "Submit a tracked grievance with SLA timeline.", action: () => setTab("submit") },
                { title: isBn ? "বেনামী অভিযোগ (পিন)" : "Anonymous Report (PIN)", desc: "No phone/NID needed. Get a 6-digit PIN slip.", action: () => setTab("anonymous") },
                { title: isBn ? "অভিযোগ ট্র্যাক করুন" : "Track Status", desc: "Check live progress using Tracking No + PIN.", action: () => setTab("track") },
              ].map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.action}
                  className="rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-all hover:border-emerald-500 cursor-pointer"
                >
                  <h3 className="text-sm font-extrabold text-slate-900">{card.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">{card.desc}</p>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {db.serviceGuides.map((g) => (
                <div key={g.id} className="rounded-xl border border-slate-200 bg-white p-4 text-center">
                  <p className="font-mono text-xl font-extrabold text-emerald-700">{g.helplineNumber}</p>
                  <p className="mt-1 text-[11px] font-bold text-slate-700">{isBn ? g.titleBn : g.titleEn}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {(tab === "submit" || tab === "anonymous") && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">
              {tab === "anonymous"
                ? isBn ? "বেনামী অভিযোগ দাখিল (ফর্ম #৩)" : "Anonymous Complaint (Form #3 — Protected Act 2011)"
                : isBn ? "নতুন অভিযোগ দাখিল (ফর্ম #২)" : "Lodge Citizen Complaint (Form #2)"}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormSelect label="Category" value={categoryCode} onChange={(e) => setCategoryCode(e.target.value)} options={DEFAULT_GRIEVANCE_CATEGORIES.map((c) => ({ value: c.code, label: isBn ? c.bn : c.en }))} />
              <FormSelect label="Division" value={division} onChange={(e) => setDivision(e.target.value)} options={BD_DIVISIONS.map((d) => ({ value: d, label: d }))} />
              <FormSelect label="Target Office" value={officeId} onChange={(e) => setOfficeId(e.target.value)} options={GRIEVANCE_OFFICES.map((o) => ({ value: o.id, label: o.name }))} />
            </div>
            <FormInput label="Subject *" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <FormTextarea label="Description *" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
            {tab === "submit" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormInput label="Your Name" value={name} onChange={(e) => setName(e.target.value)} />
                <FormInput label="Mobile Number" value={mobile} onChange={(e) => setMobile(e.target.value)} />
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleLodge(tab === "anonymous")}
                className="h-10 rounded-xl bg-emerald-700 px-5 text-xs font-extrabold text-white hover:bg-emerald-800 cursor-pointer"
              >
                {tab === "anonymous" ? "Submit Anonymously & Get PIN" : "Submit Complaint"}
              </button>
            </div>
          </div>
        )}

        {tab === "track" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">Track Complaint Status (Form #4)</h2>
            <p className="text-xs text-slate-600">Try sample: <span className="font-mono font-bold">GRS-2026-00101</span> or anonymous <span className="font-mono font-bold">GRS-2026-00102</span> (PIN: <span className="font-mono font-bold">482910</span>)</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormInput label="Tracking Number *" value={trackNo} onChange={(e) => setTrackNo(e.target.value)} placeholder="GRS-2026-00101" />
              <FormInput label="6-Digit PIN (Anonymous only)" value={trackPin} onChange={(e) => setTrackPin(e.target.value)} placeholder="482910" />
              <div className="flex items-end">
                <button type="button" onClick={handleTrack} className="h-10 w-full rounded-xl bg-emerald-700 text-xs font-extrabold text-white cursor-pointer">
                  Check Status
                </button>
              </div>
            </div>
            {trackError && <p className="text-xs font-bold text-rose-700">{trackError}</p>}
            {trackedCase && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-emerald-900">{trackedCase.trackingNo}</span>
                  <GrievanceStatusBadge status={trackedCase.status} language={language} />
                  <GrievanceSlaBadge complaint={trackedCase} holidays={db.holidays} language={language} />
                </div>
                <p className="text-sm font-bold">{trackedCase.subject}</p>
                <p className="text-xs text-slate-600">Office: {trackedCase.officeId} • SLA Due: {trackedCase.slaDueDate}</p>
              </div>
            )}
          </div>
        )}

        {tab === "appeal" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-extrabold">File an Appeal (Form #14)</h2>
            <FormInput label="Original Tracking Number *" value={appTrackNo} onChange={(e) => setAppTrackNo(e.target.value)} placeholder="GRS-2026-00114" />
            <FormTextarea label="Reason for Appeal *" value={appReason} onChange={(e) => setAppReason(e.target.value)} rows={3} />
            <button type="button" onClick={handleAppeal} className="h-10 rounded-xl bg-emerald-700 px-5 text-xs font-extrabold text-white cursor-pointer">Submit Appeal</button>
          </div>
        )}

        {tab === "rti" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-extrabold">Right to Information (RTI Act 2009) Request (Form #16)</h2>
            <FormInput label="Applicant Name *" value={rtiName} onChange={(e) => setRtiName(e.target.value)} />
            <FormInput label="Mobile" value={rtiMobile} onChange={(e) => setRtiMobile(e.target.value)} />
            <FormSelect label="Request Track" value={rtiClock} onChange={(e) => setRtiClock(e.target.value as RtiClockType)} options={[
              { value: "STANDARD_20D", label: "Standard (20 Working Days)" },
              { value: "MULTI_UNIT_30D", label: "Multi-Unit (30 Working Days)" },
              { value: "LIFE_LIBERTY_24H", label: "Emergency Life/Liberty (24 Hours)" },
            ]} />
            <FormTextarea label="Information Requested *" value={rtiInfo} onChange={(e) => setRtiInfo(e.target.value)} rows={3} />
            <button type="button" onClick={handleRti} className="h-10 rounded-xl bg-emerald-700 px-5 text-xs font-extrabold text-white cursor-pointer">Submit RTI Request</button>
          </div>
        )}

        {tab === "my-complaints" && (
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">
              {isBn ? "আমার অভিযোগসমূহ (ডেমো নাগরিক)" : "My Complaints (Demo Citizen View)"}
            </h2>
            {db.complaints.filter((c) => !c.complainant.isAnonymous).slice(0, 8).map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-extrabold text-emerald-700">{c.trackingNo}</span>
                  <p className="text-sm font-bold text-slate-900">{isBn && c.subjectBn ? c.subjectBn : c.subject}</p>
                  <p className="text-[11px] text-slate-500">Submitted: {c.submittedAt} • SLA Due: {c.slaDueDate}</p>
                </div>
                <div className="flex items-center gap-2">
                  <GrievanceStatusBadge status={c.status} language={language} />
                  <GrievanceSlaBadge complaint={c} holidays={db.holidays} language={language} />
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "reply" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-extrabold text-slate-900">Reply to Officer Query / Notice</h2>
            <FormInput label="Tracking Number *" value={replyTrackNo} onChange={(e) => setReplyTrackNo(e.target.value)} placeholder="GRS-2026-00116" />
            <FormTextarea label="Your Clarification / Challan Reference *" value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={4} placeholder="Provide requested explanation, challan number, or reference..." />
            <button type="button" onClick={handleCitizenReply} className="h-10 rounded-xl bg-emerald-700 px-5 text-xs font-extrabold text-white cursor-pointer">
              Submit Reply
            </button>
          </div>
        )}

        {tab === "help" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">Request a Callback (Helpline 333)</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormInput label="Your Name *" value={cbName} onChange={(e) => setCbName(e.target.value)} />
                <FormInput label="Mobile Number *" value={cbMobile} onChange={(e) => setCbMobile(e.target.value)} placeholder="017XX-XXXXXX" />
                <FormInput label="Topic" value={cbTopic} onChange={(e) => setCbTopic(e.target.value)} placeholder="e.g. Mutation delay / PIN issue" />
                <FormSelect label="Preferred Slot" value={cbSlot} onChange={(e) => setCbSlot(e.target.value)} options={[
                  { value: "Today 02:00 PM – 04:00 PM", label: "Today 02:00 PM – 04:00 PM" },
                  { value: "Tomorrow 10:00 AM – 12:00 PM", label: "Tomorrow 10:00 AM – 12:00 PM" },
                  { value: "Tomorrow 02:00 PM – 04:00 PM", label: "Tomorrow 02:00 PM – 04:00 PM" },
                ]} />
              </div>
              <button type="button" onClick={handleCallbackRequest} className="h-9 rounded-xl bg-emerald-700 px-4 text-xs font-extrabold text-white cursor-pointer">
                Request Callback
              </button>
            </div>
            <h2 className="text-base font-extrabold">Frequently Asked Questions (EN / BN)</h2>
            {db.knowledgeArticles.map((k) => (
              <div key={k.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-extrabold text-slate-900">{isBn ? k.questionBn : k.questionEn}</p>
                <p className="mt-1 text-xs text-slate-600">{isBn ? k.answerBn : k.answerEn}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "feedback" && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-extrabold">Citizen Satisfaction (CSAT) Feedback (Form #18)</h2>
            <FormInput label="Tracking Number (optional)" value={fbTrack} onChange={(e) => setFbTrack(e.target.value)} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormSelect label="Overall Satisfaction Rating" value={fbRating} onChange={(e) => setFbRating(e.target.value)} options={["5", "4", "3", "2", "1"].map((v) => ({ value: v, label: `${v} / 5` }))} />
              <FormSelect label="Was the Promised Remedy Received?" value={fbRemedyReceived} onChange={(e) => setFbRemedyReceived(e.target.value)} options={[
                { value: "YES_FULLY", label: "Yes, Fully Received" },
                { value: "PARTIALLY", label: "Partially Received" },
                { value: "NOT_YET", label: "Not Yet" },
              ]} />
            </div>
            <FormTextarea label="Your Feedback *" value={fbComment} onChange={(e) => setFbComment(e.target.value)} rows={3} />
            <button type="button" onClick={handleFeedback} className="h-10 rounded-xl bg-emerald-700 px-5 text-xs font-extrabold text-white cursor-pointer">Submit Feedback</button>
          </div>
        )}
      </main>
    </div>
  );
}
