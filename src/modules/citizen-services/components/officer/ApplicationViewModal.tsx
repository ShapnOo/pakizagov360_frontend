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
  issueCspCertificate,
  issueDemandNote,
  transitionApplication,
} from "../../services/cspService";
import { useCspDb } from "../../hooks/useCspDb";
import { SlaCountdownBadge } from "../shared/SlaCountdownBadge";
import { MaskedValue } from "../shared/MaskedValue";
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
  const [demandAmount, setDemandAmount] = useState("2500");

  if (!application) return null;

  const liveApp = db.applications.find((a) => a.id === application.id) || application;
  const service = db.services.find((s) => s.id === liveApp.serviceId);
  const appPayments = db.payments.filter((p) => p.applicationId === liveApp.id);
  const statusMeta = CSP_STATUS_META[liveApp.status];
  const isReadOnly = activeRole === "AUD";
  const canApprove =
    activeRole === "SUPER_ADMIN" || activeRole === "ADMIN" || activeRole === "AUTH";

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
      subtitle={service ? (isBn ? service.nameBn : service.nameEn) : liveApp.purpose}
      badge={
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${statusMeta.tone}`}>
          {isBn ? statusMeta.labelBn : statusMeta.labelEn}
        </span>
      }
      size="2xl"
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
                    onClick={() =>
                      handleTransition("INSPECTION_PENDING", "Forwarded for field inspection.")
                    }
                    className="h-9 px-3 rounded-lg border border-primary/35 text-primary hover:bg-primary/10 text-xs font-bold cursor-pointer"
                  >
                    Assign Inspection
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
              onClick={() =>
                handleTransition("INSPECTION_DONE", "Field inspection verified & recommended.")
              }
              className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Complete Inspection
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
            {actionMode === "DEMAND" ? (
              <input
                type="number"
                value={demandAmount}
                onChange={(e) => setDemandAmount(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs font-bold tabular-nums"
                placeholder="Base demand amount (BDT)"
              />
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
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                    });
                    if (res.ok) toast.success(`Demand Note issued: ${res.demandNoteNo}`);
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
                    });
                  } else if (actionMode === "REJECT") {
                    handleTransition("REJECTED", `Rejected: ${noteText.trim()}`, {
                      rejectionReasonCode: rejectCode,
                      rejectionReasonText: noteText.trim(),
                    });
                  } else {
                    handleTransition("APPROVED", noteText.trim() || "Approved as per rules.", {
                      approvalConditions: noteText.trim() || undefined,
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

        {tab === "INFO" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg bg-card border border-border/80 p-4 space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Applicant Information
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground block text-[10px]">Name</span><strong>{liveApp.applicantName}</strong></div>
                <div><span className="text-muted-foreground block text-[10px]">Mobile</span><MaskedValue value={liveApp.applicantMobile} kind="PHONE" canReveal={!isReadOnly} /></div>
                <div><span className="text-muted-foreground block text-[10px]">NID</span><MaskedValue value={liveApp.applicantNid} kind="NID" canReveal={!isReadOnly} /></div>
                <div><span className="text-muted-foreground block text-[10px]">Service Area</span><strong>{liveApp.serviceArea.zone} • {liveApp.serviceArea.ward}</strong></div>
                <div className="col-span-2"><span className="text-muted-foreground block text-[10px]">Purpose</span><span>{liveApp.purpose}</span></div>
              </div>
            </div>
            <div className="rounded-lg bg-card border border-border/80 p-4 space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Submitted Service Fields
              </div>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(liveApp.formValues).map(([k, v]) => (
                  <div key={k}>
                    <span className="text-muted-foreground block text-[10px]">{k}</span>
                    <strong>{String(v)}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "DOCS" && (
          <div className="space-y-2">
            {liveApp.documents.map((d) => (
              <div
                key={d.checklistItemId}
                className="rounded-lg bg-card border border-border/80 p-3.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-foreground">{d.documentName}</div>
                  <div className="text-[10.5px] text-muted-foreground">
                    {d.fileName} • {(d.sizeBytes / 1024).toFixed(0)} KB
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">
                  {d.verificationStatus}
                </span>
              </div>
            ))}
          </div>
        )}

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
          <div className="space-y-3">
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
            {liveApp.inspectionReport && (
              <div className="rounded-lg bg-card border border-border/80 p-3.5 space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                  Field Inspection Report ({liveApp.inspectionReport.recommendation})
                </div>
                <div className="font-medium text-foreground">{liveApp.inspectionReport.findings}</div>
                <div className="text-[10.5px] text-muted-foreground">
                  Inspector: {liveApp.inspectionReport.inspectorName} • {liveApp.inspectionReport.visitedAddress}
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
