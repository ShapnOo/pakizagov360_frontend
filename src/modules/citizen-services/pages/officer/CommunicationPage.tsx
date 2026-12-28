import { useState } from "react";
import {
  Bell,
  HelpCircle,
  Megaphone,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useCspDb } from "../../hooks/useCspDb";
import { maskPhone } from "../../utils/maskPii";
import { appendCspAuditLog, updateCspDb } from "../../services/mockCspDb";
import type { FaqItem, NoticeItem, SmsEmailLog } from "../../types/cspTypes";

export type CspCommMode = "NOTIFICATIONS" | "SMS_EMAIL_LOG" | "NOTICES" | "HELP_FAQ";

const META: Record<CspCommMode, { en: string; bn: string }> = {
  NOTIFICATIONS: { en: "Notifications", bn: "বিজ্ঞপ্তি" },
  SMS_EMAIL_LOG: { en: "SMS / Email Log", bn: "এসএমএস / ই-মেইল লগ" },
  NOTICES: { en: "Notices", bn: "নোটিশ বোর্ড" },
  HELP_FAQ: { en: "Help & FAQ", bn: "সাহায্য ও প্রশ্নোত্তর" },
};

interface CommunicationPageProps {
  mode: CspCommMode;
  onNavigate: (to: string) => void;
}

