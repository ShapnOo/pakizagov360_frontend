import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye } from "lucide-react";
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
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { updateMockDb } from "@/modules/e-office/services/mockDb";
import type { ActionPoint } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface ActionPointsPageProps {
  onNavigate: (to: string) => void;
}

export function ActionPointsPage({ onNavigate }: ActionPointsPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [viewing, setViewing] = useState<ActionPoint | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    const openId = new URLSearchParams(window.location.search).get("openId");
    if (!openId) return;
    const found = db.actionPoints.find((a) => a.id === openId);
    if (found) setViewing(found);
  }, [db.actionPoints]);

  const canCompleteAction = (ap: ActionPoint) =>
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    activeRole === "AUTH" ||
    ap.responsiblePostId === profile.postId;

  const filteredRows = useMemo(() => {
    return db.actionPoints.filter((a) => {
      if (filters.status && a.status !== filters.status) return false;
      if (filters.priority && a.priority !== filters.priority) return false;
      if (filters.responsiblePostId && a.responsiblePostId !== filters.responsiblePostId) return false;
      if (filters.dueBefore && a.deadline > filters.dueBefore) return false;
      return true;
    });
  }, [db.actionPoints, filters]);

  const handleComplete = (ap: ActionPoint) => {
    if (!canCompleteAction(ap)) {
      toast.error(
        isBn
          ? "শুধুমাত্র দায়িত্বপ্রাপ্ত কর্মকর্তা বা অনুমোদনকারী এটি সম্পন্ন করতে পারবেন।"
          : "Only the responsible officer, Auth, or Admin can complete this action point.",
      );
      return;
    }
    updateMockDb((curr) => ({
      ...curr,
      actionPoints: curr.actionPoints.map((item) =>
        item.id === ap.id ? { ...item, status: "COMPLETED" as const } : item,
      ),
    }));
    toast.success(isBn ? "সিদ্ধান্ত বাস্তবায়িত হিসেবে চিহ্নিত হয়েছে।" : "Action point marked completed.");
    setViewing(null);
  };

  const columns: DataTableColumn<ActionPoint>[] = [
    {
      key: "decision",
      label: isBn ? "সিদ্ধান্ত" : "Decision",
      accessor: (a) => a.decisionText,
      render: (a) => (
        <div className="max-w-[300px]">
          <div className="font-bold text-foreground truncate">{a.decisionText}</div>
          <div className="text-[10px] text-muted-foreground truncate">{a.meetingTitle}</div>
        </div>
      ),
    },
    {
      key: "responsible",
      label: isBn ? "দায়িত্বপ্রাপ্ত" : "Responsible Officer",
      accessor: (a) => findPostHolder(a.responsiblePostId)?.nameEn || "",
      render: (a) => {
        const holder = findPostHolder(a.responsiblePostId);
        return <span className="font-semibold">{holder ? (isBn ? holder.nameBn : holder.nameEn) : "—"}</span>;
      },
    },
    {
      key: "deadline",
      label: isBn ? "শেষ তারিখ" : "Deadline",
      sortable: true,
      accessor: (a) => a.deadline,
      render: (a) => <span className="tabular-nums text-destructive font-bold">{a.deadline}</span>,
    },
    {
      key: "priority",
      label: isBn ? "অগ্রাধিকার" : "Priority",
      accessor: (a) => a.priority,
      render: (a) => <PriorityBadge priority={a.priority} language={language} />,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (a) => a.status,
      render: (a) => <StatusPill status={a.status} language={language} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "সভা" : "Meetings" },
          { label: isBn ? "সিদ্ধান্ত বাস্তবায়ন" : "Action Points" },
        ]}
        statPills={[{ label: isBn ? "মোট" : "Total", value: db.actionPoints.length, tone: "warning" }]}
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Action Points"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={db.actionPoints.length}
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
              { value: "IN_PROGRESS", label: "In Progress" },
              { value: "OVERDUE", label: "Overdue" },
              { value: "COMPLETED", label: "Completed" },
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
            key: "responsiblePostId",
            label: isBn ? "দায়িত্বপ্রাপ্ত" : "Responsible Officer",
            type: "select",
            options: db.postHolders.map((p) => ({
              value: p.postId,
              label: isBn ? p.nameBn : p.nameEn,
            })),
          },
          { key: "dueBefore", label: isBn ? "শেষ তারিখ পর্যন্ত" : "Due Before", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename="action-points"
        onRowClick={(a) => setViewing(a)}
        rowActions={(a) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "দেখুন" : "View",
              icon: Eye,
              onClick: () => setViewing(a),
            }}
            secondary={{
              label: isBn ? "সম্পন্ন" : "Mark Completed",
              icon: CheckCircle2,
              disabled: a.status === "COMPLETED" || !canCompleteAction(a),
              onClick: () => handleComplete(a),
            }}
          />
        )}
      />

      <ViewModal
        open={Boolean(viewing)}
        onOpenChange={(o) => !o && setViewing(null)}
        title={isBn ? "সভার সিদ্ধান্ত বাস্তবায়ন" : "Meeting Action Point"}
        subtitle={viewing?.meetingTitle}
        badge={viewing ? <StatusPill status={viewing.status} language={language} /> : undefined}
        size="lg"
        footer={
          viewing && viewing.status !== "COMPLETED" && canCompleteAction(viewing) ? (
            <button
              type="button"
              onClick={() => handleComplete(viewing)}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="size-3.5" />
              <span>{isBn ? "সম্পন্ন হিসেবে চিহ্নিত করুন" : "Mark Completed"}</span>
            </button>
          ) : undefined
        }
      >
        {viewing && (() => {
          const meeting = db.meetings.find((m) => m.id === viewing.meetingId);
          const owner = findPostHolder(viewing.responsiblePostId);
          const chair = findPostHolder(meeting?.chairPostId);
          return (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg bg-muted/30 border border-border/75 p-4 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  {isBn ? "সিদ্ধান্তের বিবরণ" : "Decision / Action Item"}
                </span>
                <div className="text-[13px] font-bold text-foreground leading-relaxed">
                  {viewing.decisionText}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg bg-card border border-border/75 p-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">{isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা" : "Responsible Officer"}</span>
                  <strong>{owner ? (isBn ? owner.nameBn : owner.nameEn) : "—"}</strong>
                  <div className="text-[10.5px] text-muted-foreground">{owner ? (isBn ? owner.designationBn : owner.designationEn) : ""}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">{isBn ? "শেষ তারিখ" : "Deadline"}</span>
                  <strong className="text-destructive tabular-nums">{viewing.deadline}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">{isBn ? "অগ্রাধিকার" : "Priority"}</span>
                  <div className="mt-0.5"><PriorityBadge priority={viewing.priority} language={language} /></div>
                </div>
                {meeting && (
                  <>
                    <div className="col-span-2">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">{isBn ? "সভার শিরোনাম" : "Source Meeting"}</span>
                      <strong className="text-foreground">{meeting.title}</strong>
                      <div className="text-[10.5px] text-muted-foreground tabular-nums">{meeting.meetingDate} • {meeting.startTime}–{meeting.endTime} • {meeting.venueOrLink}</div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">{isBn ? "সভাপতি" : "Chair"}</span>
                      <strong>{chair ? (isBn ? chair.nameBn : chair.nameEn) : "—"}</strong>
                    </div>
                  </>
                )}
              </div>
              {viewing.remarks && (
                <div className="rounded-lg bg-card border border-border/75 p-3.5">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">{isBn ? "মন্তব্য" : "Remarks"}</span>
                  <p className="text-foreground">{viewing.remarks}</p>
                </div>
              )}
            </div>
          );
        })()}
      </ViewModal>
    </div>
  );
}
