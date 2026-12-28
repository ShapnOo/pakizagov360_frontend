import { useState } from "react";
import { ArrowRightCircle, BookPlus, PhoneCall, Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import {
  addHelpdeskTicket,
  convertTicketToComplaint,
  saveKnowledgeArticle,
  submitCsatFeedback,
  updateCallbackStatus,
} from "../services/grievanceService";
import type { CallbackRequest, CsatFeedback, HelpdeskTicket, KnowledgeArticle } from "../types";

export type SupportSection = "tickets" | "callbacks" | "knowledge-base" | "guides" | "feedback";

const META: Record<SupportSection, { en: string; bn: string }> = {
  tickets: { en: "Citizen Helpdesk Tickets", bn: "নাগরিক হেল্পডেস্ক টিকেট" },
  callbacks: { en: "Callback Requests", bn: "কলব্যাক অনুরোধ" },
  "knowledge-base": { en: "Public FAQ & Knowledge Base (Form #17)", bn: "সাধারণ প্রশ্নোত্তর ও জ্ঞানভাণ্ডার" },
  guides: { en: "Service Guides & Helplines", bn: "সেবা নির্দেশিকা ও হেল্পলাইন" },
  feedback: { en: "Satisfaction (CSAT) Feedback (Form #18)", bn: "সন্তুষ্টি (CSAT) মতামত" },
};

export function GrievanceSupportPage({ section }: { section: SupportSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [modalOpen, setModalOpen] = useState(false);

  // Ticket form
  const [tkName, setTkName] = useState("");
  const [tkMobile, setTkMobile] = useState("");
  const [tkTopic, setTkTopic] = useState("");
  const [tkSummary, setTkSummary] = useState("");

  // KB form
  const [kbCategory, setKbCategory] = useState("Submission");
  const [kbQEn, setKbQEn] = useState("");
  const [kbQBn, setKbQBn] = useState("");
  const [kbAEn, setKbAEn] = useState("");
  const [kbABn, setKbABn] = useState("");

  // CSAT form
  const [csTracking, setCsTracking] = useState("");
  const [csName, setCsName] = useState("");
  const [csRating, setCsRating] = useState("5");
  const [csComment, setCsComment] = useState("");

  const handleSaveTicket = async () => {
    if (!tkName.trim() || !tkTopic.trim()) {
      toast.error("Citizen name and topic are required.");
      return;
    }
    const ok = await confirm({ title: "Save this helpdesk ticket?", confirmLabel: "Yes, Save" });
    if (!ok) return;
    addHelpdeskTicket({
      citizenName: tkName,
      mobile: tkMobile || "017XX-XXXXXX",
      channel: "HELPLINE_333",
      topic: tkTopic,
      summary: tkSummary || tkTopic,
      officeId: "OFF-HQ-01",
      assignedToName: "Rima Sultana",
      priority: "NORMAL",
    });
    toast.success("Helpdesk ticket logged.");
    setModalOpen(false);
    setTkName("");
    setTkMobile("");
    setTkTopic("");
    setTkSummary("");
  };

  const handleSaveKb = async () => {
    if (!kbQEn.trim() || !kbAEn.trim()) {
      toast.error("English question & answer are required.");
      return;
    }
    const ok = await confirm({ title: "Publish this FAQ article?", confirmLabel: "Yes, Publish" });
    if (!ok) return;
    saveKnowledgeArticle({
      code: `FAQ-${String(db.knowledgeArticles.length + 1).padStart(3, "0")}`,
      category: kbCategory,
      questionEn: kbQEn,
      questionBn: kbQBn || kbQEn,
      answerEn: kbAEn,
      answerBn: kbABn || kbAEn,
      published: true,
    });
    toast.success("FAQ article published.");
    setModalOpen(false);
    setKbQEn("");
    setKbQBn("");
    setKbAEn("");
    setKbABn("");
  };

  const handleSaveCsat = async () => {
    if (!csComment.trim()) {
      toast.error("Comment is required.");
      return;
    }
    const ok = await confirm({ title: "Save CSAT feedback?", confirmLabel: "Yes, Save" });
    if (!ok) return;
    submitCsatFeedback({
      trackingNo: csTracking || undefined,
      citizenName: csName || "Citizen",
      isAnonymous: !csName.trim(),
      rating: Number(csRating) as 1 | 2 | 3 | 4 | 5,
      comment: csComment,
      serviceArea: "GRS Portal",
    });
    toast.success("CSAT feedback recorded.");
    setModalOpen(false);
    setCsTracking("");
    setCsName("");
    setCsComment("");
  };

  const ticketCols: DataTableColumn<HelpdeskTicket>[] = [
    { key: "ticketNo", label: "Ticket No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.ticketNo}</span> },
    { key: "topic", label: "Citizen & Topic", render: (r) => <div><p className="text-xs font-bold">{r.topic}</p><p className="text-[10.5px] text-muted-foreground">{r.citizenName} • {r.channel}</p></div> },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) =>
        r.status !== "CONVERTED_COMPLAINT" ? (
          <button
            type="button"
            onClick={async () => {
              const ok = await confirm({ title: `Convert ticket ${r.ticketNo} into a formal complaint?`, confirmLabel: "Yes, Convert" });
              if (!ok) return;
              const res = convertTicketToComplaint(r.id);
              if (res.ok) toast.success(`Converted to ${res.data?.trackingNo}`);
              else toast.error(res.error ?? "Conversion failed");
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2 text-[10.5px] font-bold text-primary-foreground cursor-pointer"
          >
            <ArrowRightCircle className="size-3" /> Convert to Complaint
          </button>
        ) : (
          <span className="font-mono text-[10.5px] font-bold text-emerald-700">{r.convertedTrackingNo}</span>
        ),
    },
  ];

  const cbCols: DataTableColumn<CallbackRequest>[] = [
    { key: "requestNo", label: "Ref No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.requestNo}</span> },
    { key: "citizenName", label: "Citizen", render: (r) => <div><p className="text-xs font-bold">{r.citizenName} ({r.mobile})</p><p className="text-[10.5px] text-muted-foreground">{r.preferredSlot} • {r.topic}</p></div> },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) =>
        r.status === "PENDING" ? (
          <button
            type="button"
            onClick={async () => {
              const ok = await confirm({ title: `Mark callback ${r.requestNo} as completed?`, confirmLabel: "Yes, Complete" });
              if (!ok) return;
              updateCallbackStatus(r.id, "COMPLETED", "Citizen assisted by phone.");
              toast.success("Callback marked completed.");
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2 text-[10.5px] font-bold text-white cursor-pointer"
          >
            <PhoneCall className="size-3" /> Mark Called
          </button>
        ) : (
          <span className="text-[11px] text-muted-foreground">Done</span>
        ),
    },
  ];

  const kbCols: DataTableColumn<KnowledgeArticle>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.code}</span> },
    { key: "questionEn", label: "Question (EN / BN)", render: (r) => <div><p className="text-xs font-bold">{isBn ? r.questionBn : r.questionEn}</p><p className="text-[10.5px] text-muted-foreground line-clamp-1">{isBn ? r.answerBn : r.answerEn}</p></div> },
    { key: "category", label: "Category", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.category}</span> },
    { key: "helpfulCount", label: "Helpful", render: (r) => <span className="text-xs font-bold">{r.helpfulCount}</span> },
  ];

  const csCols: DataTableColumn<CsatFeedback>[] = [
    { key: "trackingNo", label: "Ref", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackingNo ?? r.ticketNo ?? "General"}</span> },
    { key: "rating", label: "Rating", render: (r) => <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600"><Star className="size-3 fill-amber-500" /> {r.rating}/5</span> },
    { key: "comment", label: "Comment", render: (r) => <span className="text-xs">{r.comment}</span> },
    { key: "citizenName", label: "Citizen", render: (r) => <span className="text-xs text-muted-foreground">{r.isAnonymous ? "Anonymous" : r.citizenName}</span> },
  ];

  const action =
    section === "tickets"
      ? { label: "New Helpdesk Ticket", icon: Plus, onClick: () => setModalOpen(true) }
      : section === "knowledge-base"
        ? { label: "Add FAQ Article", icon: BookPlus, onClick: () => setModalOpen(true) }
        : section === "feedback"
          ? { label: "Record Feedback", icon: Star, onClick: () => setModalOpen(true) }
          : undefined;

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "সহায়তা ও জ্ঞানভাণ্ডার" : "Support & Knowledge" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={action}
      />

      {section === "guides" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {db.serviceGuides.map((g) => (
            <div key={g.id} className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">{isBn ? g.titleBn : g.titleEn}</h3>
                <span className="rounded-lg bg-emerald-700 px-3 py-1 font-mono text-sm font-extrabold text-white">
                  {g.helplineNumber}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{isBn ? g.slaSummaryBn : g.slaSummaryEn}</p>
              <p className="text-[11px] font-semibold text-primary">{g.hoursLabel} • {g.officeScope}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          {section === "tickets" && <DataTable data={db.helpdeskTickets} columns={ticketCols} exportFilename="helpdesk-tickets" />}
          {section === "callbacks" && <DataTable data={db.callbacks} columns={cbCols} exportFilename="callbacks" />}
          {section === "knowledge-base" && <DataTable data={db.knowledgeArticles} columns={kbCols} exportFilename="knowledge-base" />}
          {section === "feedback" && <DataTable data={db.csatFeedbacks} columns={csCols} exportFilename="csat-feedback" />}
        </div>
      )}

      <ViewModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={action?.label ?? "Add Record"}
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={section === "tickets" ? handleSaveTicket : section === "knowledge-base" ? handleSaveKb : handleSaveCsat}
              className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              Save
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          {section === "tickets" && (
            <>
              <FormInput label="Citizen Name *" value={tkName} onChange={(e) => setTkName(e.target.value)} />
              <FormInput label="Mobile" value={tkMobile} onChange={(e) => setTkMobile(e.target.value)} />
              <FormInput label="Topic *" value={tkTopic} onChange={(e) => setTkTopic(e.target.value)} />
              <FormTextarea label="Summary" value={tkSummary} onChange={(e) => setTkSummary(e.target.value)} rows={2} />
            </>
          )}
          {section === "knowledge-base" && (
            <>
              <FormInput label="Category" value={kbCategory} onChange={(e) => setKbCategory(e.target.value)} />
              <FormInput label="Question (EN) *" value={kbQEn} onChange={(e) => setKbQEn(e.target.value)} />
              <FormInput label="Question (BN)" value={kbQBn} onChange={(e) => setKbQBn(e.target.value)} />
              <FormTextarea label="Answer (EN) *" value={kbAEn} onChange={(e) => setKbAEn(e.target.value)} rows={2} />
              <FormTextarea label="Answer (BN)" value={kbABn} onChange={(e) => setKbABn(e.target.value)} rows={2} />
            </>
          )}
          {section === "feedback" && (
            <>
              <FormInput label="Complaint Tracking No (optional)" value={csTracking} onChange={(e) => setCsTracking(e.target.value)} />
              <FormInput label="Citizen Name (leave empty for anonymous)" value={csName} onChange={(e) => setCsName(e.target.value)} />
              <FormSelect label="Rating" value={csRating} onChange={(e) => setCsRating(e.target.value)} options={["5", "4", "3", "2", "1"].map((v) => ({ value: v, label: `${v} / 5` }))} />
              <FormTextarea label="Comment *" value={csComment} onChange={(e) => setCsComment(e.target.value)} rows={2} />
            </>
          )}
        </div>
      </ViewModal>
    </div>
  );
}