export function CommunicationPage({ mode }: CommunicationPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canEdit =
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    activeRole === "SO";
  const { db } = useCspDb();
  const meta = META[mode];

  // Broadcast notification state
  const [notifTrackingNo, setNotifTrackingNo] = useState("");
  const [notifRecipient, setNotifRecipient] = useState("");
  const [notifChannel, setNotifChannel] = useState<SmsEmailLog["channel"]>("SMS");
  const [notifMsg, setNotifMsg] = useState("");

  // Notice modal
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [noticeTitleEn, setNoticeTitleEn] = useState("");
  const [noticeTitleBn, setNoticeTitleBn] = useState("");
  const [noticeBodyEn, setNoticeBodyEn] = useState("");
  const [noticeBodyBn, setNoticeBodyBn] = useState("");

  // FAQ modal
  const [faqOpen, setFaqOpen] = useState(false);
  const [faqQEn, setFaqQEn] = useState("");
  const [faqAEn, setFaqAEn] = useState("");
  const [faqCat, setFaqCat] = useState("General");

  const handleSendNotification = async () => {
    if (!canEdit) return;
    if (!notifRecipient.trim() || notifMsg.trim().length < 5) {
      toast.error("Recipient and message (min 5 chars) are required.");
      return;
    }
    const ok = await confirm({ title: `Send ${notifChannel} notification to ${notifRecipient.trim()}?`, confirmLabel: "Yes, Send" });
    if (!ok) return;
    const entry: SmsEmailLog = {
      id: `cl-${Date.now()}`,
      timestamp: new Date().toISOString(),
      trackingNo: notifTrackingNo.trim() || "BROADCAST",
      recipient: notifRecipient.trim(),
      channel: notifChannel,
      event: "MANUAL_ALERT",
      messagePreview: notifMsg.trim(),
      status: "SENT",
    };
    updateCspDb((curr) =>
      appendCspAuditLog(
        { ...curr, commLogs: [entry, ...curr.commLogs] },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "NOTIFICATION_SENT",
          entityType: "COMM",
          entityRef: entry.trackingNo,
          summary: `Sent ${entry.channel} alert to ${entry.recipient}.`,
        },
      ),
    );
    toast.success(`${notifChannel} notification queued (demo log).`);
    setNotifRecipient("");
    setNotifMsg("");
    setNotifTrackingNo("");
  };

  const handleAddNotice = async () => {
    if (!canEdit) return;
    if (!noticeTitleEn.trim() || !noticeBodyEn.trim()) {
      toast.error("Notice title and body are required.");
      return;
    }
    const ok = await confirm({ title: `Publish notice "${noticeTitleEn.trim()}"?`, confirmLabel: "Yes, Publish" });
    if (!ok) return;
    const item: NoticeItem = {
      id: `ntc-${Date.now()}`,
      titleEn: noticeTitleEn.trim(),
      titleBn: noticeTitleBn.trim() || noticeTitleEn.trim(),
      bodyEn: noticeBodyEn.trim(),
      bodyBn: noticeBodyBn.trim() || noticeBodyEn.trim(),
      publishedAt: new Date().toISOString().slice(0, 10),
      active: true,
    };
    updateCspDb((curr) =>
      appendCspAuditLog(
        { ...curr, notices: [item, ...curr.notices] },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "NOTICE_PUBLISHED",
          entityType: "NOTICE",
          entityRef: item.id,
          summary: `Published notice: ${item.titleEn}`,
        },
      ),
    );
    toast.success("Notice published.");
    setNoticeTitleEn("");
    setNoticeTitleBn("");
    setNoticeBodyEn("");
    setNoticeBodyBn("");
    setNoticeOpen(false);
  };

  const handleAddFaq = () => {
    if (!canEdit) return;
    if (!faqQEn.trim() || !faqAEn.trim()) {
      toast.error("Question and answer are required.");
      return;
    }
    const item: FaqItem = {
      id: `faq-${Date.now()}`,
      questionEn: faqQEn.trim(),
      questionBn: faqQEn.trim(),
      answerEn: faqAEn.trim(),
      answerBn: faqAEn.trim(),
      category: faqCat.trim() || "General",
    };
    updateCspDb((curr) => ({ ...curr, faqs: [item, ...curr.faqs] }));
    toast.success("FAQ entry added.");
    setFaqQEn("");
    setFaqAEn("");
    setFaqOpen(false);
  };

  const logCols: DataTableColumn<SmsEmailLog>[] = [
    {
      key: "time",
      label: "Timestamp",
      accessor: (l) => l.timestamp,
      render: (l) => (
        <span className="tabular-nums text-[11px] text-muted-foreground">
          {l.timestamp.slice(0, 16).replace("T", " ")}
        </span>
      ),
    },
    {
      key: "channel",
      label: "Channel",
      accessor: (l) => l.channel,
      render: (l) => (
        <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold">
          {l.channel}
        </span>
      ),
    },
    {
      key: "recipient",
      label: "Recipient",
      accessor: (l) => (l.recipient.includes("@") ? l.recipient.replace(/^(.).+(@.+)$/, "$1***$2") : /^0\d{9,10}$/.test(l.recipient) ? maskPhone(l.recipient) : l.recipient),
      render: (l) => (
        <span className="font-semibold text-xs">
          {l.recipient.includes("@")
            ? l.recipient.replace(/^(.).+(@.+)$/, "$1***$2")
            : /^0\d{9,10}$/.test(l.recipient)
              ? maskPhone(l.recipient)
              : l.recipient}
        </span>
      ),
    },
    {
      key: "trackingNo",
      label: "Ref / Tracking",
      accessor: (l) => l.trackingNo,
      render: (l) => (
        <span className="font-mono text-[11px] font-bold">{l.trackingNo}</span>
      ),
    },
    {
      key: "message",
      label: "Message Preview",
      accessor: (l) => l.messagePreview,
      render: (l) => (
        <span className="text-xs text-muted-foreground line-clamp-1 max-w-[300px]">
          {l.messagePreview}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      accessor: (l) => l.status,
      render: (l) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            l.status === "FAILED"
              ? "bg-destructive/15 text-destructive"
              : "bg-success/15 text-success"
          }`}
        >
          {l.status}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "নাগরিক সেবা" : "Citizen Services" },
          { label: isBn ? "যোগাযোগ" : "Communication" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          mode === "NOTICES" && canEdit
            ? {
                label: isBn ? "নতুন নোটিশ" : "Publish Notice",
                icon: Plus,
                onClick: () => setNoticeOpen(true),
              }
            : mode === "HELP_FAQ" && canEdit
              ? {
                  label: isBn ? "নতুন প্রশ্নোত্তর" : "Add FAQ",
                  icon: Plus,
                  onClick: () => setFaqOpen(true),
                }
              : undefined
        }
      />

      {!canEdit && mode !== "SMS_EMAIL_LOG" && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="size-4 shrink-0" />
          Read-only access for role {activeRole}.
        </div>
      )}

      {/* NOTIFICATIONS COMPOSER */}
      {mode === "NOTIFICATIONS" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Bell className="size-4 text-primary" />
              Send Citizen Alert (Demo)
            </div>
            <FormSelect
              label="Channel"
              value={notifChannel}
              onChange={(e) =>
                setNotifChannel(e.target.value as SmsEmailLog["channel"])
              }
              options={[
                { value: "SMS", label: "SMS" },
                { value: "EMAIL", label: "Email" },
                { value: "PORTAL", label: "Portal Inbox" },
              ]}
            />
            <FormInput
              label="Recipient (Mobile / Email)"
              required
              value={notifRecipient}
              onChange={(e) => setNotifRecipient(e.target.value)}
              placeholder="017XXXXXXXX or citizen@example.com"
            />
            <FormInput
              label="Tracking No (Optional)"
              value={notifTrackingNo}
              onChange={(e) => setNotifTrackingNo(e.target.value)}
              placeholder="e.g. CSP-2026-00001"
            />
            <FormTextarea
              label="Message"
              required
              value={notifMsg}
              onChange={(e) => setNotifMsg(e.target.value)}
              placeholder="Write notification message..."
            />
            <button
              type="button"
              disabled={!canEdit}
              onClick={handleSendNotification}
              className="w-full h-9 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="size-3.5" />
              Send Notification
            </button>
          </div>
          <div className="lg:col-span-2">
            <DataTable
              data={db.commLogs.slice(0, 10)}
              columns={logCols}
              searchPlaceholder="Filter recent notifications..."
              emptyTitle="No notifications logged yet"
              exportFilename="csp-notifications"
            />
          </div>
        </div>
      )}

      {/* SMS / EMAIL LOG */}
      {mode === "SMS_EMAIL_LOG" && (
        <DataTable
          data={db.commLogs}
          columns={logCols}
          searchPlaceholder="Search by recipient, tracking no, or message..."
          emptyTitle="No SMS or Email logs found"
          exportFilename="csp-comm-logs"
        />
      )}

      {/* NOTICES */}
      {mode === "NOTICES" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.notices.map((n) => (
            <div
              key={n.id}
              className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Megaphone className="size-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-extrabold text-foreground">
                      {isBn ? n.titleBn : n.titleEn}
                    </h3>
                    <div className="text-[11px] text-muted-foreground tabular-nums">
                      Published: {n.publishedAt}
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    n.active
                      ? "bg-success/15 text-success"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {n.active ? "Active" : "Archived"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isBn ? n.bodyBn : n.bodyEn}
              </p>
              {canEdit && (
                <div className="pt-2 border-t border-border flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateCspDb((curr) => ({
                        ...curr,
                        notices: curr.notices.map((x) =>
                          x.id === n.id ? { ...x, active: !x.active } : x,
                        ),
                      }))
                    }
                    className="h-7 px-3 rounded-lg border border-border text-[11px] font-bold cursor-pointer hover:bg-muted"
                  >
                    {n.active ? "Archive" : "Activate"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* HELP & FAQ */}
      {mode === "HELP_FAQ" && (
        <div className="space-y-3">
          {db.faqs.map((f) => (
            <div
              key={f.id}
              className="rounded-xl bg-card border border-border/80 p-4 shadow-xs flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <HelpCircle className="size-4 text-primary shrink-0" />
                  <h3 className="text-sm font-bold text-foreground">
                    {isBn ? f.questionBn : f.questionEn}
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-bold text-muted-foreground">
                    {f.category}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground pl-6 leading-relaxed">
                  {isBn ? f.answerBn : f.answerEn}
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    updateCspDb((curr) => ({
                      ...curr,
                      faqs: curr.faqs.filter((x) => x.id !== f.id),
                    }));
                    toast.success("FAQ removed.");
                  }}
                  className="size-7 rounded-md border border-destructive/25 text-destructive hover:bg-destructive/10 grid place-items-center cursor-pointer shrink-0"
                  aria-label="Delete FAQ"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Publish Notice Modal */}
      <ViewModal
        open={noticeOpen}
        onOpenChange={setNoticeOpen}
        title="Publish Public Notice"
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoticeOpen(false)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddNotice}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Publish Notice
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormInput
            label="Notice Title (EN)"
            required
            value={noticeTitleEn}
            onChange={(e) => setNoticeTitleEn(e.target.value)}
          />
          <FormInput
            label="Notice Title (BN)"
            value={noticeTitleBn}
            onChange={(e) => setNoticeTitleBn(e.target.value)}
          />
          <FormTextarea
            label="Body (EN)"
            required
            value={noticeBodyEn}
            onChange={(e) => setNoticeBodyEn(e.target.value)}
          />
          <FormTextarea
            label="Body (BN)"
            value={noticeBodyBn}
            onChange={(e) => setNoticeBodyBn(e.target.value)}
          />
        </div>
      </ViewModal>

      {/* Add FAQ Modal */}
      <ViewModal
        open={faqOpen}
        onOpenChange={setFaqOpen}
        title="Add Help / FAQ Entry"
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setFaqOpen(false)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddFaq}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save FAQ
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormInput
            label="Category"
            value={faqCat}
            onChange={(e) => setFaqCat(e.target.value)}
            placeholder="General, Payments, Certificates..."
          />
          <FormInput
            label="Question"
            required
            value={faqQEn}
            onChange={(e) => setFaqQEn(e.target.value)}
          />
          <FormTextarea
            label="Answer"
            required
            value={faqAEn}
            onChange={(e) => setFaqAEn(e.target.value)}
          />
        </div>
      </ViewModal>
    </div>
  );
}
