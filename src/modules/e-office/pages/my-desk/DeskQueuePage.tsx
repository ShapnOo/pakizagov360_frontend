import { useMemo, useState } from "react";
import {
  Clock,
  Eye,
  FolderOpen,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import { SegmentFilter } from "@/components/shared/filter-card/SegmentFilter";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import {
  PriorityBadge,
  type PriorityLevel,
} from "@/components/shared/feedback/PriorityBadge";
import {
  StatusPill,
  type GenericStatus,
} from "@/components/shared/feedback/StatusPill";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { DakViewModal, NothiViewModal } from "@/modules/e-office/components/RecordViewModals";
import { DakForwardModal } from "@/modules/e-office/components/DakForwardModal";
import type { DakItem, NothiItem } from "@/modules/e-office/types/eOfficeTypes";
import { FormRadioGroup } from "@/components/shared/form/FormRadioGroup";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import { daysSince } from "@/modules/e-office/utils/slaCalculator";
import { getActiveDelegatedPostIds } from "@/modules/e-office/utils/delegation";

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  TOP_PRIORITY: 5,
  IMMEDIATE: 4,
  URGENT: 3,
  REMINDER: 2,
  ORDINARY: 1,
};
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type DeskQueueMode =
  | "INBOX"
  | "AWAITING_APPROVAL"
  | "RETURNED"
  | "DRAFTS"
  | "SENT"
  | "PARKED"
  | "DELEGATED";

interface DeskRow {
  id: string;
  entityType: "DAK" | "NOTHI" | "POTRO" | "UO" | "MEETING" | "ACTION" | "CC";
  refNo: string;
  subject: string;
  subtitle?: string;
  fromName: string;
  fromPost: string;
  dateIso: string;
  agingDays: number;
  priority: PriorityLevel;
  status: GenericStatus;
  callUpDate?: string;
  canPullBack?: boolean;
  targetRoute: string;
}

const MODE_META: Record<DeskQueueMode, { en: string; bn: string }> = {
  INBOX: { en: "Inbox", bn: "ইনবক্স" },
  AWAITING_APPROVAL: { en: "Awaiting My Approval", bn: "অনুমোদনের অপেক্ষায়" },
  RETURNED: { en: "Returned to Me", bn: "ফেরত আসা" },
  DRAFTS: { en: "My Drafts", bn: "আমার খসড়া" },
  SENT: { en: "Sent by Me", bn: "প্রেরিত" },
  PARKED: { en: "Parked & Follow-up", bn: "স্থগিত ও ফলো-আপ" },
  DELEGATED: { en: "Delegated / Acting", bn: "দায়িত্ব হস্তান্তর / অতিরিক্ত দায়িত্ব" },
};

interface DeskQueuePageProps {
  mode: DeskQueueMode;
  onNavigate: (to: string) => void;
}

