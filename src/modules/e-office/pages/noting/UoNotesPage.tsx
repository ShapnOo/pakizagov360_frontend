import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, Plus, RotateCcw } from "lucide-react";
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
import { DetailSheet } from "@/components/shared/feedback/DetailSheet";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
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
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const [tab, setTab] = useState<"ALL" | "SENT" | "RECEIVED">("ALL");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [viewingUo, setViewingUo] = useState<UoNoteItem | null>(null);
  const [replyText, setReplyText] = useState("");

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
    if (!toSectionId || !toPostId) {
      toast.error(isBn ? "প্রাপক শাখা ও কর্মকর্তা নির্বাচন করুন।" : "Please select recipient section and officer.");
      return;
    }
    if (!subject.trim() || !queryText.trim()) {
      toast.error("Subject and query text are required.");
      return;
    }
    const newUo: UoNoteItem = {
      id: `uo-${Date.now()}`,
      refNo: `UO-2026-${String(db.uoNotes.length + 15).padStart(3, "0")}`,
      subject: subject.trim(),
      fromSectionId: "sec-admin-1",
      fromPostId: profile.postId,
      toSectionId,
      toPostId,
      priority,
      queryText: queryText.trim(),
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
    setQueryText("");
  };

  const canActOnUo = (uo: UoNoteItem) =>
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    uo.toPostId === profile.postId;

  const handleReplyAction = (status: "COMPLETED" | "RETURNED") => {
    if (!viewingUo) return;
    if (!canActOnUo(viewingUo)) {
      toast.error(
        isBn
          ? "শুধুমাত্র নির্ধারিত প্রাপক কর্মকর্তা বা অ্যাডমিন এই ইউ.ও. নোটে উত্তর দিতে পারবেন।"
          : "Only the recipient officer or Admin can reply to or return this UO Note.",
      );
      return;
    }
    if (!replyText.trim()) {
      toast.error(isBn ? "উত্তর বা মন্তব্য লিখুন।" : "Please enter a reply or remark.");
      return;
    }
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
        primaryAction={{
          label: isBn ? "নতুন ইউ.ও. নোট" : "New UO Note",
          icon: Plus,
          onClick: () => setCreateOpen(true),
        }}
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
        size="lg"
        footer={
          viewingUo && viewingUo.status === "PENDING" && canActOnUo(viewingUo) ? (
            <>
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
          ) : undefined
        }
      >
        {viewingUo && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-card border border-border/80 p-4 space-y-1.5">
              <div className="text-[10px] uppercase font-bold text-muted-foreground">Query / Note</div>
              <p className="text-foreground leading-relaxed">{viewingUo.queryText}</p>
            </div>
            {viewingUo.replyText && viewingUo.status !== "PENDING" ? (
              <div className="rounded-xl bg-success/8 border border-success/25 p-4 space-y-1.5">
                <div className="text-[10px] uppercase font-bold text-success">Reply</div>
                <p className="text-foreground leading-relaxed">{viewingUo.replyText}</p>
              </div>
            ) : canActOnUo(viewingUo) ? (
              <FormTextarea
                label={isBn ? "উত্তর / মতামত" : "Reply / Opinion"}
                required
                colSpan={1}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write section opinion or confirmation..."
              />
            ) : (
              <div className="rounded-lg bg-muted/40 border border-border p-3 text-muted-foreground">
                {isBn
                  ? "শুধুমাত্র নির্ধারিত প্রাপক কর্মকর্তা বা অ্যাডমিন এই ইউ.ও. নোটে উত্তর দিতে পারবেন।"
                  : "Read-only: only the designated recipient officer or Admin can reply to this UO Note."}
              </div>
            )}
          </div>
        )}
      </ViewModal>

      <DetailSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={isBn ? "নতুন ইউ.ও. নোট তৈরি" : "Create UO Note"}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleCreate} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
              Send UO Note
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FormInput label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
          <FormSelect
            label="Target Section"
            required
            value={toSectionId}
            onChange={(e) => setToSectionId(e.target.value)}
            options={db.organogram
              .filter((o) => o.level === "SECTION")
              .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn }))}
          />
          <FormSelect
            label="Target Officer"
            required
            value={toPostId}
            onChange={(e) => setToPostId(e.target.value)}
            options={db.postHolders.map((p) => ({
              value: p.postId,
              label: `${p.nameEn} (${p.designationEn})`,
            }))}
          />
          <FormSelect
            label="Priority"
            required
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            options={PRIORITY_OPTIONS.map((p) => ({ value: p.value, label: isBn ? p.labelBn : p.labelEn }))}
          />
          <FormTextarea label="Query / Note Text" required colSpan={1} value={queryText} onChange={(e) => setQueryText(e.target.value)} />
        </div>
      </DetailSheet>
    </div>
  );
}
