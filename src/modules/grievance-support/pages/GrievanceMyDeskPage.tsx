import { useMemo, useState } from "react";
import { CheckCircle2, Eye, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import { actOnResolutionApproval, addCorrespondence } from "../services/grievanceService";
import { computeSlaStatus } from "../services/slaEngine";
import type { AuditEntry, ComplaintRecord, ResolutionDraft } from "../types";

export type MyDeskSection = "assigned" | "approvals" | "overdue" | "citizen-replies" | "history";

const SECTION_TITLES: Record<MyDeskSection, { en: string; bn: string; sub: string }> = {
  assigned: {
    en: "My Assigned Cases",
    bn: "আমার নির্ধারিত অভিযোগ",
    sub: "Active complaints currently assigned to officers under oversight.",
  },
  approvals: {
    en: "Pending My Approval",
    bn: "অনুমোদনের অপেক্ষায়",
    sub: "Draft resolutions awaiting multi-step approval chain sign-off.",
  },
  overdue: {
    en: "Overdue & Due Soon",
    bn: "মেয়াদোত্তীর্ণ ও আসন্ন",
    sub: "Cases approaching or breaching SLA — send Interim Reply per Cabinet Division GRS rules.",
  },
  "citizen-replies": {
    en: "Pending Citizen Replies",
    bn: "নাগরিক জবাবের অপেক্ষায়",
    sub: "Cases paused awaiting supporting documents or challan clarification.",
  },
  history: {
    en: "My Action History",
    bn: "আমার কার্যক্রমের ইতিহাস",
    sub: "Immutable audit trail of officer actions, PII reveals and status transitions.",
  },
};

export function GrievanceMyDeskPage({ section }: { section: MyDeskSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const meta = SECTION_TITLES[section];

  const [viewCase, setViewCase] = useState<ComplaintRecord | null>(null);

  const complaintRows = useMemo(() => {
    if (section === "assigned") {
      return db.complaints.filter((c) => c.assignedOfficerId && !["CLOSED", "REJECTED_NON_MAINTAINABLE"].includes(c.status));
    }
    if (section === "overdue") {
      return db.complaints.filter((c) => {
        const h = computeSlaStatus(c, db.holidays).health;
        return h === "OVERDUE" || h === "DUE_SOON";
      });
    }
    if (section === "citizen-replies") {
      return db.complaints.filter((c) => c.status === "QUERY_SENT");
    }
    return [];
  }, [db.complaints, db.holidays, section]);

  const approvalRows = useMemo(
    () => db.resolutions.filter((r) => r.status === "IN_APPROVAL"),
    [db.resolutions],
  );

  const handleInterimReply = async (c: ComplaintRecord) => {
    const ok = await confirm({
      title: `Send Interim Reply for ${c.trackingNo}?`,
      description: "This logs an official SLA delay notice to the citizen and records an audit entry.",
      confirmLabel: "Yes, Send Interim Reply",
    });
    if (!ok) return;
    addCorrespondence({
      complaintId: c.id,
      trackingNo: c.trackingNo,
      type: "INTERIM_REPLY",
      direction: "OUTBOUND",
      subject: `Interim Reply — SLA Delay Update (${c.trackingNo})`,
      body: "Investigation requires additional verification. A revised disposal date has been notified to the citizen.",
      recipientName: c.complainant.fullName ?? "Citizen",
      sentBy: "Tahmid Afsar Shapno",
      status: "SENT",
    });
    toast.success(`Interim Reply logged for ${c.trackingNo}`);
  };

  const handleApproval = async (r: ResolutionDraft, action: "APPROVE" | "RETURN") => {
    const ok = await confirm({
      title: action === "APPROVE" ? `Approve resolution for ${r.trackingNo}?` : `Return resolution for ${r.trackingNo}?`,
      description:
        action === "APPROVE"
          ? "This advances the approval chain toward final disposal."
          : "This returns the draft resolution for revision.",
      confirmLabel: action === "APPROVE" ? "Yes, Approve" : "Yes, Return",
      variant: action === "RETURN" ? "destructive" : "default",
    });
    if (!ok) return;
    const res = actOnResolutionApproval(
      r.id,
      action,
      action === "APPROVE" ? "Approved via My Desk." : "Returned for clarification.",
    );
    if (res.ok) {
      toast.success(action === "APPROVE" ? `Approved ${r.trackingNo}` : `Returned ${r.trackingNo}`);
    } else {
      toast.error(res.error ?? "Action failed");
    }
  };

  const complaintColumns: DataTableColumn<ComplaintRecord>[] = [
    {
      key: "trackingNo",
      label: "Tracking No",
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span>,
    },
    {
      key: "subject",
      label: "Subject",
      render: (r) => (
        <div className="min-w-[200px]">
          <p className="text-xs font-bold text-foreground line-clamp-1">{r.subject}</p>
          <p className="text-[10.5px] text-muted-foreground">
            {r.assignedOfficerName ?? "Unassigned"} • {r.division}
          </p>
        </div>
      ),
    },
    {
      key: "sensitivity",
      label: "Sensitivity",
      render: (r) => <SensitivityBadge level={r.sensitivity} language={language} compact />,
    },
    {
      key: "slaDueDate",
      label: "SLA",
      sortable: true,
      render: (r) => <GrievanceSlaBadge complaint={r} holidays={db.holidays} language={language} />,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <GrievanceStatusBadge status={r.status} language={language} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewCase(r)}
            className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
            title="View Dossier"
          >
            <Eye className="size-3.5" />
          </button>
          {section === "overdue" && (
            <button
              type="button"
              onClick={() => handleInterimReply(r)}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-amber-100 px-2 text-[10.5px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
              title="Send Interim Reply"
            >
              <Send className="size-3" /> Interim
            </button>
          )}
        </div>
      ),
    },
  ];

  const approvalColumns: DataTableColumn<ResolutionDraft>[] = [
    {
      key: "trackingNo",
      label: "Tracking No",
      render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span>,
    },
    {
      key: "summary",
      label: "Proposed Decision",
      render: (r) => (
        <div className="min-w-[220px]">
          <p className="text-xs font-bold text-foreground">{r.summary}</p>
          <p className="text-[10.5px] text-muted-foreground">
            {r.outcomeType} • Drafted by {r.draftedBy}
          </p>
        </div>
      ),
    },
    {
      key: "remedyRequired",
      label: "Remedy Gate",
      render: (r) => (
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.remedyRequired ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
          {r.remedyRequired ? "Required" : "None"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleApproval(r, "APPROVE")}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            <CheckCircle2 className="size-3" /> Approve
          </button>
          <button
            type="button"
            onClick={() => handleApproval(r, "RETURN")}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            <XCircle className="size-3" /> Return
          </button>
        </div>
      ),
    },
  ];

  const auditColumns: DataTableColumn<AuditEntry>[] = [
    {
      key: "timestamp",
      label: "Timestamp",
      render: (r) => <span className="font-mono text-[11px] text-muted-foreground">{r.timestamp.slice(0, 16).replace("T", " ")}</span>,
    },
    {
      key: "trackingNo",
      label: "Ref No",
      render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackingNo ?? r.entityId}</span>,
    },
    {
      key: "actorName",
      label: "Actor",
      render: (r) => <span className="text-xs font-semibold">{r.actorName} ({r.actorRole})</span>,
    },
    {
      key: "action",
      label: "Action",
      render: (r) => <span className="text-xs font-bold text-foreground">{r.action}</span>,
    },
    {
      key: "fieldDiff",
      label: "Details",
      render: (r) => <span className="text-[11px] text-muted-foreground">{r.fieldDiff ?? "—"}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "আমার ডেস্ক" : "My Desk" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[
          { label: isBn ? "মোট রেকর্ড" : "Records", value: section === "approvals" ? approvalRows.length : section === "history" ? db.auditLogs.length : complaintRows.length, tone: "primary" },
        ]}
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "approvals" ? (
          <DataTable data={approvalRows} columns={approvalColumns} />
        ) : section === "history" ? (
          <DataTable data={db.auditLogs} columns={auditColumns} />
        ) : (
          <DataTable data={complaintRows} columns={complaintColumns} />
        )}
      </div>

      {viewCase && (
        <GovRecordViewModal
          open={Boolean(viewCase)}
          onClose={() => setViewCase(null)}
          title={`Case Dossier — ${viewCase.trackingNo}`}
          formTitle="GRIEVANCE MY DESK SUMMARY"
          refNo={viewCase.trackingNo}
          date={viewCase.submittedAt}
          sections={[
            {
              title: "Complaint Summary",
              fields: [
                { label: "Tracking No", value: viewCase.trackingNo, mono: true },
                { label: "Status", value: <GrievanceStatusBadge status={viewCase.status} /> },
                { label: "Subject", value: viewCase.subject, fullWidth: true },
                { label: "Description", value: viewCase.description, fullWidth: true },
                { label: "SLA Due Date", value: viewCase.slaDueDate, mono: true },
                { label: "Interim Replies Sent", value: String(viewCase.interimReplySentCount) },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
