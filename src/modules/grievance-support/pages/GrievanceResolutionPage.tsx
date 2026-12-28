import { useMemo, useState } from "react";
import { CheckCircle2, Eye, Plus, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import {
  actOnResolutionApproval,
  markNonMaintainable,
  saveResolutionDraft,
  verifyRemedyAndClose,
} from "../services/grievanceService";
import type { ComplaintRecord, ResolutionDraft } from "../types";

export type ResolutionSection = "drafts" | "approvals" | "returned" | "remedy" | "disposal-log";

const META: Record<ResolutionSection, { en: string; bn: string }> = {
  drafts: { en: "Draft Resolutions (Form #12)", bn: "খসড়া সিদ্ধান্ত" },
  approvals: { en: "Approval Chain Queue", bn: "অনুমোদন চেইন তালিকা" },
  returned: { en: "Returned for Revision", bn: "সংশোধনের জন্য ফেরত" },
  remedy: { en: "Remedy Execution & Verification (Form #13)", bn: "প্রতিকার বাস্তবায়ন ও যাচাই" },
  "disposal-log": { en: "Final Disposal & Closure Log", bn: "চূড়ান্ত নিষ্পত্তি লগ" },
};

export function GrievanceResolutionPage({ section }: { section: ResolutionSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [draftOpen, setDraftOpen] = useState(false);
  const [nonMOpen, setNonMOpen] = useState(false);
  const [viewRes, setViewRes] = useState<ResolutionDraft | null>(null);
  const [remedyTarget, setRemedyTarget] = useState<ComplaintRecord | null>(null);
  const [proofNote, setProofNote] = useState("");

  // Draft form
  const [complaintId, setComplaintId] = useState(db.complaints[0]?.id ?? "");
  const [outcomeType, setOutcomeType] = useState<ResolutionDraft["outcomeType"]>("UPHELD_REMEDY");
  const [summary, setSummary] = useState("");
  const [orderText, setOrderText] = useState("");
  const [remedyRequired, setRemedyRequired] = useState(true);

  // Non-maintainable form
  const [nmGround, setNmGround] = useState(db.nonMaintainableGrounds[0]?.code ?? "SUB_JUDICE");
  const [nmJustification, setNmJustification] = useState("");

  const resolutionRows = useMemo(() => {
    if (section === "approvals") return db.resolutions.filter((r) => r.status === "IN_APPROVAL");
    if (section === "returned") return db.resolutions.filter((r) => r.status === "RETURNED");
    return db.resolutions;
  }, [db.resolutions, section]);

  const remedyRows = useMemo(
    () => db.complaints.filter((c) => c.status === "RESOLVED_REMEDY_PENDING"),
    [db.complaints],
  );

  const disposalRows = useMemo(
    () =>
      db.complaints.filter((c) =>
        ["CLOSED", "REJECTED_NON_MAINTAINABLE", "MERGED_DUPLICATE"].includes(c.status),
      ),
    [db.complaints],
  );

  const handleSaveDraft = async () => {
    const c = db.complaints.find((x) => x.id === complaintId);
    if (!c || !summary.trim() || !orderText.trim()) {
      toast.error("Complaint, summary, and order text are required.");
      return;
    }
    const ok = await confirm({ title: `Submit resolution draft for ${c.trackingNo}?`, description: "This sends the draft into the multi-step approval chain.", confirmLabel: "Yes, Submit" });
    if (!ok) return;
    const res = saveResolutionDraft({
      complaintId: c.id,
      trackingNo: c.trackingNo,
      outcomeType,
      summary,
      orderText,
      remedyRequired,
      draftedBy: "Tahmid Afsar Shapno",
    });
    if (res.ok) {
      toast.success(`Resolution draft submitted for approval (${c.trackingNo})`);
      setDraftOpen(false);
      setSummary("");
      setOrderText("");
    }
  };

  const handleNonMaintainable = async () => {
    const ok = await confirm({
      title: "Close complaint as Non-Maintainable?",
      description: "Statutory ground and justification will be permanently logged and citizen notified of 30-day appeal rights.",
      confirmLabel: "Yes, Close Non-Maintainable",
      variant: "destructive",
    });
    if (!ok) return;
    const res = markNonMaintainable(complaintId, nmGround, nmJustification);
    if (res.ok) {
      toast.success("Case closed as Non-Maintainable with statutory ground.");
      setNonMOpen(false);
      setNmJustification("");
    } else {
      toast.error(res.error ?? "Ground and justification required.");
    }
  };

  const handleVerifyRemedy = async () => {
    if (!remedyTarget) return;
    const ok = await confirm({
      title: `Verify remedy & close ${remedyTarget.trackingNo}?`,
      description: "This confirms execution proof and permanently closes the case.",
      confirmLabel: "Yes, Verify & Close",
    });
    if (!ok) return;
    const res = verifyRemedyAndClose(remedyTarget.id, proofNote);
    if (res.ok) {
      toast.success(`Remedy verified & ${remedyTarget.trackingNo} closed.`);
      setRemedyTarget(null);
      setProofNote("");
    } else {
      toast.error(res.error ?? "Verification failed.");
    }
  };

  const resCols: DataTableColumn<ResolutionDraft>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span> },
    {
      key: "summary",
      label: "Decision & Order",
      render: (r) => (
        <div className="min-w-[220px]">
          <p className="text-xs font-bold">{r.summary}</p>
          <p className="text-[10.5px] text-muted-foreground">{r.outcomeType} • Drafted by {r.draftedBy}</p>
        </div>
      ),
    },
    {
      key: "remedyRequired",
      label: "Remedy Gate",
      render: (r) => (
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.remedyRequired ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
          {r.remedyRequired ? (r.remedyVerified ? "Verified" : "Pending Proof") : "N/A"}
        </span>
      ),
    },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setViewRes(r)} className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 cursor-pointer" title="View Order">
            <Eye className="size-3.5" />
          </button>
          {r.status === "IN_APPROVAL" && (
            <>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({ title: `Approve resolution for ${r.trackingNo}?`, confirmLabel: "Yes, Approve" });
                  if (!ok) return;
                  actOnResolutionApproval(r.id, "APPROVE", "Approved in chain.");
                  toast.success(`Approved ${r.trackingNo}`);
                }}
                className="inline-flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 cursor-pointer"
                title="Approve"
              >
                <CheckCircle2 className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({ title: `Return resolution for ${r.trackingNo}?`, confirmLabel: "Yes, Return", variant: "destructive" });
                  if (!ok) return;
                  actOnResolutionApproval(r.id, "RETURN", "Returned for revision.");
                  toast.info(`Returned ${r.trackingNo}`);
                }}
                className="inline-flex size-7 items-center justify-center rounded-lg bg-rose-50 text-rose-700 cursor-pointer"
                title="Return"
              >
                <XCircle className="size-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const complaintCols: DataTableColumn<ComplaintRecord>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span> },
    { key: "subject", label: "Subject", render: (r) => <span className="text-xs font-bold">{r.subject}</span> },
    { key: "status", label: "Status", render: (r) => <GrievanceStatusBadge status={r.status} language={language} /> },
    {
      key: "nonMaintainableGroundCode",
      label: "Closure / Ground",
      render: (r) => <span className="text-xs text-muted-foreground">{r.nonMaintainableGroundCode ?? (r.remedyVerified ? "Remedy Verified" : r.closedAt ?? "Pending Proof")}</span>,
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) =>
        section === "remedy" ? (
          <button
            type="button"
            onClick={() => setRemedyTarget(r)}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-700 px-2.5 text-[10.5px] font-bold text-white cursor-pointer"
          >
            <ShieldCheck className="size-3" /> Verify & Close
          </button>
        ) : (
          <span className="font-mono text-[10.5px] text-muted-foreground">{r.closedAt ?? "—"}</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "নিষ্পত্তি ও অনুমোদন" : "Resolution & Approval" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        secondaryAction={
          section === "drafts"
            ? { label: "Mark Non-Maintainable", onClick: () => setNonMOpen(true) }
            : undefined
        }
        primaryAction={
          section === "drafts"
            ? { label: "New Resolution Draft", icon: Plus, onClick: () => setDraftOpen(true) }
            : undefined
        }
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "remedy" ? (
          <DataTable data={remedyRows} columns={complaintCols} exportFilename="remedy-verification" />
        ) : section === "disposal-log" ? (
          <DataTable data={disposalRows} columns={complaintCols} exportFilename="disposal-log" />
        ) : (
          <DataTable data={resolutionRows} columns={resCols} exportFilename={`resolutions-${section}`} />
        )}
      </div>

      {/* Form #12: Draft Resolution */}
      <ViewModal
        open={draftOpen}
        onOpenChange={setDraftOpen}
        title="Draft Resolution (Form #12)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setDraftOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveDraft} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Submit to Approval Chain</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Complaint" value={complaintId} onChange={(e) => setComplaintId(e.target.value)} options={db.complaints.map((c) => ({ value: c.id, label: `${c.trackingNo} — ${c.subject}` }))} />
          <FormSelect
            label="Outcome Type"
            value={outcomeType}
            onChange={(e) => setOutcomeType(e.target.value as ResolutionDraft["outcomeType"])}
            options={[
              { value: "UPHELD_REMEDY", label: "Upheld — Remedy Ordered" },
              { value: "PARTIAL_REMEDY", label: "Partial Remedy" },
              { value: "NO_MERIT_CLOSED", label: "No Merit — Closed" },
              { value: "REFERRED_DISCIPLINARY", label: "Referred for Disciplinary Action" },
              { value: "REFERRED_ACC", label: "Referred to ACC (106)" },
            ]}
          />
          <FormInput label="Decision Summary *" value={summary} onChange={(e) => setSummary(e.target.value)} />
          <FormTextarea label="Official Order Text *" value={orderText} onChange={(e) => setOrderText(e.target.value)} rows={3} />
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={remedyRequired} onChange={(e) => setRemedyRequired(e.target.checked)} className="size-4 accent-primary" />
            Require Remedy Execution Verification Gate before Final Closure
          </label>
        </div>
      </ViewModal>

      {/* Non-Maintainable Statutory Checklist */}
      <ViewModal
        open={nonMOpen}
        onOpenChange={setNonMOpen}
        title="Statutory Non-Maintainable Closure Checklist"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setNonMOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleNonMaintainable} className="h-9 rounded-lg bg-rose-700 px-4 text-xs font-bold text-white cursor-pointer">Close as Non-Maintainable</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Complaint" value={complaintId} onChange={(e) => setComplaintId(e.target.value)} options={db.complaints.map((c) => ({ value: c.id, label: `${c.trackingNo} — ${c.subject}` }))} />
          <FormSelect label="Statutory Ground (GRS Guidelines) *" value={nmGround} onChange={(e) => setNmGround(e.target.value)} options={db.nonMaintainableGrounds.map((g) => ({ value: g.code, label: g.labelEn }))} />
          <FormTextarea label="Mandatory Written Justification *" value={nmJustification} onChange={(e) => setNmJustification(e.target.value)} rows={3} placeholder="Cite exact reason and note citizen's 30-day appeal right..." />
        </div>
      </ViewModal>

      {/* Form #13: Remedy Execution Verification */}
      {remedyTarget && (
        <ViewModal
          open={Boolean(remedyTarget)}
          onOpenChange={(o) => !o && setRemedyTarget(null)}
          title={`Verify Remedy & Close — ${remedyTarget.trackingNo}`}
          subtitle="Prevents paper closures: record actual execution proof before closing."
          size="md"
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" onClick={() => setRemedyTarget(null)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleVerifyRemedy} className="h-9 rounded-lg bg-emerald-700 px-4 text-xs font-bold text-white cursor-pointer">Verify & Close</button>
            </div>
          }
        >
          <FormTextarea label="Execution Proof / Citizen Confirmation Note *" value={proofNote} onChange={(e) => setProofNote(e.target.value)} rows={3} placeholder="e.g. Revised LD Tax receipt #88412 delivered & confirmed by citizen via SMS." />
        </ViewModal>
      )}

      {viewRes && (
        <GovRecordViewModal
          open={Boolean(viewRes)}
          onClose={() => setViewRes(null)}
          title={`Resolution Order — ${viewRes.trackingNo}`}
          formTitle="OFFICIAL GRIEVANCE RESOLUTION ORDER"
          refNo={viewRes.trackingNo}
          date={viewRes.draftedAt.slice(0, 10)}
          sections={[
            {
              title: "Disposal Order",
              fields: [
                { label: "Outcome Type", value: viewRes.outcomeType },
                { label: "Status", value: viewRes.status },
                { label: "Summary", value: viewRes.summary, fullWidth: true },
                { label: "Order Text", value: viewRes.orderText, fullWidth: true },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
