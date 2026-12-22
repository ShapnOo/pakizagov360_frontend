import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FilePlus2,
  FileText,
  Flag,
  FolderGit2,
  Mail,
  Paperclip,
  PauseCircle,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { PriorityBadge } from "@/components/shared/feedback/PriorityBadge";
import { SecurityBadge } from "@/components/shared/feedback/SecurityBadge";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { EmptyState } from "@/components/shared/feedback/EmptyState";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { MovementTimeline } from "@/components/shared/timeline/MovementTimeline";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { toBanglaDigits } from "@/lib/formatters/banglaDigits";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import {
  addNoteAndActOnNothi,
  closeNothi,
} from "@/modules/e-office/services/eOfficeService";
import { daysSince } from "@/modules/e-office/utils/slaCalculator";
import {
  getActiveDelegatedPostIds,
  getNextChainStep,
  isDakMaskedForUser,
  isNothiMaskedForUser,
  resolveApprovalChain,
} from "@/modules/e-office/utils/delegation";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface NothiDetailPageProps {
  nothiId: string;
  onNavigate: (to: string) => void;
}

type RightTabKey = "CORRESPONDENCE" | "GUARD" | "LINKED" | "MOVEMENT";
type NoteAction = "FORWARD" | "APPROVE" | "RETURN" | "REJECT";
type SelectedDoc =
  | { type: "DAK"; id: string }
  | { type: "POTRO"; id: string }
  | null;

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Md\.|Engr\.|Mrs\.|Mr\.)\s*/i, "")
    .trim()
    .split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase();
}

