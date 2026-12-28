import { useMemo, useState } from "react";
import { ArrowRightLeft, Eye, GitMerge, MessageSquarePlus, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { CoiWarningBanner } from "../components/CoiWarningBanner";
import { ComplaintProfile360Modal } from "../components/ComplaintProfile360Modal";
import { DuplicateMergeModal } from "../components/DuplicateMergeModal";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import { GRIEVANCE_OFFICES, GRIEVANCE_OFFICERS } from "../constants/grievanceConstants";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import {
  addOpinionRequest,
  assignComplaint,
  checkCoiConflict,
  mergeDuplicateComplaints,
  respondOpinionRequest,
  transferComplaint,
} from "../services/grievanceService";
import type { ComplaintRecord, OpinionRequest } from "../types";

export type TriageSection = "unassigned" | "assign" | "transfers" | "opinions" | "duplicates";

const META: Record<TriageSection, { en: string; bn: string }> = {
  unassigned: { en: "Unassigned Triage Queue", bn: "অবণ্টনকৃত অভিযোগ" },
  assign: { en: "Assign / Reassign Officer (Form #7)", bn: "কর্মকর্তা নির্ধারণ / বদল" },
  transfers: { en: "Inter-Office Transfers (Form #8)", bn: "আন্তঃদপ্তর স্থানান্তর" },
  opinions: { en: "Opinion Requests", bn: "মতামতের অনুরোধ" },
  duplicates: { en: "Duplicate Detection & Merge", bn: "দ্বৈত অভিযোগ ও একীভূতকরণ" },
};

export function GrievanceTriagePage({ section }: { section: TriageSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [profileItem, setProfileItem] = useState<ComplaintRecord | null>(null);
  const [assignTarget, setAssignTarget] = useState<ComplaintRecord | null>(null);
  const [selectedOfficerId, setSelectedOfficerId] = useState("");
  const [transferTarget, setTransferTarget] = useState<ComplaintRecord | null>(null);
  const [targetOfficeId, setTargetOfficeId] = useState("OFF-CTG-01");
  const [transferReason, setTransferReason] = useState("");
  const [mergePair, setMergePair] = useState<{ primary: ComplaintRecord; duplicate: ComplaintRecord } | null>(null);
  const [opModalOpen, setOpModalOpen] = useState(false);
  const [opComplaintId, setOpComplaintId] = useState(db.complaints[0]?.id ?? "");
  const [opQuestion, setOpQuestion] = useState("");
  const [opDueDate, setOpDueDate] = useState("2027-01-10");

  const rows = useMemo(() => {
    if (section === "unassigned") {
      return db.complaints.filter((c) => !c.assignedOfficerId && !["CLOSED", "MERGED_DUPLICATE", "REJECTED_NON_MAINTAINABLE"].includes(c.status));
    }
    if (section === "transfers") {
      return db.complaints.filter((c) => c.status === "TRANSFERRED" || c.status === "TRIAGE" || c.status === "SUBMITTED");
    }
    if (section === "duplicates") {
      return db.complaints.filter((c) => Boolean(c.duplicateOfId) || c.tags.includes("Duplicate Pair"));
    }
    return db.complaints.filter((c) => !["CLOSED", "MERGED_DUPLICATE"].includes(c.status));
  }, [db.complaints, section]);

  const coiCheck = useMemo(() => {
    if (!assignTarget || !selectedOfficerId) return { blocked: false };
    return checkCoiConflict(assignTarget, selectedOfficerId);
  }, [assignTarget, selectedOfficerId]);

  const handleConfirmAssign = async () => {
    if (!assignTarget || !selectedOfficerId) return;
    const ok = await confirm({
      title: `Assign officer to ${assignTarget.trackingNo}?`,
      description: "Assignment will be logged to the case timeline and immutable audit trail.",
      confirmLabel: "Yes, Assign",
    });
    if (!ok) return;
    const res = assignComplaint(assignTarget.id, selectedOfficerId);
    if (res.ok) {
      toast.success(`Assigned ${assignTarget.trackingNo}`);
      setAssignTarget(null);
      setSelectedOfficerId("");
    } else {
      toast.error(res.error ?? "Assignment blocked by COI Hard Guard.");
    }
  };

  const handleConfirmTransfer = async () => {
    if (!transferTarget || !transferReason.trim()) {
      toast.error("Transfer reason is required.");
      return;
    }
    const ok = await confirm({
      title: `Transfer ${transferTarget.trackingNo} to ${targetOfficeId}?`,
      description: "Jurisdiction of this complaint will shift to the selected office.",
      confirmLabel: "Yes, Transfer",
    });
    if (!ok) return;
    const res = transferComplaint(transferTarget.id, targetOfficeId, transferReason);
    if (res.ok) {
      toast.success(`Transferred ${transferTarget.trackingNo} to ${targetOfficeId}`);
      setTransferTarget(null);
      setTransferReason("");
    }
  };

  const handleCreateOpinion = async () => {
    const c = db.complaints.find((x) => x.id === opComplaintId);
    if (!c || !opQuestion.trim()) {
      toast.error("Select complaint and enter question.");
      return;
    }
    const ok = await confirm({
      title: `Send opinion request for ${c.trackingNo}?`,
      confirmLabel: "Yes, Send",
    });
    if (!ok) return;
    addOpinionRequest({
      complaintId: c.id,
      trackingNo: c.trackingNo,
      requestedFromOfficeId: "OFF-HQ-01",
      requestedFromOfficerName: "A.K.M. Zaman",
      requestedBy: "Tahmid Afsar Shapno",
      question: opQuestion,
      dueDate: opDueDate,
      status: "PENDING",
    });
    toast.success("Opinion request sent.");
    setOpModalOpen(false);
    setOpQuestion("");
  };

  const columns: DataTableColumn<ComplaintRecord>[] = [
    {
      key: "trackingNo",
      label: "Tracking No",
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span>,
    },
    {
      key: "subject",
      label: "Subject & Office",
      render: (r) => (
        <div className="min-w-[200px]">
          <p className="text-xs font-bold line-clamp-1">{r.subject}</p>
          <p className="text-[10.5px] text-muted-foreground">
            {r.officeId} • {r.assignedOfficerName ?? "Unassigned"}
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
            onClick={() => setProfileItem(r)}
            className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
            title="View Profile 360"
          >
            <Eye className="size-3.5" />
          </button>
          {(section === "unassigned" || section === "assign") && (
            <button
              type="button"
              onClick={() => {
                setAssignTarget(r);
                setSelectedOfficerId(r.assignedOfficerId ?? "");
              }}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2 text-[10.5px] font-bold text-primary-foreground cursor-pointer"
            >
              <UserCheck className="size-3" /> Assign
            </button>
          )}
          {section === "transfers" && (
            <button
              type="button"
              onClick={() => setTransferTarget(r)}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-amber-100 px-2 text-[10.5px] font-bold text-amber-900 cursor-pointer"
            >
              <ArrowRightLeft className="size-3" /> Transfer
            </button>
          )}
          {section === "duplicates" && r.duplicateOfId && (
            <button
              type="button"
              onClick={() => {
                const primary = db.complaints.find((x) => x.id === r.duplicateOfId);
                if (primary) setMergePair({ primary, duplicate: r });
              }}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-violet-600 px-2 text-[10.5px] font-bold text-white cursor-pointer"
            >
              <GitMerge className="size-3" /> Merge
            </button>
          )}
        </div>
      ),
    },
  ];

  const opinionColumns: DataTableColumn<OpinionRequest>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackingNo}</span> },
    { key: "requestedFromOfficerName", label: "Requested From", render: (r) => <span className="text-xs font-semibold">{r.requestedFromOfficerName}</span> },
    { key: "question", label: "Question", render: (r) => <span className="text-xs">{r.question}</span> },
    { key: "dueDate", label: "Due Date", render: (r) => <span className="font-mono text-xs">{r.dueDate}</span> },
    { key: "status", label: "Status", render: (r) => <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.status === "RECEIVED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) =>
        r.status === "PENDING" ? (
          <button
            type="button"
            onClick={async () => {
              const ok = await confirm({
                title: `Record opinion response for ${r.trackingNo}?`,
                confirmLabel: "Yes, Save Response",
              });
              if (!ok) return;
              respondOpinionRequest(r.id, "Reviewed and verified against official records.");
              toast.success("Opinion recorded.");
            }}
            className="h-7 rounded-lg bg-emerald-600 px-2.5 text-[10.5px] font-bold text-white cursor-pointer"
          >
            Log Response
          </button>
        ) : (
          <span className="text-[11px] text-muted-foreground">Done</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "বণ্টন ও ট্রায়াজ" : "Assignment & Triage" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[{ label: "Items", value: section === "opinions" ? db.opinionRequests.length : rows.length, tone: "primary" }]}
        primaryAction={
          section === "opinions"
            ? { label: "Request Opinion", icon: MessageSquarePlus, onClick: () => setOpModalOpen(true) }
            : undefined
        }
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "opinions" ? (
          <DataTable data={db.opinionRequests} columns={opinionColumns} exportFilename="grievance-opinions" />
        ) : (
          <DataTable data={rows} columns={columns} exportFilename={`grievance-triage-${section}`} />
        )}
      </div>

      {/* Assign Modal with COI Hard Guard */}
      {assignTarget && (
        <ViewModal
          open={Boolean(assignTarget)}
          onOpenChange={(o) => !o && setAssignTarget(null)}
          title={`Assign Officer — ${assignTarget.trackingNo}`}
          subtitle={assignTarget.subject}
          size="md"
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" onClick={() => setAssignTarget(null)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedOfficerId || coiCheck.blocked}
                onClick={handleConfirmAssign}
                className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground disabled:opacity-50 cursor-pointer"
              >
                Confirm Assignment
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            {coiCheck.blocked && coiCheck.reason && (
              <CoiWarningBanner
                message={coiCheck.reason}
                suggestedOfficerName={coiCheck.suggestedOfficer?.name}
                onSelectSuggested={() =>
                  coiCheck.suggestedOfficer && setSelectedOfficerId(coiCheck.suggestedOfficer.id)
                }
                language={language}
              />
            )}
            <FormSelect
              label="Select Officer"
              value={selectedOfficerId}
              onChange={(e) => setSelectedOfficerId(e.target.value)}
              options={GRIEVANCE_OFFICERS.map((o) => ({
                value: o.id,
                label: `${o.name} — ${o.designation} (${o.unitId})`,
              }))}
            />
          </div>
        </ViewModal>
      )}

      {/* Transfer Modal */}
      {transferTarget && (
        <ViewModal
          open={Boolean(transferTarget)}
          onOpenChange={(o) => !o && setTransferTarget(null)}
          title={`Transfer Complaint — ${transferTarget.trackingNo}`}
          size="md"
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" onClick={() => setTransferTarget(null)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleConfirmTransfer} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">
                Transfer Case
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <FormSelect
              label="Target Office"
              value={targetOfficeId}
              onChange={(e) => setTargetOfficeId(e.target.value)}
              options={GRIEVANCE_OFFICES.map((o) => ({ value: o.id, label: o.name }))}
            />
            <FormTextarea
              label="Justification *"
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              rows={3}
              placeholder="Explain jurisdiction or workload basis for transfer..."
            />
          </div>
        </ViewModal>
      )}

      {/* Opinion Request Modal */}
      <ViewModal
        open={opModalOpen}
        onOpenChange={setOpModalOpen}
        title="Request Inter-Unit Opinion"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setOpModalOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleCreateOpinion} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">
              Send Request
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect
            label="Complaint"
            value={opComplaintId}
            onChange={(e) => setOpComplaintId(e.target.value)}
            options={db.complaints.map((c) => ({ value: c.id, label: `${c.trackingNo} — ${c.subject}` }))}
          />
          <FormInput label="Due Date" type="date" value={opDueDate} onChange={(e) => setOpDueDate(e.target.value)} />
          <FormTextarea label="Question / Clarification Needed *" value={opQuestion} onChange={(e) => setOpQuestion(e.target.value)} rows={3} />
        </div>
      </ViewModal>

      <DuplicateMergeModal
        open={Boolean(mergePair)}
        onClose={() => setMergePair(null)}
        primary={mergePair?.primary ?? null}
        duplicate={mergePair?.duplicate ?? null}
        onConfirmMerge={async (p, d) => {
          const ok = await confirm({
            title: "Confirm merging these duplicate complaints?",
            description: "The duplicate record will be marked MERGED_DUPLICATE and linked under the primary case.",
            confirmLabel: "Yes, Merge",
            variant: "destructive",
          });
          if (!ok) return;
          const res = mergeDuplicateComplaints(p, d);
          if (res.ok) toast.success("Duplicate merged successfully.");
          else toast.error(res.error ?? "Merge failed");
        }}
      />

      <ComplaintProfile360Modal
        complaint={profileItem}
        open={Boolean(profileItem)}
        onClose={() => setProfileItem(null)}
      />
    </div>
  );
}
