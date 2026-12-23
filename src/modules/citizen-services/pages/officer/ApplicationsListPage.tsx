import { useMemo, useState } from "react";
import { Archive, Eye, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { useCspDb } from "../../hooks/useCspDb";
import { CSP_STATUS_META } from "../../constants/cspConstants";
import { SlaCountdownBadge } from "../../components/shared/SlaCountdownBadge";
import { MaskedValue } from "../../components/shared/MaskedValue";
import { maskNid } from "../../utils/maskPii";
import { ApplicationViewModal } from "../../components/officer/ApplicationViewModal";
import { assignApplicationOfficer, bulkAssignApplications } from "../../services/cspService";
import type { ServiceApplication } from "../../types/cspTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type CspQueueMode =
  | "DESK_INBOX"
  | "DESK_ACTION"
  | "DESK_INSPECTIONS"
  | "DESK_QUERY"
  | "DESK_COUNTER"
  | "DESK_COMPLETED"
  | "DESK_PARKED"
  | "ALL"
  | "UNASSIGNED"
  | "VERIFICATION"
  | "QUERY_SENT"
  | "INSPECTION_PENDING"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "REJECTED"
  | "ISSUED"
  | "CLOSED";

const MODE_LABELS: Record<CspQueueMode, { en: string; bn: string; group: string }> = {
  DESK_INBOX: { en: "Inbox", bn: "ইনবক্স", group: "My Desk" },
  DESK_ACTION: { en: "Awaiting My Action", bn: "আমার সিদ্ধান্তের অপেক্ষায়", group: "My Desk" },
  DESK_INSPECTIONS: { en: "Inspection Assigned", bn: "পরিদর্শনের জন্য নির্ধারিত", group: "My Desk" },
  DESK_QUERY: { en: "Query / Returned", bn: "তথ্য চাওয়া / ফেরত", group: "My Desk" },
  DESK_COUNTER: { en: "Counter Drafts", bn: "কাউন্টার খসড়া", group: "My Desk" },
  DESK_COMPLETED: { en: "Completed By Me", bn: "আমার সম্পন্ন কাজ", group: "My Desk" },
  DESK_PARKED: { en: "Parked & Follow-Up", bn: "স্থগিত ও ফলো-আপ", group: "My Desk" },
  ALL: { en: "All Applications", bn: "সব আবেদন", group: "Applications" },
  UNASSIGNED: { en: "New / Unassigned", bn: "নতুন / অবণ্টিত", group: "Applications" },
  VERIFICATION: { en: "Under Verification", bn: "যাচাইয়ের অধীনে", group: "Applications" },
  QUERY_SENT: { en: "Query Sent To Citizen", bn: "নাগরিকের কাছে তথ্য চাওয়া", group: "Applications" },
  INSPECTION_PENDING: { en: "Inspection Pending", bn: "পরিদর্শন অপেক্ষমাণ", group: "Applications" },
  AWAITING_APPROVAL: { en: "Awaiting Approval", bn: "অনুমোদনের অপেক্ষায়", group: "Applications" },
  APPROVED: { en: "Approved", bn: "অনুমোদিত", group: "Applications" },
  REJECTED: { en: "Rejected", bn: "নামঞ্জুর", group: "Applications" },
  ISSUED: { en: "Certificate Issued", bn: "সনদ ইস্যুকৃত", group: "Applications" },
  CLOSED: { en: "Closed", bn: "নিষ্পত্তিকৃত / বন্ধ", group: "Applications" },
};

interface ApplicationsListPageProps {
  mode: CspQueueMode;
  onNavigate: (to: string) => void;
}

export function ApplicationsListPage({ mode, onNavigate }: ApplicationsListPageProps) {
  const { activeRole, language } = useAppStore();
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const isBn = language === "bn";
  const { db } = useCspDb();
  const [viewing, setViewing] = useState<ServiceApplication | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [scope, setScope] = useState<"MY_DESK" | "FULL_OFFICE">("FULL_OFFICE");
  const [bulkPostId, setBulkPostId] = useState("post-so-1");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const isDeskQueue = mode.startsWith("DESK_");

  const baseRows = useMemo(() => {
    return db.applications.filter((a) => {
      if (isDeskQueue && scope === "MY_DESK" && a.assignedOfficerPostId !== profile.postId) {
        return false;
      }
      if (mode === "ALL") return true;
      if (mode === "DESK_INBOX")
        return a.status === "SUBMITTED" || a.status === "UNDER_VERIFICATION" || a.status === "AWAITING_APPROVAL";
      if (mode === "DESK_ACTION")
        return a.status === "UNDER_VERIFICATION" || a.status === "AWAITING_APPROVAL";
      if (mode === "DESK_INSPECTIONS" || mode === "INSPECTION_PENDING")
        return a.status === "INSPECTION_PENDING";
      if (mode === "DESK_QUERY" || mode === "QUERY_SENT")
        return a.status === "QUERY_SENT";
      if (mode === "DESK_COUNTER") return a.channel === "COUNTER" && a.status === "DRAFT";
      if (mode === "DESK_COMPLETED" || mode === "ISSUED") return a.status === "CERTIFICATE_ISSUED";
      if (mode === "DESK_PARKED") return Boolean(a.isParked);
      if (mode === "UNASSIGNED") return a.status === "SUBMITTED";
      if (mode === "VERIFICATION") return a.status === "UNDER_VERIFICATION";
      if (mode === "AWAITING_APPROVAL") return a.status === "AWAITING_APPROVAL";
      if (mode === "APPROVED") return a.status === "APPROVED";
      if (mode === "REJECTED") return a.status === "REJECTED";
      if (mode === "CLOSED") return a.status === "CLOSED" || a.status === "WITHDRAWN";
      return true;
    });
  }, [db.applications, mode, isDeskQueue, scope, profile.postId]);

  const rows = useMemo(() => {
    return baseRows.filter((a) => {
      if (filters.serviceId && a.serviceId !== filters.serviceId) return false;
      if (filters.channel && a.channel !== filters.channel) return false;
      if (filters.status && a.status !== filters.status) return false;
      if (filters.fromDate && a.submittedAt < filters.fromDate) return false;
      if (filters.toDate && a.submittedAt > filters.toDate) return false;
      return true;
    });
  }, [baseRows, filters]);

  const columns: DataTableColumn<ServiceApplication>[] = [
    {
      key: "trackingNo",
      label: isBn ? "ট্র্যাকিং নং" : "Tracking No",
      sortable: true,
      accessor: (a) => a.trackingNo,
      render: (a) => (
        <span className="font-extrabold text-primary tabular-nums">{a.trackingNo}</span>
      ),
    },
    {
      key: "service",
      label: isBn ? "সেবা" : "Service",
      accessor: (a) => db.services.find((s) => s.id === a.serviceId)?.nameEn || "",
      render: (a) => {
        const srv = db.services.find((s) => s.id === a.serviceId);
        return (
          <div className="max-w-[200px] truncate font-semibold text-foreground">
            {srv ? (isBn ? srv.nameBn : srv.nameEn) : "—"}
          </div>
        );
      },
    },
    {
      key: "applicant",
      label: isBn ? "আবেদনকারী" : "Applicant",
      accessor: (a) => `${a.applicantName} (${maskNid(a.applicantNid)})`,
      render: (a) => (
        <div className="leading-tight">
          <div className="font-bold text-foreground">{a.applicantName}</div>
          <div className="text-[10px] text-muted-foreground">
            <MaskedValue value={a.applicantNid} kind="NID" />
          </div>
        </div>
      ),
    },
    {
      key: "area",
      label: isBn ? "এলাকা" : "Service Area",
      accessor: (a) => `${a.serviceArea.zone} ${a.serviceArea.ward}`,
      render: (a) => (
        <span className="text-[11px] text-muted-foreground">
          {a.serviceArea.zone} • {a.serviceArea.ward}
        </span>
      ),
    },
    {
      key: "sla",
      label: isBn ? "SLA অবস্থা" : "SLA",
      accessor: (a) => a.slaDueDate,
      render: (a) => (
        <SlaCountdownBadge
          dueDateIso={a.slaDueDate}
          paused={a.slaPaused}
          language={language}
        />
      ),
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (a) => a.status,
      render: (a) => {
        const m = CSP_STATUS_META[a.status];
        return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${m.tone}`}>
            {isBn ? m.labelBn : m.labelEn}
          </span>
        );
      },
    },
  ];

  const meta = MODE_LABELS[mode];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "নাগরিক সেবা" : "Citizen Services", onClick: () => onNavigate("/citizen-services/dashboard") },
          { label: meta.group },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[
          { label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" },
          ...(isDeskQueue
            ? [
                {
                  label: scope === "MY_DESK" ? "My Desk" : "Full Office",
                  value: rows.length,
                  tone: "info" as const,
                },
              ]
            : []),
        ]}
        secondaryAction={
          isDeskQueue
            ? {
                label: scope === "MY_DESK" ? "Show Full Office" : "Filter My Desk",
                icon: UserCheck,
                onClick: () =>
                  setScope((s) => (s === "MY_DESK" ? "FULL_OFFICE" : "MY_DESK")),
              }
            : activeRole !== "AUD" && mode === "UNASSIGNED" && rows.length > 0
              ? {
                  label: "Claim Next Unassigned",
                  icon: Archive,
                  onClick: () => {
                    const target = [...rows]
                      .filter((a) => !a.assignedOfficerPostId && a.status !== "CLOSED" && a.status !== "REJECTED" && a.status !== "WITHDRAWN")
                      .sort((a, b) => a.slaDueDate.localeCompare(b.slaDueDate))[0];
                    if (!target) return;
                    const res = assignApplicationOfficer({
                      applicationId: target.id,
                      officerPostId: profile.postId,
                      officerName: profile.nameEn,
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                    });
                    if (!res.ok) toast.error(res.error);
                    else toast.success(`Claimed ${target.trackingNo} to your desk.`);
                  },
                }
              : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Applications"}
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
            key: "serviceId",
            label: isBn ? "সেবা" : "Service",
            type: "select",
            options: db.services.map((s) => ({
              value: s.id,
              label: isBn ? s.nameBn : s.nameEn,
            })),
          },
          {
            key: "channel",
            label: isBn ? "মাধ্যম" : "Channel",
            type: "select",
            options: [
              { value: "ONLINE", label: "Online" },
              { value: "COUNTER", label: "Counter" },
              { value: "REPRESENTATIVE", label: "Representative" },
            ],
          },
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
          { key: "toDate", label: isBn ? "তারিখ পর্যন্ত" : "To Date", type: "date" },
        ]}
      />

      {activeRole !== "AUD" && rows.length > 0 && (
        <div className="rounded-xl bg-card border border-border/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs">
          <div className="font-semibold text-muted-foreground">
            {isBn ? "বাল্ক অ্যাসাইন:" : "Bulk Assign:"}{" "}
            <strong className="text-foreground">{selectedIds.length || rows.length}</strong>{" "}
            {selectedIds.length > 0
              ? isBn ? "টি নির্বাচিত" : "selected"
              : isBn ? "টি তালিকাভুক্ত সক্রিয় আবেদন" : "filtered active application(s)"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-52">
              <FormSelect
                label=""
                value={bulkPostId}
                onChange={(e) => setBulkPostId(e.target.value)}
                options={[
                  { value: "post-da-1", label: "Tahmid Afsar (DA)" },
                  { value: "post-so-1", label: "Sadia Afrin (SO)" },
                  { value: "post-js", label: "Dr. Farhana Rahman (JS)" },
                ]}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const targetIds = selectedIds.length > 0 ? selectedIds : rows.map((r) => r.id);
                const officerName =
                  bulkPostId === "post-da-1"
                    ? "Tahmid Afsar"
                    : bulkPostId === "post-so-1"
                      ? "Sadia Afrin"
                      : "Dr. Farhana Rahman";
                const res = bulkAssignApplications({
                  applicationIds: targetIds,
                  officerPostId: bulkPostId,
                  officerName,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                toast.success(
                  `Bulk-assigned ${res.assignedCount} application(s)${res.skippedCount ? ` (${res.skippedCount} terminal skipped)` : ""}.`,
                );
                setSelectedIds([]);
              }}
              className="h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Assign to Officer
            </button>
          </div>
        </div>
      )}
      {activeRole !== "AUD" && rows.length > 0 && (
        <div className="rounded-xl bg-card border border-border/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs">
          <div className="font-semibold text-muted-foreground">
            {isBn ? "বাল্ক অ্যাসাইন:" : "Bulk Assign:"}{" "}
            <strong className="text-foreground">{selectedIds.length || rows.length}</strong>{" "}
            {selectedIds.length > 0
              ? isBn ? "টি নির্বাচিত" : "selected"
              : isBn ? "টি তালিকাভুক্ত সক্রিয় আবেদন" : "filtered active application(s)"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Bulk assign officer"
              value={bulkPostId}
              onChange={(e) => setBulkPostId(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-semibold"
            >
              <option value="post-da-1">Tahmid Afsar (DA)</option>
              <option value="post-so-1">Sadia Afrin (SO)</option>
              <option value="post-js">Dr. Farhana Rahman (JS)</option>
            </select>
            <button
              type="button"
              onClick={() => {
                const targetIds = selectedIds.length > 0 ? selectedIds : rows.map((r) => r.id);
                const officerName =
                  bulkPostId === "post-da-1"
                    ? "Tahmid Afsar"
                    : bulkPostId === "post-so-1"
                      ? "Sadia Afrin"
                      : "Dr. Farhana Rahman";
                const res = bulkAssignApplications({
                  applicationIds: targetIds,
                  officerPostId: bulkPostId,
                  officerName,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                toast.success(
                  `Bulk-assigned ${res.assignedCount} application(s)${res.skippedCount ? ` (${res.skippedCount} terminal skipped)` : ""}.`,
                );
                setSelectedIds([]);
              }}
              className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Assign to Officer
            </button>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={rows}
        exportFilename={`csp-${mode.toLowerCase()}`}
        onRowClick={(a) => setViewing(a)}
        rowActions={(a) => (
          {activeRole !== "AUD" && rows.length > 0 && (
        <div className="rounded-xl bg-card border border-border/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-2xs">
          <div className="font-semibold text-muted-foreground">
            {isBn ? "বাল্ক অ্যাসাইন:" : "Bulk Assign:"}{" "}
            <strong className="text-foreground">{selectedIds.length || rows.length}</strong>{" "}
            {selectedIds.length > 0
              ? isBn ? "টি নির্বাচিত" : "selected"
              : isBn ? "টি তালিকাভুক্ত সক্রিয় আবেদন" : "filtered active application(s)"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Bulk assign officer"
              value={bulkPostId}
              onChange={(e) => setBulkPostId(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-border bg-background text-xs font-semibold"
            >
              <option value="post-da-1">Tahmid Afsar (DA)</option>
              <option value="post-so-1">Sadia Afrin (SO)</option>
              <option value="post-js">Dr. Farhana Rahman (JS)</option>
            </select>
            <button
              type="button"
              onClick={() => {
                const targetIds = selectedIds.length > 0 ? selectedIds : rows.map((r) => r.id);
                const officerName =
                  bulkPostId === "post-da-1"
                    ? "Tahmid Afsar"
                    : bulkPostId === "post-so-1"
                      ? "Sadia Afrin"
                      : "Dr. Farhana Rahman";
                const res = bulkAssignApplications({
                  applicationIds: targetIds,
                  officerPostId: bulkPostId,
                  officerName,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                toast.success(
                  `Bulk-assigned ${res.assignedCount} application(s)${res.skippedCount ? ` (${res.skippedCount} terminal skipped)` : ""}.`,
                );
                setSelectedIds([]);
              }}
              className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Assign to Officer
            </button>
          </div>
        </div>
      )}

      <DataTableRowActions
            primary={{
              label: isBn ? "বিস্তারিত" : "View & Process",
              icon: Eye,
              onClick: () => setViewing(a),
            }}
          />
        )}
      />

      <ApplicationViewModal
        application={viewing}
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
