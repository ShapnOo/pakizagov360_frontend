import { useMemo, useState } from "react";
import { Clock, Eye, FolderOpen, Lock, Plus, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { PriorityBadge } from "@/components/shared/feedback/PriorityBadge";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { SecurityBadge } from "@/components/shared/feedback/SecurityBadge";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { DakViewModal } from "@/modules/e-office/components/RecordViewModals";
import { DakForwardModal } from "@/modules/e-office/components/DakForwardModal";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import { daysSince } from "@/modules/e-office/utils/slaCalculator";
import { isDakMaskedForUser } from "@/modules/e-office/utils/delegation";
import type { DakItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type DakListMode =
  | "UNASSIGNED"
  | "CITIZEN"
  | "OFFICIAL"
  | "REGISTER"
  | "CLOSED";

const MODE_META: Record<DakListMode, { en: string; bn: string }> = {
  UNASSIGNED: { en: "Unassigned Dak", bn: "অবন্টিত ডাক" },
  CITIZEN: { en: "Citizen Dak", bn: "নাগরিক ডাক" },
  OFFICIAL: { en: "Official Dak", bn: "দাপ্তরিক ডাক" },
  REGISTER: { en: "Dak Register", bn: "ডাক নিবন্ধনবহি" },
  CLOSED: { en: "Closed / No-Action Dak", bn: "নিষ্পত্তিকৃত ডাক" },
};

interface DakListPageProps {
  mode: DakListMode;
  onNavigate: (to: string) => void;
}

export function DakListPage({ mode, onNavigate }: DakListPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const myPostId = DEMO_ROLE_PROFILES[activeRole].postId;
  const { db } = useEOfficeDb();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [viewingDak, setViewingDak] = useState<DakItem | null>(null);
  const [forwardingDak, setForwardingDak] = useState<DakItem | null>(null);
  const [bulkPostId, setBulkPostId] = useState("");
  const [bulkConfirm, setBulkConfirm] = useState<{
    type: "ASSIGN" | "CLOSE";
    rows: DakItem[];
    clear: () => void;
  } | null>(null);

  const baseRows = useMemo(() => {
    return db.daks.filter((d) => {
      if (mode === "UNASSIGNED") return d.status === "UNASSIGNED";
      if (mode === "CITIZEN") return d.category === "CITIZEN";
      if (mode === "OFFICIAL") return d.category === "OFFICIAL";
      if (mode === "CLOSED") return d.status === "CLOSED" || d.status === "NO_ACTION";
      return true;
    });
  }, [db.daks, mode]);

  const rows = useMemo(() => {
    return baseRows.filter((d) => {
      if (filters.receiptMode && d.receiptMode !== filters.receiptMode) return false;
      if (filters.priority && d.priority !== filters.priority) return false;
      if (filters.securityLevel && d.securityLevel !== filters.securityLevel) return false;
      if (filters.category && d.category !== filters.category) return false;
      if (filters.dakType && (d.dakType || "ROUTINE") !== filters.dakType) return false;
      if (filters.sectionId && d.sectionId !== filters.sectionId) return false;
      if (filters.assignedPostId) {
        if (filters.assignedPostId === "UNASSIGNED" && d.assignedPostId) return false;
        if (filters.assignedPostId !== "UNASSIGNED" && d.assignedPostId !== filters.assignedPostId) return false;
      }
      if (filters.status && d.status !== filters.status) return false;
      if (filters.fromDate && d.receivedDate < filters.fromDate) return false;
      if (filters.toDate && d.receivedDate > filters.toDate) return false;
      return true;
    });
  }, [baseRows, filters]);

  const columns: DataTableColumn<DakItem>[] = [
    {
      key: "diaryNo",
      label: isBn ? "ডায়েরি নং" : "Diary No",
      sortable: true,
      accessor: (d) => d.diaryNo,
      render: (d) => (
        <div className="flex items-center gap-1.5">
          {d.isSealed && <Lock className="size-3 text-warning shrink-0" />}
          <span className="font-semibold text-primary">{d.diaryNo}</span>
        </div>
      ),
    },
    ...(mode === "CITIZEN"
      ? [
          {
            key: "trackingNo",
            label: isBn ? "ট্র্যাকিং আইডি" : "Tracking ID",
            sortable: true,
            accessor: (d: DakItem) => d.trackingNo || "",
            render: (d: DakItem) => (
              <span className="px-2 py-0.5 rounded bg-success/12 text-success text-[10px] font-bold tabular-nums">
                {d.trackingNo || "—"}
              </span>
            ),
          } as DataTableColumn<DakItem>,
        ]
      : []),
    {
      key: "category",
      label: isBn ? "ধরন" : "Category",
      sortable: true,
      accessor: (d) => d.category,
      render: (d) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${
            d.category === "CITIZEN"
              ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
              : "bg-primary/10 text-primary"
          }`}
        >
          {d.category}
        </span>
      ),
    },
    {
      key: "subject",
      label: isBn ? "বিষয় ও প্রেরক" : "Subject & Sender",
      sortable: true,
      accessor: (d) =>
        isDakMaskedForUser(d, activeRole, myPostId)
          ? "Sealed Confidential Correspondence"
          : d.subject,
      render: (d) => {
        const masked = isDakMaskedForUser(d, activeRole, myPostId);
        return (
          <div className="max-w-[270px]">
            <div className={`font-bold truncate ${masked ? "text-amber-700 dark:text-warning italic" : "text-foreground"}`}>
              {masked
                ? isBn
                  ? "সিলকৃত / গোপনীয় ডাক"
                  : "Sealed / Confidential Correspondence"
                : d.subject}
            </div>
            <div className="text-[10px] text-muted-foreground truncate mt-0.5">
              {masked
                ? isBn
                  ? "প্রেরক ও বিষয়বস্তু সীমিত"
                  : "Restricted — Authorized recipient only"
                : `${d.senderName} • ${d.senderOrg}`}
            </div>
          </div>
        );
      },
    },
    {
      key: "receiptMode",
      label: isBn ? "মাধ্যম" : "Mode",
      sortable: true,
      accessor: (d) => d.receiptMode,
      render: (d) => (
        <span className="text-[10.5px] font-semibold text-foreground/80">
          {d.receiptMode.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "assigned",
      label: isBn ? "প্রাপক কর্মকর্তা" : "Assigned To",
      accessor: (d) => findPostHolder(d.assignedPostId)?.nameEn || "Unassigned",
      render: (d) => {
        const holder = findPostHolder(d.assignedPostId);
        if (!holder) {
          return <span className="text-[10.5px] font-semibold text-amber-600">Unassigned</span>;
        }
        return (
          <div className="leading-tight">
            <div className="text-[11px] font-bold text-foreground">
              {isBn ? holder.nameBn : holder.nameEn}
            </div>
            <div className="text-[9.5px] text-muted-foreground">
              {isBn ? holder.designationBn : holder.designationEn}
            </div>
          </div>
        );
      },
    },
    {
      key: "receivedDate",
      label: isBn ? "তারিখ ও বয়স" : "Received & Aging",
      sortable: true,
      accessor: (d) => d.receivedDate,
      render: (d) => {
        const age = daysSince(d.receivedDate);
        return (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground tabular-nums">{d.receivedDate}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-muted text-[9.5px] font-bold inline-flex items-center gap-0.5 tabular-nums">
              <Clock className="size-2.5" />
              {age}d
            </span>
          </div>
        );
      },
    },
    {
      key: "priority",
      label: isBn ? "অগ্রাধিকার" : "Priority",
      sortable: true,
      accessor: (d) => d.priority,
      render: (d) => <PriorityBadge priority={d.priority} language={language} />,
    },
    {
      key: "security",
      label: isBn ? "গোপনীয়তা" : "Security",
      accessor: (d) => d.securityLevel,
      render: (d) => <SecurityBadge level={d.securityLevel} language={language} />,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (d) => d.status,
      render: (d) => <StatusPill status={d.status} language={language} />,
    },
    ...(mode === "CLOSED"
      ? [
          {
            key: "closeReason",
            label: isBn ? "বন্ধের কারণ" : "Close Reason",
            accessor: (d: DakItem) => d.closeReason || "—",
            render: (d: DakItem) => (
              <div className="max-w-[200px]">
                <div className="text-xs font-medium text-foreground truncate">
                  {d.closeReason || "—"}
                </div>
                {d.closedByName && (
                  <div className="text-[10px] text-muted-foreground">
                    {d.closedByName}
                    {d.closedAt ? ` • ${d.closedAt.slice(0, 10)}` : ""}
                  </div>
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  const meta = MODE_META[mode];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "ডাক ব্যবস্থাপনা" : "Dak Management" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[
          { label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" },
          {
            label: isBn ? "অবন্টিত" : "Unassigned",
            value: db.daks.filter((d) => d.status === "UNASSIGNED").length,
            tone: "warning",
          },
        ]}
        primaryAction={
          activeRole !== "AUD"
            ? {
                label: isBn ? "ডাক নিবন্ধন" : "Register Dak",
                icon: Plus,
                onClick: () => onNavigate("/e-office/dak/register"),
              }
            : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Dak Records"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={baseRows.length}
        filteredCount={rows.length}
        onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilters({})}
        defaultOpen={false}
        fields={[
          ...(mode !== "CITIZEN" && mode !== "OFFICIAL"
            ? [
                {
                  key: "category",
                  label: isBn ? "ডাকের ধরন" : "Category",
                  type: "select" as const,
                  options: [
                    { value: "OFFICIAL", label: isBn ? "দাপ্তরিক" : "Official" },
                    { value: "CITIZEN", label: isBn ? "নাগরিক" : "Citizen" },
                  ],
                },
              ]
            : []),
          {
            key: "dakType",
            label: isBn ? "পত্রের শ্রেণি (RTI সহ)" : "Dak Type (incl. RTI)",
            type: "select",
            options: [
              { value: "ROUTINE", label: isBn ? "সাধারণ / রুটিন" : "Routine" },
              { value: "APPLICATION", label: isBn ? "আবেদন" : "Application" },
              { value: "GRIEVANCE", label: isBn ? "অভিযোগ" : "Grievance" },
              { value: "RTI", label: isBn ? "তথ্য অধিকার (RTI — ২০ কার্যদিবস)" : "RTI (20 working days)" },
              { value: "APPEAL", label: isBn ? "আপিল" : "Appeal" },
            ],
          },
          {
            key: "receiptMode",
            label: isBn ? "প্রাপ্তির মাধ্যম" : "Receipt Mode",
            type: "select",
            options: [
              { value: "HAND", label: "Hand" },
              { value: "POST", label: "Post" },
              { value: "COURIER", label: "Courier" },
              { value: "EMAIL", label: "Email" },
              { value: "PORTAL", label: "Portal" },
              { value: "D_NOTHI", label: "D-Nothi" },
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
          ...(mode !== "UNASSIGNED"
            ? [
                {
                  key: "assignedPostId",
                  label: isBn ? "প্রাপক কর্মকর্তা" : "Assigned Officer",
                  type: "select" as const,
                  options: [
                    { value: "UNASSIGNED", label: isBn ? "অবন্টিত" : "Unassigned" },
                    ...db.postHolders.map((p) => ({
                      value: p.postId,
                      label: isBn ? p.nameBn : p.nameEn,
                    })),
                  ],
                },
              ]
            : []),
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
              { value: "SECRET", label: "Secret" },
            ],
          },
          ...(mode !== "UNASSIGNED" && mode !== "CLOSED"
            ? [
                {
                  key: "status",
                  label: isBn ? "অবস্থা" : "Status",
                  type: "select" as const,
                  options: [
                    { value: "UNASSIGNED", label: "Unassigned" },
                    { value: "IN_PROGRESS", label: "In Progress" },
                    { value: "IN_NOTHI", label: "In Nothi" },
                    { value: "CLOSED", label: "Closed" },
                    { value: "NO_ACTION", label: "No Action" },
                  ],
                },
              ]
            : []),
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
          { key: "toDate", label: isBn ? "তারিখ পর্যন্ত" : "To Date", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={rows}
        selectable={activeRole !== "AUD"}
        bulkActions={
          activeRole !== "AUD"
            ? (selectedRows, clearSelection) => (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={bulkPostId}
                    onChange={(e) => setBulkPostId(e.target.value)}
                    aria-label="Bulk assign officer"
                    className="h-8 px-2.5 rounded-lg bg-card border border-border text-[11px] font-semibold text-foreground outline-none focus:border-primary"
                  >
                    <option value="">{isBn ? "কর্মকর্তা নির্বাচন..." : "Assign to officer..."}</option>
                    {db.postHolders.map((p) => (
                      <option key={p.postId} value={p.postId}>
                        {isBn ? p.nameBn : p.nameEn}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!findPostHolder(bulkPostId)) {
                        toast.error(isBn ? "একজন কর্মকর্তা নির্বাচন করুন।" : "Select an officer first.");
                        return;
                      }
                      const isAdmin = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
                      const eligible = selectedRows.filter(
                        (d) =>
                          d.status !== "CLOSED" &&
                          d.status !== "NO_ACTION" &&
                          d.status !== "IN_NOTHI" &&
                          (isAdmin || !d.assignedPostId || d.assignedPostId === myPostId),
                      );
                      if (eligible.length === 0) {
                        toast.error(isBn ? "নির্বাচিত ডাকগুলো প্রেরণযোগ্য নয় বা অনুমতি নেই।" : "No eligible open Daks under your desk selected.");
                        return;
                      }
                      setBulkConfirm({ type: "ASSIGN", rows: eligible, clear: clearSelection });
                    }}
                    className="h-8 px-3 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="size-3" />
                    <span>{isBn ? "বাল্ক বণ্টন" : "Bulk Assign"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const isAdmin = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
                      const eligible = selectedRows.filter(
                        (d) =>
                          d.status !== "CLOSED" &&
                          d.status !== "NO_ACTION" &&
                          d.status !== "IN_NOTHI" &&
                          (isAdmin || d.assignedPostId === myPostId),
                      );
                      if (eligible.length === 0) {
                        toast.error(
                          isBn
                            ? "নথিতে যুক্ত বা অন্যের ডাক বাল্ক বন্ধ করা যাবে না।"
                            : "Cannot bulk close IN_NOTHI Daks or Daks assigned to another desk.",
                        );
                        return;
                      }
                      setBulkConfirm({ type: "CLOSE", rows: eligible, clear: clearSelection });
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
        exportFilename={`dak-${mode.toLowerCase()}`}
        onRowClick={(d) => setViewingDak(d)}
        rowActions={(d) => {
          const isClosed = d.status === "CLOSED" || d.status === "NO_ACTION";
          const isInNothi = d.status === "IN_NOTHI";
          const canForward = activeRole !== "AUD" && !isClosed && !isInNothi;

          return (
            <DataTableRowActions
              primary={{
                label: isBn ? "বিস্তারিত" : "View Detail",
                icon: Eye,
                onClick: () => setViewingDak(d),
              }}
              secondary={
                isInNothi && d.linkedNothiId
                  ? {
                      label: isBn ? "সংযুক্ত নথি খুলুন" : "Open Linked Nothi",
                      icon: FolderOpen,
                      onClick: () => onNavigate(`/e-office/nothi/${d.linkedNothiId}`),
                    }
                  : activeRole !== "AUD" && !isClosed
                    ? {
                        label: isBn ? "প্রেরণ / বণ্টন" : "Forward / Assign",
                        icon: Send,
                        disabled: !canForward,
                        onClick: () => setForwardingDak(d),
                      }
                    : undefined
              }
            />
          );
        }}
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

      <ConfirmDialog
        open={Boolean(bulkConfirm)}
        onOpenChange={(o) => !o && setBulkConfirm(null)}
        variant={bulkConfirm?.type === "CLOSE" ? "destructive" : "default"}
        title={
          bulkConfirm?.type === "ASSIGN"
            ? isBn ? "বাল্ক বণ্টন নিশ্চিত করুন" : "Confirm Bulk Assign"
            : isBn ? "বাল্ক বন্ধ নিশ্চিত করুন" : "Confirm Bulk Close"
        }
        description={
          bulkConfirm?.type === "ASSIGN"
            ? `Assign ${bulkConfirm.rows.length} eligible Dak(s) to ${findPostHolder(bulkPostId)?.nameEn || "selected officer"}?`
            : bulkConfirm
              ? `Close ${bulkConfirm.rows.length} Dak(s) and record the action in the audit log?`
              : undefined
        }
        confirmLabel={
          bulkConfirm?.type === "ASSIGN"
            ? isBn ? "হ্যাঁ, বণ্টন করুন" : "Yes, Assign"
            : isBn ? "হ্যাঁ, বন্ধ করুন" : "Yes, Close"
        }
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          if (!bulkConfirm) return;
          const actor = DEMO_ROLE_PROFILES[activeRole];
          const ids = new Set(bulkConfirm.rows.map((e) => e.id));
          if (bulkConfirm.type === "ASSIGN") {
            const target = findPostHolder(bulkPostId);
            if (!target) return;
            updateMockDb((curr) =>
              appendAuditLog(
                {
                  ...curr,
                  daks: curr.daks.map((d) =>
                    ids.has(d.id)
                      ? { ...d, status: "IN_PROGRESS", assignedPostId: target.postId, sectionId: target.sectionId }
                      : d,
                  ),
                },
                {
                  actorUserId: actor.userId,
                  actorPostId: actor.postId,
                  actorName: actor.nameEn,
                  actorDesignation: actor.designationEn,
                  action: "DAK_BULK_ASSIGNED",
                  entityType: "DAK",
                  entityRef: `${bulkConfirm.rows.length} Daks`,
                  summary: `Bulk assigned ${bulkConfirm.rows.length} Dak(s) to ${target.nameEn}.`,
                },
              ),
            );
            toast.success(
              isBn
                ? `${bulkConfirm.rows.length} টি ডাক বণ্টন করা হয়েছে।`
                : `Assigned ${bulkConfirm.rows.length} Dak(s) to ${target.nameEn}.`,
            );
            setBulkPostId("");
          } else {
            const nowIso = new Date().toISOString();
            const diaryRefs = bulkConfirm.rows.map((r) => r.diaryNo).join(", ");
            updateMockDb((curr) =>
              appendAuditLog(
                {
                  ...curr,
                  daks: curr.daks.map((d) =>
                    ids.has(d.id)
                      ? {
                          ...d,
                          status: "CLOSED",
                          closeReason: "Bulk disposed from Dak Queue",
                          closedByName: actor.nameEn,
                          closedAt: nowIso,
                        }
                      : d,
                  ),
                },
                {
                  actorUserId: actor.userId,
                  actorPostId: actor.postId,
                  actorName: actor.nameEn,
                  actorDesignation: actor.designationEn,
                  action: "DAK_BULK_CLOSED",
                  entityType: "DAK",
                  entityRef: `${bulkConfirm.rows.length} Daks`,
                  summary: `Bulk closed ${bulkConfirm.rows.length} Dak(s): ${diaryRefs}.`,
                },
              ),
            );
            toast.success(
              isBn
                ? `${bulkConfirm.rows.length} টি ডাক বন্ধ হয়েছে (${diaryRefs})।`
                : `Closed ${bulkConfirm.rows.length} Dak(s): ${diaryRefs}.`,
            );
          }
          bulkConfirm.clear();
          setBulkConfirm(null);
        }}
      />
    </div>
  );
}
