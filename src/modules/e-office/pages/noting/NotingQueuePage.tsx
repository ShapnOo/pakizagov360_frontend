import { useMemo, useState } from "react";
import { Eye, FolderOpen } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { PriorityBadge } from "@/components/shared/feedback/PriorityBadge";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { NothiViewModal } from "@/modules/e-office/components/RecordViewModals";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { getActiveDelegatedPostIds } from "@/modules/e-office/utils/delegation";
import { daysSince } from "@/modules/e-office/utils/slaCalculator";

const RANK: Record<NothiItem["priority"], number> = {
  TOP_PRIORITY: 5,
  IMMEDIATE: 4,
  URGENT: 3,
  REMINDER: 2,
  ORDINARY: 1,
};
import type { NothiItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface NotingQueuePageProps {
  mode: "AWAITING_DECISION" | "RETURNED";
  onNavigate: (to: string) => void;
}

export function NotingQueuePage({ mode, onNavigate }: NotingQueuePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [viewingNothi, setViewingNothi] = useState<NothiItem | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const rows = useMemo(() => {
    const delegatedFromIds = getActiveDelegatedPostIds(
      db.delegations,
      profile.userId,
      "ANY",
    );
    const isAdmin = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
    return db.nothis.filter((n) => {
      const statusMatch =
        mode === "AWAITING_DECISION"
          ? n.status === "AWAITING_APPROVAL"
          : n.status === "RETURNED";
      if (!statusMatch) return false;
      if (isAdmin) return true;
      return (
        n.currentHolderPostId === profile.postId ||
        delegatedFromIds.includes(n.currentHolderPostId)
      );
    });
  }, [activeRole, db.delegations, db.nothis, mode, profile.postId, profile.userId]);

  const filteredRows = useMemo(() => {
    return rows
      .filter((n) => {
        if (filters.sectionId && n.sectionId !== filters.sectionId) return false;
        if (filters.priority && n.priority !== filters.priority) return false;
        if (filters.securityLevel && n.securityLevel !== filters.securityLevel) return false;
        if (filters.submittedBy) {
          const lastNote = n.notes[n.notes.length - 1];
          const postId = lastNote?.authorPostId || n.previousSenderPostId || "";
          if (postId !== filters.submittedBy) return false;
        }
        if (filters.fromDate && n.createdAt.slice(0, 10) < filters.fromDate) return false;
        return true;
      })
      .sort(
        (a, b) =>
          RANK[b.priority] - RANK[a.priority] ||
          daysSince(b.createdAt.slice(0, 10)) - daysSince(a.createdAt.slice(0, 10)),
      );
  }, [rows, filters]);

  const columns: DataTableColumn<NothiItem>[] = [
    {
      key: "nothiNo",
      label: isBn ? "নথি নম্বর" : "Nothi No",
      sortable: true,
      accessor: (n) => n.nothiNo,
      render: (n) => <span className="font-semibold text-primary tabular-nums">{n.nothiNo}</span>,
    },
    {
      key: "subject",
      label: isBn ? "বিষয় ও সর্বশেষ নোট" : "Subject & Latest Note",
      sortable: true,
      accessor: (n) => n.subject,
      render: (n) => {
        const lastNote = n.notes[n.notes.length - 1];
        return (
          <div className="max-w-[300px]">
            <div className="font-bold text-foreground truncate">{n.subject}</div>
            {lastNote && (
              <div className="text-[10px] text-muted-foreground truncate mt-0.5">
                {lastNote.decisionReason || lastNote.contentHtml}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "author",
      label: isBn ? "সর্বশেষ উপস্থাপক" : "Submitted By",
      accessor: (n) => {
        const lastNote = n.notes[n.notes.length - 1];
        return lastNote?.authorName || findPostHolder(n.previousSenderPostId)?.nameEn || "—";
      },
      render: (n) => {
        const lastNote = n.notes[n.notes.length - 1];
        return (
          <div className="leading-tight">
            <div className="text-[11px] font-bold text-foreground">
              {lastNote?.authorName || "—"}
            </div>
            <div className="text-[9.5px] text-muted-foreground">
              {lastNote?.authorDesignation || ""}
            </div>
          </div>
        );
      },
    },
    {
      key: "notes",
      label: isBn ? "অনুচ্ছেদ" : "Paragraphs",
      align: "center",
      accessor: (n) => n.notes.length,
      render: (n) => (
        <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold tabular-nums">
          {n.notes.length}
        </span>
      ),
    },
    {
      key: "aging",
      label: isBn ? "বয়স (সৃষ্টির পর)" : "Aging (Created)",
      sortable: true,
      accessor: (n) => daysSince(n.createdAt.slice(0, 10)),
      render: (n) => {
        const d = daysSince(n.createdAt.slice(0, 10));
        return (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
              d >= 15
                ? "bg-destructive/15 text-destructive"
                : d >= 7
                  ? "bg-warning/15 text-amber-700 dark:text-warning"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {d}d
          </span>
        );
      },
    },
    {
      key: "priority",
      label: isBn ? "অগ্রাধিকার" : "Priority",
      sortable: true,
      accessor: (n) => RANK[n.priority],
      render: (n) => <PriorityBadge priority={n.priority} language={language} />,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (n) => n.status,
      render: (n) => <StatusPill status={n.status} language={language} />,
    },
  ];

  const title =
    mode === "AWAITING_DECISION"
      ? isBn
        ? "সিদ্ধান্তের অপেক্ষায় নোট"
        : "Notes Awaiting Decision"
      : isBn
        ? "ফেরত নোট"
        : "Returned Notes";

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "নোট ও অনুমোদন" : "Noting & Approval" },
          { label: title },
        ]}
        statPills={[{ label: isBn ? "মোট" : "Total", value: rows.length, tone: "warning" }]}
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Notes Queue"}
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
            key: "sectionId",
            label: isBn ? "শাখা" : "Section",
            type: "select",
            options: db.organogram
              .filter((o) => o.level === "SECTION")
              .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn })),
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
            key: "securityLevel",
            label: isBn ? "গোপনীয়তা" : "Security",
            type: "select",
            options: [
              { value: "ORDINARY", label: "Ordinary" },
              { value: "RESTRICTED", label: "Restricted" },
              { value: "CONFIDENTIAL", label: "Confidential" },
            ],
          },
          {
            key: "submittedBy",
            label: isBn ? "উপস্থাপক" : "Submitted By",
            type: "select",
            options: db.postHolders.map((p) => ({
              value: p.postId,
              label: isBn ? p.nameBn : p.nameEn,
            })),
          },
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename={`noting-${mode.toLowerCase()}`}
        onRowClick={(n) => setViewingNothi(n)}
        rowActions={(n) => (
          <DataTableRowActions
            primary={{
              label: "View",
              icon: Eye,
              onClick: () => setViewingNothi(n),
            }}
            secondary={{
              label: "Open Note Sheet",
              icon: FolderOpen,
              onClick: () => onNavigate(`/e-office/nothi/${n.id}`),
            }}
          />
        )}
      />

      <NothiViewModal
        nothi={viewingNothi}
        onClose={() => setViewingNothi(null)}
        onOpenFull={(id) => onNavigate(`/e-office/nothi/${id}`)}
      />
    </div>
  );
}
