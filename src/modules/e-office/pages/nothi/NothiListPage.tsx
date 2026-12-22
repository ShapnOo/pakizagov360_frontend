import { useMemo, useState } from "react";
import { Clock, Eye, FolderOpen, PauseCircle, Plus, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { PriorityBadge } from "@/components/shared/feedback/PriorityBadge";
import { SecurityBadge } from "@/components/shared/feedback/SecurityBadge";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { NothiViewModal } from "@/modules/e-office/components/RecordViewModals";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import { closeNothi } from "@/modules/e-office/services/eOfficeService";
import { daysSince } from "@/modules/e-office/utils/slaCalculator";
import type { NothiItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type NothiListMode = "RUNNING" | "LINKED" | "CLOSED";

const MODE_META: Record<NothiListMode, { en: string; bn: string }> = {
  RUNNING: { en: "Running Nothi", bn: "চলমান নথি" },
  LINKED: { en: "Part & Linked Files", bn: "পার্ট ও সংযুক্ত নথি" },
  CLOSED: { en: "Closed Nothi", bn: "বন্ধ নথি" },
};

interface NothiListPageProps {
  mode: NothiListMode;
  onNavigate: (to: string) => void;
}

export function NothiListPage({ mode, onNavigate }: NothiListPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [viewingNothi, setViewingNothi] = useState<NothiItem | null>(null);
  const [bulkPostId, setBulkPostId] = useState("");
  const [bulkConfirm, setBulkConfirm] = useState<{
    type: "PARK" | "CLOSE" | "REASSIGN";
    rows: NothiItem[];
    clear: () => void;
  } | null>(null);

  const baseRows = useMemo(() => {
    return db.nothis.filter((n) => {
      if (mode === "RUNNING") return n.status !== "CLOSED" && n.status !== "ARCHIVED";
      if (mode === "LINKED") return n.nothiType === "PART" || n.linkedNothiIds.length > 0;
      return n.status === "CLOSED" || n.status === "ARCHIVED";
    });
  }, [db.nothis, mode]);

  const rows = useMemo(() => {
    return baseRows.filter((n) => {
      if (filters.priority && n.priority !== filters.priority) return false;
      if (filters.securityLevel && n.securityLevel !== filters.securityLevel) return false;
      if (filters.nothiType && n.nothiType !== filters.nothiType) return false;
      if (filters.sectionId && n.sectionId !== filters.sectionId) return false;
      if (filters.currentHolderPostId && n.currentHolderPostId !== filters.currentHolderPostId) return false;
      if (filters.status && n.status !== filters.status) return false;
      if (filters.fromDate && n.createdAt.slice(0, 10) < filters.fromDate) return false;
      return true;
    });
  }, [baseRows, filters]);

  const columns: DataTableColumn<NothiItem>[] = [
    {
      key: "nothiNo",
      label: isBn ? "২২-ডিজিট নথি নং" : "Nothi No",
      sortable: true,
      accessor: (n) => n.nothiNo,
      render: (n) => (
        <div className="flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-[9px] font-extrabold text-primary">
            {n.nothiType}
          </span>
          <span className="font-semibold text-primary tabular-nums">{n.nothiNo}</span>
        </div>
      ),
    },
    {
      key: "subject",
      label: isBn ? "বিষয়" : "Subject",
      sortable: true,
      accessor: (n) => n.subject,
      render: (n) => (
        <span className="font-bold text-foreground block max-w-[260px] truncate">
          {n.subject}
        </span>
      ),
    },
    {
      key: "holder",
      label: isBn ? "বর্তমান ডেস্ক" : "Current Desk",
      accessor: (n) => findPostHolder(n.currentHolderPostId)?.nameEn || "",
      render: (n) => {
        const holder = findPostHolder(n.currentHolderPostId);
        return (
          <div className="leading-tight">
            <div className="text-[11px] font-bold text-foreground">
              {holder ? (isBn ? holder.nameBn : holder.nameEn) : "—"}
            </div>
            <div className="text-[9.5px] text-muted-foreground">
              {holder ? (isBn ? holder.designationBn : holder.designationEn) : ""}
            </div>
          </div>
        );
      },
    },
    {
      key: "notes",
      label: isBn ? "অনুচ্ছেদ" : "Notes",
      align: "center",
      sortable: true,
      accessor: (n) => n.notes.length,
      render: (n) => (
        <span className="px-2 py-0.5 rounded-full bg-muted text-foreground text-[10px] font-extrabold tabular-nums">
          {n.notes.length}
        </span>
      ),
    },
    {
      key: "aging",
      label: isBn ? "বয়স" : "Aging",
      sortable: true,
      accessor: (n) => daysSince(n.lastMovedAt),
      render: (n) => {
        const days = daysSince(n.lastMovedAt);
        return (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 tabular-nums ${
              days >= 30
                ? "bg-destructive/15 text-destructive"
                : days >= 14
                  ? "bg-warning/15 text-amber-700 dark:text-warning"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            <Clock className="size-2.5" />
            {days}d
          </span>
        );
      },
    },
    {
      key: "priority",
      label: isBn ? "অগ্রাধিকার" : "Priority",
      accessor: (n) => n.priority,
      render: (n) => <PriorityBadge priority={n.priority} language={language} />,
    },
    {
      key: "security",
      label: isBn ? "গোপনীয়তা" : "Security",
      accessor: (n) => n.securityLevel,
      render: (n) => <SecurityBadge level={n.securityLevel} language={language} />,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (n) => n.status,
      render: (n) => <StatusPill status={n.status} language={language} />,
    },
  ];

  const meta = MODE_META[mode];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "নথি" : "Nothi / File" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[
          { label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" },
        ]}
        primaryAction={
          activeRole !== "AUD"
            ? {
                label: isBn ? "নতুন নথি তৈরি" : "Create Nothi",
                icon: Plus,
                onClick: () => onNavigate("/e-office/nothi/create"),
              }
            : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Nothi Records"}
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
            key: "nothiType",
            label: isBn ? "নথির ধরন" : "Nothi Type",
            type: "select",
            options: [
              { value: "MAIN", label: "Main Nothi" },
              { value: "PART", label: "Part File" },
            ],
          },
          {
            key: "sectionId",
            label: isBn ? "শাখা" : "Section",
            type: "select",
            options: db.organogram
              .filter((o) => o.level === "SECTION")
              .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn })),
          },
          {
            key: "currentHolderPostId",
            label: isBn ? "বর্তমান ধারক" : "Current Desk",
            type: "select",
            options: db.postHolders.map((p) => ({
              value: p.postId,
              label: isBn ? p.nameBn : p.nameEn,
            })),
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
            key: "status",
            label: isBn ? "অবস্থা" : "Status",
            type: "select",
            options:
              mode === "CLOSED"
                ? [
                    { value: "CLOSED", label: "Closed" },
                    { value: "ARCHIVED", label: "Archived" },
                  ]
                : [
                    { value: "RUNNING", label: "Running" },
                    { value: "AWAITING_APPROVAL", label: "Awaiting Approval" },
                    { value: "RETURNED", label: "Returned" },
                    { value: "PARKED", label: "Parked" },
                  ],
          },
          { key: "fromDate", label: isBn ? "তৈরির তারিখ থেকে" : "Created From", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={rows}
        selectable={activeRole !== "AUD" && mode !== "CLOSED"}
        bulkActions={
          activeRole !== "AUD" && mode !== "CLOSED"
            ? (selectedRows, clearSelection) => (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={bulkPostId}
                    onChange={(e) => setBulkPostId(e.target.value)}
                    aria-label="Bulk reassign officer"
                    className="h-8 px-2.5 rounded-lg bg-card border border-border text-[11px] font-semibold text-foreground outline-none focus:border-primary"
                  >
                    <option value="">{isBn ? "পুনঃবণ্টন কর্মকর্তা..." : "Reassign to officer..."}</option>
                    {db.postHolders.map((p) => (
                      <option key={p.postId} value={p.postId}>
                        {isBn ? p.nameBn : p.nameEn}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!bulkPostId) {
                        toast.error(isBn ? "একজন কর্মকর্তা নির্বাচন করুন।" : "Select an officer to reassign to.");
                        return;
                      }
                      const eligible = selectedRows.filter(
                        (n) => n.status !== "CLOSED" && n.status !== "ARCHIVED",
                      );
                      if (eligible.length === 0) return;
                      setBulkConfirm({ type: "REASSIGN", rows: eligible, clear: clearSelection });
                    }}
                    className="h-8 px-3 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="size-3" />
                    <span>{isBn ? "বাল্ক পুনঃবণ্টন" : "Bulk Reassign"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const eligible = selectedRows.filter(
                        (n) => n.status !== "CLOSED" && n.status !== "ARCHIVED",
                      );
                      if (eligible.length === 0) return;
                      setBulkConfirm({ type: "PARK", rows: eligible, clear: clearSelection });
                    }}
                    className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <PauseCircle className="size-3 text-violet" />
                    <span>{isBn ? "বাল্ক স্থগিত (৭ দিন)" : "Bulk Park (7d)"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedRows.length === 0) return;
                      setBulkConfirm({ type: "CLOSE", rows: selectedRows, clear: clearSelection });
                    }}
                    className="h-8 px-3 rounded-lg border border-destructive/35 text-destructive hover:bg-destructive/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="size-3" />
                    <span>{isBn ? "বাল্ক বন্ধ" : "Bulk Close"}</span>
                  </button>
                </div>
              )
            : undefined
        }
        exportFilename={`nothi-${mode.toLowerCase()}`}
        onRowClick={(n) => setViewingNothi(n)}
        rowActions={(n) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "দেখুন" : "View",
              icon: Eye,
              onClick: () => setViewingNothi(n),
            }}
            secondary={{
              label: isBn ? "নথি খুলুন" : "Open Workspace",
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

      <ConfirmDialog
        open={Boolean(bulkConfirm)}
        onOpenChange={(o) => !o && setBulkConfirm(null)}
        variant={bulkConfirm?.type === "CLOSE" ? "destructive" : "default"}
        title={
          bulkConfirm?.type === "REASSIGN"
            ? isBn ? "বাল্ক নথি পুনঃবণ্টন নিশ্চিত করুন" : "Confirm Bulk Nothi Reassign"
            : bulkConfirm?.type === "PARK"
              ? isBn ? "বাল্ক স্থগিত নিশ্চিত করুন" : "Confirm Bulk Park (7 days)"
              : isBn ? "বাল্ক নথি বন্ধ নিশ্চিত করুন" : "Confirm Bulk Close Nothi"
        }
        description={
          bulkConfirm?.type === "REASSIGN"
            ? `Reassign ${bulkConfirm.rows.length} Nothi(s) to ${findPostHolder(bulkPostId)?.nameEn || "selected officer"} and log the handover?`
            : bulkConfirm?.type === "PARK"
              ? `Park ${bulkConfirm.rows.length} Nothi(s) for 7 days and log the action?`
              : bulkConfirm
                ? `Attempt to close ${bulkConfirm.rows.length} Nothi(s)? Records with pending drafts or ownership locks will be skipped automatically.`
                : undefined
        }
        confirmLabel={
          bulkConfirm?.type === "REASSIGN"
            ? isBn ? "হ্যাঁ, পুনঃবণ্টন করুন" : "Yes, Reassign"
            : bulkConfirm?.type === "PARK"
              ? isBn ? "হ্যাঁ, স্থগিত করুন" : "Yes, Park"
              : isBn ? "হ্যাঁ, বন্ধ করুন" : "Yes, Close"
        }
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          if (!bulkConfirm) return;
          const current = bulkConfirm;
          setBulkConfirm(null);
          if (current.type === "REASSIGN") {
            const target = findPostHolder(bulkPostId);
            if (!target) return;
            const ids = new Set(current.rows.map((n) => n.id));
            updateMockDb((curr) =>
              appendAuditLog(
                {
                  ...curr,
                  nothis: curr.nothis.map((n) =>
                    ids.has(n.id)
                      ? {
                          ...n,
                          previousSenderPostId: n.currentHolderPostId,
                          currentHolderPostId: target.postId,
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
                  action: "NOTHI_BULK_REASSIGNED",
                  entityType: "NOTHI",
                  entityRef: `${current.rows.length} Nothis`,
                  summary: `Bulk reassigned ${current.rows.length} Nothi(s) to ${target.nameEn} (${target.designationEn}).`,
                },
              ),
            );
            toast.success(
              isBn
                ? `${current.rows.length} টি নথি ${target.nameBn}-এর কাছে হস্তান্তর হয়েছে।`
                : `Reassigned ${current.rows.length} Nothi(s) to ${target.nameEn}.`,
            );
            setBulkPostId("");
            current.clear();
          } else if (current.type === "PARK") {
            const callUp = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
            const ids = new Set(current.rows.map((n) => n.id));
            updateMockDb((curr) =>
              appendAuditLog(
                {
                  ...curr,
                  nothis: curr.nothis.map((n) =>
                    ids.has(n.id) ? { ...n, status: "PARKED", callUpDate: callUp } : n,
                  ),
                },
                {
                  actorUserId: profile.userId,
                  actorPostId: profile.postId,
                  actorName: profile.nameEn,
                  actorDesignation: profile.designationEn,
                  action: "NOTHI_BULK_PARKED",
                  entityType: "NOTHI",
                  entityRef: `${current.rows.length} Nothis`,
                  summary: `Bulk parked ${current.rows.length} Nothi(s) until ${callUp}.`,
                },
              ),
            );
            toast.success(
              isBn
                ? `${current.rows.length} টি নথি ৭ দিনের জন্য স্থগিত রাখা হয়েছে।`
                : `Parked ${current.rows.length} Nothi(s) until ${callUp}.`,
            );
            current.clear();
          } else {
            void (async () => {
              const actor =
                db.postHolders.find((p) => p.postId === profile.postId) ||
                db.postHolders[0];
              let closed = 0;
              let skipped = 0;
              for (const n of current.rows) {
                const res = await closeNothi(n.id, actor);
                if (res.ok) closed += 1;
                else skipped += 1;
              }
              if (closed > 0) {
                toast.success(
                  isBn
                    ? `${closed} টি নথি বন্ধ হয়েছে${skipped ? ` (${skipped} টি বাদ)` : ""}।`
                    : `Closed ${closed} Nothi(s)${skipped ? ` (${skipped} skipped by guards)` : ""}.`,
                );
              } else {
                toast.error(
                  isBn
                    ? "নির্বাচিত নথিগুলো বন্ধ করা যায়নি (অসমাপ্ত খসড়া বা অনুমতি নেই)।"
                    : "No selected Nothis could be closed (pending drafts or ownership guard).",
                );
              }
              current.clear();
            })();
          }
        }}
      />
    </div>
  );
}