export function DeskQueuePage({ mode, onNavigate }: DeskQueuePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const [filters, setFilters] = useState<Record<string, string>>({});
  const [delegationTab, setDelegationTab] = useState<"ACTING_FOR" | "BY_ME">("ACTING_FOR");
  const [deleteTarget, setDeleteTarget] = useState<DeskRow | null>(null);
  const [delegationOpen, setDelegationOpen] = useState(false);
  const [viewingDak, setViewingDak] = useState<DakItem | null>(null);
  const [forwardingDak, setForwardingDak] = useState<DakItem | null>(null);
  const [viewingNothi, setViewingNothi] = useState<NothiItem | null>(null);

  const openRowModal = (row: DeskRow) => {
    if (row.entityType === "DAK" || row.entityType === "CC") {
      const found = db.daks.find((d) => d.id === row.id);
      if (found) {
        setViewingDak(found);
        return;
      }
    }
    if (row.entityType === "NOTHI") {
      const found = db.nothis.find((n) => n.id === row.id);
      if (found) {
        setViewingNothi(found);
        return;
      }
    }
    onNavigate(row.targetRoute);
  };

  const [delType, setDelType] = useState("DELEGATION");
  const [delToUserId, setDelToUserId] = useState("");
  const [delStart, setDelStart] = useState("");
  const [delEnd, setDelEnd] = useState("");
  const [delScope, setDelScope] = useState("VIEW_AND_NOTE");
  const [delOrderRef, setDelOrderRef] = useState("");
  const [delReason, setDelReason] = useState("");
  const [bulkUnparkTarget, setBulkUnparkTarget] = useState<{
    rows: DeskRow[];
    clear: () => void;
  } | null>(null);
  const [unparkTarget, setUnparkTarget] = useState<DeskRow | null>(null);

  const rows = useMemo<DeskRow[]>(() => {
    const myPostId = profile.postId;
    const isAdmin = activeRole === "ADMIN" || activeRole === "SUPER_ADMIN";
    const todayIso = new Date().toISOString().slice(0, 10);
    const activeDelegatedPostIds = getActiveDelegatedPostIds(
      db.delegations,
      profile.userId,
      "ANY",
      todayIso,
    );
    const myVisiblePosts = new Set([myPostId, ...activeDelegatedPostIds]);

    if (mode === "INBOX") {
      const dakRows: DeskRow[] = db.daks
        .filter(
          (d) =>
            d.status === "IN_PROGRESS" &&
            (isAdmin || (d.assignedPostId ? myVisiblePosts.has(d.assignedPostId) : false)),
        )
        .map((d) => {
          const lastMv = d.movements[d.movements.length - 1];
          const isMasked = d.isSealed && !isAdmin && d.assignedPostId !== myPostId;
          const isDelegated = Boolean(
            !isAdmin && d.assignedPostId && d.assignedPostId !== myPostId && activeDelegatedPostIds.includes(d.assignedPostId),
          );
          return {
            id: d.id,
            entityType: "DAK",
            refNo: d.diaryNo,
            subject: isMasked
              ? isBn
                ? "সিলকৃত / গোপনীয় ডাক"
                : "Sealed / Confidential Correspondence"
              : d.subject,
            subtitle: isMasked
              ? isBn
                ? "সীমিত প্রবেশাধিকার"
                : "Authorized recipient only"
              : isDelegated
                ? `[Acting] ${d.senderOrg}`
                : d.senderOrg,
            fromName: isMasked ? (isBn ? "গোপনীয় প্রেরক" : "Restricted Sender") : lastMv?.fromName || d.senderName,
            fromPost: lastMv?.fromDesignation || d.category,
            dateIso: d.receivedDate,
            agingDays: daysSince(d.receivedDate),
            priority: d.priority,
            status: d.status,
            targetRoute: `/e-office/dak/${d.id}`,
          };
        });

      const ccDakRows: DeskRow[] = db.daks
        .filter(
          (d) =>
            d.status !== "CLOSED" &&
            d.status !== "NO_ACTION" &&
            d.ccPostIds.includes(myPostId) &&
            d.assignedPostId !== myPostId,
        )
        .map((d) => {
          return {
            id: d.id,
            entityType: "CC" as const,
            refNo: d.diaryNo,
            subject: d.subject,
            subtitle: `CC • ${d.senderOrg}`,
            fromName: d.senderName,
            fromPost: "Copy For Info",
            dateIso: d.receivedDate,
            agingDays: daysSince(d.receivedDate),
            priority: d.priority,
            status: d.status,
            targetRoute: `/e-office/dak/${d.id}`,
          };
        });

      const nothiRows: DeskRow[] = db.nothis
        .filter(
          (n) =>
            n.status === "RUNNING" &&
            (isAdmin || myVisiblePosts.has(n.currentHolderPostId)),
        )
        .map((n) => {
          const sender = findPostHolder(n.previousSenderPostId || n.createdByPostId);
          const isDelegated = Boolean(
            !isAdmin && n.currentHolderPostId !== myPostId && activeDelegatedPostIds.includes(n.currentHolderPostId),
          );
          return {
            id: n.id,
            entityType: "NOTHI" as const,
            refNo: n.nothiNo,
            subject: n.subject,
            subtitle: isDelegated ? "[Acting / Delegated]" : undefined,
            fromName: sender?.nameEn || "Section Office",
            fromPost: sender?.designationEn || "Desk",
            dateIso: n.createdAt.slice(0, 10),
            agingDays: daysSince(n.createdAt.slice(0, 10)),
            priority: n.priority,
            status: n.status,
            targetRoute: `/e-office/nothi/${n.id}`,
          };
        });

      const uoRows: DeskRow[] = db.uoNotes
        .filter(
          (u) =>
            u.status === "PENDING" &&
            (isAdmin || myVisiblePosts.has(u.toPostId)),
        )
        .map((u) => {
          const sender = findPostHolder(u.fromPostId);
          return {
            id: u.id,
            entityType: "UO",
            refNo: u.refNo,
            subject: u.subject,
            subtitle: "UO Note — Awaiting Reply",
            fromName: sender?.nameEn || "Section",
            fromPost: sender?.designationEn || "Officer",
            dateIso: u.createdAt.slice(0, 10),
            agingDays: daysSince(u.createdAt),
            priority: u.priority,
            status: u.status,
            targetRoute: `/e-office/noting/uo-notes?openId=${u.id}`,
          };
        });

      const meetingRows: DeskRow[] = db.meetings
        .filter(
          (m) =>
            (m.status === "UPCOMING" || m.status === "NOTICE_ISSUED") &&
            (isAdmin ||
              myVisiblePosts.has(m.chairPostId) ||
              m.attendeePostIds.some((pid) => myVisiblePosts.has(pid))),
        )
        .map((m) => {
          const chair = findPostHolder(m.chairPostId);
          return {
            id: m.id,
            entityType: "MEETING",
            refNo: m.noticeSmarokNo || m.meetingDate,
            subject: m.title,
            subtitle: `${m.meetingDate} • ${m.startTime} • ${m.venueOrLink}`,
            fromName: chair?.nameEn || "Chair",
            fromPost: chair?.designationEn || "Meeting Chair",
            dateIso: m.meetingDate,
            agingDays: Math.max(0, daysSince(m.meetingDate)),
            priority: "ORDINARY",
            status: "PENDING",
            targetRoute: `/e-office/meetings/upcoming?openId=${m.id}`,
          };
        });

      const actionRows: DeskRow[] = db.actionPoints
        .filter(
          (a) =>
            a.status !== "COMPLETED" &&
            (isAdmin || myVisiblePosts.has(a.responsiblePostId)),
        )
        .map((a) => ({
          id: a.id,
          entityType: "ACTION",
          refNo: `DUE ${a.deadline}`,
          subject: a.decisionText,
          subtitle: a.meetingTitle,
          fromName: findPostHolder(a.responsiblePostId)?.nameEn || "Officer",
          fromPost: "Action Point",
          dateIso: a.deadline,
          agingDays: daysSince(a.deadline),
          priority: a.priority,
          status: a.status,
          targetRoute: `/e-office/meetings/action-points?openId=${a.id}`,
        }));

      return [...nothiRows, ...dakRows, ...uoRows, ...actionRows, ...meetingRows, ...ccDakRows].sort(
        (a, b) =>
          PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
          b.agingDays - a.agingDays,
      );
    }

    if (mode === "AWAITING_APPROVAL") {
      const nothiRows: DeskRow[] = db.nothis
        .filter(
          (n) =>
            n.status === "AWAITING_APPROVAL" &&
            (isAdmin || myVisiblePosts.has(n.currentHolderPostId)),
        )
        .map((n) => {
          const sender = findPostHolder(n.previousSenderPostId || n.createdByPostId);
          return {
            id: n.id,
            entityType: "NOTHI" as const,
            refNo: n.nothiNo,
            subject: n.subject,
            fromName: sender?.nameEn || "Section Officer",
            fromPost: sender?.designationEn || "SAS",
            dateIso: n.createdAt.slice(0, 10),
            agingDays: daysSince(n.createdAt.slice(0, 10)),
            priority: n.priority,
            status: n.status,
            targetRoute: `/e-office/nothi/${n.id}`,
          };
        });

      const potroRows: DeskRow[] = db.potros
        .filter(
          (p) =>
            p.status === "AWAITING_APPROVAL" &&
            (isAdmin ||
              myVisiblePosts.has(p.approverPostId || p.signatoryPostId)),
        )
        .map((p) => {
          const creator = findPostHolder(p.createdByPostId);
          const linkedNothi = db.nothis.find((n) => n.id === p.nothiId);
          return {
            id: p.id,
            entityType: "POTRO",
            refNo: p.nothiNo,
            subject: p.subject,
            subtitle: p.potroType.replace(/_/g, " "),
            fromName: creator?.nameEn || "Drafter",
            fromPost: creator?.designationEn || "Section",
            dateIso: p.updatedAt.slice(0, 10),
            agingDays: daysSince(p.updatedAt),
            priority: linkedNothi?.priority || "ORDINARY",
            status: p.status,
            targetRoute: `/e-office/potro/awaiting-approval?openId=${p.id}`,
          };
        });

      return [...nothiRows, ...potroRows].sort(
        (a, b) =>
          PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
          b.agingDays - a.agingDays,
      );
    }

    if (mode === "RETURNED") {
      const today = new Date().toISOString().slice(0, 10);
      const delegatedFromIds = db.delegations
        .filter((d) => d.active && d.toUserId === profile.userId && d.startDate <= today && d.endDate >= today)
        .map((d) => d.fromPostId);
      return db.nothis
        .filter(
          (n) =>
            n.status === "RETURNED" &&
            (activeRole === "ADMIN" || activeRole === "SUPER_ADMIN" ||
              n.currentHolderPostId === myPostId ||
              delegatedFromIds.includes(n.currentHolderPostId)),
        )
        .map((n) => {
          const lastNote = n.notes[n.notes.length - 1];
          const sender = findPostHolder(n.previousSenderPostId || lastNote?.authorPostId);
          return {
            id: n.id,
            entityType: "NOTHI" as const,
            refNo: n.nothiNo,
            subject: n.subject,
            subtitle: lastNote?.decisionReason || "Returned for revision.",
            fromName: sender?.nameEn || "Approving Authority",
            fromPost: sender?.designationEn || "Officer",
            dateIso: n.createdAt.slice(0, 10),
            agingDays: daysSince(n.createdAt.slice(0, 10)),
            priority: n.priority,
            status: n.status,
            targetRoute: `/e-office/nothi/${n.id}`,
          };
        });
    }

    if (mode === "DRAFTS") {
      const potroDrafts: DeskRow[] = db.potros
        .filter(
          (p) =>
            p.status === "DRAFT" &&
            (isAdmin || p.createdByPostId === myPostId),
        )
        .map((p) => ({
          id: p.id,
          entityType: "POTRO",
          refNo: p.nothiNo,
          subject: p.subject,
          subtitle: p.potroType.replace(/_/g, " "),
          fromName: profile.nameEn,
          fromPost: profile.designationEn,
          dateIso: p.updatedAt.slice(0, 10),
          agingDays: daysSince(p.updatedAt),
          priority: "ORDINARY",
          status: p.status,
          targetRoute: `/e-office/potro/${p.id}`,
        }));

      const noteDrafts: DeskRow[] = db.nothis.flatMap((n) =>
        n.notes
          .filter((nt) => nt.status === "DRAFT" && (isAdmin || nt.authorPostId === myPostId))
          .map((nt) => ({
            id: `${n.id}-${nt.id}`,
            entityType: "NOTHI" as const,
            refNo: n.nothiNo,
            subject: `Draft Note #${nt.paragraphNo}: ${nt.contentHtml.slice(0, 80)}`,
            subtitle: n.subject,
            fromName: nt.authorName,
            fromPost: nt.authorDesignation,
            dateIso: nt.createdAt.slice(0, 10),
            agingDays: daysSince(nt.createdAt),
            priority: n.priority,
            status: "DRAFT" as GenericStatus,
            targetRoute: `/e-office/nothi/${n.id}`,
          })),
      );

      return [...potroDrafts, ...noteDrafts];
    }

    if (mode === "SENT") {
      return db.nothis
        .filter(
          (n) =>
            n.previousSenderPostId !== undefined &&
            (activeRole === "ADMIN" || activeRole === "SUPER_ADMIN" || n.previousSenderPostId === myPostId),
        )
        .map((n) => {
          const holder = findPostHolder(n.currentHolderPostId);
          const lastMv = n.movements[n.movements.length - 1];
          const canPullBack = Boolean(lastMv && !lastMv.seenAt && n.previousSenderPostId);
          return {
            id: n.id,
            entityType: "NOTHI" as const,
            refNo: n.nothiNo,
            subject: n.subject,
            subtitle: lastMv?.seenAt ? "Seen by recipient" : "Unseen — eligible for Pull Back",
            fromName: holder?.nameEn || "Recipient",
            fromPost: holder?.designationEn || "Officer",
            dateIso: n.lastMovedAt.slice(0, 10),
            agingDays: daysSince(n.lastMovedAt),
            priority: n.priority,
            status: n.status,
            canPullBack,
            targetRoute: `/e-office/nothi/${n.id}`,
          };
        });
    }

    if (mode === "PARKED") {
      const today = new Date().toISOString().slice(0, 10);
      const delegatedFromIds = db.delegations
        .filter((d) => d.active && d.toUserId === profile.userId && d.startDate <= today && d.endDate >= today)
        .map((d) => d.fromPostId);
      return db.nothis
        .filter(
          (n) =>
            n.status === "PARKED" &&
            (activeRole === "ADMIN" || activeRole === "SUPER_ADMIN" ||
              n.currentHolderPostId === myPostId ||
              delegatedFromIds.includes(n.currentHolderPostId)),
        )
        .map((n) => {
          const holder = findPostHolder(n.currentHolderPostId);
          return {
            id: n.id,
            entityType: "NOTHI" as const,
            refNo: n.nothiNo,
            subject: n.subject,
            fromName: holder?.nameEn || profile.nameEn,
            fromPost: holder?.designationEn || profile.designationEn,
            dateIso: n.createdAt.slice(0, 10),
            agingDays: daysSince(n.createdAt.slice(0, 10)),
            priority: n.priority,
            status: n.status,
            callUpDate: n.callUpDate || "",
            targetRoute: `/e-office/nothi/${n.id}`,
          };
        })
        .sort(
          (a, b) =>
            PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
            b.agingDays - a.agingDays,
        );
    }

    return [];
  }, [db, mode, activeRole, profile]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filters.entityType && r.entityType !== filters.entityType) return false;
      if (filters.priority && r.priority !== filters.priority) return false;
      if (filters.status && r.status !== filters.status) return false;
      if (filters.fromDate && r.dateIso < filters.fromDate) return false;
      if (filters.toDate && r.dateIso > filters.toDate) return false;
      return true;
    });
  }, [rows, filters]);

  const handlePullBack = (row: DeskRow) => {
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          nothis: curr.nothis.map((n) =>
            n.id === row.id
              ? {
                  ...n,
                  status: "RUNNING",
                  currentHolderPostId: n.previousSenderPostId || profile.postId,
                  lastMovedAt: new Date().toISOString(),
                }
              : n,
          ),
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "NOTHI_PULL_BACK",
          entityType: "NOTHI",
          entityRef: row.refNo,
          summary: "Pulled back Nothi before recipient acted.",
        },
      ),
    );
    toast.success(isBn ? "নথি পুনরায় আপনার ইনবক্সে ফিরিয়ে আনা হয়েছে।" : "Nothi pulled back to your Inbox.");
  };

  const handleUnpark = (row: DeskRow) => {
    updateMockDb((curr) => ({
      ...curr,
      nothis: curr.nothis.map((n) =>
        n.id === row.id ? { ...n, status: "RUNNING", callUpDate: undefined } : n,
      ),
    }));
    toast.success(isBn ? "নথি ইনবক্সে ফেরত নেওয়া হয়েছে।" : "Nothi unparked to Inbox.");
  };

  const handleDeleteDraft = () => {
    if (!deleteTarget) return;
    if (deleteTarget.entityType === "NOTHI" && deleteTarget.id.includes("-")) {
      const dashIdx = deleteTarget.id.indexOf("-");
      const nothiId = deleteTarget.id.slice(0, dashIdx);
      const noteId = deleteTarget.id.slice(dashIdx + 1);
      updateMockDb((curr) =>
        appendAuditLog(
          {
            ...curr,
            nothis: curr.nothis.map((n) =>
              n.id === nothiId
                ? { ...n, notes: n.notes.filter((nt) => nt.id !== noteId) }
                : n,
            ),
          },
          {
            actorUserId: profile.userId,
            actorPostId: profile.postId,
            actorName: profile.nameEn,
            actorDesignation: profile.designationEn,
            action: "NOTE_DRAFT_DELETED",
            entityType: "NOTHI",
            entityRef: deleteTarget.refNo,
            summary: `Deleted draft note (${noteId}).`,
          },
        ),
      );
    } else {
      updateMockDb((curr) => ({
        ...curr,
        potros: curr.potros.filter((p) => p.id !== deleteTarget.id),
      }));
    }
    toast.success(isBn ? "খসড়া মুছে ফেলা হয়েছে।" : "Draft deleted.");
    setDeleteTarget(null);
  };

  const handleSaveDelegation = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল দায়িত্ব হস্তান্তর তৈরি করতে পারবেন না।" : "Read-only role: Auditors cannot create delegations.");
      return;
    }
    if (!delToUserId) {
      toast.error(isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা নির্বাচন করুন।" : "Please select an acting officer.");
      return;
    }
    if (!delStart || !delEnd || delEnd < delStart) {
      toast.error(
        isBn
          ? "সঠিক শুরুর ও শেষের তারিখ নির্বাচন করুন।"
          : "Please select valid start and end dates (end date must be on or after start date).",
      );
      return;
    }
    if (!delOrderRef.trim()) {
      toast.error(
        isBn
          ? "অফিস আদেশ / অর্ডার রেফারেন্স নং আবশ্যক।"
          : "Official Order Reference No is required.",
      );
      return;
    }
    const hasOverlap = db.delegations.some(
      (d) =>
        d.active &&
        d.fromPostId === profile.postId &&
        d.startDate <= delEnd &&
        d.endDate >= delStart,
    );
    if (hasOverlap) {
      toast.error(
        isBn
          ? "এই তারিখসীমায় ইতোমধ্যে একটি সক্রিয় দায়িত্ব হস্তান্তর রয়েছে।"
          : "Blocked: this date window overlaps an existing active delegation.",
      );
      return;
    }
    if (!delReason.trim()) {
      toast.error(isBn ? "দায়িত্ব হস্তান্তরের কারণ লিখুন।" : "Please enter a reason.");
      return;
    }
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          delegations: [
            {
              id: `del-${Date.now()}`,
              type: delType as "DELEGATION" | "ADDITIONAL_CHARGE",
              fromPostId: profile.postId,
              toUserId: delToUserId,
              startDate: delStart,
              endDate: delEnd,
              scope: delScope as "FULL" | "VIEW_AND_NOTE" | "APPROVAL_EXCLUDED",
              orderRefNo: delOrderRef || undefined,
              reason: delReason.trim(),
              active: true,
            },
            ...curr.delegations,
          ],
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "DELEGATION_CREATED",
          entityType: "DELEGATION",
          entityRef: delOrderRef || delType,
          summary: `Created ${delType} from ${delStart} to ${delEnd}.`,
        },
      ),
    );
    toast.success(isBn ? "দায়িত্ব হস্তান্তর সংরক্ষিত হয়েছে।" : "Delegation saved successfully.");
    setDelegationOpen(false);
    setDelToUserId("");
    setDelStart("");
    setDelEnd("");
    setDelReason("");
    setDelOrderRef("");
  };

  const columns: DataTableColumn<DeskRow>[] = [
    {
      key: "refNo",
      label: isBn ? "রেফারেন্স নং" : "Reference No",
      sortable: true,
      accessor: (r) => r.refNo,
      render: (r) => (
        <span className="font-semibold text-primary inline-flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-[9px] font-extrabold text-primary">
            {r.entityType}
          </span>
          {r.refNo}
        </span>
      ),
    },
    {
      key: "subject",
      label: isBn ? "বিষয়" : "Subject",
      sortable: true,
      accessor: (r) => r.subject,
      render: (r) => (
        <div className="max-w-[290px]">
          <div className="font-bold text-foreground truncate">{r.subject}</div>
          {r.subtitle && (
            <div className="text-[10px] text-muted-foreground truncate mt-0.5">{r.subtitle}</div>
          )}
        </div>
      ),
    },
    {
      key: "from",
      label: mode === "SENT" ? (isBn ? "বর্তমান ধারক" : "Current Holder") : isBn ? "প্রেরক" : "From Officer",
      accessor: (r) => r.fromName,
      render: (r) => (
        <div className="leading-tight">
          <div className="text-[11px] font-bold text-foreground">{r.fromName}</div>
          <div className="text-[9.5px] text-muted-foreground">{r.fromPost}</div>
        </div>
      ),
    },
    {
      key: "date",
      label: mode === "PARKED" ? (isBn ? "কল-আপ তারিখ" : "Call-up Date") : isBn ? "তারিখ ও বয়স" : "Date & Aging",
      sortable: true,
      accessor: (r) => (mode === "PARKED" ? r.callUpDate : r.agingDays),
      render: (r) =>
        mode === "PARKED" ? (
          <span className="px-2 py-0.5 rounded-full bg-violet/15 text-violet text-[10px] font-bold tabular-nums">
            {r.callUpDate}
          </span>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground tabular-nums">{r.dateIso}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold tabular-nums inline-flex items-center gap-0.5 ${
                r.agingDays >= 15
                  ? "bg-destructive/15 text-destructive"
                  : r.agingDays >= 7
                    ? "bg-warning/15 text-amber-700 dark:text-warning"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              <Clock className="size-2.5" />
              {r.agingDays}d
            </span>
          </div>
        ),
    },
    {
      key: "priority",
      label: isBn ? "অগ্রাধিকার" : "Priority",
      sortable: true,
      accessor: (r) => PRIORITY_RANK[r.priority],
      render: (r) => <PriorityBadge priority={r.priority} language={language} />,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (r) => r.status,
      render: (r) => <StatusPill status={r.status} language={language} />,
    },
  ];

  const meta = MODE_META[mode];

  if (mode === "DELEGATED") {
    const delegationRows = db.delegations.filter((d) =>
      delegationTab === "ACTING_FOR"
        ? d.toUserId === profile.userId
        : d.fromPostId === profile.postId || activeRole === "ADMIN" || activeRole === "SUPER_ADMIN",
    );

    const delCols: DataTableColumn<(typeof delegationRows)[number]>[] = [
      {
        key: "type",
        label: isBn ? "ধরন" : "Type",
        accessor: (d) => d.type,
        render: (d) => (
          <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold">
            {d.type.replace(/_/g, " ")}
          </span>
        ),
      },
      {
        key: "from",
        label: isBn ? "হস্তান্তরকারী পদ" : "From Post",
        accessor: (d) => d.fromPostId,
        render: (d) => {
          const ph = findPostHolder(d.fromPostId);
          return <span className="font-bold text-foreground">{ph?.designationEn || d.fromPostId}</span>;
        },
      },
      {
        key: "to",
        label: isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা" : "Assigned To",
        accessor: (d) => d.toUserId,
        render: (d) => {
          const ph = db.postHolders.find((p) => p.userId === d.toUserId);
          return <span className="font-semibold text-foreground">{ph?.nameEn || d.toUserId}</span>;
        },
      },
      {
        key: "period",
        label: isBn ? "মেয়াদ" : "Period",
        accessor: (d) => d.startDate,
        render: (d) => (
          <span className="tabular-nums text-[11px] text-muted-foreground">
            {d.startDate} → {d.endDate}
          </span>
        ),
      },
      {
        key: "scope",
        label: isBn ? "পরিধি" : "Scope",
        accessor: (d) => d.scope,
        render: (d) => <span className="text-[11px] font-semibold">{d.scope.replace(/_/g, " ")}</span>,
      },
      {
        key: "status",
        label: isBn ? "অবস্থা" : "Status",
        accessor: (d) => (d.active ? "ACTIVE" : "CLOSED"),
        render: (d) => <StatusPill status={d.active ? "APPROVED" : "CLOSED"} language={language} />,
      },
    ];

    return (
      <div className="space-y-4">
        <PageHeader
          breadcrumbs={[
            { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
            { label: isBn ? "আমার ডেস্ক" : "My Desk" },
            { label: isBn ? meta.bn : meta.en },
          ]}
          statPills={[
            { label: isBn ? "সক্রিয়" : "Active", value: db.delegations.filter((d) => d.active).length, tone: "primary" },
          ]}
          primaryAction={
            activeRole !== "AUD"
              ? {
                  label: isBn ? "দায়িত্ব হস্তান্তর করুন" : "Setup Delegation",
                  icon: Plus,
                  onClick: () => setDelegationOpen(true),
                }
              : undefined
          }
        />

        <SegmentFilter
          value={delegationTab}
          onChange={setDelegationTab}
          options={[
            { value: "ACTING_FOR", label: isBn ? "অতিরিক্ত দায়িত্ব (অন্যের)" : "Acting For Others" },
            { value: "BY_ME", label: isBn ? "আমার হস্তান্তরকৃত" : "Delegated by Me" },
          ]}
        />

        <DataTable
          columns={delCols}
          data={delegationRows}
          exportFilename="delegations"
          emptyTitle={isBn ? "কোনো দায়িত্ব হস্তান্তর নেই" : "No delegations configured"}
          emptyDescription={isBn ? "উপরের বাটনে ক্লিক করে নতুন দায়িত্ব হস্তান্তর করুন।" : "Click Setup Delegation to assign acting charge."}
          rowActions={(d) => (
            <DataTableRowActions
              primary={{
                label: isBn ? "বাতিল করুন" : "Revoke Delegation",
                icon: Trash2,
                disabled: !d.active || activeRole === "AUD",
                onClick: () => {
                  if (activeRole === "AUD") {
                    toast.error(isBn ? "Viewer / Auditor রোল বাতিল করতে পারবেন না।" : "Read-only role: Auditors cannot revoke delegations.");
                    return;
                  }
                  updateMockDb((curr) =>
                    appendAuditLog(
                      {
                        ...curr,
                        delegations: curr.delegations.map((item) =>
                          item.id === d.id ? { ...item, active: false } : item,
                        ),
                      },
                      {
                        actorUserId: profile.userId,
                        actorPostId: profile.postId,
                        actorName: profile.nameEn,
                        actorDesignation: profile.designationEn,
                        action: "DELEGATION_REVOKED",
                        entityType: "DELEGATION",
                        entityRef: d.orderRefNo || d.id,
                        summary: `Revoked delegation assigned to ${d.toUserId}.`,
                      },
                    ),
                  );
                  toast.success(isBn ? "দায়িত্ব হস্তান্তর বাতিল হয়েছে।" : "Delegation revoked.");
                },
              }}
            />
          )}
        />

        <ViewModal
          open={delegationOpen}
          onOpenChange={setDelegationOpen}
          title={isBn ? "দায়িত্ব হস্তান্তর / অতিরিক্ত দায়িত্ব" : "Setup Delegation / Acting Charge"}
          subtitle={
            isBn
              ? "পদের দায়িত্ব অস্থায়ীভাবে অন্য কর্মকর্তাকে প্রদান করুন ও অনুমতির পরিধি নির্ধারণ করুন।"
              : "Temporarily assign desk authority to another officer with date bounds and explicit scope."
          }
          size="xl"
          footer={
            <>
              <button
                type="button"
                onClick={() => setDelegationOpen(false)}
                className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "বাতিল" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSaveDelegation}
                className="h-9 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
              >
                {isBn ? "হস্তান্তর সংরক্ষণ করুন" : "Save Delegation"}
              </button>
            </>
          }
        >
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-primary/[0.04] border border-primary/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-primary">
                  {isBn ? "হস্তান্তরকারী পদ:" : "From:"} {profile.designationEn}
                </span>
                <span className="text-muted-foreground">→</span>
                <span className="font-semibold text-foreground">
                  {delToUserId
                    ? db.postHolders.find((p) => p.userId === delToUserId)?.nameEn || delToUserId
                    : isBn ? "কর্মকর্তা নির্বাচিত হয়নি" : "Officer not selected"}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-card border border-border text-[10px] font-bold">
                {delScope.replace(/_/g, " ")}
              </span>
            </div>

            {delStart && delEnd && db.delegations.some(
              (d) =>
                d.active &&
                d.fromPostId === profile.postId &&
                d.startDate <= delEnd &&
                d.endDate >= delStart,
            ) && (
              <div className="rounded-lg border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-[11px] font-semibold text-destructive">
                {isBn
                  ? "ব্লকড: নির্বাচিত তারিখসীমা একটি সক্রিয় দায়িত্ব হস্তান্তরের সাথে ওভারল্যাপ করছে — তারিখ পরিবর্তন করুন।"
                  : "Blocked: this date window overlaps an existing active delegation. Choose a different range."}
              </div>
            )}

            <div className="rounded-lg bg-card border border-border/80 p-4 space-y-3.5">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground">
                {isBn ? "১. দায়িত্বের ধরন ও অনুমতির পরিধি" : "1. Charge Type & Permission Scope"}
              </div>
              <FormRadioGroup
                label={isBn ? "ধরন" : "Delegation Type"}
                name="delType"
                value={delType}
                onChange={setDelType}
                options={[
                  { value: "DELEGATION", label: isBn ? "দায়িত্ব হস্তান্তর (Leave / Tour)" : "Delegation (Leave / Tour)" },
                  { value: "ADDITIONAL_CHARGE", label: isBn ? "অতিরিক্ত দায়িত্ব (Acting Charge)" : "Additional Charge (Acting)" },
                ]}
              />
              <FormSelect
                label={isBn ? "অনুমতির পরিধি" : "Authority Scope"}
                required
                value={delScope}
                onChange={(e) => setDelScope(e.target.value)}
                options={[
                  { value: "VIEW_AND_NOTE", label: isBn ? "শুধু দেখা ও নোট লেখা (অনুমোদন নয়)" : "View & Note Only (No Approval)" },
                  { value: "APPROVAL_EXCLUDED", label: isBn ? "অনুমোদন ব্যতীত সব কার্যক্রম" : "Approval Excluded (Forward / Reply)" },
                  { value: "FULL", label: isBn ? "পূর্ণ ক্ষমতা (অনুমোদনসহ)" : "Full Charge (Includes Approval & Sign-off)" },
                ]}
              />
            </div>

            <div className="rounded-lg bg-card border border-border/80 p-4 space-y-3.5">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground">
                {isBn ? "২. কর্মকর্তা, সময়সীমা ও অফিস আদেশ" : "2. Officer, Date Window & Office Order"}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <FormSelect
                  label={isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা" : "Assign To Officer"}
                  required
                  value={delToUserId}
                  onChange={(e) => setDelToUserId(e.target.value)}
                  options={db.postHolders
                    .filter((p) => p.userId !== profile.userId)
                    .map((p) => ({ value: p.userId, label: `${p.nameEn} (${p.designationEn})` }))}
                />
                <FormInput
                  label={isBn ? "অফিস আদেশ নং" : "Office Order Ref No"}
                  required
                  value={delOrderRef}
                  onChange={(e) => setDelOrderRef(e.target.value)}
                  placeholder="ORD-2026-089"
                />
                <FormDateField
                  label={isBn ? "শুরুর তারিখ" : "Start Date"}
                  required
                  value={delStart}
                  onChange={(e) => setDelStart(e.target.value)}
                />
                <FormDateField
                  label={isBn ? "শেষ তারিখ" : "End Date"}
                  required
                  value={delEnd}
                  onChange={(e) => setDelEnd(e.target.value)}
                />
                <div className="md:col-span-2">
                  <FormTextarea
                    label={isBn ? "কারণ / মন্তব্য" : "Reason / Handover Notes"}
                    required
                    colSpan={1}
                    value={delReason}
                    onChange={(e) => setDelReason(e.target.value)}
                    placeholder={isBn ? "দাপ্তরিক সফর / ছুটি ও জরুরি নির্দেশনা..." : "Official tour / leave dates and handover instructions..."}
                  />
                </div>
              </div>
            </div>
          </div>
        </ViewModal>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "আমার ডেস্ক" : "My Desk" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[
          { label: isBn ? "মোট" : "Total", value: filteredRows.length, tone: "primary" },
          {
            label: isBn ? "জরুরি" : "Urgent",
            value: filteredRows.filter((r) => r.priority === "URGENT" || r.priority === "TOP_PRIORITY" || r.priority === "IMMEDIATE").length,
            tone: "destructive",
          },
        ]}
        primaryAction={
          mode === "INBOX" && activeRole !== "AUD"
            ? {
                label: isBn ? "ডাক নিবন্ধন" : "Register Dak",
                icon: Plus,
                onClick: () => onNavigate("/e-office/dak/register"),
              }
            : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Queue"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={rows.length}
        filteredCount={filteredRows.length}
        onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilters({})}
        defaultOpen={false}
        fields={[
          {
            key: "entityType",
            label: isBn ? "আইটেমের ধরন" : "Item Type",
            type: "select",
            options: [
              { value: "DAK", label: "Dak" },
              { value: "NOTHI", label: "Nothi" },
              { value: "POTRO", label: "Potro" },
              { value: "UO", label: "UO Note" },
              { value: "MEETING", label: "Meeting" },
              { value: "ACTION", label: "Action Point" },
              { value: "CC", label: "CC Dak" },
            ],
          },
          {
            key: "priority",
            label: isBn ? "অগ্রাধিকার" : "Priority",
            type: "select",
            options: [
              { value: "TOP_PRIORITY", label: "Top Priority" },
              { value: "IMMEDIATE", label: "Immediate" },
              { value: "URGENT", label: "Urgent" },
              { value: "ORDINARY", label: "Ordinary" },
            ],
          },
          {
            key: "status",
            label: isBn ? "অবস্থা" : "Status",
            type: "select",
            options: [
              { value: "RUNNING", label: "Running" },
              { value: "IN_PROGRESS", label: "In Progress" },
              { value: "AWAITING_APPROVAL", label: "Awaiting Approval" },
              { value: "RETURNED", label: "Returned" },
              { value: "PARKED", label: "Parked" },
            ],
          },
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
          { key: "toDate", label: isBn ? "তারিখ পর্যন্ত" : "To Date", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        selectable={mode === "PARKED" && activeRole !== "AUD"}
        bulkActions={
          mode === "PARKED" && activeRole !== "AUD"
            ? (selectedRows, clearSelection) => (
                <button
                  type="button"
                  onClick={() => setBulkUnparkTarget({ rows: selectedRows, clear: clearSelection })}
                  className="h-8 px-3 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="size-3" />
                  <span>{isBn ? "বাল্ক আনপার্ক" : "Bulk Unpark"}</span>
                </button>
              )
            : undefined
        }
        data={filteredRows}
        exportFilename={`my-desk-${mode.toLowerCase()}`}
        onRowClick={openRowModal}
        rowActions={(row) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "দেখুন" : "View",
              icon: Eye,
              onClick: () => openRowModal(row),
            }}
            secondary={
              mode === "SENT"
                ? {
                    label: isBn ? "ফিরিয়ে আনুন" : "Pull Back",
                    icon: RotateCcw,
                    disabled: !row.canPullBack,
                    onClick: () => handlePullBack(row),
                  }
                : mode === "PARKED" && activeRole !== "AUD"
                  ? {
                      label: isBn ? "ইনবক্সে নিন" : "Unpark",
                      icon: UserCheck,
                      onClick: () => setUnparkTarget(row),
                    }
                  : mode === "DRAFTS"
                    ? {
                        label: isBn ? "মুছুন" : "Delete",
                        icon: Trash2,
                        onClick: () => setDeleteTarget(row),
                      }
                    : row.entityType === "DAK"
                      ? {
                          label: isBn ? "প্রেরণ" : "Forward Dak",
                          icon: Send,
                          disabled: activeRole === "AUD",
                          onClick: () => {
                            const found = db.daks.find((d) => d.id === row.id);
                            if (found) setForwardingDak(found);
                          },
                        }
                      : {
                          label: isBn ? "নোটশিট খুলুন" : "Open Note Sheet",
                          icon: FolderOpen,
                          onClick: () => onNavigate(row.targetRoute),
                        }
            }
          />
        )}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={isBn ? "খসড়া মুছে ফেলবেন?" : "Delete Draft?"}
        description={
          deleteTarget
            ? `"${deleteTarget.subject}" will be permanently removed.`
            : undefined
        }
        variant="destructive"
        confirmLabel={isBn ? "মুছে ফেলুন" : "Delete"}
        onConfirm={handleDeleteDraft}
      />

      <DakViewModal
        dak={viewingDak}
        onClose={() => setViewingDak(null)}
        onForward={
          activeRole !== "AUD"
            ? (dak) => {
                setViewingDak(null);
                setForwardingDak(dak);
              }
            : undefined
        }
        onOpenFull={(id) => onNavigate(`/e-office/dak/${id}`)}
      />

      <DakForwardModal
        dak={forwardingDak}
        onClose={() => setForwardingDak(null)}
      />

      <NothiViewModal
        nothi={viewingNothi}
        onClose={() => setViewingNothi(null)}
        onOpenFull={(id) => onNavigate(`/e-office/nothi/${id}`)}
      />

      <ConfirmDialog
        open={Boolean(unparkTarget)}
        onOpenChange={(o) => !o && setUnparkTarget(null)}
        title={isBn ? "নথি আনপার্ক নিশ্চিত করুন" : "Confirm Unpark"}
        description={
          unparkTarget
            ? `${unparkTarget.refNo} — ${unparkTarget.subject}`
            : undefined
        }
        confirmLabel={isBn ? "হ্যাঁ, ইনবক্সে নিন" : "Yes, Unpark"}
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          if (!unparkTarget) return;
          handleUnpark(unparkTarget);
          setUnparkTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(bulkUnparkTarget)}
        onOpenChange={(o) => !o && setBulkUnparkTarget(null)}
        title={isBn ? "বাল্ক আনপার্ক নিশ্চিত করুন" : "Confirm Bulk Unpark"}
        description={
          bulkUnparkTarget
            ? isBn
              ? `${bulkUnparkTarget.rows.length} টি নথি ইনবক্সে ফিরিয়ে আনা হবে।`
              : `Return ${bulkUnparkTarget.rows.length} parked Nothi(s) back to Inbox?`
            : undefined
        }
        confirmLabel={isBn ? "হ্যাঁ, আনপার্ক করুন" : "Yes, Unpark"}
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          if (!bulkUnparkTarget) return;
          const { rows: targetRows, clear } = bulkUnparkTarget;
          const ids = new Set(targetRows.map((r) => r.id));
          updateMockDb((curr) =>
            appendAuditLog(
              {
                ...curr,
                nothis: curr.nothis.map((n) =>
                  ids.has(n.id) ? { ...n, status: "RUNNING", callUpDate: undefined } : n,
                ),
              },
              {
                actorUserId: profile.userId,
                actorPostId: profile.postId,
                actorName: profile.nameEn,
                actorDesignation: profile.designationEn,
                action: "NOTHI_BULK_UNPARKED",
                entityType: "NOTHI",
                entityRef: `${targetRows.length} Nothis`,
                summary: `Bulk unparked ${targetRows.length} Nothi(s) to Inbox.`,
              },
            ),
          );
          toast.success(
            isBn
              ? `${targetRows.length} টি নথি ইনবক্সে ফিরিয়ে আনা হয়েছে।`
              : `Unparked ${targetRows.length} Nothi(s) to Inbox.`,
          );
          clear();
          setBulkUnparkTarget(null);
        }}
      />
    </div>
  );
}
