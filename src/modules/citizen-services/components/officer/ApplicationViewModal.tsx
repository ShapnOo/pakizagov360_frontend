import { useState } from "react";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileText,
  History,
  MessageSquareMore,
  Printer,
  Send,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { CSP_STATUS_META, REJECTION_REASON_CODES } from "../../constants/cspConstants";
import {
  assignApplicationOfficer,
  assignInspector,
  closeApplication,
  issueCspCertificate,
  issueDemandNote,
  submitInspectionReport,
  toggleParkApplication,
  transitionApplication,
  updateDocumentVerification,
} from "../../services/cspService";
import { useCspDb } from "../../hooks/useCspDb";
import { SlaCountdownBadge } from "../shared/SlaCountdownBadge";
import { MaskedValue } from "../shared/MaskedValue";
import { isTerminalStatus } from "../../utils/transitionGuard";
import type { ServiceApplication } from "../../types/cspTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface ApplicationViewModalProps {
  application: ServiceApplication | null;
  onClose: () => void;
}

type ModalTab = "INFO" | "DOCS" | "PAYMENTS" | "HISTORY" | "QUERY_INSP";

export function ApplicationViewModal({
  application,
  onClose,
}: ApplicationViewModalProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useCspDb();
  const [tab, setTab] = useState<ModalTab>("INFO");
  const [actionMode, setActionMode] = useState<
    "NONE" | "QUERY" | "REJECT" | "DEMAND" | "APPROVE"
  >("NONE");
  const [noteText, setNoteText] = useState("");
  const [rejectCode, setRejectCode] = useState(REJECTION_REASON_CODES[0].code);
  const [demandAmount, setDemandAmount] = useState("");
  const [demandHead, setDemandHead] = useState("");
  const [demandDueDate, setDemandDueDate] = useState("");
  const [queryDeadline, setQueryDeadline] = useState("");
  // Phase 2 (Audit #3): Approval Decision Type & Validity Dates
  const [approvalType, setApprovalType] = useState<"STANDARD" | "CONDITIONAL">("STANDARD");
  const [validFrom, setValidFrom] = useState(new Date().toISOString().slice(0, 10));
  const [validTo, setValidTo] = useState("");
  // Phase 6: Doc verification & inspection form state
  const [docRemarks, setDocRemarks] = useState<Record<string, string>>({});
  const [previewDoc, setPreviewDoc] = useState<ServiceApplication["documents"][0] | null>(null);
  const [inspectorPostId, setInspectorPostId] = useState("post-insp-1");
  const [inspScheduledDate, setInspScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [inspNotifySms, setInspNotifySms] = useState(true);
  const [inspAddress, setInspAddress] = useState("");
  const [inspFindings, setInspFindings] = useState("");
  const [inspMeasurements, setInspMeasurements] = useState("");
  const [inspRec, setInspRec] = useState<"RECOMMENDED" | "CONDITIONAL" | "NOT_RECOMMENDED">("RECOMMENDED");
  // Phase 8: Assign / Park / Close state
  const [assignOfficerPostId, setAssignOfficerPostId] = useState("post-da-1");
  const [parkReason, setParkReason] = useState("");
  const [parkFollowUpDate, setParkFollowUpDate] = useState("");
  const [closeReason, setCloseReason] = useState("");

  if (!application) return null;

  const liveApp = db.applications.find((a) => a.id === application.id) || application;
  const service = db.services.find((s) => s.id === liveApp.serviceId);
  const appPayments = db.payments.filter((p) => p.applicationId === liveApp.id);
  const statusMeta = CSP_STATUS_META[liveApp.status];
  const isReadOnly = activeRole === "AUD";
  const isSelfHandled = Boolean(
    liveApp.assignedOfficerPostId && liveApp.assignedOfficerPostId === profile.postId,
  );
  const canApprove =
    (activeRole === "SUPER_ADMIN" || activeRole === "AUTH") && !isSelfHandled;

  const resetAction = () => {
    setActionMode("NONE");
    setNoteText("");
  };

  const handleTransition = (
    toStatus: ServiceApplication["status"],
    remark: string,
    extra: Partial<Parameters<typeof transitionApplication>[0]> = {},
  ) => {
    const res = transitionApplication({
      applicationId: liveApp.id,
      toStatus,
      actorName: profile.nameEn,
      actorRole: activeRole,
      actorPostId: profile.postId,
      remark,
      ...extra,
    });
    if (!res.ok) {
      toast.error(res.error || "Action failed.");
      return;
    }
    toast.success(`Status updated to ${CSP_STATUS_META[toStatus].labelEn}.`);
    resetAction();
  };

  const handleIssueCert = () => {
    const res = issueCspCertificate({
      applicationId: liveApp.id,
      signatoryPostId: profile.postId,
      signatoryName: profile.nameEn,
      signatoryDesignation: profile.designationEn,
      deliveryMethod: liveApp.deliveryMethod,
    });
    if (!res.ok || !res.certificate) {
      toast.error(res.error || "Cannot issue certificate.");
      return;
    }
    toast.success(`Certificate issued: ${res.certificate.certificateNo}`);
  };

  return (
    <ViewModal
      open={Boolean(application)}
      onOpenChange={(o) => {
        if (!o) {
          resetAction();
          setTab("INFO");
          onClose();
        }
      }}
      title={liveApp.trackingNo}
      subtitle={
        service
          ? `${isBn ? service.nameBn : service.nameEn}${liveApp.linkedDakNo ? ` • Linked Dak: ${liveApp.linkedDakNo}` : ""}`
          : liveApp.purpose
      }
      badge={
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${statusMeta.tone}`}>
          {isBn ? statusMeta.labelBn : statusMeta.labelEn}
        </span>
      }
      size="2xl"
      fixedHeight
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="size-3.5 text-primary" />
            <span>{isBn ? "প্রিন্ট" : "Print"}</span>
          </button>
          {!isReadOnly && liveApp.status === "SUBMITTED" && (
            <button
              type="button"
              onClick={() =>
                handleTransition("UNDER_VERIFICATION", "Picked up for document verification.")
              }
              className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardCheck className="size-3.5" />
              <span>Start Verification</span>
            </button>
          )}
          {!isReadOnly &&
            (liveApp.status === "UNDER_VERIFICATION" ||
              liveApp.status === "INSPECTION_DONE") && (
              <>
                <button
                  type="button"
                  onClick={() => setActionMode("QUERY")}
                  className="h-9 px-3 rounded-lg border border-amber-500/40 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-bold cursor-pointer"
                >
                  Send Query (Pause SLA)
                </button>
                {liveApp.status === "UNDER_VERIFICATION" && (
                  <button
                    type="button"
                    onClick={() => setTab("QUERY_INSP")}
                    className="h-9 px-3 rounded-lg border border-primary/35 text-primary hover:bg-primary/10 text-xs font-bold cursor-pointer"
                  >
                    Assign Inspection →
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActionMode("DEMAND")}
                  className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
                >
                  Issue Demand Note
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleTransition("AWAITING_APPROVAL", "Recommended for approval.")
                  }
                  className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="size-3.5" />
                  <span>Forward to Approver</span>
                </button>
              </>
            )}
          {!isReadOnly && liveApp.status === "INSPECTION_PENDING" && (
            <button
              type="button"
              onClick={() => setTab("QUERY_INSP")}
              className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Open Inspection Form →
            </button>
          )}
          {!isReadOnly && canApprove && liveApp.status === "AWAITING_APPROVAL" && (
            <>
              <button
                type="button"
                onClick={() => setActionMode("REJECT")}
                className="h-9 px-3 rounded-lg border border-destructive/35 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="size-3.5" />
                <span>Reject</span>
              </button>
              <button
                type="button"
                onClick={() => setActionMode("APPROVE")}
                className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="size-3.5" />
                <span>Approve</span>
              </button>
            </>
          )}
          {!isReadOnly && liveApp.status === "APPROVED" && (
            <button
              type="button"
              onClick={handleIssueCert}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Award className="size-3.5" />
              <span>Issue Certificate</span>
            </button>
          )}
        </div>
      }
    >
      <div className="a4-printable space-y-4 text-xs">
        {/* Top Summary Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/30 border border-border/75 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-card border border-border font-bold text-[10px]">
              {liveApp.channel}
            </span>
            {liveApp.linkedDakNo && (
              <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-bold text-[10px] tabular-nums">
                e-Office Dak: {liveApp.linkedDakNo}
              </span>
            )}
          </div>
          <SlaCountdownBadge
            dueDateIso={liveApp.slaDueDate}
            paused={liveApp.slaPaused}
            language={language}
          />
        </div>

        {/* Inline Action Composer */}
        {actionMode !== "NONE" && (
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
              {actionMode === "QUERY"
                ? "Send Query to Citizen (SLA Pauses)"
                : actionMode === "REJECT"
                  ? "Reject Application (Reason Required)"
                  : actionMode === "DEMAND"
                    ? "Issue Stage 2 Demand Note"
                    : "Approve Application"}
            </div>
            {actionMode === "APPROVE" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <FormSelect
                  label="Decision Type"
                  value={approvalType}
                  onChange={(e) => setApprovalType(e.target.value as "STANDARD" | "CONDITIONAL")}
                  options={[
                    { value: "STANDARD", label: "Standard Approval" },
                    { value: "CONDITIONAL", label: "Conditional Approval" },
                  ]}
                />
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground">Validity From</label>
                  <input
                    type="date"
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground">Validity To (Optional)</label>
                  <input
                    type="date"
                    value={validTo}
                    onChange={(e) => setValidTo(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs"
                  />
                </div>
              </div>
            )}
            {actionMode === "REJECT" && (
              <FormSelect
                label={isBn ? "নামঞ্জুরের কারণ" : "Rejection Reason Code"}
                value={rejectCode}
                onChange={(e) => setRejectCode(e.target.value)}
                options={REJECTION_REASON_CODES.map((r) => ({
                  value: r.code,
                  label: isBn ? r.labelBn : r.labelEn,
                }))}
              />
            )}
            {actionMode === "QUERY" && (
              <div className="max-w-xs space-y-1">
                <label className="text-[11px] font-bold text-foreground">Reply Deadline</label>
                <input
                  type="date"
                  value={queryDeadline}
                  onChange={(e) => setQueryDeadline(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs"
                />
              </div>
            )}
            {actionMode === "DEMAND" ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={demandHead}
                  onChange={(e) => setDemandHead(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs"
                  placeholder="Fee Head / Particulars (e.g. Licence Renewal)"
                />
                <input
                  type="number"
                  value={demandAmount}
                  onChange={(e) => setDemandAmount(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs font-bold tabular-nums"
                  placeholder="Base amount (BDT)"
                />
                <input
                  type="date"
                  value={demandDueDate}
                  onChange={(e) => setDemandDueDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs"
                  aria-label="Payment due date"
                />
                {Number(demandAmount) > 0 && (
                  <div className="sm:col-span-3 text-[11px] text-muted-foreground">
                    Live VAT Preview ({service?.vatPercent ?? 15}%): Base ৳{Number(demandAmount).toLocaleString()} + VAT ৳{Math.round((Number(demandAmount) * (service?.vatPercent ?? 15)) / 100).toLocaleString()} ={" "}
                    <strong className="text-primary">
                      ৳{(Number(demandAmount) + Math.round((Number(demandAmount) * (service?.vatPercent ?? 15)) / 100)).toLocaleString()}
                    </strong>
                  </div>
                )}
              </div>
            ) : (
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={
                  actionMode === "QUERY"
                    ? "Specify missing documents or clarification needed (min 5 chars)..."
                    : actionMode === "REJECT"
                      ? "Citizen-friendly rejection reason (min 10 chars)..."
                      : "Optional approval conditions or remarks..."
                }
                className="w-full p-2.5 rounded-lg bg-card border border-border text-xs outline-none focus:border-primary"
              />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={resetAction}
                className="h-8 px-3 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (actionMode === "DEMAND") {
                    const amt = Number(demandAmount);
                    if (!amt || amt <= 0) {
                      toast.error("Enter a valid positive amount.");
                      return;
                    }
                    const res = issueDemandNote({
                      applicationId: liveApp.id,
                      amount: amt,
                      feeHead: demandHead.trim() || undefined,
                      dueDate: demandDueDate || undefined,
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                    });
                    if (!res.ok) {
                      toast.error(res.error || "Could not issue Demand Note.");
                      return;
                    }
                    toast.success(`Demand Note issued: ${res.demandNoteNo}`);
                    resetAction();
                    return;
                  }
                  if (actionMode === "QUERY" && noteText.trim().length < 5) {
                    toast.error("Enter at least 5 characters for the query.");
                    return;
                  }
                  if (actionMode === "REJECT" && noteText.trim().length < 10) {
                    toast.error("Enter at least 10 characters for the rejection reason.");
                    return;
                  }
                  if (actionMode === "QUERY") {
                    handleTransition("QUERY_SENT", `Query sent: ${noteText.trim()}`, {
                      queryText: noteText.trim(),
                      queryDeadline: queryDeadline || undefined,
                    });
                  } else if (actionMode === "REJECT") {
                    handleTransition("REJECTED", `Rejected: ${noteText.trim()}`, {
                      rejectionReasonCode: rejectCode,
                      rejectionReasonText: noteText.trim(),
                    });
                  } else {
                    handleTransition("APPROVED", noteText.trim() || "Approved as per rules.", {
                      approvalConditions: noteText.trim() || undefined,
                      approvalDecisionType: approvalType,
                      approvalValidityFrom: validFrom || undefined,
                      approvalValidityTo: validTo || undefined,
                    });
                  }
                }}
                className="h-8 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        )}

        {/* 5 Internal Tabs */}
        <div
          data-print-hide
          role="tablist"
          className="inline-flex flex-wrap rounded-xl bg-card border border-border/80 p-1 gap-0.5"
        >
          {(
            [
              { key: "INFO", label: "Application Info", icon: FileText },
              { key: "DOCS", label: `Documents (${liveApp.documents.length})`, icon: ClipboardCheck },
              { key: "PAYMENTS", label: `Payments (${appPayments.length})`, icon: CreditCard },
              { key: "HISTORY", label: `History (${liveApp.history.length})`, icon: History },
              { key: "QUERY_INSP", label: "Queries & Inspection", icon: MessageSquareMore },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  tab === t.key
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "INFO" && (() => {
          const citizen = db.citizens.find((c) => c.id === liveApp.citizenId);
          const prevApps = db.applications.filter(
            (a) => a.citizenId === liveApp.citizenId && a.id !== liveApp.id,
          );
          const fieldLabel = (key: string) => {
            const def = service?.customFields.find((f) => f.key === key);
            if (!def) return key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
            return isBn ? def.labelBn : def.labelEn;
          };
          return (
            <div className="space-y-4">
              {(liveApp.approvalConditions || liveApp.approvalValidityTo) && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Approval Decision ({liveApp.approvalDecisionType || "STANDARD"})
                  </div>
                  {liveApp.approvalConditions && (
                    <div className="font-semibold text-foreground">{liveApp.approvalConditions}</div>
                  )}
                  {(liveApp.approvalValidityFrom || liveApp.approvalValidityTo) && (
                    <div className="text-[11px] text-muted-foreground">
                      Validity: <strong>{liveApp.approvalValidityFrom || "—"}</strong> → <strong>{liveApp.approvalValidityTo || "—"}</strong>
                    </div>
                  )}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg bg-card border border-border/80 p-4 space-y-2">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Applicant Information
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><span className="text-muted-foreground block text-[10px]">Name</span><strong>{liveApp.applicantName}</strong></div>
                    <div><span className="text-muted-foreground block text-[10px]">Mobile</span><MaskedValue value={liveApp.applicantMobile} kind="PHONE" canReveal={!isReadOnly} /></div>
                    <div><span className="text-muted-foreground block text-[10px]">NID</span><MaskedValue value={liveApp.applicantNid} kind="NID" canReveal={!isReadOnly} /></div>
                    <div><span className="text-muted-foreground block text-[10px]">Email</span><MaskedValue value={citizen?.email} kind="EMAIL" canReveal={!isReadOnly} /></div>
                    <div className="col-span-2"><span className="text-muted-foreground block text-[10px]">Address</span><span>{citizen?.address || `${liveApp.serviceArea.ward}, ${liveApp.serviceArea.zone}, ${liveApp.serviceArea.district}`}</span></div>
                    <div><span className="text-muted-foreground block text-[10px]">Assigned Officer</span><strong>{liveApp.assignedOfficerPostId || "Unassigned"}</strong></div>
                    <div><span className="text-muted-foreground block text-[10px]">Inspector</span><strong>{liveApp.inspectorPostId || "Not Assigned"}</strong></div>
                    <div className="col-span-2"><span className="text-muted-foreground block text-[10px]">Purpose</span><span>{liveApp.purpose}</span></div>
                  </div>
                </div>
                <div className="rounded-lg bg-card border border-border/80 p-4 space-y-2">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Submitted Service Fields
                  </div>
                  {Object.keys(liveApp.formValues).length === 0 ? (
                    <div className="text-xs text-muted-foreground py-2">No service-specific fields submitted.</div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {Object.entries(liveApp.formValues).map(([k, v]) => (
                        <div key={k}>
                          <span className="text-muted-foreground block text-[10px]">{fieldLabel(k)}</span>
                          <strong>{typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {prevApps.length > 0 && (
                <div className="rounded-lg bg-muted/30 border border-border/80 p-3.5 space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Previous Applications by Same Citizen ({prevApps.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {prevApps.slice(0, 5).map((pa) => (
                      <span
                        key={pa.id}
                        className="px-2.5 py-1 rounded-md bg-card border border-border text-[11px] font-semibold"
                      >
                        {pa.trackingNo} • {CSP_STATUS_META[pa.status]?.labelEn || pa.status}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {!isReadOnly && !isTerminalStatus(liveApp.status) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-border">
                  <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                    <div className="text-[10px] font-extrabold uppercase text-primary">
                      Assign / Reassign Officer
                    </div>
                    <FormSelect
                      label=""
                      value={assignOfficerPostId}
                      onChange={(e) => setAssignOfficerPostId(e.target.value)}
                      options={[
                        { value: "post-da-1", label: "Tahmid Afsar (Dealing Assistant)" },
                        { value: "post-so-1", label: "Sadia Afrin (Section Officer)" },
                        { value: "post-js", label: "Dr. Farhana Rahman (JS / Approver)" },
                      ]}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const name =
                          assignOfficerPostId === "post-so-1"
                            ? "Sadia Afrin"
                            : assignOfficerPostId === "post-js"
                              ? "Dr. Farhana Rahman"
                              : "Tahmid Afsar";
                        const res = assignApplicationOfficer({
                          applicationId: liveApp.id,
                          officerPostId: assignOfficerPostId,
                          officerName: name,
                          actorName: profile.nameEn,
                          actorRole: activeRole,
                        });
                        if (!res.ok) toast.error(res.error);
                        else toast.success(`Assigned ${liveApp.trackingNo} to ${name}.`);
                      }}
                      className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold cursor-pointer w-full"
                    >
                      Assign Officer
                    </button>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                    <div className="text-[10px] font-extrabold uppercase text-amber-700 dark:text-amber-400">
                      {liveApp.isParked ? "Unpark Application" : "Park & Follow-Up"}
                    </div>
                    {!liveApp.isParked && (
                      <>
                        <input
                          type="text"
                          value={parkReason}
                          onChange={(e) => setParkReason(e.target.value)}
                          placeholder="Park reason (min 5 chars)..."
                          className="w-full h-8 px-2.5 rounded-lg border border-border bg-card text-[11px]"
                        />
                        <input
                          type="date"
                          value={parkFollowUpDate}
                          onChange={(e) => setParkFollowUpDate(e.target.value)}
                          className="w-full h-8 px-2.5 rounded-lg border border-border bg-card text-[11px]"
                          aria-label="Follow-up date"
                        />
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!liveApp.isParked && !parkFollowUpDate) {
                          toast.error("Please select a Follow-Up date before parking.");
                          return;
                        }
                        const res = toggleParkApplication({
                          applicationId: liveApp.id,
                          park: !liveApp.isParked,
                          reason: parkReason
                            ? `${parkReason} (Follow-up: ${parkFollowUpDate})`
                            : parkReason,
                          followUpDate: parkFollowUpDate || undefined,
                          actorName: profile.nameEn,
                          actorRole: activeRole,
                        });
                        if (!res.ok) toast.error(res.error);
                        else {
                          toast.success(liveApp.isParked ? "Application unparked." : "Application parked.");
                          setParkReason("");
                          setParkFollowUpDate("");
                        }
                      }}
                      className="h-8 px-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer w-full"
                    >
                      {liveApp.isParked ? "Unpark Now" : "Park Application"}
                    </button>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
                    <div className="text-[10px] font-extrabold uppercase text-destructive">
                      Close / Archive Case
                    </div>
                    <input
                      type="text"
                      value={closeReason}
                      onChange={(e) => setCloseReason(e.target.value)}
                      placeholder="Close reason (min 5 chars)..."
                      className="w-full h-8 px-2.5 rounded-lg border border-border bg-card text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = closeApplication({
                          applicationId: liveApp.id,
                          reason: closeReason,
                          actorName: profile.nameEn,
                          actorRole: activeRole,
                        });
                        if (!res.ok) toast.error(res.error);
                        else {
                          toast.success(`Closed ${liveApp.trackingNo}.`);
                          setCloseReason("");
                        }
                      }}
                      className="h-8 px-3 rounded-lg bg-destructive text-destructive-foreground text-[11px] font-bold cursor-pointer w-full"
                    >
                      Close Case
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {tab === "DOCS" && (() => {
          const uploadedIds = new Set(liveApp.documents.map((d) => d.checklistItemId));
          const missingMandatory = (service?.documentChecklist || []).filter(
            (c) => c.required && !uploadedIds.has(c.id),
          );
          return (
            <div className="space-y-3">
              {missingMandatory.length > 0 && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive space-y-1">
                  <div className="font-extrabold">
                    Missing Mandatory Documents ({missingMandatory.length})
                  </div>
                  <div className="text-[11px]">
                    {missingMandatory.map((m) => (isBn ? m.nameBn : m.nameEn)).join(" • ")}
                  </div>
                </div>
              )}
              {liveApp.documents.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-6 text-center text-muted-foreground">
                  No documents uploaded yet.
                </div>
              ) : (
                liveApp.documents.map((d) => {
                  const canPreview =
                    d.url &&
                    (d.url.startsWith("data:image/") || d.url.startsWith("data:application/pdf"));
                  return (
                    <div
                      key={d.checklistItemId}
                      className="rounded-lg bg-card border border-border/80 p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-foreground">{d.documentName}</div>
                          <div className="text-[10.5px] text-muted-foreground">
                            {d.fileName} • {(d.sizeBytes / 1024).toFixed(0)} KB
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {canPreview && (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(d)}
                              className="h-7 px-2.5 rounded-md border border-border bg-card hover:bg-muted text-[10.5px] font-bold cursor-pointer"
                            >
                              Preview
                            </button>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              d.verificationStatus === "VERIFIED"
                                ? "bg-success/15 text-success"
                                : d.verificationStatus === "DEFICIENT" || d.verificationStatus === "WRONG"
                                  ? "bg-destructive/15 text-destructive"
                                  : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {d.verificationStatus}
                          </span>
                        </div>
                      </div>
                      {d.remark && (
                        <div className="text-[11px] text-amber-700 dark:text-amber-400">
                          Remark: {d.remark}
                        </div>
                      )}
                      {!isReadOnly && (
                        <div className="grid grid-cols-1 sm:grid-cols-12 items-end gap-2 pt-2 border-t border-border/60">
                          <div className="sm:col-span-5">
                            <FormSelect
                              label="Verification Status"
                              value={d.verificationStatus}
                              onChange={(e) => {
                                const nextSt = e.target.value as typeof d.verificationStatus;
                                const res = updateDocumentVerification({
                                  applicationId: liveApp.id,
                                  checklistItemId: d.checklistItemId,
                                  verificationStatus: nextSt,
                                  remark: docRemarks[d.checklistItemId] || d.remark,
                                  actorName: profile.nameEn,
                                  actorRole: activeRole,
                                });
                                if (!res.ok) toast.error(res.error);
                                else toast.success(`${d.documentName} marked ${nextSt}.`);
                              }}
                              options={[
                                { value: "PENDING", label: "Pending" },
                                { value: "VERIFIED", label: "Verified (OK)" },
                                { value: "DEFICIENT", label: "Deficient (Needs Fix)" },
                                { value: "WRONG", label: "Wrong Document" },
                              ]}
                            />
                          </div>
                          <div className="sm:col-span-7">
                            <input
                              type="text"
                              value={docRemarks[d.checklistItemId] ?? d.remark ?? ""}
                              onChange={(e) =>
                                setDocRemarks((prev) => ({
                                  ...prev,
                                  [d.checklistItemId]: e.target.value,
                                }))
                              }
                              placeholder="Verification note (required for Deficient / Wrong)..."
                              className="w-full h-9 px-3 rounded-lg border border-border bg-background text-xs"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <ViewModal
                open={Boolean(previewDoc)}
                onOpenChange={(open) => !open && setPreviewDoc(null)}
                title={previewDoc?.documentName || "Document Preview"}
                subtitle={previewDoc?.fileName}
                size="lg"
              >
                {previewDoc?.mimeType.startsWith("image/") ? (
                  <img
                    src={previewDoc.url}
                    alt={previewDoc.fileName}
                    className="max-h-[65vh] mx-auto rounded-lg border border-border"
                  />
                ) : (
                  <iframe
                    src={previewDoc?.url}
                    title={previewDoc?.fileName || "Preview"}
                    className="w-full h-[65vh] rounded-lg border border-border bg-white"
                  />
                )}
              </ViewModal>
            </div>
          );
        })()}

        {tab === "PAYMENTS" && (
          <div className="space-y-2">
            {appPayments.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-muted-foreground">
                No payment records generated yet.
              </div>
            ) : (
              appPayments.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg bg-card border border-border/80 p-3.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-primary tabular-nums">
                      {p.demandNoteNo || p.receiptNo} • {p.stage.replace(/_/g, " ")}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground">
                      Base ৳{p.baseAmount} + VAT ৳{p.vatAmount} = <strong>৳{p.totalAmount}</strong>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === "PAID" ? "bg-success/15 text-success" : "bg-warning/15 text-amber-700"}`}>
                    {p.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "HISTORY" && (
          <div className="space-y-2">
            {liveApp.history.map((h) => (
              <div
                key={h.id}
                className="rounded-lg bg-card border border-border/80 p-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-foreground">
                    {h.action.replace(/_/g, " ")} • <span className="text-muted-foreground font-normal">{h.actorName} ({h.actorRole})</span>
                  </div>
                  {h.remark && <div className="text-[11px] text-muted-foreground mt-0.5">{h.remark}</div>}
                </div>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  {h.timestamp.slice(0, 16).replace("T", " ")}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === "QUERY_INSP" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Queries ({liveApp.queries.length})
              </div>
              {liveApp.queries.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-muted-foreground">
                  No queries sent to citizen.
                </div>
              ) : (
                liveApp.queries.map((q) => (
                  <div key={q.id} className="rounded-lg bg-card border border-border/80 p-3.5 space-y-1">
                    <div className="font-bold text-foreground">{q.queryText}</div>
                    <div className="text-[10.5px] text-muted-foreground">
                      Sent by {q.sentByName} • Deadline {q.deadlineDate} • Status: {q.status}
                    </div>
                    {q.replyText && (
                      <div className="mt-1.5 rounded bg-success/10 px-2.5 py-1.5 text-foreground">
                        <strong>Citizen Reply:</strong> {q.replyText}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {liveApp.inspectionReport && (
              <div className="rounded-lg bg-card border border-border/80 p-3.5 space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                  Field Inspection Report ({liveApp.inspectionReport.recommendation})
                </div>
                <div className="font-medium text-foreground">{liveApp.inspectionReport.findings}</div>
                {liveApp.inspectionReport.measurements && (
                  <div className="text-[11px] text-muted-foreground">
                    Measurements: {liveApp.inspectionReport.measurements}
                  </div>
                )}
                <div className="text-[10.5px] text-muted-foreground">
                  Inspector: {liveApp.inspectionReport.inspectorName} • {liveApp.inspectionReport.visitedAddress}
                </div>
              </div>
            )}

            {!isReadOnly && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
                <div className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-2.5">
                  <div className="text-[10.5px] font-extrabold uppercase text-primary">
                    Assign Field Inspector
                  </div>
                  <FormSelect
                    label="Inspector"
                    value={inspectorPostId}
                    onChange={(e) => setInspectorPostId(e.target.value)}
                    options={[
                      { value: "post-insp-1", label: "Md. Kamrul Hasan (Field Inspector)" },
                      { value: "post-insp-2", label: "Nusrat Jahan (Technical Inspector)" },
                      { value: "post-so-1", label: "Sadia Afrin (Section Officer)" },
                    ]}
                  />
                  <input
                    type="date"
                    value={inspScheduledDate}
                    onChange={(e) => setInspScheduledDate(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-border bg-card text-xs"
                  />
                  <label className="flex items-center gap-2 text-[11px] font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspNotifySms}
                      onChange={(e) => setInspNotifySms(e.target.checked)}
                      className="size-3.5 accent-primary"
                    />
                    <span>Notify citizen via SMS (demo log)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const inspLabel =
                        inspectorPostId === "post-insp-2"
                          ? "Nusrat Jahan"
                          : inspectorPostId === "post-so-1"
                            ? "Sadia Afrin"
                            : "Md. Kamrul Hasan";
                      const res = assignInspector({
                        applicationId: liveApp.id,
                        inspectorPostId,
                        inspectorName: inspLabel,
                        scheduledDate: inspScheduledDate,
                        notifyCitizen: inspNotifySms,
                        actorName: profile.nameEn,
                        actorRole: activeRole,
                      });
                      if (!res.ok) toast.error(res.error);
                      else toast.success(`Assigned inspector ${inspLabel}.`);
                    }}
                    className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                  >
                    Assign Inspector
                  </button>
                </div>

                <div className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-2.5">
                  <div className="text-[10.5px] font-extrabold uppercase text-primary">
                    Submit Inspection Report
                  </div>
                  <input
                    type="text"
                    value={inspAddress}
                    onChange={(e) => setInspAddress(e.target.value)}
                    placeholder="Visited address / holding no..."
                    className="w-full h-9 px-3 rounded-lg border border-border bg-card text-xs"
                  />
                  <textarea
                    rows={2}
                    value={inspFindings}
                    onChange={(e) => setInspFindings(e.target.value)}
                    placeholder="Field findings & observations (min 10 chars)..."
                    className="w-full p-2.5 rounded-lg border border-border bg-card text-xs"
                  />
                  <input
                    type="text"
                    value={inspMeasurements}
                    onChange={(e) => setInspMeasurements(e.target.value)}
                    placeholder="Measurements (optional, e.g. 25 sq ft signboard)"
                    className="w-full h-9 px-3 rounded-lg border border-border bg-card text-xs"
                  />
                  <FormSelect
                    label="Recommendation"
                    value={inspRec}
                    onChange={(e) => setInspRec(e.target.value as typeof inspRec)}
                    options={[
                      { value: "RECOMMENDED", label: "Recommended" },
                      { value: "CONDITIONAL", label: "Conditional Approval" },
                      { value: "NOT_RECOMMENDED", label: "Not Recommended" },
                    ]}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = submitInspectionReport({
                        applicationId: liveApp.id,
                        inspectorPostId: liveApp.inspectorPostId || inspectorPostId,
                        inspectorName: profile.nameEn,
                        visitedAddress: inspAddress,
                        findings: inspFindings,
                        measurements: inspMeasurements,
                        recommendation: inspRec,
                        actorName: profile.nameEn,
                        actorRole: activeRole,
                      });
                      if (!res.ok) toast.error(res.error);
                      else {
                        toast.success("Inspection report saved.");
                        setInspAddress("");
                        setInspFindings("");
                        setInspMeasurements("");
                      }
                    }}
                    className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Save Inspection Report
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <PrintMetaFooter classification={`CITIZEN APPLICATION • ${liveApp.status}`} />
      </div>
    </ViewModal>
  );
}
