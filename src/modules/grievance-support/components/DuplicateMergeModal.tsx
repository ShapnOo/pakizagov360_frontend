import { GitMerge } from "lucide-react";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import type { ComplaintRecord } from "../types";

interface DuplicateMergeModalProps {
  open: boolean;
  onClose: () => void;
  primary: ComplaintRecord | null;
  duplicate: ComplaintRecord | null;
  onConfirmMerge: (primaryId: string, duplicateId: string) => void;
}

export function DuplicateMergeModal({
  open,
  onClose,
  primary,
  duplicate,
  onConfirmMerge,
}: DuplicateMergeModalProps) {
  if (!primary || !duplicate) return null;

  return (
    <ViewModal
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Compare & Merge Duplicate Complaints"
      subtitle="Verify both submissions represent the same underlying grievance before merging."
      size="lg"
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-border bg-card px-4 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmMerge(primary.id, duplicate.id);
              onClose();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer"
          >
            <GitMerge className="size-3.5" />
            Merge into {primary.trackingNo}
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { label: "PRIMARY (KEEP ACTIVE)", rec: primary, accent: "border-emerald-300 bg-emerald-50/40" },
          { label: "DUPLICATE (MARK MERGED)", rec: duplicate, accent: "border-amber-300 bg-amber-50/40" },
        ].map(({ label, rec, accent }) => (
          <div key={rec.id} className={`rounded-xl border p-4 space-y-2.5 ${accent}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                {label}
              </span>
              <SensitivityBadge level={rec.sensitivity} compact />
            </div>
            <p className="font-mono text-sm font-extrabold text-primary">{rec.trackingNo}</p>
            <h4 className="text-sm font-bold text-foreground">{rec.subject}</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">{rec.description}</p>
            <div className="grid grid-cols-2 gap-2 border-t border-border/60 pt-2 text-[11px]">
              <div>
                <span className="text-muted-foreground">Channel:</span>{" "}
                <span className="font-bold">{rec.channel}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Submitted:</span>{" "}
                <span className="font-bold">{rec.submittedAt}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Division:</span>{" "}
                <span className="font-bold">{rec.division}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Status:</span>{" "}
                <span className="font-bold">{rec.status}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </ViewModal>
  );
}
