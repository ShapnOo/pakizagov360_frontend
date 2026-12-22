import { useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  Lock,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import {
  AttachmentPreviewModal,
  type PreviewableAttachment,
} from "@/components/shared/feedback/AttachmentPreviewModal";
import { PriorityBadge } from "@/components/shared/feedback/PriorityBadge";
import { SecurityBadge } from "@/components/shared/feedback/SecurityBadge";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { toBanglaDate } from "@/lib/formatters/banglaDate";
import { toBanglaDigits } from "@/lib/formatters/banglaDigits";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { addNoteAndActOnNothi } from "@/modules/e-office/services/eOfficeService";
import { daysSince } from "@/modules/e-office/utils/slaCalculator";
import {
  getActiveDelegatedPostIds,
  isDakMaskedForUser,
  isNothiMaskedForUser,
} from "@/modules/e-office/utils/delegation";
import type { DakItem, NothiItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface DakViewModalProps {
  dak: DakItem | null;
  onClose: () => void;
  onForward?: (dak: DakItem) => void;
  onOpenFull?: (dakId: string) => void;
}

export function DakViewModal({ dak, onClose, onForward, onOpenFull }: DakViewModalProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useEOfficeDb();
  const [previewFile, setPreviewFile] = useState<PreviewableAttachment | null>(null);
  const holder = findPostHolder(dak?.assignedPostId);
  const sectionNode = dak?.sectionId ? db.organogram.find((o) => o.id === dak.sectionId) : undefined;
  const linkedNothi = dak?.linkedNothiId ? db.nothis.find((n) => n.id === dak.linkedNothiId) : undefined;
  const ccHolders = (dak?.ccPostIds || []).map((pid) => findPostHolder(pid)).filter(Boolean);
  const linkedNothiHolder = linkedNothi ? findPostHolder(linkedNothi.currentHolderPostId) : undefined;
  const dakAuditLogs = dak
    ? db.auditLogs.filter((l) => l.entityRef === dak.diaryNo || l.entityRef === dak.id)
    : [];
  const agingDays = dak ? daysSince(dak.receivedDate) : 0;
  const isOverdue = Boolean(
    dak &&
      dak.status !== "CLOSED" &&
      dak.status !== "NO_ACTION" &&
      dak.dueDate < new Date().toISOString().slice(0, 10),
  );
  const myPostId = DEMO_ROLE_PROFILES[activeRole].postId;
  const isMasked = Boolean(dak && isDakMaskedForUser(dak, activeRole, myPostId));

  return (
    <>
    <ViewModal
      open={Boolean(dak)}
      onOpenChange={(o) => !o && onClose()}
      title={dak?.diaryNo || ""}
      subtitle={
        isMasked
          ? isBn
            ? "সিলকৃত / গোপনীয় ডাক"
            : "Sealed / Confidential Correspondence"
          : dak?.subject
      }
      badge={dak ? <StatusPill status={dak.status} language={language} /> : undefined}
      size="xl"
      footer={
        dak && (
          <>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="size-3.5 text-primary" />
              <span>{isBn ? "প্রিন্ট" : "Print"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer transition-colors"
            >
              {isBn ? "বন্ধ করুন" : "Close"}
            </button>
            {onForward &&
              dak.status !== "CLOSED" &&
              dak.status !== "NO_ACTION" &&
              dak.status !== "IN_NOTHI" && (
                <button
                  type="button"
                  onClick={() => onForward(dak)}
                  className="h-9 px-4 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Send className="size-3.5" />
                  <span>{isBn ? "প্রেরণ" : "Forward"}</span>
                </button>
              )}
            {onOpenFull && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFull(dak.id);
                }}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <span>{isBn ? "পূর্ণাঙ্গ কার্যক্রম" : "Open Full Actions"}</span>
                <ArrowRight className="size-3.5" />
              </button>
            )}
          </>
        )
      }
    >
      {dak && (
        <div className="a4-printable space-y-4 text-xs">
          {/* Classification & Aging Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={dak.priority} language={language} />
            <SecurityBadge level={dak.securityLevel} language={language} />
            {dak.isSealed && (
              <span className="px-2.5 py-0.5 rounded-full bg-warning/15 border border-warning/30 text-amber-700 dark:text-warning text-[10px] font-extrabold inline-flex items-center gap-1">
                <Lock className="size-3" />
                {isBn ? "সিলকৃত" : "Sealed"}
              </span>
            )}
            {dak.trackingNo && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[#006A4E] dark:text-emerald-400 text-[10px] font-extrabold tabular-nums">
                {dak.trackingNo}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full bg-card border border-border text-foreground/80 text-[10px] font-bold">
              {dak.category} • {dak.receiptMode.replace(/_/g, " ")}
            </span>
            {dak.dakType && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  dak.dakType === "RTI"
                    ? "bg-rose/15 text-rose border border-rose/30"
                    : "bg-primary/10 text-primary"
                }`}
              >
                {dak.dakType}
              </span>
            )}
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums inline-flex items-center gap-1 ${
                isOverdue
                  ? "bg-destructive/12 text-destructive"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <Clock className="size-3" />
              {isBn
                ? `${toBanglaDigits(agingDays)} দিন`
                : `${agingDays}d aging`}
              {isOverdue && (isBn ? " • মেয়াদোত্তীর্ণ" : " • Overdue")}
            </span>
            <span className="ml-auto text-[10px] font-semibold text-muted-foreground tabular-nums">
              ID: {dak.id}
            </span>
          </div>

          {/* Complete Record Metadata Card */}
          <div className="rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              {isBn ? "ডাকের সম্পূর্ণ বিবরণ" : "Complete Record Metadata"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border/70">
              {/* Left: Sender & Source Details */}
              <div className="p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Building2 className="size-4 text-primary shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "প্রেরকের নাম ও দপ্তর" : "Sender & Organization"}
                    </span>
                    <div className="font-extrabold text-foreground mt-0.5">
                      {isMasked
                        ? isBn
                          ? "সীমিত প্রবেশাধিকার"
                          : "Restricted Sender"
                        : dak.senderName}
                    </div>
                    {!isMasked && dak.senderDesignation && (
                      <div className="text-[10.5px] font-semibold text-foreground/80">
                        {dak.senderDesignation}
                      </div>
                    )}
                    <div className="text-[11px] text-muted-foreground">
                      {isMasked
                        ? isBn
                          ? "অনুমোদিত প্রাপক ব্যতীত প্রদর্শিত নয়"
                          : "Authorized recipient only"
                        : dak.senderOrg}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-border/60">
                  <div>
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "যোগাযোগ নম্বর" : "Sender Contact"}
                    </span>
                    <div className="font-bold text-foreground tabular-nums mt-0.5">
                      {isMasked ? "—" : dak.senderContact || "—"}
                    </div>
                  </div>
                  <div>
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "মূল স্মারক নং" : "Original Ref No"}
                    </span>
                    <div className="font-bold text-foreground tabular-nums mt-0.5 break-all">
                      {isMasked ? "—" : dak.originalRefNo || "—"}
                    </div>
                  </div>
                  <div>
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "মূল পত্রের তারিখ" : "Original Date"}
                    </span>
                    <div className="font-bold text-foreground tabular-nums mt-0.5">
                      {isMasked ? "—" : dak.originalDate || "—"}
                    </div>
                  </div>
                  <div>
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "প্রাপ্তির তারিখ" : "Received Date"}
                    </span>
                    <div className="font-extrabold text-foreground tabular-nums mt-0.5">
                      {isBn ? `${dak.receivedDate} (${toBanglaDate(dak.receivedDate)})` : dak.receivedDate}
                    </div>
                  </div>
                  {!isMasked && (dak.citizenNid || typeof dak.enclosureCount === "number") && (
                    <>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                          {isBn ? "জাতীয় পরিচয়পত্র (NID)" : "Citizen NID"}
                        </span>
                        <div className="font-bold text-foreground tabular-nums mt-0.5">
                          {dak.citizenNid
                            ? dak.citizenNid.length > 6
                              ? `${dak.citizenNid.slice(0, 3)}${"•".repeat(Math.max(dak.citizenNid.length - 6, 3))}${dak.citizenNid.slice(-3)}`
                              : dak.citizenNid
                            : "—"}
                        </div>
                      </div>
                      <div>
                        <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                          {isBn ? "সংযুক্তির সংখ্যা" : "Enclosure Count"}
                        </span>
                        <div className="font-bold text-foreground tabular-nums mt-0.5">
                          {typeof dak.enclosureCount === "number" ? dak.enclosureCount : dak.attachments.length}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Right: Assignment, Routing & SLA */}
              <div className="p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <UserCheck className="size-4 text-[#006A4E] dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা" : "Assigned Officer"}
                    </span>
                    <div className="font-extrabold text-foreground mt-0.5">
                      {holder ? (isBn ? holder.nameBn : holder.nameEn) : isBn ? "অবন্টিত" : "Unassigned"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {holder
                        ? `${isBn ? holder.designationBn : holder.designationEn} • ${holder.email}`
                        : isBn
                          ? "কেন্দ্রীয় রেজিস্ট্রি তালিকা"
                          : "Central Registry Queue"}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-border/60">
                  <div>
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "নির্ধারিত শাখা" : "Target Section"}
                    </span>
                    <div className="font-bold text-foreground mt-0.5">
                      {sectionNode ? (isBn ? sectionNode.nameBn : sectionNode.nameEn) : "—"}
                    </div>
                  </div>
                  <div>
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "নিষ্পত্তির শেষ তারিখ (SLA)" : "SLA Deadline"}
                    </span>
                    <div className={`font-extrabold tabular-nums mt-0.5 ${isOverdue ? "text-destructive" : "text-foreground"}`}>
                      {dak.dueDate}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "সংযুক্ত নথি (Linked Nothi)" : "Linked Nothi"}
                    </span>
                    {linkedNothi ? (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          onClose();
                          window.history.pushState({}, "", `/e-office/nothi/${linkedNothi.id}`);
                          window.dispatchEvent(new PopStateEvent("popstate"));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onClose();
                            window.history.pushState({}, "", `/e-office/nothi/${linkedNothi.id}`);
                            window.dispatchEvent(new PopStateEvent("popstate"));
                          }
                        }}
                        className="mt-1 rounded-md border border-primary/20 bg-primary/[0.03] hover:bg-primary/[0.08] p-2.5 space-y-1.5 cursor-pointer transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-extrabold text-primary tabular-nums underline decoration-primary/40">
                            {linkedNothi.nothiNo}
                          </span>
                          <StatusPill status={linkedNothi.status} language={language} />
                        </div>
                        <div className="text-[11px] font-medium text-foreground/90 leading-snug">
                          {isMasked
                            ? isBn
                              ? "সিলকৃত / সীমিত তথ্য"
                              : "Restricted subject"
                            : linkedNothi.subject}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-muted-foreground">
                          <span>
                            {isBn ? "বর্তমান ধারক:" : "Holder:"}{" "}
                            <strong className="text-foreground">
                              {linkedNothiHolder
                                ? isBn
                                  ? linkedNothiHolder.nameBn
                                  : linkedNothiHolder.nameEn
                                : "—"}
                            </strong>
                          </span>
                          <span>•</span>
                          <span className="tabular-nums">
                            {linkedNothi.notes.length} {isBn ? "নোট" : "Notes"}
                          </span>
                          <span>•</span>
                          <span className="tabular-nums">
                            {linkedNothi.potroIds.length} {isBn ? "পত্র" : "Potro"}
                          </span>
                          <span>•</span>
                          <span className="tabular-nums">
                            {linkedNothi.guardFileIds.length} {isBn ? "গার্ড ফাইল" : "Guard"}
                          </span>
                          {linkedNothi.retentionClass && (
                            <>
                              <span>•</span>
                              <span className="font-bold text-foreground/80">
                                {isBn ? "শ্রেণি" : "Class"} {linkedNothi.retentionClass}
                              </span>
                            </>
                          )}
                          {linkedNothi.lastMovedAt && (
                            <>
                              <span>•</span>
                              <span className="tabular-nums">
                                {isBn ? "সর্বশেষ মুভমেন্ট:" : "Last moved:"}{" "}
                                {linkedNothi.lastMovedAt.slice(0, 10)}
                              </span>
                            </>
                          )}
                        </div>
                        {linkedNothi.flags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {linkedNothi.flags.map((fl, i) => (
                              <span
                                key={`${fl.targetId}-${i}`}
                                className="px-1.5 py-0.5 rounded bg-warning/15 border border-warning/30 text-amber-700 dark:text-warning text-[9.5px] font-bold inline-flex items-center gap-1"
                              >
                                <Flag className="size-2.5" />
                                {fl.label} ({fl.targetType})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-muted-foreground mt-0.5">
                        {isBn ? "এখনো কোনো নথিতে যুক্ত হয়নি" : "Not linked to any Nothi yet"}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Copy To (CC) & Remarks footer strips */}
            <div className="border-t border-border/70 px-4 py-3 bg-muted/15 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block mb-1">
                  {isBn ? "অনুলিপি (CC)" : `Copy To (CC: ${ccHolders.length})`}
                </span>
                {ccHolders.length === 0 ? (
                  <span className="text-muted-foreground">{isBn ? "কেউ নেই" : "None"}</span>
                ) : isMasked ? (
                  <span className="text-muted-foreground italic">
                    {isBn ? "সিলকৃত — প্রদর্শিত নয়" : "Restricted (sealed)"}
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {ccHolders.map((cc) => cc && (
                      <span key={cc.postId} className="px-2 py-0.5 rounded-full bg-card border border-border text-[10.5px] font-semibold text-foreground">
                        {isBn ? cc.nameBn : cc.nameEn} ({isBn ? cc.designationBn : cc.designationEn})
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block mb-1">
                  {isBn ? "মন্তব্য / নির্দেশনা" : "Remarks / Instructions"}
                </span>
                <p className="text-foreground leading-snug">
                  {isMasked
                    ? isBn
                      ? "সিলকৃত — অনুমোদিত প্রাপক ব্যতীত প্রদর্শিত নয়।"
                      : "Masked — visible to authorized recipient only."
                    : dak.remarks || (isBn ? "কোনো মন্তব্য লিপিবদ্ধ নেই।" : "No remarks recorded.")}
                </p>
              </div>
            </div>
          </div>

          {/* Attachments Panel (with uploader & timestamp) */}
          {isMasked ? (
            <div className="rounded-lg border border-warning/35 bg-warning/10 p-4 flex items-center gap-3">
              <div className="size-9 rounded-lg bg-warning/20 text-amber-700 dark:text-warning flex items-center justify-center shrink-0">
                <Lock className="size-4.5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-foreground">
                  {isBn ? "সিলগালাকৃত / গোপনীয় ডাক" : "Sealed / Confidential Envelope"}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {isBn
                    ? "শুধুমাত্র নির্ধারিত প্রাপক কর্মকর্তা সংযুক্তি দেখতে পারবেন।"
                    : "Attachment preview is masked. Only the designated recipient or admin can view this file."}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
              <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {isBn
                  ? `সংযুক্তিসমূহ (${toBanglaDigits(dak.attachments.length)})`
                  : `Attachments & Enclosures (${dak.attachments.length})`}
              </div>
              <div className="p-3 space-y-2">
                {dak.attachments.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border p-3.5 text-center text-muted-foreground">
                    {isBn ? "কোনো সংযুক্তি নেই।" : "No scanned attachments on record."}
                  </div>
                ) : (
                  dak.attachments.map((att, idx) => {
                    const uploader = findPostHolder(att.uploadedByPostId);
                    return (
                      <div
                        key={att.id}
                        className="rounded-md border border-border/75 bg-muted/15 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="size-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <FileText className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-foreground truncate">{att.name}</div>
                            <div className="text-[10.5px] text-muted-foreground">
                              {idx === 0 ? (isBn ? "মূল পত্র" : "Primary Copy") : isBn ? "সংযুক্তি" : "Enclosure"} • {(att.sizeBytes / 1024).toFixed(0)} KB
                              {uploader ? ` • ${isBn ? uploader.nameBn : uploader.nameEn}` : ""}
                              {" • "}
                              <span className="tabular-nums">{att.uploadedAt.slice(0, 16).replace("T", " ")}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-2 py-0.5 rounded bg-card border border-border text-[10px] font-bold text-muted-foreground">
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
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Full Movement History Timeline */}
          <div className="rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              {isBn
                ? `ডাক গতিবিধি ইতিহাস (${toBanglaDigits(dak.movements.length)})`
                : `Movement History (${dak.movements.length})`}
            </div>
            <div className="p-4">
              {dak.movements.length === 0 ? (
                <div className="text-center text-muted-foreground py-2">
                  {isBn
                    ? "এখনো কোনো প্রেরণ বা গতিবিধি রেকর্ড নেই।"
                    : "No movement history logged yet (awaiting initial assignment)."}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {dak.movements.map((mv) => (
                    <div
                      key={mv.id}
                      className="rounded-md border border-border/70 bg-muted/15 px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 font-bold text-foreground">
                          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[9.5px] font-extrabold uppercase">
                            {mv.action}
                          </span>
                          <span>{mv.fromName}</span>
                          <span className="text-muted-foreground">→</span>
                          <span>{mv.toName}</span>
                        </div>
                        <div className="text-[10.5px] text-muted-foreground">
                          {mv.fromDesignation} → {mv.toDesignation}
                          {mv.stayDurationMinutes ? ` • Stay: ${mv.stayDurationMinutes}m` : ""}
                        </div>
                        {mv.remark && !isMasked && (
                          <p className="text-[11px] text-foreground/90 pt-0.5">{mv.remark}</p>
                        )}
                        {mv.remark && isMasked && (
                          <p className="text-[10.5px] italic text-muted-foreground pt-0.5">
                            {isBn ? "মন্তব্য গোপন রাখা হয়েছে" : "Remark masked (sealed record)"}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <div className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                          {mv.createdAt.slice(0, 16).replace("T", " ")}
                        </div>
                        <div className={`text-[9.5px] font-bold ${mv.seenAt ? "text-success" : "text-amber-600"}`}>
                          {mv.seenAt ? (isBn ? "পঠিত" : "Seen") : (isBn ? "অপঠিত" : "Unseen")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Related Audit Trail */}
          {dakAuditLogs.length > 0 && (
            <div className="rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
              <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {isBn
                  ? `অডিট ট্রেইল (${toBanglaDigits(dakAuditLogs.length)})`
                  : `Audit Trail (${dakAuditLogs.length})`}
              </div>
              <div className="p-4 space-y-2">
                {dakAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-md border border-border/70 bg-muted/15 px-3.5 py-2 flex flex-wrap items-start justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-foreground">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-[#006A4E] dark:text-emerald-400 text-[9.5px] font-extrabold uppercase">
                          {log.action.replace(/_/g, " ")}
                        </span>
                        <span>{log.actorName}</span>
                        <span className="text-muted-foreground font-normal text-[10.5px]">
                          ({log.actorDesignation})
                        </span>
                      </div>
                      <p className="text-[11px] text-foreground/85">
                        {isMasked
                          ? isBn
                            ? "সিলকৃত — অডিট সারাংশ গোপন রাখা হয়েছে।"
                            : "Summary masked (sealed record)."
                          : log.summary}
                      </p>
                      {!isMasked && (log.oldValue || log.newValue) && (
                        <div className="text-[10px] text-muted-foreground tabular-nums">
                          {log.oldValue && <span>{log.oldValue}</span>}
                          {log.oldValue && log.newValue && <span> → </span>}
                          {log.newValue && <strong className="text-foreground">{log.newValue}</strong>}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <div className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                        {log.timestamp.slice(0, 16).replace("T", " ")}
                      </div>
                      <div className="text-[9.5px] text-muted-foreground tabular-nums">
                        IP: {log.ipAddress}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <PrintMetaFooter classification={dak.securityLevel} />
        </div>
      )}
    </ViewModal>
    <AttachmentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </>
  );
}

interface NothiViewModalProps {
  nothi: NothiItem | null;
  onClose: () => void;
  onOpenFull?: (nothiId: string) => void;
}

export function NothiViewModal({ nothi, onClose, onOpenFull }: NothiViewModalProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const holder = findPostHolder(nothi?.currentHolderPostId);
  const creator = nothi ? findPostHolder(nothi.createdByPostId) : undefined;
  const previousSender = nothi?.previousSenderPostId ? findPostHolder(nothi.previousSenderPostId) : undefined;
  const sectionNode = nothi?.sectionId ? db.organogram.find((o) => o.id === nothi.sectionId) : undefined;
  const parentNothi = nothi?.parentNothiId ? db.nothis.find((n) => n.id === nothi.parentNothiId) : undefined;
  const linkedNothis = (nothi?.linkedNothiIds || [])
    .map((id) => db.nothis.find((n) => n.id === id))
    .filter(Boolean);
  const linkedDaks = (nothi?.linkedDakIds || [])
    .map((id) => db.daks.find((d) => d.id === id))
    .filter(Boolean);
  const linkedPotros = (nothi?.potroIds || [])
    .map((id) => db.potros.find((p) => p.id === id))
    .filter(Boolean);
  const linkedGuards = (nothi?.guardFileIds || [])
    .map((id) => db.guardFiles.find((g) => g.id === id))
    .filter(Boolean);
  const nothiAuditLogs = nothi
    ? db.auditLogs.filter((l) => l.entityRef === nothi.nothiNo || l.entityRef === nothi.id)
    : [];
  const agingDays = nothi ? daysSince(nothi.createdAt.slice(0, 10)) : 0;

  const [quickRemark, setQuickRemark] = useState("");
  const [acting, setActing] = useState(false);
  const [pendingDecision, setPendingDecision] = useState<"APPROVE" | "RETURN" | "REJECT" | null>(null);

  const actor =
    db.postHolders.find((p) => p.postId === profile.postId) || db.postHolders[0];
  const delegatedFromIds = getActiveDelegatedPostIds(
    db.delegations,
    profile.userId,
    "APPROVE",
  );

  const canQuickDecide = Boolean(
    nothi &&
      nothi.status === "AWAITING_APPROVAL" &&
      (activeRole === "SUPER_ADMIN" ||
        activeRole === "ADMIN" ||
        nothi.currentHolderPostId === profile.postId ||
        delegatedFromIds.includes(nothi.currentHolderPostId)),
  );
  const lastNote = nothi?.notes[nothi.notes.length - 1];
  const isNothiMasked = Boolean(
    nothi && isNothiMaskedForUser(nothi, db.daks, activeRole, profile.postId),
  );
  const selfBlocked = Boolean(lastNote && lastNote.authorPostId === actor.postId);

  const handleQuickDecision = async (action: "APPROVE" | "RETURN" | "REJECT") => {
    if (!nothi) return;
    const text = quickRemark.trim();
    if (action === "APPROVE" && text.length < 5) {
      toast.error(
        isBn
          ? "অনুমোদনের পূর্বে ন্যূনতম ৫ অক্ষরের মন্তব্য/সিদ্ধান্ত লিখুন।"
          : "Please enter a brief approval remark (at least 5 characters) before approving.",
      );
      return;
    }
    if ((action === "RETURN" || action === "REJECT") && text.length < 5) {
      toast.error(
        isBn
          ? "ফেরত বা নামঞ্জুরের কারণ কমপক্ষে ৫ অক্ষর লেখা আবশ্যক।"
          : `Please enter at least 5 characters as the reason to ${action.toLowerCase()}.`,
      );
      return;
    }
    setActing(true);
    try {
      const res = await addNoteAndActOnNothi({
        nothiId: nothi.id,
        contentHtml: text,
        flagRefs: [],
        action,
        actor,
        decisionReason: text,
      });
      if (!res.ok) {
        toast.error(res.error || "Action blocked.");
        return;
      }
      toast.success(
        action === "APPROVE"
          ? isBn
            ? `অনুমোদিত — ফেরত পাঠানো হয়েছে: ${res.nextHolderName || "পূর্ববর্তী ডেস্ক"}`
            : `Approved — returned to ${res.nextHolderName || "previous desk"}.`
          : action === "RETURN"
            ? isBn ? "নথি সংশোধনের জন্য ফেরত পাঠানো হয়েছে।" : "Nothi returned."
            : isBn ? "নথি নামঞ্জুর করা হয়েছে।" : "Nothi rejected.",
      );
      setQuickRemark("");
      onClose();
    } finally {
      setActing(false);
    }
  };

  return (
    <>
    <ViewModal
      open={Boolean(nothi)}
      onOpenChange={(o) => {
        if (!o) {
          setQuickRemark("");
          onClose();
        }
      }}
      title={nothi?.nothiNo || ""}
      subtitle={
        isNothiMasked
          ? isBn
            ? "গোপনীয় নথি — সীমিত প্রবেশাধিকার"
            : "Confidential / Restricted Nothi — Access Masked"
          : nothi?.subject
      }
      badge={nothi ? <StatusPill status={nothi.status} language={language} /> : undefined}
      size="xl"
      footer={
        nothi && (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Printer className="size-3.5 text-primary" />
                <span>{isBn ? "প্রিন্ট" : "Print"}</span>
              </button>
              {onOpenFull && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFull(nothi.id);
                  }}
                  className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>{isBn ? "পূর্ণ ওয়ার্কস্পেস" : "Full Workspace"}</span>
                  <ArrowRight className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canQuickDecide && (
                <>
                  <button
                    type="button"
                    disabled={acting || selfBlocked}
                    title={selfBlocked ? "Self-return blocked" : undefined}
                    onClick={() => {
                      if (!quickRemark.trim()) {
                        toast.error(isBn ? "ফেরত পাঠানোর কারণ লিখুন।" : "Please enter a reason to return.");
                        return;
                      }
                      setPendingDecision("RETURN");
                    }}
                    className="h-9 px-3.5 rounded-lg border border-amber-500/35 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>{isBn ? "ফেরত" : "Return"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={acting || selfBlocked}
                    onClick={() => {
                      if (!quickRemark.trim()) {
                        toast.error(isBn ? "নামঞ্জুরের কারণ লিখুন।" : "Please enter a reason to reject.");
                        return;
                      }
                      setPendingDecision("REJECT");
                    }}
                    className="h-9 px-3.5 rounded-lg border border-destructive/35 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <XCircle className="size-3.5" />
                    <span>{isBn ? "নামঞ্জুর" : "Reject"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={acting || selfBlocked}
                    title={selfBlocked ? "Self-approval blocked" : undefined}
                    onClick={() => setPendingDecision("APPROVE")}
                    className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>{isBn ? "অনুমোদন করুন" : "Approve"}</span>
                  </button>
                </>
              )}
              {!canQuickDecide && (
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer transition-colors"
                >
                  {isBn ? "বন্ধ করুন" : "Close"}
                </button>
              )}
            </div>
          </div>
        )
      }
    >
      {nothi && (
        <div className="space-y-4 text-xs">
          {/* Decision Sought / Call-Up Banner */}
          {(nothi.status === "AWAITING_APPROVAL" || nothi.callUpDate) && (
            <div className="rounded-lg border border-primary/25 bg-primary/8 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="font-bold text-primary">
                {nothi.status === "AWAITING_APPROVAL"
                  ? isBn
                    ? `সিদ্ধান্তের অপেক্ষায় • বর্তমান ডেস্ক: ${findPostHolder(nothi.currentHolderPostId)?.nameBn || "—"}`
                    : `Decision Sought • Current Approver Desk: ${findPostHolder(nothi.currentHolderPostId)?.nameEn || "—"}`
                  : isBn
                    ? `স্থগিত নথি — কল-আপ তারিখ: ${nothi.callUpDate}`
                    : `Parked File — Scheduled Call-Up: ${nothi.callUpDate}`}
              </div>
              {nothi.callUpDate && (
                <span className="px-2 py-0.5 rounded-full bg-card border border-border text-[10px] font-bold tabular-nums text-foreground">
                  {isBn ? `কল-আপ: ${nothi.callUpDate}` : `Call-Up: ${nothi.callUpDate}`}
                </span>
              )}
            </div>
          )}
          {/* Classification & Aging Strip */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-primary/12 text-primary text-[10px] font-extrabold">
              {nothi.nothiType}
            </span>
            <PriorityBadge priority={nothi.priority} language={language} />
            <SecurityBadge level={nothi.securityLevel} language={language} />
            <span className="px-2.5 py-0.5 rounded-full bg-card border border-border text-foreground/80 text-[10px] font-bold tabular-nums">
              {isBn ? `বিষয় কোড: ${nothi.subjectCode}` : `Subject Code: ${nothi.subjectCode}`}
            </span>
            {nothi.retentionClass && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[#006A4E] dark:text-emerald-400 text-[10px] font-extrabold">
                {isBn ? `সংরক্ষণ শ্রেণি ${nothi.retentionClass}` : `Retention Class ${nothi.retentionClass}`}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-extrabold tabular-nums inline-flex items-center gap-1">
              <Clock className="size-3" />
              {isBn ? `${toBanglaDigits(agingDays)} দিন` : `${agingDays}d open`}
            </span>
            <span className="ml-auto text-[10px] font-semibold text-muted-foreground tabular-nums">
              ID: {nothi.id}
            </span>
          </div>

          {/* Complete Nothi Metadata Card */}
          <div className="rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              {isBn ? "নথির সম্পূর্ণ বিবরণ" : "Complete Nothi Metadata"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border/70">
              <div className="p-4 grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "বর্তমান ধারক (Current Holder)" : "Current Desk / Holder"}
                  </span>
                  <div className="font-extrabold text-foreground mt-0.5">
                    {holder ? (isBn ? holder.nameBn : holder.nameEn) : "—"}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {holder
                      ? `${isBn ? holder.designationBn : holder.designationEn} • ${holder.email}`
                      : ""}
                  </div>
                </div>
                <div>
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "শাখা (Section)" : "Section"}
                  </span>
                  <div className="font-bold text-foreground mt-0.5">
                    {sectionNode ? (isBn ? sectionNode.nameBn : sectionNode.nameEn) : nothi.sectionId}
                  </div>
                </div>
                <div>
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "নথি প্রস্তুতকারী" : "Created By"}
                  </span>
                  <div className="font-bold text-foreground mt-0.5">
                    {creator ? (isBn ? creator.nameBn : creator.nameEn) : nothi.createdByPostId}
                  </div>
                </div>
                {previousSender && (
                  <div className="col-span-2">
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "পূর্ববর্তী প্রেরক" : "Previous Sender"}
                    </span>
                    <div className="font-bold text-foreground mt-0.5">
                      {isBn ? previousSender.nameBn : previousSender.nameEn} •{" "}
                      <span className="font-normal text-muted-foreground">
                        {isBn ? previousSender.designationBn : previousSender.designationEn}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "সৃষ্টির তারিখ" : "Created At"}
                  </span>
                  <div className="font-bold text-foreground tabular-nums mt-0.5">
                    {nothi.createdAt.slice(0, 16).replace("T", " ")}
                  </div>
                </div>
                <div>
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "সর্বশেষ মুভমেন্ট" : "Last Moved At"}
                  </span>
                  <div className="font-bold text-foreground tabular-nums mt-0.5">
                    {nothi.lastMovedAt.slice(0, 16).replace("T", " ")}
                  </div>
                </div>
                <div>
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "কল-আপ তারিখ" : "Call-Up Date"}
                  </span>
                  <div className="font-bold text-foreground tabular-nums mt-0.5">
                    {nothi.callUpDate || "—"}
                  </div>
                </div>
                <div>
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "সারসংক্ষেপ সংখ্যা" : "Contents Count"}
                  </span>
                  <div className="font-extrabold text-primary tabular-nums mt-0.5">
                    {nothi.notes.length} {isBn ? "নোট" : "Notes"} • {nothi.linkedDakIds.length} Dak • {nothi.potroIds.length} Potro • {nothi.guardFileIds.length} Guard
                  </div>
                </div>
                {parentNothi && (
                  <div className="col-span-2">
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "মূল নথি (Parent Nothi)" : "Parent Nothi"}
                    </span>
                    <div className="font-bold text-primary tabular-nums mt-0.5">
                      {parentNothi.nothiNo}{" "}
                      <span className="font-medium text-foreground/80">— {parentNothi.subject}</span>
                    </div>
                  </div>
                )}
                {linkedNothis.length > 0 && (
                  <div className="col-span-2">
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                      {isBn ? "সংযুক্ত নথিসমূহ" : `Linked Nothis (${linkedNothis.length})`}
                    </span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {linkedNothis.map((ln) => ln && (
                        <span key={ln.id} className="px-2 py-0.5 rounded bg-muted border border-border text-[10px] font-bold tabular-nums">
                          {ln.nothiNo}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {nothi.flags.length > 0 && (
              <div className="border-t border-border/70 px-4 py-2.5 bg-muted/15 flex flex-wrap items-center gap-1.5">
                <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground mr-1">
                  {isBn ? "পতাকা:" : "Flags:"}
                </span>
                {nothi.flags.map((fl, i) => (
                  <span
                    key={`${fl.targetId}-${i}`}
                    className="px-2 py-0.5 rounded-full bg-warning/15 border border-warning/30 text-amber-700 dark:text-warning text-[10px] font-bold inline-flex items-center gap-1"
                  >
                    <Flag className="size-2.5" />
                    {fl.label} • {fl.targetType} ({fl.targetId})
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Linked Daks, Potros & Guard Files */}
          {(linkedDaks.length > 0 || linkedPotros.length > 0 || linkedGuards.length > 0) && (
            <div className="rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
              <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {isBn
                  ? "সংযুক্ত ডাক, পত্র ও গার্ড ফাইল"
                  : `Correspondence & References (${linkedDaks.length + linkedPotros.length + linkedGuards.length})`}
              </div>
              <div className="p-4 space-y-2">
                {linkedDaks.map((d) => {
                  if (!d) return null;
                  const masked = isDakMaskedForUser(d, activeRole, profile.postId);
                  return (
                    <div
                      key={d.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        onClose();
                        window.history.pushState({}, "", `/e-office/dak/${d.id}`);
                        window.dispatchEvent(new PopStateEvent("popstate"));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onClose();
                          window.history.pushState({}, "", `/e-office/dak/${d.id}`);
                          window.dispatchEvent(new PopStateEvent("popstate"));
                        }
                      }}
                      className="rounded-md border border-border/70 bg-muted/15 hover:bg-primary/[0.06] px-3 py-2 flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-primary tabular-nums underline decoration-primary/40">
                          {d.diaryNo} <span className="text-[10px] font-semibold text-muted-foreground">• DAK</span>
                        </div>
                        <div className="text-[11px] text-foreground truncate">
                          {masked
                            ? isBn
                              ? "সিলকৃত / গোপনীয় ডাক"
                              : "Sealed / Confidential Correspondence"
                            : d.subject}
                        </div>
                      </div>
                      <StatusPill status={d.status} language={language} />
                    </div>
                  );
                })}
                {linkedPotros.map((p) => p && (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onClose();
                      window.history.pushState({}, "", `/e-office/potro/${p.id}`);
                      window.dispatchEvent(new PopStateEvent("popstate"));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onClose();
                        window.history.pushState({}, "", `/e-office/potro/${p.id}`);
                        window.dispatchEvent(new PopStateEvent("popstate"));
                      }
                    }}
                    className="rounded-md border border-border/70 bg-muted/15 hover:bg-emerald-500/[0.06] px-3 py-2 flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#006A4E] dark:text-emerald-400 tabular-nums underline decoration-emerald-500/40">
                        {p.smarokNo || p.id} <span className="text-[10px] font-semibold text-muted-foreground">• {p.potroType}</span>
                      </div>
                      <div className="text-[11px] text-foreground truncate">
                        {isNothiMasked
                          ? isBn
                            ? "গোপনীয় পত্র (সীমিত প্রবেশাধিকার)"
                            : "Confidential Potro (restricted)"
                          : p.subject}
                      </div>
                    </div>
                    <StatusPill status={p.status} language={language} />
                  </div>
                ))}
                {linkedGuards.map((g) => g && (
                  <div key={g.id} className="rounded-md border border-border/70 bg-muted/15 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-foreground">
                        {g.title} <span className="text-[10px] font-semibold text-muted-foreground">• {g.category}</span>
                      </div>
                      <div className="text-[10.5px] text-muted-foreground">
                        {g.issuingAuthority} • {g.issueDate}
                        {g.referenceNo ? ` • ${g.referenceNo}` : ""}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-card border border-border text-[9.5px] font-bold text-muted-foreground">
                      GUARD
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Note Sheet Preview */}
          <div className="a4-printable rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              {isBn ? "নোটাংশের সারসংক্ষেপ" : `Note Sheet Preview (${nothi.notes.length})`}
            </div>
            <div className="p-4 space-y-2.5">
              {nothi.notes.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-5 text-center text-muted-foreground">
                  {isBn ? "এখনো কোনো নোট অনুচ্ছেদ লেখা হয়নি।" : "No note paragraphs recorded yet."}
                </div>
              ) : (
                nothi.notes.map((note) => (
                  <div key={note.id} className="rounded-md border border-border/75 bg-muted/20 p-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-extrabold">
                          {isBn
                            ? `অনুচ্ছেদ ${toBanglaDigits(note.paragraphNo)}`
                            : `Paragraph #${note.paragraphNo}`}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-card border border-border text-[9.5px] font-bold text-muted-foreground">
                          {note.status}
                        </span>
                        {note.flagRefs.map((fr) => (
                          <span key={fr} className="px-1.5 py-0.5 rounded bg-warning/15 text-amber-700 dark:text-warning text-[9.5px] font-bold">
                            {fr}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-success">
                        <ShieldCheck className="size-3" />
                        {note.decision || "SYSTEM SIGN-OFF"}
                      </span>
                    </div>
                    <p className="text-xs text-foreground leading-relaxed">
                      {isNothiMasked ? (
                        <span className="italic text-muted-foreground">
                          {isBn
                            ? "গোপনীয় নোটের বিবরণ সংরক্ষিত — শুধুমাত্র দায়িত্বপ্রাপ্ত কর্মকর্তা বা অ্যাডমিন দেখতে পারবেন।"
                            : "Note content masked — restricted to the current desk holder or Admin."}
                        </span>
                      ) : (
                        note.contentHtml
                      )}
                    </p>
                    {!isNothiMasked && note.decisionReason && (
                      <div className="text-[11px] rounded bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 text-foreground">
                        <strong>{isBn ? "সিদ্ধান্তের কারণ:" : "Reason:"}</strong> {note.decisionReason}
                      </div>
                    )}
                    <div className="text-[10px] text-muted-foreground pt-1 border-t border-border/50">
                      <strong className="text-foreground">{note.authorName}</strong> • {note.authorDesignation} •{" "}
                      <span className="tabular-nums">{note.createdAt.slice(0, 16).replace("T", " ")}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Movement History Timeline */}
          <div className="rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              {isBn
                ? `নথি গতিবিধি ইতিহাস (${toBanglaDigits(nothi.movements.length)})`
                : `Movement History (${nothi.movements.length})`}
            </div>
            <div className="p-4">
              {nothi.movements.length === 0 ? (
                <div className="text-center text-muted-foreground py-2">
                  {isBn ? "এখনো কোনো গতিবিধি রেকর্ড নেই।" : "No movement history logged yet."}
                </div>
              ) : (
                <div className="space-y-2">
                  {nothi.movements.map((mv) => (
                    <div
                      key={mv.id}
                      className="rounded-md border border-border/70 bg-muted/15 px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 font-bold text-foreground">
                          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[9.5px] font-extrabold uppercase">
                            {mv.action}
                          </span>
                          <span>{mv.fromName}</span>
                          <span className="text-muted-foreground">→</span>
                          <span>{mv.toName}</span>
                        </div>
                        <div className="text-[10.5px] text-muted-foreground">
                          {mv.fromDesignation} → {mv.toDesignation}
                          {mv.stayDurationMinutes ? ` • Stay: ${mv.stayDurationMinutes}m` : ""}
                        </div>
                        {mv.remark && !isNothiMasked && (
                          <p className="text-[11px] text-foreground/90 pt-0.5">{mv.remark}</p>
                        )}
                        {mv.remark && isNothiMasked && (
                          <p className="text-[10.5px] italic text-muted-foreground pt-0.5">
                            {isBn ? "মন্তব্য গোপন রাখা হয়েছে" : "Remark masked (confidential record)"}
                          </p>
                        )}
                        {mv.remark && <p className="text-[11px] text-foreground/90 pt-0.5">{mv.remark}</p>}
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <div className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                          {mv.createdAt.slice(0, 16).replace("T", " ")}
                        </div>
                        <div className={`text-[9.5px] font-bold ${mv.seenAt ? "text-success" : "text-amber-600"}`}>
                          {mv.seenAt ? (isBn ? "পঠিত" : "Seen") : (isBn ? "অপঠিত" : "Unseen")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Related Audit Trail */}
          {nothiAuditLogs.length > 0 && (
            <div className="rounded-lg bg-card border border-border/80 overflow-hidden shadow-2xs">
              <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                {isBn
                  ? `অডিট ট্রেইল (${toBanglaDigits(nothiAuditLogs.length)})`
                  : `Audit Trail (${nothiAuditLogs.length})`}
              </div>
              <div className="p-4 space-y-2">
                {nothiAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-md border border-border/70 bg-muted/15 px-3.5 py-2 flex flex-wrap items-start justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-foreground">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/12 text-[#006A4E] dark:text-emerald-400 text-[9.5px] font-extrabold uppercase">
                          {log.action.replace(/_/g, " ")}
                        </span>
                        <span>{log.actorName}</span>
                        <span className="text-muted-foreground font-normal text-[10.5px]">
                          ({log.actorDesignation})
                        </span>
                      </div>
                      <p className={`text-[11px] ${isNothiMasked ? "italic text-muted-foreground" : "text-foreground/85"}`}>
                        {isNothiMasked
                          ? isBn
                            ? "অডিট বিবরণ সংরক্ষিত (গোপনীয় নথি)।"
                            : "Audit summary masked (confidential record)."
                          : log.summary}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <div className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                        {log.timestamp.slice(0, 16).replace("T", " ")}
                      </div>
                      <div className="text-[9.5px] text-muted-foreground tabular-nums">
                        IP: {log.ipAddress}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {canQuickDecide && (
            <div className="rounded-lg border border-primary/25 bg-primary/[0.03] p-4 space-y-2">
              <label className="block text-[10.5px] font-extrabold uppercase tracking-wider text-primary">
                {isBn
                  ? "দ্রুত সিদ্ধান্তের মন্তব্য (অনুমোদনের জন্য ঐচ্ছিক, ফেরত/নামঞ্জুরের জন্য আবশ্যক)"
                  : "Quick Decision Remark (required for Approve, Return, or Reject)"}
              </label>
              <textarea
                rows={2}
                value={quickRemark}
                onChange={(e) => setQuickRemark(e.target.value)}
                placeholder={
                  isBn
                    ? "যেমন: অনুমোদিত। / সংশোধন করে পুনরায় পেশ করুন..."
                    : "e.g., Approved. / Please attach missing enclosure and resubmit..."
                }
                className="w-full rounded-lg bg-card border border-border focus:border-primary focus:ring-2 focus:ring-primary/15 px-3 py-2 text-xs text-foreground outline-none"
              />
              {selfBlocked && (
                <p className="text-[11px] font-semibold text-destructive">
                  {isBn
                    ? "নিজের সর্বশেষ নোট নিজে অনুমোদন বা নামঞ্জুর করা যাবে না।"
                    : "Self-approval blocked: you authored the latest note."}
                </p>
              )}
            </div>
          )}
          <PrintMetaFooter classification={nothi.securityLevel} />
        </div>
      )}
    </ViewModal>
    <ConfirmDialog
      open={Boolean(pendingDecision)}
      onOpenChange={(o) => !o && setPendingDecision(null)}
      variant={pendingDecision === "REJECT" ? "destructive" : "default"}
      isLoading={acting}
      title={
        pendingDecision === "APPROVE"
          ? isBn
            ? "নথি অনুমোদন নিশ্চিত করুন"
            : "Confirm Nothi Approval"
          : pendingDecision === "REJECT"
            ? isBn
              ? "নথি নামঞ্জুর নিশ্চিত করুন"
              : "Confirm Nothi Rejection"
            : isBn
              ? "নথি ফেরত পাঠানো নিশ্চিত করুন"
              : "Confirm Returning Nothi"
      }
      description={
        nothi
          ? `${nothi.nothiNo} — ${nothi.subject}. ${
              quickRemark.trim()
                ? `Remark: "${quickRemark.trim()}"`
                : isBn
                  ? "এই সিদ্ধান্ত অডিট লগে স্থায়ীভাবে লিপিবদ্ধ হবে।"
                  : "This decision will be permanently recorded in the signed note sheet and audit log."
            }`
          : undefined
      }
      confirmLabel={
        pendingDecision === "APPROVE"
          ? isBn ? "হ্যাঁ, অনুমোদন করুন" : "Yes, Approve"
          : pendingDecision === "REJECT"
            ? isBn ? "হ্যাঁ, নামঞ্জুর করুন" : "Yes, Reject"
            : isBn ? "হ্যাঁ, ফেরত পাঠান" : "Yes, Return"
      }
      cancelLabel={isBn ? "বাতিল" : "Cancel"}
      onConfirm={() => {
        if (!pendingDecision) return;
        const action = pendingDecision;
        setPendingDecision(null);
        void handleQuickDecision(action);
      }}
    />
    </>
  );
}
