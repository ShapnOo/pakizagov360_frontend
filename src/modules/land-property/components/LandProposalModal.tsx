import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { ApprovalChainStrip } from "@/components/shared/workflow/ApprovalChainStrip";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useLandDb } from "../hooks/useLandDb";
import { actOnMutationProposal } from "../services/landService";
import { formatAreaSummary } from "../utils/landAreaUtils";
import type { MutationProposal } from "../types/landTypes";

interface LandProposalModalProps {
  proposal: MutationProposal | null;
  onClose: () => void;
  onOpenLand?: (landId: string) => void;
}

export function LandProposalModal({ proposal, onClose, onOpenLand }: LandProposalModalProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useLandDb();

  const [remark, setRemark] = useState("");
  const [error, setError] = useState("");

  const liveProposal = proposal
    ? db.mutations.find((m) => m.id === proposal.id) || proposal
    : null;
  const land = liveProposal
    ? db.lands.find((l) => l.id === liveProposal.landId)
    : null;

  const isReadOnly = activeRole === "AUD";
  const isSelf = liveProposal ? profile.postId === liveProposal.submittedByPostId : false;
  const isTerminal = liveProposal
    ? liveProposal.status === "COMPLETED" || liveProposal.status === "REJECTED"
    : false;

  const handleDecision = (decision: "APPROVE" | "RETURN" | "REJECT") => {
    if (!liveProposal) return;
    if ((decision === "RETURN" || decision === "REJECT") && remark.trim().length < 10) {
      setError(
        isBn
          ? "ফেরত বা বাতিলের জন্য কমপক্ষে ১০ অক্ষরের কারণ লিখুন।"
          : "Justification (minimum 10 characters) is required for Return or Reject.",
      );
      return;
    }
    setError("");
    const res = actOnMutationProposal({
      proposalId: liveProposal.id,
      decision,
      remark: remark.trim() || "Approved per records.",
      actorName: profile.nameEn,
      actorRole: activeRole,
      actorPostId: profile.postId,
    });
    if (!res.ok) {
      toast.error(res.error || "Action blocked.");
      return;
    }
    toast.success(`Proposal ${liveProposal.proposalNo}: ${decision} completed.`);
    setRemark("");
    onClose();
  };

  return (
    <ViewModal
      open={Boolean(liveProposal)}
      onOpenChange={(open) => !open && onClose()}
      title={liveProposal ? liveProposal.proposalNo : "Mutation Proposal"}
      subtitle={
        liveProposal
          ? `${liveProposal.status.replace(/_/g, " ")} • ${liveProposal.acLandOffice} • SLA: ${liveProposal.slaDueDate}`
          : undefined
      }
      size="xl"
      fixedHeight
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          {land && onOpenLand ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLand(land.id);
              }}
              className="h-9 px-3.5 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 text-xs font-bold cursor-pointer"
            >
              {isBn ? "ভূমি প্রোফাইল ৩৬০ খুলুন" : "Open Land Profile 360"}
            </button>
          ) : (
            <div />
          )}
          <div className="inline-flex items-center gap-2">
            {!isReadOnly && !isTerminal && (
              <>
                <button
                  type="button"
                  onClick={() => handleDecision("REJECT")}
                  className="h-9 px-3.5 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="size-3.5" />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision("RETURN")}
                  className="h-9 px-3.5 rounded-lg border border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                  Return
                </button>
                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => handleDecision("APPROVE")}
                  className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
                >
                  <CheckCircle2 className="size-3.5" />
                  Approve &amp; Forward
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      }
    >
      {liveProposal && (
        <div className="space-y-4">
          <ApprovalChainStrip
            language={language}
            lockedReason={
              isSelf
                ? "Self-approval locked: the submitting post cannot approve its own mutation proposal."
                : undefined
            }
            steps={liveProposal.chain.map((s) => ({
              id: `${liveProposal.id}-${s.stepOrder}`,
              order: s.stepOrder,
              titleEn: s.titleEn,
              roleCode: s.roleCode,
              actorName: s.actorName,
              status: s.status,
              slaDays: s.slaDays,
              actedAt: s.actedAt,
              remark: s.remark,
            }))}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Linked Land Plot
              </div>
              <div className="font-extrabold text-foreground">
                {land ? `${land.propertyNo} — ${land.name}` : liveProposal.landId}
              </div>
              {land && (
                <>
                  <div className="text-muted-foreground">
                    Mouza: <strong>{land.geo.mouza}</strong> (JL {land.geo.jlNo}) • Khatian{" "}
                    <strong>{land.khatianNo}</strong>
                  </div>
                  <div className="text-muted-foreground">
                    Area: <strong>{formatAreaSummary(land.totalAreaDecimal, language)}</strong>
                  </div>
                </>
              )}
            </div>

            <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Mutation Details
              </div>
              <div>
                <strong>Reason:</strong> {liveProposal.reason} •{" "}
                <strong>Urgency:</strong> {liveProposal.urgency}
              </div>
              <div className="text-muted-foreground">
                Current Owner: <span className="text-foreground font-semibold">{liveProposal.currentRecordedOwner}</span>
              </div>
              <div className="text-muted-foreground">
                Proposed: <span className="text-foreground font-semibold">{liveProposal.proposedOwnerName}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-3.5 text-xs space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
              Proposal Summary
            </div>
            <p className="text-foreground leading-relaxed">{liveProposal.proposalSummary}</p>
          </div>

          {!isReadOnly && !isTerminal && (
            <div className="space-y-1">
              <FormTextarea
                label={isBn ? "মন্তব্য / কারণ (ফেরত বা বাতিলের ক্ষেত্রে আবশ্যক)" : "Decision Remark / Justification (min 10 chars for Return/Reject)"}
                value={remark}
                onChange={(e) => {
                  setRemark(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter official noting or justification..."
              />
              {error && <div className="text-[11px] font-bold text-destructive">{error}</div>}
            </div>
          )}
        </div>
      )}
    </ViewModal>
  );
}
