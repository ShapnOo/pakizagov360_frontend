import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  FolderPlus,
  Lock,
  Printer,
  Send,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { PriorityBadge } from "@/components/shared/feedback/PriorityBadge";
import { SecurityBadge } from "@/components/shared/feedback/SecurityBadge";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { DetailSheet } from "@/components/shared/feedback/DetailSheet";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { EmptyState } from "@/components/shared/feedback/EmptyState";
import {
  AttachmentPreviewModal,
  type PreviewableAttachment,
} from "@/components/shared/feedback/AttachmentPreviewModal";
import { MovementTimeline } from "@/components/shared/timeline/MovementTimeline";
import { FormSearchableSelect } from "@/components/shared/form/FormSearchableSelect";
import { DakForwardModal } from "@/modules/e-office/components/DakForwardModal";
import { toBanglaDate } from "@/lib/formatters/banglaDate";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface DakDetailPageProps {
  dakId: string;
  onNavigate: (to: string) => void;
}

export function DakDetailPage({ dakId, onNavigate }: DakDetailPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const dak = useMemo(() => db.daks.find((d) => d.id === dakId), [db.daks, dakId]);
  const [activeTab, setActiveTab] = useState<"DOCUMENT" | "NOTHI" | "MOVEMENT">("DOCUMENT");
  const [forwardOpen, setForwardOpen] = useState(false);
  const [putNothiOpen, setPutNothiOpen] = useState(false);
  const [ackOpen, setAckOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<PreviewableAttachment | null>(null);

  const [selectedNothiId, setSelectedNothiId] = useState("");

  if (!dak) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => onNavigate("/e-office/dak/register-list")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
          <span>{isBn ? "ডাক তালিকায় ফিরুন" : "Back to Dak Register"}</span>
        </button>
        <EmptyState
          title={isBn ? "ডাক খুঁজে পাওয়া যায়নি" : "Dak not found"}
          description={isBn ? "ডাকটি মুছে ফেলা হয়েছে বা আইডি সঠিক নয়।" : "The requested Dak record does not exist."}
        />
      </div>
    );
  }

  const actor =
    db.postHolders.find((p) => p.postId === profile.postId) || db.postHolders[0];
  const linkedNothi = db.nothis.find((n) => n.id === dak.linkedNothiId);
  const isMasked =
    dak.isSealed &&
    dak.assignedPostId !== profile.postId &&
    activeRole !== "ADMIN" &&
    activeRole !== "SUPER_ADMIN";
  const canCloseDak =
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    dak.assignedPostId === profile.postId;

  const handlePutInNothi = () => {
    if (!selectedNothiId) {
      toast.error(isBn ? "একটি নথি নির্বাচন করুন।" : "Please select a Nothi.");
      return;
    }
    const targetNothi = db.nothis.find((n) => n.id === selectedNothiId);
    if (!targetNothi) return;
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          daks: curr.daks.map((d) =>
            d.id === dak.id
              ? { ...d, status: "IN_NOTHI", linkedNothiId: selectedNothiId }
              : d,
          ),
          nothis: curr.nothis.map((n) =>
            n.id === selectedNothiId && !n.linkedDakIds.includes(dak.id)
              ? { ...n, linkedDakIds: [...n.linkedDakIds, dak.id] }
              : n,
          ),
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: "DAK_PUT_IN_NOTHI",
          entityType: "DAK",
          entityRef: dak.diaryNo,
          summary: `Attached Dak to Nothi ${targetNothi.nothiNo}.`,
        },
      ),
    );
    toast.success(
      isBn
        ? `ডাক নথিতে যুক্ত হয়েছে: ${targetNothi.nothiNo}`
        : `Dak attached to Nothi ${targetNothi.nothiNo}`,
    );
    setPutNothiOpen(false);
  };

  const handleCloseDak = () => {
    if (!canCloseDak) {
      toast.error(
        isBn
          ? "শুধুমাত্র দায়িত্বপ্রাপ্ত কর্মকর্তা বা অ্যাডমিন এই ডাক বন্ধ করতে পারবেন।"
          : "Only the assigned officer or Admin can close this Dak.",
      );
      setCloseOpen(false);
      return;
    }
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          daks: curr.daks.map((d) =>
            d.id === dak.id ? { ...d, status: "CLOSED" } : d,
          ),
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: "DAK_CLOSED",
          entityType: "DAK",
          entityRef: dak.diaryNo,
          summary: "Marked Dak as closed / no further action.",
        },
      ),
    );
    toast.success(isBn ? "ডাক নিষ্পত্তিকৃত হিসেবে চিহ্নিত হয়েছে।" : "Dak closed.");
    setCloseOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Action Bar */}
      <div className="rounded-2xl bg-card border border-border/80 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate("/e-office/dak/register-list")}
              className="size-7 rounded-lg bg-muted hover:bg-muted/80 grid place-items-center text-foreground cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="size-3.5" />
            </button>
            <span className="text-sm font-extrabold text-primary tabular-nums">{dak.diaryNo}</span>
            {dak.trackingNo && (
              <span className="px-2 py-0.5 rounded bg-success/12 text-success text-[10px] font-bold tabular-nums">
                {dak.trackingNo}
              </span>
            )}
            <PriorityBadge priority={dak.priority} language={language} />
            <SecurityBadge level={dak.securityLevel} language={language} />
            <StatusPill status={dak.status} language={language} />
          </div>
          <h2 className="text-base font-extrabold text-foreground leading-snug">
            {isMasked
              ? isBn
                ? "সিলকৃত / গোপনীয় ডাক"
                : "Sealed / Confidential Correspondence"
              : dak.subject}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPutNothiOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FolderPlus className="size-3.5" />
            <span>{isBn ? "নথিতে তুলুন" : "Put in Nothi"}</span>
          </button>
          {dak.status !== "CLOSED" && (
            <button
              type="button"
              onClick={() => setForwardOpen(true)}
              className="h-9 px-3.5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Send className="size-3.5" />
              <span>{isBn ? "প্রেরণ / মার্ক" : "Forward / Mark"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setAckOpen(true)}
            className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="size-3.5 text-primary" />
            <span>{isBn ? "প্রাপ্তিস্বীকার" : "Ack Slip"}</span>
          </button>
          {dak.status !== "CLOSED" && canCloseDak && (
            <button
              type="button"
              onClick={() => setCloseOpen(true)}
              className="h-9 px-3 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="size-3.5" />
              <span>{isBn ? "বন্ধ করুন" : "Close"}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 Internal Tabs */}
      <div className="inline-flex items-center rounded-xl bg-muted/75 p-1 border border-border/60">
        {(
          [
            { key: "DOCUMENT", en: "Document", bn: "পত্র ও তথ্য" },
            { key: "NOTHI", en: "Linked Nothi", bn: "সংযুক্ত নথি" },
            { key: "MOVEMENT", en: `Movement (${dak.movements.length})`, bn: `গতিবিধি (${dak.movements.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === tab.key
                ? "bg-card text-primary shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {isBn ? tab.bn : tab.en}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "DOCUMENT" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3 text-xs">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground pb-2 border-b border-border/60">
              {isBn ? "ডাকের বিবরণ" : "Dak Metadata"}
            </h3>
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-3">
              <div className="text-muted-foreground font-semibold">Category</div>
              <div className="font-bold text-foreground">{dak.category}</div>
              <div className="text-muted-foreground font-semibold">Receipt Mode</div>
              <div className="font-bold text-foreground">{dak.receiptMode.replace(/_/g, " ")}</div>
              <div className="text-muted-foreground font-semibold">Sender</div>
              <div className="font-bold text-foreground">{dak.senderName}</div>
              <div className="text-muted-foreground font-semibold">Organization</div>
              <div className="font-bold text-foreground">{dak.senderOrg}</div>
              <div className="text-muted-foreground font-semibold">{isBn ? "প্রাপ্তির তারিখ" : "Received Date"}</div>
              <div className="font-bold text-foreground tabular-nums">
                {isBn ? `${dak.receivedDate} (${toBanglaDate(dak.receivedDate)})` : dak.receivedDate}
              </div>
              <div className="text-muted-foreground font-semibold">SLA Deadline</div>
              <div className="font-extrabold text-destructive tabular-nums">{dak.dueDate}</div>
              {dak.originalRefNo && (
                <>
                  <div className="text-muted-foreground font-semibold">Original Ref</div>
                  <div className="font-bold text-foreground break-all">{dak.originalRefNo}</div>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-card border border-border/80 p-5 shadow-xs">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground pb-2 mb-4 border-b border-border/60">
              {isBn ? "স্ক্যানকৃত মূল পত্র ও সংযুক্তি" : "Scanned Document Preview"}
            </h3>
            {isMasked ? (
              <div className="py-12 px-6 rounded-xl bg-warning/10 border border-warning/30 flex flex-col items-center text-center gap-2">
                <div className="size-12 rounded-2xl bg-warning/20 text-amber-700 dark:text-warning flex items-center justify-center">
                  <Lock className="size-6" />
                </div>
                <div className="text-sm font-extrabold text-foreground">
                  {isBn
                    ? "সিলগালাকৃত / গোপনীয় ডাক"
                    : "Sealed / Confidential Envelope"}
                </div>
                <p className="text-xs text-muted-foreground max-w-md">
                  {isBn
                    ? "সিলগালাকৃত / গোপনীয় ডাক — শুধুমাত্র নির্ধারিত প্রাপক দেখতে পারবেন।"
                    : "Attachment preview is masked for Registry and Audit roles. Only the designated recipient officer can view this document."}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {dak.attachments.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center text-xs text-muted-foreground">
                    {isBn ? "কোনো সংযুক্তি নেই।" : "No scanned attachments on record."}
                  </div>
                ) : (
                  dak.attachments.map((att, idx) => (
                    <div
                      key={att.id}
                      className="rounded-xl border border-border/75 bg-muted/25 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="size-5 text-primary shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">{att.name}</div>
                          <div className="text-[10.5px] text-muted-foreground">
                            {idx === 0 ? (isBn ? "মূল পত্র" : "Primary Copy") : isBn ? "সংযুক্তি" : "Enclosure"} • {(att.sizeBytes / 1024).toFixed(0)} KB
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-card border border-border text-[10px] font-semibold text-muted-foreground">
                          {att.mimeType.split("/")[1]?.toUpperCase() || "FILE"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewFile(att)}
                          className="h-7 px-2.5 rounded-md bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold cursor-pointer transition-colors"
                        >
                          {isBn ? "প্রিভিউ" : "Preview"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "NOTHI" && (
        <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs">
          {linkedNothi ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-success inline-flex items-center gap-1">
                  <CheckCircle2 className="size-3" />
                  Linked Nothi
                </div>
                <div className="text-sm font-extrabold text-primary">{linkedNothi.nothiNo}</div>
                <div className="text-xs font-semibold text-foreground">{linkedNothi.subject}</div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(`/e-office/nothi/${linkedNothi.id}`)}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                {isBn ? "নথি খুলুন" : "Open Nothi Workspace"}
              </button>
            </div>
          ) : (
            <EmptyState
              title={isBn ? "কোনো নথিতে সংযুক্ত নেই" : "Not linked to any Nothi yet"}
              description={isBn ? "চলমান নথিতে যুক্ত করুন অথবা নতুন নথি তৈরি করুন।" : "Attach this Dak to an existing Nothi or create a new Nothi."}
              actionLabel={isBn ? "নথিতে তুলুন" : "Put in Nothi"}
              onAction={() => setPutNothiOpen(true)}
            />
          )}
        </div>
      )}

      {activeTab === "MOVEMENT" && (
        <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs">
          {dak.movements.length === 0 ? (
            <EmptyState
              title={isBn ? "কোনো গতিবিধি রেকর্ড নেই" : "No movement logs yet"}
              description={isBn ? "ডাক প্রেরণ করলে এখানে সময়ক্রম দেখা যাবে।" : "Forward this Dak to start tracking its movement history."}
            />
          ) : (
            <MovementTimeline
              entries={dak.movements.map((m) => ({
                id: m.id,
                fromName: m.fromName,
                fromDesignation: m.fromDesignation,
                toName: m.toName,
                toDesignation: m.toDesignation,
                action: m.action,
                remark: m.remark,
                createdAt: m.createdAt.slice(0, 16).replace("T", " "),
                seen: Boolean(m.seenAt),
                stayDuration: m.stayDurationMinutes ? `${m.stayDurationMinutes}m` : undefined,
              }))}
            />
          )}
        </div>
      )}

      {/* Forward Modal */}
      <DakForwardModal
        dak={forwardOpen ? dak : null}
        onClose={() => setForwardOpen(false)}
      />
      <AttachmentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />

      {/* Put in Nothi Sheet */}
      <DetailSheet
        open={putNothiOpen}
        onOpenChange={setPutNothiOpen}
        title={isBn ? "ডাক নথিতে উপস্থাপন করুন" : "Put Dak in Nothi"}
        subtitle={dak.diaryNo}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => onNavigate(`/e-office/nothi/create?dakId=${dak.id}`)} className="h-9 px-3.5 rounded-lg border border-primary/30 text-primary text-xs font-bold cursor-pointer">
              + Create New Nothi
            </button>
            <button type="button" onClick={handlePutInNothi} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
              Attach to Nothi
            </button>
          </>
        }
      >
        <FormSearchableSelect
          label={isBn ? "চলমান নথি নির্বাচন করুন" : "Select Running Nothi"}
          required
          value={selectedNothiId}
          onChange={setSelectedNothiId}
          options={db.nothis
            .filter((n) => n.status !== "CLOSED" && n.status !== "ARCHIVED")
            .map((n) => ({ value: n.id, label: n.nothiNo, sublabel: n.subject }))}
        />
      </DetailSheet>

      {/* Ack Slip Sheet */}
      <DetailSheet
        open={ackOpen}
        onOpenChange={setAckOpen}
        title={isBn ? "প্রাপ্তিস্বীকার স্লিপ" : "Acknowledgement Slip"}
        size="md"
        footer={
          <button type="button" onClick={() => window.print()} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Printer className="size-3.5" />
            Print Slip
          </button>
        }
      >
        <div className="rounded-xl border border-border p-5 space-y-4 bg-card">
          <div className="text-center space-y-1.5 border-b border-border/70 pb-4">
            <img src="/images/bangladesh-gov-logo.png" alt="BD Gov" className="size-12 mx-auto object-contain" />
            <div className="text-xs font-extrabold text-foreground">
              {isBn ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার" : "Government of the People's Republic of Bangladesh"}
            </div>
            <div className="text-[11px] font-semibold text-muted-foreground">
              {isBn ? "জনপ্রশাসন মন্ত্রণালয় • কেন্দ্রীয় রেজিস্ট্রি" : "Ministry of Public Administration • Central Registry"}
            </div>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between"><span className="text-muted-foreground">{isBn ? "ডায়েরি নং:" : "Diary No:"}</span><strong className="text-primary">{dak.diaryNo}</strong></div>
            {dak.trackingNo && <div className="flex justify-between"><span className="text-muted-foreground">{isBn ? "ট্র্যাকিং আইডি:" : "Tracking ID:"}</span><strong className="text-success">{dak.trackingNo}</strong></div>}
            <div className="flex justify-between"><span className="text-muted-foreground">{isBn ? "প্রাপ্তির তারিখ:" : "Received:"}</span><strong>{isBn ? `${dak.receivedDate} (${toBanglaDate(dak.receivedDate)})` : dak.receivedDate}</strong></div>
            <div className="flex justify-between"><span className="text-muted-foreground">{isBn ? "প্রেরক:" : "Sender:"}</span><strong>{isMasked ? (isBn ? "সীমিত প্রবেশাধিকার" : "Restricted Sender") : dak.senderName}</strong></div>
            <div className="pt-2 border-t border-border/60"><span className="text-muted-foreground block mb-1">{isBn ? "বিষয়:" : "Subject:"}</span><strong className="text-foreground">{isMasked ? (isBn ? "সিলকৃত / গোপনীয় ডাক" : "Sealed / Confidential Correspondence") : dak.subject}</strong></div>
          </div>
        </div>
      </DetailSheet>

      <ConfirmDialog
        open={closeOpen}
        onOpenChange={setCloseOpen}
        title={isBn ? "ডাক নিষ্পত্তি করবেন?" : "Close / No-Action Dak?"}
        description="This marks the Dak as closed in the central registry."
        confirmLabel="Close Dak"
        variant="destructive"
        onConfirm={handleCloseDak}
      />
    </div>
  );
}
