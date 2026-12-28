import { useMemo, useState } from "react";
import { Bell, Globe, MailPlus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useLandDb } from "../hooks/useLandDb";
import {
  issueCorrespondenceItem,
  sendCorrespondenceReminder,
} from "../services/landService";
import type { CorrespondenceItem } from "../types/landTypes";

export type LandCorrMode =
  | "NOTICES"
  | "APPLICATIONS"
  | "INTER_MINISTRY"
  | "REPLIES_AWAITED"
  | "REGISTER";

const META: Record<LandCorrMode, { en: string; bn: string }> = {
  NOTICES: { en: "Notices Issued", bn: "ইস্যুকৃত নোটিশ" },
  APPLICATIONS: { en: "Applications Received", bn: "প্রাপ্ত আবেদন" },
  INTER_MINISTRY: { en: "Inter-Ministry Letters", bn: "আন্তঃমন্ত্রণালয় পত্র" },
  REPLIES_AWAITED: { en: "Replies Awaited", bn: "জবাবের অপেক্ষায়" },
  REGISTER: { en: "Letter Register", bn: "পত্র রেজিস্টার" },
};

interface LandCorrespondencePageProps {
  mode: LandCorrMode;
  onNavigate: (to: string) => void;
}

export function LandCorrespondencePage({ mode, onNavigate }: LandCorrespondencePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<CorrespondenceItem["kind"]>(
    mode === "INTER_MINISTRY" ? "INTER_MINISTRY" : "NOTICE",
  );
  const [noticeType, setNoticeType] = useState<NonNullable<CorrespondenceItem["noticeType"]>>("GENERAL");
  const [landId, setLandId] = useState(db.lands[0]?.id || "");
  const [counterparty, setCounterparty] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [replyDate, setReplyDate] = useState("");
  const [publishToPortal, setPublishToPortal] = useState(true);
  const [priority, setPriority] = useState<CorrespondenceItem["priority"]>("ORDINARY");

  const rows = useMemo(() => {
    if (mode === "NOTICES") return db.correspondence.filter((c) => c.kind === "NOTICE");
    if (mode === "APPLICATIONS") return db.correspondence.filter((c) => c.kind === "APPLICATION");
    if (mode === "INTER_MINISTRY") return db.correspondence.filter((c) => c.kind === "INTER_MINISTRY");
    if (mode === "REPLIES_AWAITED") return db.correspondence.filter((c) => c.expectedReplyDate && !c.replyReceived);
    return db.correspondence;
  }, [db.correspondence, mode]);

  const cols: DataTableColumn<CorrespondenceItem>[] = [
    { key: "smarok", label: "Smarok No", accessor: (c) => c.smarokNo, render: (c) => <span className="font-mono font-bold text-primary text-xs">{c.smarokNo}</span> },
    {
      key: "subject",
      label: "Subject & Counterparty",
      accessor: (c) => `${c.subject} ${c.counterparty}`,
      render: (c) => (
        <div>
          <div className="font-bold text-xs text-foreground">{c.subject}</div>
          <div className="text-[10.5px] text-muted-foreground">{c.counterparty} • {c.issuedAt}</div>
        </div>
      ),
    },
    {
      key: "kind",
      label: "Type / Portal",
      accessor: (c) => c.kind,
      render: (c) => (
        <div className="inline-flex items-center gap-1">
          <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{c.kind}</span>
          {c.publishToPortal && (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[9.5px] font-bold inline-flex items-center gap-0.5">
              <Globe className="size-2.5" /> Portal
            </span>
          )}
        </div>
      ),
    },
    { key: "due", label: "Reply Due", accessor: (c) => c.expectedReplyDate || "—", render: (c) => <span className="text-xs tabular-nums">{c.expectedReplyDate || "—"}</span> },
    {
      key: "reminders",
      label: "Tagid",
      accessor: (c) => c.reminderCount,
      render: (c) => (
        <span className="text-xs font-bold tabular-nums">{c.reminderCount > 0 ? `${c.reminderCount}x sent` : "—"}</span>
      ),
    },
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "Action",
            accessor: (c: CorrespondenceItem) => c.id,
            render: (c: CorrespondenceItem) =>
              !c.replyReceived && c.expectedReplyDate ? (
                <button
                  type="button"
                  onClick={() => {
                    sendCorrespondenceReminder(c.id, profile.nameEn, activeRole);
                    toast.success(`Sent reminder (তাগিদ) for ${c.smarokNo}.`);
                  }}
                  className="h-7 px-2.5 rounded-lg border border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Bell className="size-3" /> Send Tagid
                </button>
              ) : (
                <span className="text-[10.5px] text-success font-bold">Done</span>
              ),
          },
        ]
      : []),
  ];

  const handleSave = () => {
    if (subject.trim().length < 5 || !counterparty.trim()) {
      toast.error("Subject (min 5 chars) and Recipient/Counterparty are required.");
      return;
    }
    const res = issueCorrespondenceItem(
      {
        kind,
        noticeType: kind === "NOTICE" ? noticeType : undefined,
        landOrCaseId: landId,
        subject: subject.trim(),
        body: body.trim() || subject.trim(),
        counterparty: counterparty.trim(),
        expectedReplyDate: replyDate || undefined,
        replyReceived: false,
        publishToPortal: kind === "NOTICE" ? publishToPortal : false,
        priority,
      },
      profile.nameEn,
      activeRole,
    );
    if (res.ok && res.data) {
      toast.success(`Issued ${res.data.smarokNo}.`);
      setOpen(false);
      setSubject("");
      setBody("");
      setCounterparty("");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "পত্রালাপ ও নোটিশ" : "Correspondence" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite
            ? { label: "+ Issue Notice / Letter", icon: MailPlus, onClick: () => setOpen(true) }
            : undefined
        }
      />

      <DataTable
        columns={cols}
        data={rows}
        exportFilename={`land-corr-${mode.toLowerCase()}`}
      />

      <ViewModal
        open={open}
        onOpenChange={(o) => !o && setOpen(false)}
        title="Issue Notice / Inter-Ministry Letter"
        subtitle="Auto-assigns official Smarok No (SMR-LP-YYYY-NNN)"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSave} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Issue Now</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect label="Type" value={kind} onChange={(e) => setKind(e.target.value as CorrespondenceItem["kind"])} options={[{ value: "NOTICE", label: "Public / Legal Notice" }, { value: "INTER_MINISTRY", label: "Inter-Ministry Letter" }, { value: "APPLICATION", label: "Received Application" }]} />
            {kind === "NOTICE" && (
              <FormSelect label="Notice Category" value={noticeType} onChange={(e) => setNoticeType(e.target.value as NonNullable<CorrespondenceItem["noticeType"]>)} options={[{ value: "GENERAL", label: "General Notice" }, { value: "HEARING", label: "Hearing Notice" }, { value: "LEASE_CALL", label: "Lease Call" }, { value: "TAX", label: "Tax Notice" }, { value: "EVICTION_1970", label: "Eviction Notice (1970)" }]} />
            )}
            <FormSelect label="Linked Plot" value={landId} onChange={(e) => setLandId(e.target.value)} options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name}` }))} />
            <FormInput label="Recipient / Counterparty" required value={counterparty} onChange={(e) => setCounterparty(e.target.value)} placeholder="e.g. DC Office, Dhaka" />
            <FormInput label="Expected Reply Date" type="date" value={replyDate} onChange={(e) => setReplyDate(e.target.value)} />
            <FormSelect label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as CorrespondenceItem["priority"])} options={[{ value: "ORDINARY", label: "Ordinary" }, { value: "URGENT", label: "Urgent" }]} />
          </div>
          <FormInput label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
          <FormTextarea label="Body / Official Text" value={body} onChange={(e) => setBody(e.target.value)} />
          {kind === "NOTICE" && (
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={publishToPortal} onChange={(e) => setPublishToPortal(e.target.checked)} className="size-4 accent-primary" />
              <span>Publish to Citizen Portal (`/portal/land/notices`)</span>
            </label>
          )}
        </div>
      </ViewModal>
    </div>
  );
}
