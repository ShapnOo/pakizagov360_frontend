import { CheckCircle2, Clock, Lock, RotateCcw, XCircle } from "lucide-react";

export type ApprovalStepStatus =
  | "COMPLETED"
  | "CURRENT"
  | "PENDING"
  | "RETURNED"
  | "REJECTED";

export interface ApprovalChainStep {
  id: string;
  order: number;
  titleEn: string;
  titleBn?: string;
  roleCode: string;
  actorName?: string;
  status: ApprovalStepStatus;
  slaDays?: number;
  actedAt?: string;
  remark?: string;
}

interface ApprovalChainStripProps {
  steps: ApprovalChainStep[];
  language?: "en" | "bn";
  lockedReason?: string;
  className?: string;
}

const STEP_STYLE: Record<
  ApprovalStepStatus,
  { ring: string; bg: string; text: string; Icon: typeof CheckCircle2 }
> = {
  COMPLETED: {
    ring: "border-success/40 bg-success/10",
    bg: "bg-success text-white",
    text: "text-success",
    Icon: CheckCircle2,
  },
  CURRENT: {
    ring: "border-primary bg-primary/10 ring-2 ring-primary/20",
    bg: "bg-primary text-primary-foreground",
    text: "text-primary",
    Icon: Clock,
  },
  PENDING: {
    ring: "border-border bg-muted/30",
    bg: "bg-muted text-muted-foreground",
    text: "text-muted-foreground",
    Icon: Clock,
  },
  RETURNED: {
    ring: "border-warning/40 bg-warning/10",
    bg: "bg-amber-500 text-white",
    text: "text-amber-700 dark:text-warning",
    Icon: RotateCcw,
  },
  REJECTED: {
    ring: "border-destructive/40 bg-destructive/10",
    bg: "bg-destructive text-white",
    text: "text-destructive",
    Icon: XCircle,
  },
};

export function ApprovalChainStrip({
  steps,
  language = "en",
  lockedReason,
  className = "",
}: ApprovalChainStripProps) {
  const isBn = language === "bn";

  return (
    <div className={`space-y-2.5 ${className}`}>
      {lockedReason && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
          <Lock className="size-3.5 shrink-0" />
          <span>{lockedReason}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {steps.map((step) => {
          const st = STEP_STYLE[step.status];
          const Icon = st.Icon;
          return (
            <div
              key={step.id}
              className={`rounded-xl border p-3 transition-all ${st.ring}`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`size-6 rounded-full grid place-items-center text-[10px] font-extrabold shrink-0 ${st.bg}`}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold text-foreground truncate">
                      {step.order}. {isBn && step.titleBn ? step.titleBn : step.titleEn}
                    </div>
                    <div className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                      {step.roleCode}
                      {step.slaDays ? ` • ${step.slaDays}d SLA` : ""}
                    </div>
                  </div>
                </div>
                <span className={`text-[9.5px] font-extrabold uppercase shrink-0 ${st.text}`}>
                  {step.status}
                </span>
              </div>

              {(step.actorName || step.actedAt) && (
                <div className="text-[10.5px] text-muted-foreground truncate">
                  {step.actorName && (
                    <span className="font-semibold text-foreground">{step.actorName}</span>
                  )}
                  {step.actedAt && <span> • {step.actedAt.slice(0, 10)}</span>}
                </div>
              )}

              {step.remark && (
                <p className="mt-1 text-[10px] italic text-muted-foreground line-clamp-2">
                  “{step.remark}”
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
