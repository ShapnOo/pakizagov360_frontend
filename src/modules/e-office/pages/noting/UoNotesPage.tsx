import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, Plus, Printer, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { SegmentFilter } from "@/components/shared/filter-card/SegmentFilter";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { PriorityBadge, type PriorityLevel } from "@/components/shared/feedback/PriorityBadge";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PRIORITY_OPTIONS } from "@/modules/e-office/constants/eOfficeConstants";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import type { UoNoteItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface UoNotesPageProps {
  onNavigate: (to: string) => void;
}

export function UoNotesPage({ onNavigate }: UoNotesPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const [tab, setTab] = useState<"ALL" | "SENT" | "RECEIVED">("ALL");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [viewingUo, setViewingUo] = useState<UoNoteItem | null>(null);
  const [replyText, setReplyText] = useState("");
  const [linkedNothiId, setLinkedNothiId] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const openId = new URLSearchParams(window.location.search).get("openId");
    if (!openId) return;
    const found = db.uoNotes.find((u) => u.id === openId);
    if (found) {
      setViewingUo(found);
      setReplyText(found.replyText || "");
    }
  }, [db.uoNotes]);

  const [subject, setSubject] = useState("");
  const [toSectionId, setToSectionId] = useState("");
  const [toPostId, setToPostId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<PriorityLevel>("ORDINARY");
  const [queryText, setQueryText] = useState("");

  const rows = useMemo(
    () =>
      db.uoNotes.filter((u) => {
        if (tab === "SENT") return u.fromPostId === profile.postId;
        if (tab === "RECEIVED") return u.toPostId === profile.postId;
        return true;
      }),
    [db.uoNotes, tab, profile.postId],
  );

  const filteredRows = useMemo(() => {
    return rows.filter((u) => {
      if (filters.status && u.status !== filters.status) return false;
      if (filters.priority && u.priority !== filters.priority) return false;
      if (filters.fromSectionId && u.fromSectionId !== filters.fromSectionId) return false;
      if (filters.toSectionId && u.toSectionId !== filters.toSectionId) return false;
      return true;
    });
  }, [rows, filters]);

  const handleCreate = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল নতুন ইউ.ও. নোট তৈরি করতে পারবেন না।" : "Read-only role: Auditors cannot create UO Notes.");
      return;
    }
    if (!toSectionId || !toPostId) {
      toast.error(isBn ? "প্রাপক শাখা ও কর্মকর্তা নির্বাচন করুন।" : "Please select recipient section and officer.");
      return;
    }
    if (toPostId === profile.postId) {
      toast.error(
        isBn
          ? "নিজের কাছে ইউ.ও. নোট পাঠানো যাবে না।"
          : "You cannot send a UO Note to yourself.",
      );
      return;
    }
    const targetHolder = db.postHolders.find((p) => p.postId === toPostId);
    if (targetHolder && targetHolder.sectionId !== toSectionId) {
      toast.error(
        isBn
          ? "নির্বাচিত কর্মকর্তা ওই শাখার নন — অনুগ্রহ করে মিলিয়ে নিন।"
          : "Selected officer does not belong to the chosen target section.",
      );
      return;
    }
    if (!subject.trim() || !queryText.trim()) {
      toast.error("Subject and query text are required.");
      return;
    }
    const actorPost = db.postHolders.find((p) => p.postId === profile.postId);
    const newUo: UoNoteItem = {
      id: `uo-${Date.now()}`,
      refNo: `UO-2026-${String(db.uoNotes.length + 15).padStart(3, "0")}`,
      subject: subject.trim(),
      fromSectionId: actorPost?.sectionId || "sec-admin-1",
      fromPostId: profile.postId,
      toSectionId,
      toPostId,
      priority,
      dueDate: dueDate || undefined,
      queryText: queryText.trim(),
      linkedNothiId: linkedNothiId || undefined,
      status: "PENDING",
      createdAt: new Date().toISOString(),
    };
    updateMockDb((curr) =>
      appendAuditLog(
        { ...curr, uoNotes: [newUo, ...curr.uoNotes] },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "UO_NOTE_CREATED",
          entityType: "UO_NOTE",
          entityRef: newUo.refNo,
          summary: `Created UO Note: ${newUo.subject}`,
        },
      ),
    );
    toast.success(`UO Note created: ${newUo.refNo}`);
    setCreateOpen(false);
    setSubject("");
    setToSectionId("");
    setToPostId("");
    setLinkedNothiId("");
    setQueryText("");
  };

  const canActOnUo = (uo: UoNoteItem) =>
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    uo.toPostId === profile.postId;

  const handleReplyAction = async (status: "COMPLETED" | "RETURNED") => {
    if (!viewingUo) return;
    if (!canActOnUo(viewingUo)) {
      toast.error(
        isBn
          ? "শুধুমাত্র নির্ধারিত প্রাপক কর্মকর্তা বা অ্যাডমিন এই ইউ.ও. নোটে উত্তর দিতে পারবেন।"
          : "Only the recipient officer or Admin can reply to or return this UO Note.",
      );
      return;
    }
    if (replyText.trim().length < 5) {
      toast.error(
        isBn
          ? "উত্তর বা মন্তব্য কমপক্ষে ৫ অক্ষর লিখুন।"
          : "Please enter at least 5 characters for your reply or remark.",
      );
      return;
    }
    const ok = await confirm({
      title: status === "COMPLETED" ? "Complete & reply to this UO Note?" : "Return this UO Note?",
      confirmLabel: status === "COMPLETED" ? "Yes, Complete" : "Yes, Return",
      variant: status === "RETURNED" ? "destructive" : "default",
    });
    if (!ok) return;
    const updated: UoNoteItem = {
      ...viewingUo,
      replyText: replyText.trim(),
      status,
    };
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          uoNotes: curr.uoNotes.map((u) => (u.id === viewingUo.id ? updated : u)),
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: `UO_NOTE_${status}`,
          entityType: "UO_NOTE",
          entityRef: viewingUo.refNo,
          summary: `${status} UO Note with reply.`,
        },
      ),
    );
    toast.success(status === "COMPLETED" ? "UO Note completed." : "UO Note returned.");
    setViewingUo(updated);
    setReplyText("");
  };

  const columns: DataTableColumn<UoNoteItem>[] = [
    {
      key: "refNo",
      label: isBn ? "ইউ.ও. নং" : "UO Ref",
      sortable: true,
      accessor: (u) => u.refNo,
      render: (u) => <span className="font-semibold text-primary tabular-nums">{u.refNo}</span>,
    },
    {
      key: "subject",
      label: isBn ? "বিষয়" : "Subject",
      accessor: (u) => u.subject,
      render: (u) => <span className="font-bold text-foreground block max-w-[260px] truncate">{u.subject}</span>,
    },
    {
      key: "from",
      label: isBn ? "প্রেরক" : "From",
      accessor: (u) => findPostHolder(u.fromPostId)?.nameEn || "",
      render: (u) => <span>{findPostHolder(u.fromPostId)?.designationEn || "—"}</span>,
    },
    {
      key: "to",
      label: isBn ? "প্রাপক" : "To",
      accessor: (u) => findPostHolder(u.toPostId)?.nameEn || "",
      render: (u) => <span>{findPostHolder(u.toPostId)?.designationEn || "—"}</span>,
    },
    {
      key: "priority",
      label: isBn ? "অগ্রাধিকার" : "Priority",
      accessor: (u) => u.priority,
      render: (u) => <PriorityBadge priority={u.priority} language={language} />,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (u) => u.status,
      render: (u) => <StatusPill status={u.status} language={language} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "নোট ও অনুমোদন" : "Noting & Approval" },
          { label: isBn ? "ইউ.ও. নোট" : "UO Notes" },
        ]}
        statPills={[{ label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" }]}
        primaryAction={
          activeRole !== "AUD"
            ? {
                label: isBn ? "নতুন ইউ.ও. নোট" : "New UO Note",
                icon: Plus,
                onClick: () => setCreateOpen(true),
              }
            : undefined
        }
      />

      <SegmentFilter
        value={tab}
        onChange={setTab}
        options={[
          { value: "ALL", label: isBn ? "সকল" : "All" },
          { value: "SENT", label: isBn ? "প্রেরিত" : "Sent" },
          { value: "RECEIVED", label: isBn ? "প্রাপ্ত" : "Received" },
        ]}
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter UO Notes"}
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
            key: "status",
            label: isBn ? "অবস্থা" : "Status",
            type: "select",
            options: [
              { value: "PENDING", label: "Pending" },
              { value: "RETURNED", label: "Returned" },
              { value: "COMPLETED", label: "Completed" },
            ],
          },
          {
            key: "priority",
            label: isBn ? "অগ্রাধিকার" : "Priority",
            type: "select",
            options: PRIORITY_OPTIONS.map((p) => ({
              value: p.value,
              label: isBn ? p.labelBn : p.labelEn,
            })),
          },
          {
            key: "fromSectionId",
            label: isBn ? "প্রেরক শাখা" : "From Section",
            type: "select",
            options: db.organogram
              .filter((o) => o.level === "SECTION")
              .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn })),
          },
          {
            key: "toSectionId",
            label: isBn ? "প্রাপক শাখা" : "To Section",
            type: "select",
            options: db.organogram
              .filter((o) => o.level === "SECTION")
              .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn })),
          },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename="uo-notes"
        onRowClick={(u) => {
          setViewingUo(u);
          setReplyText(u.replyText || "");
        }}
        rowActions={(u) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "দেখুন ও উত্তর" : "View & Reply",
              icon: Eye,
              onClick: () => {
                setViewingUo(u);
                setReplyText(u.replyText || "");
              },
            }}
          />
        )}
      />

      <ViewModal
        open={Boolean(viewingUo)}
        onOpenChange={(o) => !o && setViewingUo(null)}
        title={viewingUo?.refNo || ""}
        subtitle={viewingUo?.subject}
        badge={viewingUo ? <StatusPill status={viewingUo.status} language={language} /> : undefined}
        size="xl"
        footer={
          viewingUo && viewingUo.status === "PENDING" && canActOnUo(viewingUo) ? (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5 text-primary" />
                <span>{isBn ? "প্রিন্ট" : "Print"}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingUo(null)}
                className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => handleReplyAction("RETURNED")}
                className="h-9 px-3.5 rounded-lg border border-rose/30 text-rose hover:bg-rose/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                <span>{isBn ? "ফেরত পাঠান" : "Return"}</span>
              </button>
              <button
                type="button"
                onClick={() => handleReplyAction("COMPLETED")}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="size-3.5" />
                <span>{isBn ? "উত্তর ও সম্পন্ন" : "Reply & Complete"}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setViewingUo(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "বন্ধ করুন" : "Close"}
            </button>
          )
        }
      >
        {viewingUo && (() => {
          const fromHolder = findPostHolder(viewingUo.fromPostId);
          const toHolder = findPostHolder(viewingUo.toPostId);
          const fromSec = db.organogram.find((o) => o.id === viewingUo.fromSectionId);
          const toSec = db.organogram.find((o) => o.id === viewingUo.toSectionId);
          const linkedNothi = viewingUo.linkedNothiId
            ? db.nothis.find((n) => n.id === viewingUo.linkedNothiId)
            : undefined;
          const uoAudit = db.auditLogs.filter((l) => l.entityRef === viewingUo.refNo);

          return (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge priority={viewingUo.priority} language={language} />
                <span className="px-2.5 py-0.5 rounded-full bg-card border border-border text-[10px] font-bold text-muted-foreground tabular-nums">
                  {isBn ? "তৈরি:" : "Created:"} {viewingUo.createdAt.slice(0, 16).replace("T", " ")}
                </span>
                <span className="ml-auto text-[10px] font-semibold text-muted-foreground tabular-nums">
                  ID: {viewingUo.id}
                </span>
              </div>

              <div className="rounded-lg bg-card border border-border/80 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border/70">
                <div className="p-4 space-y-1">
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "প্রেরক শাখা ও কর্মকর্তা" : "Originating Desk (From)"}
                  </span>
                  <div className="font-extrabold text-foreground">
                    {fromHolder ? (isBn ? fromHolder.nameBn : fromHolder.nameEn) : viewingUo.fromPostId}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {fromHolder ? `${isBn ? fromHolder.designationBn : fromHolder.designationEn} • ${fromHolder.email}` : ""}
                  </div>
                  <div className="text-[11px] font-semibold text-primary pt-1">
                    {fromSec ? (isBn ? fromSec.nameBn : fromSec.nameEn) : viewingUo.fromSectionId}
                  </div>
                </div>

                <div className="p-4 space-y-1">
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-muted-foreground block">
                    {isBn ? "প্রাপক শাখা ও কর্মকর্তা" : "Recipient Desk (To)"}
                  </span>
                  <div className="font-extrabold text-foreground">
                    {toHolder ? (isBn ? toHolder.nameBn : toHolder.nameEn) : viewingUo.toPostId}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {toHolder ? `${isBn ? toHolder.designationBn : toHolder.designationEn} • ${toHolder.email}` : ""}
                  </div>
                  <div className="text-[11px] font-semibold text-[#006A4E] dark:text-emerald-400 pt-1">
                    {toSec ? (isBn ? toSec.nameBn : toSec.nameEn) : viewingUo.toSectionId}
                  </div>
                </div>
              </div>

              {linkedNothi && (
                <div className="rounded-lg border border-primary/20 bg-primary/[0.03] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[9.5px] uppercase font-bold tracking-wider text-primary block">
                      {isBn ? "সংযুক্ত নথি" : "Linked Nothi"}
                    </span>
                    <div className="font-bold text-foreground truncate">
                      <span className="text-primary tabular-nums">{linkedNothi.nothiNo}</span> — {linkedNothi.subject}
                    </div>
                  </div>
                  <StatusPill status={linkedNothi.status} language={language} />
                </div>
              )}

              <div className="rounded-lg bg-card border border-border/80 p-4 space-y-1.5">
                <div className="text-[10px] uppercase font-extrabold tracking-wider text-muted-foreground">
                  {isBn ? "প্রশ্ন / আন্তঃশাখা নোট" : "Inter-Section Query / Note"}
                </div>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">{viewingUo.queryText}</p>
              </div>

              {viewingUo.replyText && viewingUo.status !== "PENDING" ? (
                <div className="rounded-lg bg-success/8 border border-success/25 p-4 space-y-1.5">
                  <div className="text-[10px] uppercase font-extrabold tracking-wider text-success">
                    {isBn ? "প্রাপ্ত উত্তর / মতামত" : "Official Reply / Opinion"}
                  </div>
                  <p className="text-foreground leading-relaxed whitespace-pre-wrap">{viewingUo.replyText}</p>
                </div>
              ) : canActOnUo(viewingUo) ? (
                <div className="rounded-lg bg-card border border-primary/25 p-4">
                  <FormTextarea
                    label={isBn ? "উত্তর / মতামত" : "Reply / Opinion"}
                    required
                    colSpan={1}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={isBn ? "শাখার মতামত বা নিশ্চিতকরণ লিখুন..." : "Write section opinion, budget confirmation, or vetting note..."}
                  />
                </div>
              ) : (
                <div className="rounded-lg bg-muted/40 border border-border p-3 text-muted-foreground">
                  {isBn
                    ? "শুধুমাত্র নির্ধারিত প্রাপক কর্মকর্তা বা অ্যাডমিন এই ইউ.ও. নোটে উত্তর দিতে পারবেন।"
                    : "Read-only: only the designated recipient officer or Admin can reply to this UO Note."}
                </div>
              )}

              {uoAudit.length > 0 && (
                <div className="rounded-lg bg-card border border-border/80 overflow-hidden">
                  <div className="px-4 py-2 border-b border-border/70 bg-muted/35 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    {isBn ? `অডিট ট্রেইল (${uoAudit.length})` : `Audit Trail (${uoAudit.length})`}
                  </div>
                  <div className="p-3 space-y-1.5">
                    {uoAudit.map((log) => (
                      <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-muted/20 rounded-md px-3 py-2">
                        <span>
                          <strong className="text-foreground">{log.actorName}</strong> — {log.summary}
                        </span>
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                          {log.timestamp.slice(0, 16).replace("T", " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </ViewModal>

      <ViewModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={isBn ? "নতুন ইউ.ও. নোট তৈরি" : "Create Unofficial (UO) Note"}
        subtitle={
          isBn
            ? "আন্তঃশাখা মতামত, বাজেট নিশ্চিতকরণ বা আইনি যাচাইয়ের জন্য আনুষ্ঠানিক নোট প্রেরণ করুন।"
            : "Send a structured inter-section reference for opinion, budget confirmation, or legal vetting."
        }
        size="2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleCreate}
              className="h-9 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="size-3.5" />
              <span>{isBn ? "ইউ.ও. নোট প্রেরণ করুন" : "Send UO Note"}</span>
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {/* Live Summary Strip */}
          <div className="rounded-lg bg-primary/[0.04] border border-primary/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-extrabold text-primary tabular-nums">
                UO-2026-{String(db.uoNotes.length + 15).padStart(3, "0")}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="font-semibold text-foreground">
                {isBn ? "প্রেরক:" : "From:"} {isBn ? profile.nameBn : profile.nameEn}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="font-semibold text-foreground">
                {isBn ? "প্রাপক:" : "To:"}{" "}
                {toPostId ? findPostHolder(toPostId)?.[isBn ? "nameBn" : "nameEn"] || toPostId : isBn ? "নির্বাচিত হয়নি" : "Not selected"}
              </span>
            </div>
            <PriorityBadge priority={priority} language={language} />
          </div>

          {/* Section 1: Classification & Reference */}
          <div className="rounded-lg bg-card border border-border/80 p-4 space-y-3.5">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground">
              {isBn ? "১. বিষয়, অগ্রাধিকার ও সংশ্লিষ্ট নথি" : "1. Subject, Priority & Nothi Reference"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <FormInput
                label={isBn ? "বিষয়" : "Subject"}
                required
                colSpan={2}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={isBn ? "যেমন: ২০২৬-২৭ অর্থবছরের বাজেট বরাদ্দ নিশ্চিতকরণ..." : "e.g., Budget availability confirmation for FY2026-27 ICT renewal..."}
              />
              <FormSelect
                label={isBn ? "অগ্রাধিকার" : "Priority"}
                required
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                options={PRIORITY_OPTIONS.map((p) => ({ value: p.value, label: isBn ? p.labelBn : p.labelEn }))}
              />
              <FormSelect
                label={isBn ? "সংযুক্ত নথি (ঐচ্ছিক)" : "Linked Nothi (Optional)"}
                value={linkedNothiId}
                onChange={(e) => setLinkedNothiId(e.target.value)}
                options={db.nothis.map((n) => ({
                  value: n.id,
                  label: `${n.nothiNo} — ${n.subject.slice(0, 38)}`,
                }))}
              />
            </div>
          </div>

          {/* Section 2: Originating & Target Routing */}
          <div className="rounded-lg bg-card border border-border/80 p-4 space-y-3.5">
            <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground">
              {isBn ? "২. প্রাপক শাখা ও কর্মকর্তা নির্বাচন" : "2. Target Section & Recipient Officer"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <FormSelect
                label={isBn ? "প্রাপক শাখা" : "Target Section"}
                required
                value={toSectionId}
                onChange={(e) => setToSectionId(e.target.value)}
                options={db.organogram
                  .filter((o) => o.level === "SECTION")
                  .map((o) => ({ value: o.id, label: `${isBn ? o.nameBn : o.nameEn} (${o.codeSegment})` }))}
              />
              <FormSelect
                label={isBn ? "প্রাপক কর্মকর্তা" : "Target Officer"}
                required
                value={toPostId}
                onChange={(e) => setToPostId(e.target.value)}
                options={db.postHolders
                  .filter((p) => !toSectionId || p.sectionId === toSectionId)
                  .filter((p) => p.postId !== profile.postId)
                  .map((p) => ({
                    value: p.postId,
                    label: `${isBn ? p.nameBn : p.nameEn} — ${isBn ? p.designationBn : p.designationEn}`,
                  }))}
              />
              <FormInput
                label={isBn ? "জবাবের শেষ তারিখ (ঐচ্ছিক)" : "Reply Due Date (Optional)"}
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {/* Section 3: Query Body + Quick Prompts */}
          <div className="rounded-lg bg-card border border-border/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground">
                {isBn ? "৩. জিজ্ঞাস্য / মতামতের বিবরণ" : "3. Query / Inter-Section Note Text"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(isBn
                  ? ["বাজেট বরাদ্দ নিশ্চিত করুন", "আইনি মতামত প্রদান করুন", "চাকরির রেকর্ড যাচাই করুন"]
                  : ["Confirm budget availability", "Provide legal vetting opinion", "Verify service record"]
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQueryText((prev) => `${prev ? `${prev} ` : ""}${preset}.`)}
                    className="px-2 py-0.5 rounded-full bg-muted hover:bg-primary/10 hover:text-primary border border-border/70 text-[10px] font-semibold text-muted-foreground cursor-pointer transition-colors"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>
            <FormTextarea
              label={isBn ? "মতামতের অনুরোধ / নোট" : "Query / Note Text"}
              required
              colSpan={1}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={
                isBn
                  ? "বিস্তারিত জিজ্ঞাস্য, প্রাসঙ্গিক সূত্র ও প্রত্যাশিত সময়সীমা উল্লেখ করুন..."
                  : "Describe the exact query, relevant background, and expected confirmation from the target section..."
              }
            />
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
