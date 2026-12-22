import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Printer,
  RotateCcw,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { POTRO_TYPE_OPTIONS } from "@/modules/e-office/constants/eOfficeConstants";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { issuePotroJari } from "@/modules/e-office/services/eOfficeService";
import { updateMockDb, appendAuditLog } from "@/modules/e-office/services/mockDb";
import type { PotroItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type PotroListMode =
  | "DRAFTS"
  | "AWAITING_APPROVAL"
  | "AWAITING_JARI"
  | "ISSUED"
  | "FOLLOW_UP";

const MODE_META: Record<PotroListMode, { en: string; bn: string }> = {
  DRAFTS: { en: "Draft Potro", bn: "খসড়া পত্র" },
  AWAITING_APPROVAL: { en: "Awaiting Approval", bn: "অনুমোদনের অপেক্ষায়" },
  AWAITING_JARI: { en: "Approved — Awaiting Jari", bn: "জারির অপেক্ষায়" },
  ISSUED: { en: "Issued Potro", bn: "পত্রজারি রেজিস্টার" },
  FOLLOW_UP: { en: "Follow-up / Reminders", bn: "তাগিদ ও ফলো-আপ" },
};

interface PotroListPageProps {
  mode: PotroListMode;
  onNavigate: (to: string) => void;
}

export function PotroListPage({ mode, onNavigate }: PotroListPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [viewingPotro, setViewingPotro] = useState<PotroItem | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const openId = new URLSearchParams(window.location.search).get("openId");
    if (!openId) return;
    const found = db.potros.find((p) => p.id === openId);
    if (found) setViewingPotro(found);
  }, [db.potros]);
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [reviewActionMode, setReviewActionMode] = useState<"RETURN" | "REJECT" | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [approvalCondition, setApprovalCondition] = useState("");
  const [pendingConfirm, setPendingConfirm] = useState<{
    type: "APPROVE" | "JARI";
    potro: PotroItem;
  } | null>(null);
  const canDecidePotro =
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    activeRole === "AUTH" ||
    activeRole === "SO";

  const actor =
    db.postHolders.find((p) => p.postId === profile.postId) || db.postHolders[0];

  const baseRows = useMemo(() => {
    return db.potros.filter((p) => {
      if (mode === "DRAFTS") {
        return p.status === "DRAFT" || p.status === "RETURNED" || p.status === "REJECTED";
      }
      if (mode === "AWAITING_APPROVAL") return p.status === "AWAITING_APPROVAL";
      if (mode === "AWAITING_JARI") return p.status === "APPROVED_AWAITING_JARI";
      if (mode === "ISSUED") return p.status === "ISSUED";
      return p.status === "ISSUED" && Boolean(p.expectedReplyDate);
    });
  }, [db.potros, mode]);

  const rows = useMemo(() => {
    return baseRows.filter((p) => {
      if (filters.potroType && p.potroType !== filters.potroType) return false;
      if (filters.language && p.language !== filters.language) return false;
      if (filters.signatoryPostId && p.signatoryPostId !== filters.signatoryPostId) return false;
      if (filters.status && p.status !== filters.status) return false;
      if (filters.fromDate && (p.issueDateIso || p.updatedAt).slice(0, 10) < filters.fromDate) return false;
      return true;
    });
  }, [baseRows, filters]);

  const handleIssueJari = async (potro: PotroItem) => {
    if (
      !canDecidePotro ||
      (activeRole !== "SUPER_ADMIN" &&
        activeRole !== "ADMIN" &&
        potro.signatoryPostId &&
        potro.signatoryPostId !== actor.postId)
    ) {
      toast.error(
        isBn
          ? "শুধুমাত্র স্বাক্ষরকারী কর্মকর্তা বা অ্যাডমিন এই পত্র জারি করতে পারবেন।"
          : "Only the designated Signatory or Admin can issue (Jari) this letter.",
      );
      return;
    }
    if (potro.status !== "APPROVED_AWAITING_JARI") {
      toast.error(
        isBn
          ? "শুধুমাত্র অনুমোদিত পত্রই জারি করা যাবে।"
          : "Only approved letters can be issued (Jari).",
      );
      return;
    }
    const issued = await issuePotroJari(potro.id, actor);
    if (issued) {
      toast.success(
        isBn
          ? `পত্রজারি সম্পন্ন: ${issued.smarokNo}`
          : `Potro issued with Smarok No: ${issued.smarokNo}`,
      );
      setViewingPotro(issued);
    }
  };

  const isAssignedApprover = (p: PotroItem) =>
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    !p.approverPostId ||
    p.approverPostId === actor.postId;

  const handleApproveDraft = (potro: PotroItem) => {
    if (potro.status !== "AWAITING_APPROVAL") return;
    if (!canDecidePotro || !isAssignedApprover(potro)) {
      toast.error(
        isBn
          ? "আপনি এই খসড়ার নির্ধারিত অনুমোদনকারী নন।"
          : "You are not the designated approver for this Potro draft.",
      );
      return;
    }
    if (potro.createdByPostId === actor.postId) {
      toast.error(
        isBn
          ? "নিজের তৈরি খসড়া নিজে অনুমোদন করা যাবে না।"
          : "Self-approval blocked: you cannot approve your own draft.",
      );
      return;
    }
    const updated: PotroItem = {
      ...potro,
      status: "APPROVED_AWAITING_JARI",
      approvalCondition: approvalCondition.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          potros: curr.potros.map((p) => (p.id === potro.id ? updated : p)),
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: "POTRO_APPROVED",
          entityType: "POTRO",
          entityRef: potro.nothiNo,
          summary: `Approved Potro draft (${potro.potroType}) for Jari.`,
        },
      ),
    );
    setViewingPotro(updated);
    setApprovalCondition("");
    toast.success(
      isBn
        ? "পত্র অনুমোদিত হয়েছে — এখন জারির জন্য প্রস্তুত।"
        : "Potro approved — ready for Jari.",
    );
  };

  const handleReturnDraft = (potro: PotroItem) => {
    if (!canDecidePotro || !isAssignedApprover(potro)) {
      toast.error(
        isBn
          ? "আপনি এই খসড়া ফেরত পাঠানোর অনুমোদিত কর্মকর্তা নন।"
          : "Only the designated approver or Admin can return this draft.",
      );
      return;
    }
    if (potro.status !== "AWAITING_APPROVAL") return;
    if (!showReturnForm || reviewActionMode !== "RETURN") {
      setShowReturnForm(true);
      setReviewActionMode("RETURN");
      return;
    }
    const trimmed = returnReason.trim();
    if (trimmed.length < 5) {
      toast.error(
        isBn
          ? "ফেরত পাঠানোর কারণ কমপক্ষে ৫ অক্ষর লেখা আবশ্যক।"
          : "Please enter at least 5 characters before returning this draft.",
      );
      return;
    }
    const updated: PotroItem = {
      ...potro,
      status: "RETURNED",
      returnReason: trimmed,
      updatedAt: new Date().toISOString(),
    };
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          potros: curr.potros.map((p) => (p.id === potro.id ? updated : p)),
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: "POTRO_RETURNED",
          entityType: "POTRO",
          entityRef: potro.nothiNo,
          summary: `Returned Potro draft: ${trimmed}`,
        },
      ),
    );
    setViewingPotro(updated);
    setShowReturnForm(false);
    setReviewActionMode(null);
    setReturnReason("");
    toast.info(isBn ? "খসড়া সংশোধনের জন্য ফেরত পাঠানো হয়েছে।" : "Draft returned for revision.");
  };

  const handleRejectDraft = (potro: PotroItem) => {
    if (!canDecidePotro || !isAssignedApprover(potro)) {
      toast.error(
        isBn
          ? "আপনি এই খসড়া বাতিল করার অনুমোদিত কর্মকর্তা নন।"
          : "Only the designated approver or Admin can reject this draft.",
      );
      return;
    }
    if (potro.status !== "AWAITING_APPROVAL") return;
    if (potro.createdByPostId === actor.postId) {
      toast.error(
        isBn
          ? "নিজের খসড়া নিজে বাতিল করা যাবে না।"
          : "Self-rejection blocked: you cannot reject your own draft.",
      );
      return;
    }
    if (!showReturnForm || reviewActionMode !== "REJECT") {
      setShowReturnForm(true);
      setReviewActionMode("REJECT");
      return;
    }
    const trimmed = returnReason.trim();
    if (trimmed.length < 5) {
      toast.error(
        isBn
          ? "বাতিলের কারণ কমপক্ষে ৫ অক্ষর লেখা আবশ্যক।"
          : "Please enter at least 5 characters before rejecting this draft.",
      );
      return;
    }
    const updated: PotroItem = {
      ...potro,
      status: "REJECTED",
      returnReason: trimmed,
      updatedAt: new Date().toISOString(),
    };
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          potros: curr.potros.map((p) => (p.id === potro.id ? updated : p)),
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: "POTRO_REJECTED",
          entityType: "POTRO",
          entityRef: potro.nothiNo,
          summary: `Rejected Potro draft: ${trimmed}`,
        },
      ),
    );
    setViewingPotro(updated);
    setShowReturnForm(false);
    setReturnReason("");
    toast.error(isBn ? "খসড়া পত্র বাতিল (Rejected) করা হয়েছে।" : "Draft rejected and sent back.");
  };

  const handleSendReminder = (potro: PotroItem) => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল তাগিদপত্র তৈরি করতে পারবেন না।" : "Read-only role: Auditors cannot create reminder drafts.");
      return;
    }
    const nextCount = potro.remindersSent + 1;
    const reminderId = `potro-rem-${Date.now()}`;
    const reminderDraft: PotroItem = {
      id: reminderId,
      nothiId: potro.nothiId,
      nothiNo: potro.nothiNo,
      potroType: "REMINDER",
      language: potro.language,
      subject:
        potro.language === "bn"
          ? `তাগিদপত্র-${nextCount}: ${potro.subject}`
          : `Reminder-${nextCount}: ${potro.subject}`,
      referenceText: potro.smarokNo || potro.nothiNo,
      bodyHtml:
        potro.language === "bn"
          ? `<p>পূর্ববর্তী স্মারক নং ${potro.smarokNo || potro.nothiNo} (তারিখ: ${potro.issueDateIso || "—"}) এর প্রেক্ষিতে এখনো জবাব পাওয়া যায়নি। অনুগ্রহপূর্বক জরুরি ভিত্তিতে ব্যবস্থা গ্রহণের জন্য অনুরোধ করা হলো।</p>`
          : `<p>With reference to memo no. ${potro.smarokNo || potro.nothiNo} (dated ${potro.issueDateIso || "—"}), the requested reply has not yet been received. Kindly expedite compliance at the earliest.</p>`,
      recipientsTo: potro.recipientsTo.map((r, i) => ({
        ...r,
        id: `rem-to-${Date.now()}-${i}`,
      })),
      recipientsCc: potro.recipientsCc.map((r, i) => ({
        ...r,
        id: `rem-cc-${Date.now()}-${i}`,
      })),
      signatoryPostId: potro.signatoryPostId,
      attachmentIds: [],
      status: "DRAFT",
      version: 1,
      remindersSent: 0,
      reminderSourcePotroId: potro.id,
      readByPostIds: [],
      dispatchLogs: [],
      createdByPostId: actor.postId,
      updatedAt: new Date().toISOString(),
    };

    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          potros: [reminderDraft, ...curr.potros],
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: "POTRO_REMINDER_CREATED",
          entityType: "POTRO",
          entityRef: potro.smarokNo || potro.nothiNo,
          summary: `Created Reminder-${nextCount} draft referencing ${potro.smarokNo || potro.nothiNo}. Count updates upon Jari.`,
        },
      ),
    );
    toast.success(
      isBn
        ? `তাগিদপত্র #${nextCount} খসড়া তৈরি হয়েছে — জারি হলে গণনা বাড়বে।`
        : `Reminder #${nextCount} draft created — counter increments upon Jari.`,
    );
    onNavigate(`/e-office/potro/${reminderId}`);
  };

  const columns: DataTableColumn<PotroItem>[] = [
    {
      key: "ref",
      label: isBn ? "স্মারক / নথি নং" : "Smarok / Nothi No",
      sortable: true,
      accessor: (p) => p.smarokNo || p.nothiNo,
      render: (p) => (
        <span className="font-semibold text-primary tabular-nums">
          {p.smarokNo || p.nothiNo}
        </span>
      ),
    },
    {
      key: "potroType",
      label: isBn ? "পত্রের ধরন" : "Potro Type",
      sortable: true,
      accessor: (p) => p.potroType,
      render: (p) => (
        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
          {p.potroType.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "subject",
      label: isBn ? "বিষয়" : "Subject",
      sortable: true,
      accessor: (p) => p.subject,
      render: (p) => (
        <span className="font-bold text-foreground block max-w-[260px] truncate">
          {p.subject}
        </span>
      ),
    },
    {
      key: "signatory",
      label: isBn ? "স্বাক্ষরকারী" : "Signatory",
      accessor: (p) => findPostHolder(p.signatoryPostId)?.nameEn || "",
      render: (p) => {
        const sig = findPostHolder(p.signatoryPostId);
        return (
          <div className="leading-tight">
            <div className="text-[11px] font-bold text-foreground">
              {sig ? (isBn ? sig.nameBn : sig.nameEn) : "—"}
            </div>
            <div className="text-[9.5px] text-muted-foreground">
              {sig ? (isBn ? sig.designationBn : sig.designationEn) : ""}
            </div>
          </div>
        );
      },
    },
    ...(mode === "FOLLOW_UP"
      ? [
          {
            key: "replyDate",
            label: isBn ? "জবাবের শেষ তারিখ" : "Expected Reply",
            accessor: (p: PotroItem) => p.expectedReplyDate || "",
            render: (p: PotroItem) => (
              <span className="px-2 py-0.5 rounded-full bg-warning/15 text-amber-700 dark:text-warning text-[10px] font-bold tabular-nums">
                {p.expectedReplyDate || "—"}
              </span>
            ),
          } as DataTableColumn<PotroItem>,
          {
            key: "reminders",
            label: isBn ? "তাগিদ" : "Reminders",
            align: "center" as const,
            accessor: (p: PotroItem) => p.remindersSent,
            render: (p: PotroItem) => (
              <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-extrabold tabular-nums">
                {p.remindersSent}
              </span>
            ),
          } as DataTableColumn<PotroItem>,
        ]
      : []),
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (p) => p.status,
      render: (p) => <StatusPill status={p.status} language={language} />,
    },
  ];

  const meta = MODE_META[mode];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "পত্র ও জারি" : "Potro & Dispatch" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[{ label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" }]}
        primaryAction={
          activeRole !== "AUD"
            ? {
                label: isBn ? "নতুন খসড়া পত্র" : "New Draft Potro",
                icon: Plus,
                onClick: () => onNavigate("/e-office/potro/new"),
              }
            : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Potro Records"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={baseRows.length}
        filteredCount={rows.length}
        onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilters({})}
        defaultOpen={false}
        fields={[
          {
            key: "potroType",
            label: isBn ? "পত্রের ধরন" : "Potro Type",
            type: "select",
            options: POTRO_TYPE_OPTIONS.map((t) => ({
              value: t.value,
              label: isBn ? t.labelBn : t.labelEn,
            })),
          },
          {
            key: "language",
            label: isBn ? "ভাষা" : "Language",
            type: "select",
            options: [
              { value: "bn", label: isBn ? "বাংলা" : "Bangla" },
              { value: "en", label: isBn ? "ইংরেজি" : "English" },
            ],
          },
          {
            key: "signatoryPostId",
            label: isBn ? "স্বাক্ষরকারী" : "Signatory",
            type: "select",
            options: db.postHolders.map((p) => ({
              value: p.postId,
              label: isBn ? p.nameBn : p.nameEn,
            })),
          },
          ...(mode === "DRAFTS"
            ? [
                {
                  key: "status",
                  label: isBn ? "অবস্থা" : "Status",
                  type: "select" as const,
                  options: [
                    { value: "DRAFT", label: "Draft" },
                    { value: "RETURNED", label: "Returned" },
                    { value: "REJECTED", label: "Rejected" },
                  ],
                },
              ]
            : []),
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={rows}
        exportFilename={`potro-${mode.toLowerCase()}`}
        onRowClick={(p) => setViewingPotro(p)}
        rowActions={(p) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "প্রিভিউ" : "View Preview",
              icon: Eye,
              onClick: () => setViewingPotro(p),
            }}
            secondary={
              mode === "AWAITING_APPROVAL"
                ? {
                    label: isBn ? "অনুমোদন করুন" : "Approve Draft",
                    icon: CheckCircle2,
                    disabled:
                      !canDecidePotro ||
                      !isAssignedApprover(p) ||
                      p.createdByPostId === actor.postId,
                    onClick: () => setPendingConfirm({ type: "APPROVE", potro: p }),
                  }
                : mode === "AWAITING_JARI"
                  ? {
                      label: isBn ? "পত্রজারি করুন" : "Issue Potro (Jari)",
                      icon: Send,
                      onClick: () => setPendingConfirm({ type: "JARI", potro: p }),
                    }
                  : mode === "FOLLOW_UP"
                    ? {
                        label: isBn ? "তাগিদপত্র পাঠান" : "Send Reminder",
                        icon: BellRing,
                        onClick: () => handleSendReminder(p),
                      }
                    : p.status !== "ISSUED" && p.status !== "APPROVED_AWAITING_JARI"
                      ? {
                          label: isBn ? "সম্পাদনা" : "Edit Potro",
                          icon: Edit3,
                          onClick: () => onNavigate(`/e-office/potro/${p.id}`),
                        }
                      : undefined
            }
          />
        )}
      />

      {/* Official A4 View Modal */}
      <ViewModal
        open={Boolean(viewingPotro)}
        onOpenChange={(o) => {
          if (!o) {
            setViewingPotro(null);
            setShowReturnForm(false);
            setReturnReason("");
          }
        }}
        title={viewingPotro?.smarokNo || viewingPotro?.potroType.replace(/_/g, " ") || ""}
        subtitle={viewingPotro?.subject}
        badge={viewingPotro ? <StatusPill status={viewingPotro.status} language={language} /> : undefined}
        size="xl"
        footer={
          viewingPotro && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5 text-primary" />
                <span>{isBn ? "প্রিন্ট A4" : "Print A4"}</span>
              </button>
              {viewingPotro.status === "AWAITING_APPROVAL" && (
                <>
                  <button
                    type="button"
                    disabled={!canDecidePotro || !isAssignedApprover(viewingPotro)}
                    onClick={() => handleReturnDraft(viewingPotro)}
                    className="h-9 px-3.5 rounded-lg border border-amber-500/35 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>
                      {showReturnForm && reviewActionMode === "RETURN"
                        ? isBn ? "ফেরত নিশ্চিত করুন" : "Confirm Return"
                        : isBn ? "ফেরত পাঠান" : "Return"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!canDecidePotro || !isAssignedApprover(viewingPotro) || viewingPotro.createdByPostId === actor.postId}
                    onClick={() => handleRejectDraft(viewingPotro)}
                    className="h-9 px-3.5 rounded-lg border border-destructive/35 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <span>
                      {showReturnForm && reviewActionMode === "REJECT"
                        ? isBn ? "বাতিল নিশ্চিত" : "Confirm Reject"
                        : isBn ? "বাতিল" : "Reject"}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!canDecidePotro || !isAssignedApprover(viewingPotro) || viewingPotro.createdByPostId === actor.postId}
                    title={
                      !canDecidePotro
                        ? isBn
                          ? "এই রোলের অনুমোদনের অনুমতি নেই"
                          : "Your role cannot approve Potro drafts"
                        : viewingPotro.createdByPostId === actor.postId
                          ? isBn
                            ? "নিজের খসড়া নিজে অনুমোদন করা যাবে না"
                            : "Self-approval blocked"
                          : undefined
                    }
                    onClick={() => setPendingConfirm({ type: "APPROVE", potro: viewingPotro })}
                    className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>{isBn ? "অনুমোদন করুন" : "Approve Draft"}</span>
                  </button>
                </>
              )}
              {viewingPotro.status === "APPROVED_AWAITING_JARI" && (
                <button
                  type="button"
                  disabled={!canDecidePotro}
                  onClick={() => setPendingConfirm({ type: "JARI", potro: viewingPotro })}
                  className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Send className="size-3.5" />
                  <span>{isBn ? "পত্রজারি করুন" : "Issue Potro (Jari)"}</span>
                </button>
              )}
              {viewingPotro.status !== "ISSUED" && viewingPotro.status !== "APPROVED_AWAITING_JARI" && (
                <button
                  type="button"
                  onClick={() => {
                    const id = viewingPotro.id;
                    setViewingPotro(null);
                    onNavigate(`/e-office/potro/${id}`);
                  }}
                  className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{isBn ? "এডিটর খুলুন" : "Open Editor"}</span>
                  <ArrowRight className="size-3.5" />
                </button>
              )}
            </>
          )
        }
      >
        {viewingPotro && (
          <div className="space-y-4">
            {(viewingPotro.status === "RETURNED" || viewingPotro.status === "REJECTED") &&
              viewingPotro.returnReason && (
                <div
                  className={`rounded-lg border px-4 py-2.5 text-xs ${
                    viewingPotro.status === "REJECTED"
                      ? "border-destructive/35 bg-destructive/10 text-destructive"
                      : "border-rose/30 bg-rose/5 text-rose"
                  }`}
                >
                  <strong className="mr-1.5">
                    {viewingPotro.status === "REJECTED"
                      ? isBn
                        ? "বাতিলের কারণ:"
                        : "Rejection Reason:"
                      : isBn
                        ? "ফেরত পাঠানোর কারণ:"
                        : "Return Reason:"}
                  </strong>
                  <span>{viewingPotro.returnReason}</span>
                </div>
              )}
            {viewingPotro.approvalCondition && (
              <div className="rounded-lg border border-success/30 bg-success/10 px-4 py-2.5 text-xs text-foreground">
                <strong className="text-success mr-1.5">
                  {isBn ? "অনুমোদনের শর্ত / মন্তব্য:" : "Approval Condition / Remark:"}
                </strong>
                <span>{viewingPotro.approvalCondition}</span>
              </div>
            )}
            {showReturnForm && viewingPotro.status === "AWAITING_APPROVAL" && (
              <div className="rounded-lg border border-rose/30 bg-rose/5 p-3.5 space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-rose">
                  {reviewActionMode === "REJECT"
                    ? isBn
                      ? "বাতিলের কারণ (আবশ্যক, ন্যূনতম ৫ অক্ষর)"
                      : "Rejection Reason (Required, min 5 chars)"
                    : isBn
                      ? "ফেরত পাঠানোর কারণ (আবশ্যক, ন্যূনতম ৫ অক্ষর)"
                      : "Return Reason (Required, min 5 chars)"}
                </label>
                <textarea
                  rows={2}
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder={
                    isBn
                      ? "সংশোধনের নির্দেশনা লিখুন..."
                      : "Enter revision instructions for the drafter..."
                  }
                  className="w-full rounded-lg border border-rose/30 bg-card px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-rose/25"
                />
              </div>
            )}
            {viewingPotro.status === "AWAITING_APPROVAL" && canDecidePotro && isAssignedApprover(viewingPotro) && (
              <div className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {isBn ? "অনুমোদনের শর্ত / মন্তব্য (ঐচ্ছিক)" : "Approval Condition / Remark (Optional)"}
                </label>
                <input
                  value={approvalCondition}
                  onChange={(e) => setApprovalCondition(e.target.value)}
                  placeholder={
                    isBn
                      ? "যেমন: বিধি মোতাবেক বাজেট বরাদ্দ সাপেক্ষে অনুমোদিত..."
                      : "e.g., Approved subject to budget availability..."
                  }
                  className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
            )}
            <div className="a4-printable rounded-xl bg-white text-slate-900 border border-slate-200 p-7 shadow-sm space-y-5 text-xs">
            {viewingPotro.status !== "ISSUED" && (
              <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-widest text-amber-900">
                {viewingPotro.language === "bn"
                  ? "খসড়া — এখনো জারি করা হয়নি"
                  : `DRAFT • ${viewingPotro.status.replace(/_/g, " ")} — NOT YET ISSUED`}
              </div>
            )}
            <div className="text-center space-y-1 border-b border-slate-200 pb-4">
              <img
                src="/images/bangladesh-gov-logo.png"
                alt="Bangladesh Government"
                className="size-12 mx-auto object-contain"
              />
              <div className="text-sm font-extrabold">
                {viewingPotro.language === "bn"
                  ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার"
                  : "Government of the People's Republic of Bangladesh"}
              </div>
              <div className="text-[11px] font-semibold text-slate-600">
                {viewingPotro.language === "bn"
                  ? `${db.letterhead?.ministryBn || "জনপ্রশাসন মন্ত্রণালয়"} • ${db.letterhead?.wingBn || "প্রশাসন-১ শাখা"}`
                  : `${db.letterhead?.ministryEn || "Ministry of Public Administration"} • ${db.letterhead?.wingEn || "Administration-1 Section"}`}
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-[11px]">
              <div>
                <strong>{viewingPotro.language === "bn" ? "স্মারক নং:" : "Memo No:"}</strong>{" "}
                <span className="tabular-nums">
                  {viewingPotro.smarokNo || `${viewingPotro.nothiNo}.[DRAFT]`}
                </span>
              </div>
              <div className="text-right">
                {viewingPotro.issueDateIso ? (
                  <>
                    {viewingPotro.language === "bn" && viewingPotro.issueDateBangla && (
                      <div>{viewingPotro.issueDateBangla}</div>
                    )}
                    <div>{viewingPotro.issueDateIso}</div>
                  </>
                ) : (
                  <div className="italic text-slate-500">
                    {viewingPotro.language === "bn" ? "অজারিকৃত / খসড়া" : "Unissued / Draft"}
                  </div>
                )}
              </div>
            </div>

            {viewingPotro.recipientsTo.length > 0 && (
              <div className="space-y-0.5 text-[11px] text-slate-700">
                <div className="font-bold">{viewingPotro.language === "bn" ? "প্রাপক:" : "To:"}</div>
                {viewingPotro.recipientsTo.map((r) => (
                  <div key={r.id} className="pl-3">
                    {r.name}{r.organization ? `, ${r.organization}` : ""}
                  </div>
                ))}
              </div>
            )}

            <div>
              <strong>{viewingPotro.language === "bn" ? "বিষয়:" : "Subject:"}</strong>{" "}
              {viewingPotro.subject}
            </div>

            <div className="leading-relaxed space-y-2 min-h-[110px] whitespace-pre-wrap">
              {viewingPotro.bodyHtml
                .replace(/<\/p>\s*<p>/gi, "\n\n")
                .replace(/<[^>]*>/g, "")}
            </div>

            {viewingPotro.enclosureNames && viewingPotro.enclosureNames.length > 0 && (
              <div className="text-[10.5px] text-slate-700 pt-2">
                <strong className="text-slate-900">
                  {viewingPotro.language === "bn" ? "সংযুক্তি:" : "Enclosures:"}
                </strong>{" "}
                {viewingPotro.enclosureNames.join(", ")}
              </div>
            )}

            <div className="pt-6 flex justify-end">
              <div className="text-center w-56 space-y-0.5">
                <div className="text-[10.5px] italic text-slate-600 mb-5">
                  {viewingPotro.language === "bn" ? "আদেশক্রমে," : "By order of the authority,"}
                </div>
                <div className="border-t border-slate-400 pt-1.5 font-extrabold">
                  {findPostHolder(viewingPotro.signatoryPostId)?.[
                    viewingPotro.language === "bn" ? "nameBn" : "nameEn"
                  ] || "Authorized Signatory"}
                </div>
                <div className="text-[10.5px] text-slate-600">
                  {findPostHolder(viewingPotro.signatoryPostId)?.[
                    viewingPotro.language === "bn" ? "designationBn" : "designationEn"
                  ] || ""}
                </div>
              </div>
            </div>

            {viewingPotro.recipientsCc.length > 0 && (
              <div className="pt-3 border-t border-slate-200 space-y-0.5 text-[10.5px] text-slate-700">
                <div className="font-bold">
                  {viewingPotro.language === "bn"
                    ? "অনুলিপি (সদয় অবগতি ও প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য):"
                    : "Copy forwarded for kind information & necessary action (CC):"}
                </div>
                {viewingPotro.recipientsCc.map((r, i) => (
                  <div key={r.id} className="pl-3">
                    {i + 1}. {r.name}{r.organization ? `, ${r.organization}` : ""}
                  </div>
                ))}
              </div>
            )}
            <PrintMetaFooter classification={viewingPotro.status} />
          </div>
          </div>
        )}
      </ViewModal>

      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        onOpenChange={(o) => !o && setPendingConfirm(null)}
        title={
          pendingConfirm?.type === "JARI"
            ? isBn ? "পত্রজারি নিশ্চিতকরণ" : "Issue Official Potro (Jari)?"
            : isBn ? "খসড়া পত্র অনুমোদন" : "Approve Potro Draft?"
        }
        description={
          pendingConfirm?.type === "JARI"
            ? isBn
              ? `"${pendingConfirm.potro.subject}" পত্রটিতে স্থায়ী স্মারক নম্বর যুক্ত হবে এবং এটি সম্পাদনা-লক হয়ে যাবে।`
              : `"${pendingConfirm.potro.subject}" will be assigned a permanent Smarok number and locked from editing. This cannot be undone.`
            : pendingConfirm
              ? isBn
                ? `"${pendingConfirm.potro.subject}" পত্রটি অনুমোদনের পর জারির জন্য প্রস্তুত হবে।`
                : `"${pendingConfirm.potro.subject}" will be marked Approved and locked for official Potrojari.`
              : undefined
        }
        confirmLabel={
          pendingConfirm?.type === "JARI"
            ? isBn ? "হ্যাঁ, জারি করুন" : "Yes, Issue Potro"
            : isBn ? "হ্যাঁ, অনুমোদন করুন" : "Yes, Approve"
        }
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          const target = pendingConfirm;
          setPendingConfirm(null);
          if (!target) return;
          if (target.type === "APPROVE") handleApproveDraft(target.potro);
          else void handleIssueJari(target.potro);
        }}
      />
    </div>
  );
}