function stripHtmlToPlain(html: string): string {
  return html
    .replace(/<\/p>\s*<p>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .trim();
}

export function NothiDetailPage({ nothiId, onNavigate }: NothiDetailPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const nothi = useMemo(
    () => db.nothis.find((n) => n.id === nothiId),
    [db.nothis, nothiId],
  );

  const [rightTab, setRightTab] = useState<RightTabKey>("CORRESPONDENCE");
  const [selectedDoc, setSelectedDoc] = useState<SelectedDoc>(null);
  const noteDraftKey = `gov360_note_draft_${nothiId}`;
  const [noteText, setNoteText] = useState(() => {
    if (typeof window === "undefined") return "";
    return sessionStorage.getItem(`gov360_note_draft_${nothiId}`) || "";
  });
  const [flagRefs, setFlagRefs] = useState<string[]>([]);
  const [noteFiles, setNoteFiles] = useState<File[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (noteText.trim()) sessionStorage.setItem(noteDraftKey, noteText);
    else sessionStorage.removeItem(noteDraftKey);
  }, [noteDraftKey, noteText]);
  const [action, setAction] = useState<NoteAction>("FORWARD");
  const [toPostId, setToPostId] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [decisionConfirmOpen, setDecisionConfirmOpen] = useState(false);

  const [parkOpen, setParkOpen] = useState(false);
  const [callUpDate, setCallUpDate] = useState("");

  const linkedDaks = useMemo(
    () => (nothi ? db.daks.filter((d) => nothi.linkedDakIds.includes(d.id)) : []),
    [db.daks, nothi],
  );
  const linkedPotros = useMemo(
    () => (nothi ? db.potros.filter((p) => p.nothiId === nothi.id) : []),
    [db.potros, nothi],
  );
  const linkedGuards = useMemo(
    () => (nothi ? db.guardFiles.filter((g) => nothi.guardFileIds.includes(g.id)) : []),
    [db.guardFiles, nothi],
  );
  const linkedNothis = useMemo(
    () =>
      nothi
        ? db.nothis.filter(
          (n) =>
            n.id !== nothi.id &&
            (n.parentNothiId === nothi.id ||
              n.id === nothi.parentNothiId ||
              nothi.linkedNothiIds.includes(n.id)),
        )
        : [],
    [db.nothis, nothi],
  );

  // Auto-select the first linked correspondence item so the right pane always shows useful preview content
  useEffect(() => {
    if (!nothi) return;
    setSelectedDoc((prev) => {
      if (prev?.type === "DAK" && linkedDaks.some((d) => d.id === prev.id)) return prev;
      if (prev?.type === "POTRO" && linkedPotros.some((p) => p.id === prev.id)) return prev;
      if (linkedPotros.length > 0) return { type: "POTRO", id: linkedPotros[0].id };
      if (linkedDaks.length > 0) return { type: "DAK", id: linkedDaks[0].id };
      return null;
    });
  }, [nothi, linkedDaks, linkedPotros]);

  // Keep default Send To target valid (never self)
  const actor =
    db.postHolders.find((p) => p.postId === profile.postId) || db.postHolders[0];

  useEffect(() => {
    if (toPostId === actor.postId) {
      const next = db.postHolders.find((p) => p.postId !== actor.postId);
      if (next) setToPostId(next.postId);
    }
  }, [actor.postId, db.postHolders, toPostId]);

  if (!nothi) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => onNavigate("/e-office/nothi/running")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
          <span>{isBn ? "নথি তালিকায় ফিরুন" : "Back to Running Nothi"}</span>
        </button>
        <EmptyState
          title={isBn ? "নথি খুঁজে পাওয়া যায়নি" : "Nothi not found"}
          description={
            isBn
              ? "অনুরোধকৃত নথি রেকর্ডটি পাওয়া যায়নি।"
              : "The requested Nothi record does not exist."
          }
        />
      </div>
    );
  }

  const currentHolder = findPostHolder(nothi.currentHolderPostId);
  const sectionNode = db.organogram.find((o) => o.id === nothi.sectionId);
  const daysPending = daysSince(nothi.createdAt.slice(0, 10));

  const delegatedFromIds = getActiveDelegatedPostIds(
    db.delegations,
    profile.userId,
    action === "FORWARD" ? "NOTE" : "APPROVE",
  );
  const activeChainSteps =
    nothi.chainSnapshot ||
    resolveApprovalChain(db.approvalChains, "NOTHI", nothi.priority)?.steps ||
    [];
  const nextChainStep = getNextChainStep(activeChainSteps, nothi.currentHolderPostId);
  const currentChainIdx = activeChainSteps.findIndex((s) => s.postId === nothi.currentHolderPostId);
  const isOffChainForward = Boolean(
    action === "FORWARD" &&
    toPostId &&
    nextChainStep &&
    toPostId !== nextChainStep.postId,
  );
  const currentChainStep = activeChainSteps.find((s) => s.postId === nothi.currentHolderPostId);
  const canFinalApprove =
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    activeRole === "AUTH" ||
    Boolean(currentChainStep?.canApprove);

  useEffect(() => {
    if (!toPostId && nextChainStep?.postId && nextChainStep.postId !== actor.postId) {
      setToPostId(nextChainStep.postId);
    }
  }, [actor.postId, nextChainStep?.postId, toPostId]);

  const isDakMasked = (d: (typeof linkedDaks)[number]) =>
    isDakMaskedForUser(d, activeRole, profile.postId);
  const isNothiMasked = isNothiMaskedForUser(nothi, db.daks, activeRole, profile.postId);
  const isAuthorizedHolder =
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    nothi.currentHolderPostId === profile.postId ||
    delegatedFromIds.includes(nothi.currentHolderPostId);
  const lastNote = nothi.notes[nothi.notes.length - 1];
  const isSelfApprovalBlocked = Boolean(
    lastNote && lastNote.authorPostId === actor.postId,
  );
  const canEdit = nothi.status !== "CLOSED" && nothi.status !== "ARCHIVED";

  const activeDak =
    selectedDoc?.type === "DAK"
      ? linkedDaks.find((d) => d.id === selectedDoc.id) || null
      : null;
  const activePotro =
    selectedDoc?.type === "POTRO"
      ? linkedPotros.find((p) => p.id === selectedDoc.id) || null
      : null;

  const handleInsertFlag = (label: string) => {
    setNoteText((prev) => `${prev}${prev ? " " : ""}[${label}]`);
    if (!flagRefs.includes(label)) {
      setFlagRefs((prev) => [...prev, label]);
    }
  };

  const handleAssignFlag = (targetType: "DAK" | "POTRO" | "GUARD", targetId: string) => {
    if (!isAuthorizedHolder || !canEdit) {
      toast.error(
        isBn
          ? "শুধুমাত্র বর্তমান ধারক কর্মকর্তা বা অ্যাডমিন পতাকা যুক্ত করতে পারবেন।"
          : "Only the current desk holder or Admin can assign flags.",
      );
      return;
    }
    const banglaLetters = ["ক", "খ", "গ", "ঘ", "ঙ", "চ"];
    const engLetters = ["A", "B", "C", "D", "E", "F"];
    const label = isBn
      ? `পতাকা-${banglaLetters[nothi.flags.length % banglaLetters.length]}`
      : `Flag-${engLetters[nothi.flags.length % engLetters.length]}`;
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          nothis: curr.nothis.map((n) =>
            n.id === nothi.id
              ? { ...n, flags: [...n.flags, { label, targetType, targetId }] }
              : n,
          ),
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: "FLAG_ASSIGNED",
          entityType: "NOTHI",
          entityRef: nothi.nothiNo,
          summary: `Assigned ${label} on ${targetType} (${targetId}).`,
        },
      ),
    );
    toast.success(isBn ? `${label} যুক্ত করা হয়েছে।` : `${label} assigned.`);
  };

  const handleSubmitNote = async () => {
    const trimmed = noteText.trim();
    if (action === "FORWARD") {
      if (trimmed.length < 5) {
        toast.error(
          isBn
            ? "নোটের বিবরণ কমপক্ষে ৫ অক্ষর লিখুন।"
            : "Note text must be at least 5 characters.",
        );
        return;
      }
      if (!toPostId) {
        toast.error(
          isBn
            ? "অনুগ্রহ করে পরবর্তী কর্মকর্তা নির্বাচন করুন।"
            : "Please select the next officer to forward to.",
        );
        return;
      }
      if (isOffChainForward && !overrideReason.trim()) {
        toast.error(
          isBn
            ? "নির্ধারিত অনুমোদন ক্রমের বাইরে পাঠাতে হলে কারণ লেখা আবশ্যক।"
            : "Off-chain routing requires an override reason.",
        );
        return;
      }
    }
    if (action === "APPROVE" && trimmed.length < 5) {
      toast.error(
        isBn
          ? "অনুমোদনের পূর্বে ন্যূনতম ৫ অক্ষরের মন্তব্য/সিদ্ধান্ত লিখুন।"
          : "Please enter a brief approval remark (at least 5 characters) before approving.",
      );
      return;
    }
    if ((action === "RETURN" || action === "REJECT") && trimmed.length < 5) {
      toast.error(
        isBn
          ? "ফেরত বা নামঞ্জুরের কারণ কমপক্ষে ৫ অক্ষর লেখা আবশ্যক।"
          : `Please enter at least 5 characters as the reason to ${action.toLowerCase()}.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const targetPost = action === "FORWARD" ? findPostHolder(toPostId) : undefined;
      const finalContent = trimmed;
      const noteAttachments = noteFiles.map((f, i) => ({
        id: `natt-${Date.now()}-${i}`,
        name: f.name,
        mimeType: f.type || "application/octet-stream",
        sizeBytes: f.size,
        url: "#mock-pdf",
        uploadedByPostId: actor.postId,
        uploadedAt: new Date().toISOString(),
      }));
      const res = await addNoteAndActOnNothi({
        nothiId: nothi.id,
        contentHtml: finalContent,
        flagRefs,
        action,
        actor,
        attachments: noteAttachments,
        toPost: targetPost,
        decisionReason: isOffChainForward
          ? `[CHAIN OVERRIDE] ${overrideReason.trim()}`
          : action !== "FORWARD"
            ? finalContent
            : undefined,
      });
      if (!res.ok) {
        toast.error(res.error || (isBn ? "পদক্ষেপ সম্পন্ন করা যায়নি।" : "Action blocked."));
        return;
      }
      toast.success(
        action === "APPROVE" && res.nextHolderName
          ? isBn
            ? `অনুমোদিত — পরবর্তী কার্যক্রমের জন্য ফেরত: ${res.nextHolderName} (${res.nextHolderDesignation || ""})`
            : `Approved — returned to ${res.nextHolderName} (${res.nextHolderDesignation || "Previous Desk"}).`
          : isBn
            ? `অনুচ্ছেদ #${toBanglaDigits(nothi.notes.length + 1)} সম্পন্ন হয়েছে (${action})।`
            : `Note #${nothi.notes.length + 1} recorded (${action})${
                res.nextHolderName ? ` → ${res.nextHolderName}` : ""
              }.`,
      );
      setNoteText("");
      if (typeof window !== "undefined") sessionStorage.removeItem(noteDraftKey);
      setOverrideReason("");
      setFlagRefs([]);
      setNoteFiles([]);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePark = () => {
    if (!isAuthorizedHolder || !canEdit) {
      toast.error(
        isBn
          ? "শুধুমাত্র বর্তমান ধারক কর্মকর্তা বা অ্যাডমিন নথি স্থগিত রাখতে পারবেন।"
          : "Only the current desk holder or Admin can park this Nothi.",
      );
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    if (!callUpDate) {
      toast.error(
        isBn
          ? "কল-আপ (পুনরায় তোলার) তারিখ নির্বাচন করা আবশ্যক।"
          : "Please select a Call-Up date before parking this Nothi.",
      );
      return;
    }
    if (callUpDate < todayIso) {
      toast.error(
        isBn
          ? "কল-আপ তারিখ আজকের পূর্বের হতে পারবে না।"
          : "Call-Up date cannot be in the past.",
      );
      return;
    }
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          nothis: curr.nothis.map((n) =>
            n.id === nothi.id ? { ...n, status: "PARKED", callUpDate } : n,
          ),
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: "NOTHI_PARKED",
          entityType: "NOTHI",
          entityRef: nothi.nothiNo,
          summary: `Parked Nothi until ${callUpDate}.`,
        },
      ),
    );
    toast.success(
      isBn ? "নথি স্থগিত রাখা হয়েছে।" : `Nothi parked until ${callUpDate}.`,
    );
    setParkOpen(false);
  };

  const handleClose = async () => {
    const res = await closeNothi(nothi.id, actor);
    if (!res.ok) {
      toast.error(res.error || (isBn ? "নথি বন্ধ করা যায়নি।" : "Cannot close Nothi."));
      return;
    }
    toast.success(isBn ? "নথি বন্ধ করা হয়েছে।" : "Nothi closed successfully.");
  };

  const actionMeta: Record<
    NoteAction,
    { labelEn: string; labelBn: string; icon: typeof Send; btnClass: string }
  > = {
    FORWARD: {
      labelEn: "Forward",
      labelBn: "প্রেরণ",
      icon: Send,
      btnClass: "bg-primary hover:bg-primary-glow text-primary-foreground",
    },
    APPROVE: {
      labelEn: "Approve",
      labelBn: "অনুমোদন",
      icon: CheckCircle2,
      btnClass: "bg-primary hover:bg-primary-glow text-primary-foreground",
    },
    RETURN: {
      labelEn: "Return",
      labelBn: "ফেরত",
      icon: RotateCcw,
      btnClass: "bg-amber-600 hover:bg-amber-700 text-white",
    },
    REJECT: {
      labelEn: "Reject",
      labelBn: "নামঞ্জুর",
      icon: XCircle,
      btnClass: "bg-destructive hover:bg-destructive/90 text-white",
    },
  };

  const ActiveActionIcon = actionMeta[action].icon;

  const rightTabs: Array<{ key: RightTabKey; label: string; count: number }> = [
    {
      key: "CORRESPONDENCE",
      label: isBn ? "পত্রাংশ" : "Correspondence",
      count: linkedDaks.length + linkedPotros.length,
    },
    {
      key: "GUARD",
      label: isBn ? "গার্ড ফাইল" : "Guard Files",
      count: linkedGuards.length,
    },
    {
      key: "LINKED",
      label: isBn ? "সংযুক্ত নথি" : "Linked Files",
      count: linkedNothis.length,
    },
    {
      key: "MOVEMENT",
      label: isBn ? "গতিবিধি" : "Movement",
      count: nothi.movements.length,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Nothi Summary Header */}
      <div className="rounded-lg bg-card border border-border/80 shadow-xs overflow-hidden">
        <div className="h-[3px] bg-gradient-to-r from-[#006A4E] via-primary to-primary/60" />
        <div className="p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate("/e-office/nothi/running")}
                className="h-7 px-2.5 rounded-md border border-border bg-muted/40 hover:bg-muted text-[11px] font-bold text-foreground inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ArrowLeft className="size-3.5" />
                <span>{isBn ? "ফিরুন" : "Back"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(nothi.nothiNo);
                  toast.success(isBn ? "নথি নম্বর কপি হয়েছে।" : "Nothi No copied.");
                }}
                className="h-7 px-2.5 rounded-md bg-primary/8 border border-primary/20 text-[11.5px] font-extrabold text-primary tabular-nums inline-flex items-center gap-1.5 hover:bg-primary/12 transition-colors cursor-pointer"
                title={isBn ? "কপি করতে ক্লিক করুন" : "Click to copy Nothi number"}
              >
                <span>{nothi.nothiNo}</span>
                <Copy className="size-3 opacity-70" />
              </button>

              <StatusPill status={nothi.status} language={language} />
              <PriorityBadge priority={nothi.priority} language={language} />
              <SecurityBadge level={nothi.securityLevel} language={language} />
            </div>

            <h1 className="text-[16px] font-extrabold text-foreground leading-snug tracking-tight">
              {nothi.subject}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <User className="size-3.5 text-primary/70" />
                <span>{isBn ? "বর্তমান ধারক:" : "Holder:"}</span>
                <strong className="text-foreground">
                  {currentHolder
                    ? `${isBn ? currentHolder.nameBn : currentHolder.nameEn} · ${isBn ? currentHolder.designationBn : currentHolder.designationEn}`
                    : "—"}
                </strong>
              </span>
              {sectionNode && (
                <span className="inline-flex items-center gap-1.5">
                  <FolderGit2 className="size-3.5 text-muted-foreground" />
                  <span>{isBn ? sectionNode.nameBn : sectionNode.nameEn}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="size-3.5 text-muted-foreground" />
                <span>{nothi.createdAt.slice(0, 10)}</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums ${daysPending >= 30
                  ? "bg-destructive/10 text-destructive"
                  : daysPending >= 14
                    ? "bg-warning/15 text-amber-700 dark:text-warning"
                    : "bg-muted text-muted-foreground"
                  }`}
              >
                <Clock className="size-3" />
                {isBn
                  ? `${toBanglaDigits(daysPending)} দিন চলমান`
                  : `${daysPending}d open`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(`/e-office/potro/new?nothiId=${nothi.id}`)}
              className="h-9 px-3.5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <FilePlus2 className="size-3.5" />
              <span>{isBn ? "খসড়া পত্র তৈরি" : "Draft Potro"}</span>
            </button>
            {canEdit && isAuthorizedHolder && (
              <button
                type="button"
                onClick={() => setParkOpen(true)}
                className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <PauseCircle className="size-3.5 text-muted-foreground" />
                <span>{isBn ? "স্থগিত" : "Park"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="size-3.5 text-muted-foreground" />
              <span>{isBn ? "প্রিন্ট" : "Print"}</span>
            </button>
            {canEdit && isAuthorizedHolder && (
              <button
                type="button"
                onClick={() => setCloseConfirmOpen(true)}
                className="h-9 px-3 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <XCircle className="size-3.5" />
                <span>{isBn ? "বন্ধ করুন" : "Close"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Balanced 50/50 Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* LEFT PANE: NOTE SHEET (নোটাংশ) */}
        <section className="xl:col-span-6 rounded-lg bg-card border border-border/80 shadow-xs flex flex-col overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between gap-2 bg-muted/20">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FileText className="size-4" />
              </div>
              <div>
                <h2 className="text-[13px] font-extrabold text-foreground leading-tight">
                  {isBn ? "নোটাংশ (Note Sheet)" : "Note Sheet"}
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  {isBn
                    ? "সিস্টেম সাইন-অফকৃত অনুচ্ছেদসমূহ অপরিবর্তনীয় ও নিরীক্ষাযোগ্য"
                    : "System sign-off paragraphs are immutable & audit-locked"}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-primary/10 text-primary text-[11px] font-bold tabular-nums">
              {isBn
                ? `${toBanglaDigits(nothi.notes.length)} টি নোট`
                : `${nothi.notes.length} ${nothi.notes.length === 1 ? "Note" : "Notes"}`}
            </span>
          </div>

          {/* Note Paragraphs Timeline */}
          <div className="p-5 flex-1 max-h-[430px] overflow-y-auto">
            {nothi.notes.length === 0 ? (
              <EmptyState
                title={isBn ? "এখনো কোনো নোট লেখা হয়নি" : "No notes recorded yet"}
                description={
                  isBn
                    ? "নিচের ফর্ম ব্যবহার করে অনুচ্ছেদ #১ লিখুন ও স্বাক্ষর করুন।"
                    : "Use the composer below to draft and sign Note #1."
                }
              />
            ) : (
              <div className="relative pl-6 space-y-5">
                <div className="absolute left-[11px] top-3 bottom-3 w-px bg-border" />
                {nothi.notes.map((note) => (
                  <article key={note.id} className="relative space-y-2.5">
                    <span className="absolute -left-6 top-1 size-[22px] rounded-full bg-primary text-primary-foreground text-[10px] font-extrabold flex items-center justify-center ring-4 ring-card">
                      {isBn ? toBanglaDigits(note.paragraphNo) : note.paragraphNo}
                    </span>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex size-6 rounded-full bg-muted text-foreground text-[10px] font-bold items-center justify-center shrink-0">
                          {getInitials(note.authorName)}
                        </span>
                        <div className="leading-tight min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">
                            {note.authorName}
                          </div>
                          <div className="text-[10.5px] text-muted-foreground truncate">
                            {note.authorDesignation}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {note.decision && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase tracking-wide ${note.decision === "APPROVED"
                              ? "bg-success/15 text-success"
                              : note.decision === "RETURNED"
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                                : note.decision === "REJECTED"
                                  ? "bg-destructive/15 text-destructive"
                                  : "bg-info/15 text-info"
                              }`}
                          >
                            {note.decision}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-success">
                          <ShieldCheck className="size-3.5" />
                          {isBn ? "সিস্টেম সাইন-অফ" : "System Sign-off"}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg bg-muted/30 border border-border/60 px-4 py-3 space-y-2.5">
                      <p className="text-[12.5px] leading-relaxed text-foreground whitespace-pre-wrap">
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

                      {note.decisionReason && (
                        <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-500/10 border-l-2 border-amber-500 px-3 py-1.5 rounded-r-md">
                          <strong>{isBn ? "কারণ:" : "Reason:"}</strong>{" "}
                          {note.decisionReason}
                        </div>
                      )}
                      {note.attachments && note.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {note.attachments.map((att) => (
                            <span
                              key={att.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted border border-border text-[10px] font-semibold text-foreground"
                            >
                              <Paperclip className="size-2.5 text-primary" />
                              {att.name}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {note.flagRefs.map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setRightTab("CORRESPONDENCE")}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/12 text-amber-700 dark:text-amber-400 text-[10px] font-bold hover:bg-amber-500/20 cursor-pointer transition-colors"
                            >
                              <Flag className="size-2.5" />
                              {f}
                            </button>
                          ))}
                        </div>
                        <span className="text-[10.5px] text-muted-foreground tabular-nums">
                          {note.createdAt.slice(0, 16).replace("T", " ")}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Dedicated Note Composer — hidden/replaced cleanly if non-holder */}
          {canEdit && !isAuthorizedHolder && (
            <div className="border-t border-border/80 bg-muted/25 p-5 text-xs text-muted-foreground flex items-center gap-2.5">
              <User className="size-4 text-primary shrink-0" />
              <span>
                {isBn
                  ? `শুধুমাত্র বর্তমান ধারক (${currentHolder?.nameBn || "—"}) বা দায়িত্বপ্রাপ্ত প্রতিনিধি এই নথিতে নোট লিখতে বা সিদ্ধান্ত নিতে পারবেন।`
                  : `Read-only view: only the current holder (${currentHolder?.nameEn || "—"}) or an active delegate can record notes or decisions on this Nothi.`}
              </span>
            </div>
          )}

          {canEdit && isAuthorizedHolder && (
            <div className="border-t border-border/80 bg-muted/20 p-5 space-y-3.5">
              {activeChainSteps.length > 0 && (
                <div className="rounded-lg bg-card border border-border/75 px-3 py-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  <span className="font-extrabold uppercase tracking-wider text-muted-foreground mr-1">
                    {isBn ? "উপস্থাপন ক্রম:" : "Channel:"}
                  </span>
                  {activeChainSteps.map((step, idx) => {
                    const ph = findPostHolder(step.postId);
                    const state =
                      currentChainIdx !== -1 && idx < currentChainIdx
                        ? "done"
                        : step.postId === nothi.currentHolderPostId
                          ? "current"
                          : nextChainStep?.postId === step.postId
                            ? "next"
                            : "pending";
                    return (
                      <div key={`${step.postId}-${idx}`} className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (step.postId !== actor.postId && action === "FORWARD") {
                              setToPostId(step.postId);
                            }
                          }}
                          className={`px-2 py-0.5 rounded-md font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${state === "done"
                            ? "bg-emerald-500/12 text-[#006A4E] dark:text-emerald-400"
                            : state === "current"
                              ? "bg-primary text-primary-foreground"
                              : state === "next"
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/35"
                                : "bg-muted text-muted-foreground"
                            }`}
                        >
                          <span>{idx + 1}.</span>
                          <span>{ph ? (isBn ? ph.nameBn : ph.nameEn) : step.postId}</span>
                          {state === "current" && (
                            <span className="text-[9px] uppercase opacity-90">
                              ({isBn ? "বর্তমান" : "Current"})
                            </span>
                          )}
                          {state === "next" && (
                            <span className="text-[9px] uppercase">
                              ({isBn ? "পরবর্তী" : "Next"})
                            </span>
                          )}
                          {step.canApprove && (
                            <span className="text-[9px] font-extrabold">
                              {isBn ? "★ অনুমোদনকারী" : "★ Approver"}
                            </span>
                          )}
                        </button>
                        {idx < activeChainSteps.length - 1 && (
                          <span className="text-muted-foreground">→</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-primary" />
                  <span>
                    {isBn
                      ? `নতুন অনুচ্ছেদ #${toBanglaDigits(nothi.notes.length + 1)}`
                      : `New Note #${nothi.notes.length + 1}`}
                  </span>
                </div>

                {/* Segmented Action Switcher */}
                <div className="inline-flex rounded-lg bg-muted p-0.5 border border-border/70">
                  {(["FORWARD", "APPROVE", "RETURN", "REJECT"] as NoteAction[]).map((key) => {
                    const active = action === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAction(key)}
                        className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${active
                          ? "bg-card text-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                          }`}
                      >
                        {isBn ? actionMeta[key].labelBn : actionMeta[key].labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Remarks + Flag Chips */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
                    {isBn ? "সংক্ষিপ্ত বাক্য:" : "Quick add:"}
                  </span>
                  {db.cannedRemarks.slice(0, 5).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() =>
                        setNoteText((prev) => `${prev}${prev ? " " : ""}${isBn ? r.bn : r.en}`)
                      }
                      className="px-2.5 py-1 rounded-md bg-card border border-border/80 hover:border-primary/40 hover:text-primary text-[10.5px] font-medium text-foreground/85 transition-colors cursor-pointer"
                    >
                      + {isBn ? r.bn : r.en}
                    </button>
                  ))}
                  {nothi.flags.map((fl) => (
                    <button
                      key={fl.label}
                      type="button"
                      onClick={() => handleInsertFlag(fl.label)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/12 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-[10.5px] font-bold hover:bg-amber-500/20 cursor-pointer transition-colors"
                    >
                      <Flag className="size-2.5" />
                      {fl.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={3}
                placeholder={
                  action === "APPROVE"
                    ? isBn
                      ? "অনুমোদনের মন্তব্য / সিদ্ধান্ত লিখুন (আবশ্যক, ন্যূনতম ৫ অক্ষর)..."
                      : "Required approval remark or decision note (min 5 characters)..."
                    : action === "RETURN" || action === "REJECT"
                      ? isBn
                        ? "ফেরত / নামঞ্জুরের কারণ লিখুন (আবশ্যক)..."
                        : `Required reason to ${action.toLowerCase()}...`
                      : isBn
                        ? "আপনার দাপ্তরিক মতামত বা সুপারিশ এখানে লিখুন..."
                        : "Write your official note paragraph or recommendation..."
                }
                className="w-full p-3.5 rounded-lg bg-card border border-border focus:border-primary focus:ring-2 focus:ring-primary/15 outline-none text-[12.5px] leading-relaxed text-foreground resize-y"
              />

              {isSelfApprovalBlocked && (action === "APPROVE" || action === "REJECT" || action === "RETURN") && (
                <div className="rounded-md bg-destructive/10 border border-destructive/25 px-3 py-2 text-[11px] font-semibold text-destructive">
                  {isBn
                    ? "নিজের লেখা সর্বশেষ নোট নিজে অনুমোদন, ফেরত বা নামঞ্জুর করা যাবে না।"
                    : "Self-action blocked: you cannot approve, return, or reject your own latest note."}
                </div>
              )}

              {isOffChainForward && (
                <input
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder={
                    isBn
                      ? "অনুমোদন ক্রমের বাইরে পাঠানোর কারণ লিখুন (আবশ্যক)..."
                      : "Required override reason for routing outside the approval chain..."
                  }
                  className="w-full h-9 px-3 rounded-lg bg-amber-500/10 border border-amber-500/35 text-xs font-medium text-foreground outline-none focus:border-amber-600"
                />
              )}

              {/* Optional Note Attachment Picker */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border bg-card hover:bg-muted font-semibold text-foreground cursor-pointer transition-colors">
                  <Paperclip className="size-3.5 text-primary" />
                  <span>{isBn ? "সংযুক্তি যোগ করুন (ঐচ্ছিক)" : "Attach File (Optional)"}</span>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const picked = Array.from(e.target.files || []);
                      if (picked.length > 0) setNoteFiles((prev) => [...prev, ...picked]);
                      e.target.value = "";
                    }}
                  />
                </label>
                {noteFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {noteFiles.map((f, idx) => (
                      <span
                        key={`${f.name}-${idx}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold"
                      >
                        {f.name}
                        <button
                          type="button"
                          onClick={() => setNoteFiles((prev) => prev.filter((_, i) => i !== idx))}
                          className="hover:text-destructive cursor-pointer ml-0.5"
                          aria-label={`Remove ${f.name}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Action Bar — single clean row */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-end">
                {action === "FORWARD" && (
                  <select
                    value={toPostId}
                    onChange={(e) => setToPostId(e.target.value)}
                    aria-label={isBn ? "পরবর্তী কর্মকর্তা" : "Send to officer"}
                    className="flex-1 h-10 px-3 rounded-lg bg-card border border-border text-xs font-semibold text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="">
                      {isBn ? "পরবর্তী কর্মকর্তা নির্বাচন করুন..." : "Select next officer..."}
                    </option>
                    {db.postHolders
                      .filter((p) => p.postId !== actor.postId)
                      .map((p) => (
                        <option key={p.postId} value={p.postId}>
                          {isBn
                            ? `${p.nameBn} — ${p.designationBn}`
                            : `${p.nameEn} — ${p.designationEn}`}
                          {nextChainStep?.postId === p.postId
                            ? isBn ? " (পরবর্তী ধাপ)" : " (Next in chain)"
                            : ""}
                        </option>
                      ))}
                  </select>
                )}

              {!canFinalApprove && action === "APPROVE" && (
                <div className="rounded-md bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  {isBn
                    ? "আপনি অনুমোদন ক্রমের মধ্যবর্তী ধাপে আছেন — চূড়ান্ত অনুমোদন কেবল অনুমোদনকারী কর্তৃপক্ষ (★) দিতে পারবেন।"
                    : "Intermediate reviewer step: final approval is restricted to a designated Approver (★) in the chain."}
                </div>
              )}

              <button
                  type="button"
                  disabled={
                    submitting ||
                    (!canFinalApprove && action === "APPROVE") ||
                    (isSelfApprovalBlocked && (action === "APPROVE" || action === "REJECT" || action === "RETURN"))
                  }
                  onClick={() => {
                    if (action === "FORWARD") {
                      void handleSubmitNote();
                    } else {
                      if ((action === "RETURN" || action === "REJECT") && !noteText.trim()) {
                        toast.error(
                          isBn
                            ? "ফেরত বা নামঞ্জুরের কারণ লেখা আবশ্যক।"
                            : `Please enter a reason to ${action.toLowerCase()}.`,
                        );
                        return;
                      }
                      setDecisionConfirmOpen(true);
                    }
                  }}
                  className={`h-10 px-5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${actionMeta[action].btnClass}`}
                >
                  <ActiveActionIcon className="size-3.5" />
                  <span>
                    {submitting
                      ? isBn
                        ? "সংরক্ষণ হচ্ছে..."
                        : "Saving..."
                      : action === "FORWARD"
                        ? isBn
                          ? "সিস্টেম সাইন-অফ ও প্রেরণ"
                          : "System Sign-off & Forward"
                        : isBn
                          ? actionMeta[action].labelBn
                          : actionMeta[action].labelEn}
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANE: INTERACTIVE CORRESPONDENCE & INLINE PREVIEW (পত্রাংশ) */}
        <section className="xl:col-span-6 rounded-lg bg-card border border-border/80 shadow-xs flex flex-col overflow-hidden">
          <div role="tablist" aria-label="Nothi correspondence tabs" className="px-4 pt-3 border-b border-border/70 bg-muted/20 flex items-center gap-1 overflow-x-auto">
            {rightTabs.map((t) => {
              const active = rightTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRightTab(t.key)}
                  className={`px-3 pb-2.5 pt-1 border-b-2 text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold tabular-nums ${active
                      ? "bg-primary/12 text-primary"
                      : "bg-muted text-muted-foreground"
                      }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-5 flex-1 flex flex-col gap-4 min-h-[520px]">
            {rightTab === "CORRESPONDENCE" && (
              <>
                {linkedDaks.length === 0 && linkedPotros.length === 0 ? (
                  <EmptyState
                    title={isBn ? "কোনো পত্র সংযুক্ত নেই" : "No correspondence linked yet"}
                    description={
                      isBn
                        ? "উপরের বাটন থেকে খসড়া পত্র তৈরি করুন বা ডাক সংযুক্ত করুন।"
                        : "Create a Draft Potro from the header bar or attach a Dak."
                    }
                  />
                ) : (
                  <>
                    {/* Compact Selector List */}
                    <div className="space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
                      {linkedDaks.map((d) => {
                        const isSelected =
                          selectedDoc?.type === "DAK" && selectedDoc.id === d.id;
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => setSelectedDoc({ type: "DAK", id: d.id })}
                            className={`w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all cursor-pointer ${isSelected
                              ? "border-primary bg-primary/[0.04] ring-1 ring-primary/20"
                              : "border-border/80 bg-card hover:bg-muted/30"
                              }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="mt-0.5 size-7 rounded-md bg-info/12 text-info flex items-center justify-center shrink-0">
                                <Mail className="size-3.5" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[11px] font-extrabold text-primary tabular-nums">
                                    {d.diaryNo}
                                  </span>
                                  {nothi.flags
                                    .filter((f) => f.targetId === d.id)
                                    .map((f) => (
                                      <span
                                        key={f.label}
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[9px] font-bold"
                                      >
                                        <Flag className="size-2.5" />
                                        {f.label}
                                      </span>
                                    ))}
                                </div>
                                <div className="text-xs font-bold text-foreground truncate mt-0.5">
                                  {isDakMasked(d)
                                    ? isBn
                                      ? "সিলকৃত / গোপনীয় ডাক"
                                      : "Sealed / Confidential Correspondence"
                                    : d.subject}
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold text-muted-foreground tabular-nums shrink-0">
                              {d.receivedDate}
                            </span>
                          </button>
                        );
                      })}

                      {linkedPotros.map((p) => {
                        const isSelected =
                          selectedDoc?.type === "POTRO" && selectedDoc.id === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedDoc({ type: "POTRO", id: p.id })}
                            className={`w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all cursor-pointer ${isSelected
                              ? "border-primary bg-primary/[0.04] ring-1 ring-primary/20"
                              : "border-border/80 bg-card hover:bg-muted/30"
                              }`}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="mt-0.5 size-7 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                <FileText className="size-3.5" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[11px] font-extrabold text-foreground tabular-nums">
                                    {p.smarokNo || p.potroType.replace(/_/g, " ")}
                                  </span>
                                  <StatusPill status={p.status} language={language} />
                                </div>
                                <div className="text-xs font-bold text-foreground truncate mt-0.5">
                                  {p.subject}
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold text-muted-foreground tabular-nums shrink-0">
                              {(p.issueDateIso || p.updatedAt).slice(0, 10)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Inline Side-by-Side Document Preview */}
                    <div className="flex-1 rounded-lg border border-border/80 bg-muted/20 overflow-hidden flex flex-col">
                      {activeDak && (
                        <>
                          <div className="px-4 py-2.5 bg-card border-b border-border/70 flex items-center justify-between gap-2">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                              {isBn ? "ডাক প্রিভিউ" : "Dak Preview"} • {activeDak.diaryNo}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAssignFlag("DAK", activeDak.id)}
                                className="h-7 px-2.5 rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Flag className="size-3" />
                                {isBn ? "পতাকা দিন" : "Flag"}
                              </button>
                              <button
                                type="button"
                                onClick={() => onNavigate(`/e-office/dak/${activeDak.id}`)}
                                className="h-7 px-2.5 rounded-md bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <span>{isBn ? "বিস্তারিত" : "Open Dak"}</span>
                                <ExternalLink className="size-3" />
                              </button>
                            </div>
                          </div>

                          <div className="p-4 space-y-3 text-xs flex-1">
                            <div className="grid grid-cols-2 gap-3 rounded-lg bg-card border border-border/70 p-3.5">
                              <div>
                                <div className="text-[10px] font-bold uppercase text-muted-foreground">
                                  {isBn ? "প্রেরক" : "Sender"}
                                </div>
                                <div className="font-bold text-foreground mt-0.5">
                                  {isDakMasked(activeDak)
                                    ? isBn
                                      ? "সীমিত প্রবেশাধিকার"
                                      : "Restricted Sender"
                                    : activeDak.senderName}
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                  {isDakMasked(activeDak)
                                    ? isBn
                                      ? "অনুমোদিত প্রাপক ব্যতীত প্রদর্শিত নয়"
                                      : "Authorized recipient only"
                                    : activeDak.senderOrg}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] font-bold uppercase text-muted-foreground">
                                  {isBn ? "গ্রহণ ও সময়সীমা" : "Received / SLA"}
                                </div>
                                <div className="font-bold text-foreground mt-0.5 tabular-nums">
                                  {activeDak.receivedDate}
                                </div>
                                <div className="text-[11px] text-muted-foreground tabular-nums">
                                  {isBn ? "শেষ তারিখ:" : "Due:"} {activeDak.dueDate}
                                </div>
                              </div>
                            </div>

                            <div className="rounded-lg bg-card border border-border/70 p-3.5 space-y-1.5">
                              <div className="text-[10px] font-bold uppercase text-muted-foreground">
                                {isBn ? "বিষয়" : "Subject"}
                              </div>
                              <div className="text-[13px] font-bold text-foreground leading-snug">
                                {isDakMasked(activeDak)
                                  ? isBn
                                    ? "সিলকৃত / গোপনীয় ডাক"
                                    : "Sealed / Confidential Correspondence"
                                  : activeDak.subject}
                              </div>
                              {!isDakMasked(activeDak) && activeDak.originalRefNo && (
                                <div className="text-[11px] text-muted-foreground tabular-nums">
                                  {isBn ? "মূল স্মারক:" : "Original Ref:"}{" "}
                                  {activeDak.originalRefNo}
                                </div>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <div className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1">
                                <Paperclip className="size-3" />
                                {isBn
                                  ? `সংযুক্তি (${toBanglaDigits(activeDak.attachments.length)})`
                                  : `Attachments (${activeDak.attachments.length})`}
                              </div>
                              {activeDak.attachments.length === 0 ? (
                                <div className="text-[11px] text-muted-foreground">
                                  {isBn ? "কোনো ফাইল সংযুক্ত নেই।" : "No files attached."}
                                </div>
                              ) : (
                                activeDak.attachments.map((att) => (
                                  <div
                                    key={att.id}
                                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-card border border-border/70 text-[11px]"
                                  >
                                    <span className="font-semibold text-foreground truncate">
                                      {att.name}
                                    </span>
                                    <span className="text-muted-foreground tabular-nums shrink-0">
                                      {(att.sizeBytes / 1024).toFixed(0)} KB
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      {activePotro && (
                        <>
                          <div className="px-4 py-2.5 bg-card border-b border-border/70 flex items-center justify-between gap-2">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                              {isBn ? "পত্র প্রিভিউ" : "Letter Preview"} •{" "}
                              {activePotro.potroType.replace(/_/g, " ")}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAssignFlag("POTRO", activePotro.id)}
                                className="h-7 px-2.5 rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Flag className="size-3" />
                                {isBn ? "পতাকা দিন" : "Flag"}
                              </button>
                              <button
                                type="button"
                                onClick={() => onNavigate(`/e-office/potro/${activePotro.id}`)}
                                className="h-7 px-2.5 rounded-md bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <span>{isBn ? "এডিটর খুলুন" : "Open Editor"}</span>
                                <ExternalLink className="size-3" />
                              </button>
                            </div>
                          </div>

                          <div className="p-4 flex-1 overflow-y-auto">
                            <div className="rounded-lg bg-white text-slate-900 border border-slate-200 p-5 shadow-2xs space-y-3.5 text-[11.5px]">
                              <div className="text-center border-b border-slate-200 pb-3 space-y-0.5">
                                <img
                                  src="/images/bangladesh-gov-logo.png"
                                  alt="Bangladesh Government"
                                  className="size-9 mx-auto object-contain"
                                />
                                <div className="font-extrabold text-[12px]">
                                  {activePotro.language === "bn"
                                    ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার"
                                    : "Government of the People's Republic of Bangladesh"}
                                </div>
                                <div className="text-[10.5px] text-slate-600">
                                  {activePotro.language === "bn"
                                    ? "জনপ্রশাসন মন্ত্রণালয়"
                                    : "Ministry of Public Administration"}
                                </div>
                              </div>

                              <div className="flex justify-between gap-2 text-[10.5px] text-slate-700">
                                <span className="tabular-nums">
                                  <strong>{activePotro.language === "bn" ? "স্মারক:" : "Memo:"}</strong>{" "}
                                  {activePotro.smarokNo || `${activePotro.nothiNo}.[DRAFT]`}
                                </span>
                                <span className="tabular-nums">
                                  {activePotro.issueDateIso || activePotro.updatedAt.slice(0, 10)}
                                </span>
                              </div>

                              <div>
                                <strong>{activePotro.language === "bn" ? "বিষয়:" : "Subject:"}</strong>{" "}
                                {activePotro.subject}
                              </div>

                              <p className="leading-relaxed text-slate-700 whitespace-pre-wrap">
                                {stripHtmlToPlain(activePotro.bodyHtml)}
                              </p>

                              <div className="pt-4 flex justify-end">
                                <div className="text-center w-44 border-t border-slate-300 pt-1 text-[10.5px]">
                                  <div className="font-bold">
                                    {findPostHolder(activePotro.signatoryPostId)?.[
                                      activePotro.language === "bn" ? "nameBn" : "nameEn"
                                    ] || "Authorized Signatory"}
                                  </div>
                                  <div className="text-slate-500">
                                    {findPostHolder(activePotro.signatoryPostId)?.[
                                      activePotro.language === "bn"
                                        ? "designationBn"
                                        : "designationEn"
                                    ] || ""}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {rightTab === "GUARD" && (
              <div className="space-y-2.5">
                {linkedGuards.length === 0 ? (
                  <EmptyState
                    title={isBn ? "কোনো গার্ড ফাইল যুক্ত নেই" : "No Guard Files pinned"}
                    description={
                      isBn
                        ? "আইন, বিধি বা পরিপত্র পিন করে নোট লেখার সময় রেফারেন্স নিন।"
                        : "Pin relevant Acts, Rules, or Circulars for quick reference."
                    }
                  />
                ) : (
                  linkedGuards.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-lg border border-border/80 p-3.5 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">{g.title}</div>
                        <div className="text-[11px] text-muted-foreground tabular-nums mt-0.5">
                          {g.referenceNo} • {g.file ? `${(g.file.sizeBytes / 1024).toFixed(0)} KB` : isBn ? "ফাইল সংযুক্ত নেই" : "No file attached"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAssignFlag("GUARD", g.id)}
                        className="h-7 px-2.5 rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Flag className="size-3" />
                        {isBn ? "পতাকা" : "Flag"}
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {rightTab === "LINKED" && (
              <div className="space-y-2.5">
                {linkedNothis.length === 0 ? (
                  <EmptyState
                    icon={FolderGit2}
                    title={isBn ? "কোনো পার্ট বা সংযুক্ত নথি নেই" : "No Part or Linked Files"}
                    description={
                      isBn
                        ? "প্রাসঙ্গিক পার্ট ফাইল বা পূর্ববর্তী নথি এখানে প্রদর্শিত হবে।"
                        : "Part files or precedent Nothis linked here appear below."
                    }
                  />
                ) : (
                  linkedNothis.map((ln) => (
                    <button
                      key={ln.id}
                      type="button"
                      onClick={() => onNavigate(`/e-office/nothi/${ln.id}`)}
                      className="w-full text-left rounded-lg border border-border/80 p-3.5 hover:border-primary/40 hover:bg-primary/[0.02] transition-colors cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[9.5px] font-extrabold">
                          {ln.nothiType}
                        </span>
                        <span className="text-xs font-bold text-primary tabular-nums">
                          {ln.nothiNo}
                        </span>
                        <StatusPill status={ln.status} language={language} />
                      </div>
                      <div className="text-xs font-semibold text-foreground mt-1.5">
                        {ln.subject}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}

            {rightTab === "MOVEMENT" &&
              (nothi.movements.length === 0 ? (
                <EmptyState
                  title={isBn ? "কোনো গতিবিধি রেকর্ড নেই" : "No movements recorded yet"}
                  description={
                    isBn
                      ? "নথি প্রেরণ বা সিদ্ধান্তের প্রতিটি ধাপ এখানে লিপিবদ্ধ থাকে।"
                      : "Every forward, return, or approval step is logged here."
                  }
                />
              ) : (
                <MovementTimeline
                  compact
                  entries={nothi.movements.map((m) => ({
                    id: m.id,
                    fromName: m.fromName,
                    fromDesignation: m.fromDesignation,
                    toName: m.toName,
                    toDesignation: m.toDesignation,
                    action: m.action,
                    remark: m.remark,
                    createdAt: m.createdAt.slice(0, 16).replace("T", " "),
                    seen: Boolean(m.seenAt),
                    stayDuration: m.stayDurationMinutes
                      ? `${m.stayDurationMinutes}m`
                      : undefined,
                  }))}
                />
              ))}
          </div>
        </section>
      </div>

      {/* Park / Call-up Modal */}
      <ViewModal
        open={parkOpen}
        onOpenChange={setParkOpen}
        title={isBn ? "নথি স্থগিত ও কল-আপ তারিখ" : "Park Nothi / Set Call-up Date"}
        subtitle={`${nothi.nothiNo} • ${nothi.subject}`}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setParkOpen(false)}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handlePark}
              className="h-9 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {isBn ? "স্থগিত নিশ্চিত করুন" : "Confirm Park"}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-lg bg-card border border-border/80 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">Nothi No</span>
              <strong className="text-primary tabular-nums">{nothi.nothiNo}</strong>
            </div>
            <div>
              <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">Current Holder</span>
              <strong>{currentHolder?.nameEn || "—"}</strong>
            </div>
            <div>
              <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">Notes</span>
              <strong className="tabular-nums">{nothi.notes.length}</strong>
            </div>
            <div>
              <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">Days Open</span>
              <strong className="tabular-nums">{daysPending}d</strong>
            </div>
          </div>

          <div className="rounded-lg bg-card border border-border/80 p-4 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {[3, 7, 14, 30].map((d) => {
                const presetDate = new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCallUpDate(presetDate)}
                    className={`px-2.5 py-1 rounded-md border text-[10.5px] font-bold cursor-pointer transition-colors ${
                      callUpDate === presetDate
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/40 border-border text-foreground hover:bg-primary/10 hover:text-primary"
                    }`}
                  >
                    +{d} {isBn ? "দিন" : "days"} ({presetDate})
                  </button>
                );
              })}
            </div>
            <FormDateField
              label={isBn ? "কল-আপ তারিখ (পুনরায় তোলার দিন)" : "Call-up Date (Return to Inbox)"}
              required
              value={callUpDate}
              onChange={(e) => setCallUpDate(e.target.value)}
            />
          </div>
        </div>
      </ViewModal>

      <ConfirmDialog
        open={decisionConfirmOpen}
        onOpenChange={setDecisionConfirmOpen}
        variant={action === "REJECT" ? "destructive" : "default"}
        isLoading={submitting}
        title={
          action === "APPROVE"
            ? isBn ? "নথি অনুমোদন নিশ্চিত করুন" : "Confirm Nothi Approval"
            : action === "REJECT"
              ? isBn ? "নথি নামঞ্জুর নিশ্চিত করুন" : "Confirm Nothi Rejection"
              : isBn ? "নথি ফেরত পাঠানো নিশ্চিত করুন" : "Confirm Returning Nothi"
        }
        description={`${nothi.nothiNo} — ${nothi.subject}`}
        confirmLabel={
          action === "APPROVE"
            ? isBn ? "হ্যাঁ, অনুমোদন করুন" : "Yes, Approve"
            : action === "REJECT"
              ? isBn ? "হ্যাঁ, নামঞ্জুর করুন" : "Yes, Reject"
              : isBn ? "হ্যাঁ, ফেরত পাঠান" : "Yes, Return"
        }
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          setDecisionConfirmOpen(false);
          void handleSubmitNote();
        }}
      />

      <ConfirmDialog
        open={closeConfirmOpen}
        onOpenChange={setCloseConfirmOpen}
        title={isBn ? "নথি বন্ধ করার নিশ্চিতকরণ" : "Close Nothi?"}
        description={
          isBn
            ? `আপনি কি নিশ্চিত যে "${nothi.nothiNo}" নথিটি বন্ধ করতে চান? বন্ধ করার পর এটি আর্কাইভ শ্রেণিবিন্যাসের জন্য প্রস্তুত হবে।`
            : `Are you sure you want to close "${nothi.nothiNo}"? Closed files move to archive retention classification.`
        }
        confirmLabel={isBn ? "হ্যাঁ, বন্ধ করুন" : "Yes, Close Nothi"}
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        variant="destructive"
        onConfirm={() => {
          setCloseConfirmOpen(false);
          void handleClose();
        }}
      />
    </div>
  );
}
