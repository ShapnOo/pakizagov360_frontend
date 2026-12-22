import { ArrowRight, CheckCircle2, Clock, Eye, RotateCcw, Send } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TimelineMovementItem {
  id: string;
  fromName: string;
  fromDesignation: string;
  toName: string;
  toDesignation: string;
  action: string;
  remark?: string;
  createdAt: string;
  stayDuration?: string;
  seen?: boolean;
}

interface MovementTimelineProps {
  entries: TimelineMovementItem[];
  compact?: boolean;
  className?: string;
}

const ACTION_TONES: Record<string, { badge: string; dot: string; Icon: typeof Send }> = {
  APPROVE: { badge: "bg-success/15 text-success", dot: "bg-success", Icon: CheckCircle2 },
  APPROVED: { badge: "bg-success/15 text-success", dot: "bg-success", Icon: CheckCircle2 },
  RETURN: { badge: "bg-rose/15 text-rose", dot: "bg-rose", Icon: RotateCcw },
  RETURNED: { badge: "bg-rose/15 text-rose", dot: "bg-rose", Icon: RotateCcw },
  REJECT: { badge: "bg-destructive/15 text-destructive", dot: "bg-destructive", Icon: RotateCcw },
  PULL_BACK: { badge: "bg-warning/15 text-amber-700 dark:text-warning", dot: "bg-warning", Icon: RotateCcw },
  FORWARD: { badge: "bg-primary/12 text-primary", dot: "bg-primary", Icon: Send },
  REGISTER: { badge: "bg-info/15 text-info", dot: "bg-info", Icon: Clock },
};

export function MovementTimeline({
  entries,
  compact = false,
  className,
}: MovementTimelineProps) {
  return (
    <ol className={cn("relative space-y-4 border-l-2 border-border/80 ml-3 pl-5", className)}>
      {entries.map((entry) => {
        const tone = ACTION_TONES[entry.action.toUpperCase()] || {
          badge: "bg-primary/12 text-primary",
          dot: "bg-primary",
          Icon: Send,
        };
        const Icon = tone.Icon;

        return (
          <li key={entry.id} className="relative">
            <span
              className={cn(
                "absolute -left-[27px] top-1 size-3 rounded-full ring-4 ring-card",
                tone.dot,
              )}
            />

            <div
              className={cn(
                "rounded-xl border border-border/75 bg-card shadow-2xs",
                compact ? "p-3" : "p-3.5",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide",
                    tone.badge,
                  )}
                >
                  <Icon className="size-2.5" />
                  {entry.action.replace(/_/g, " ")}
                </span>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-medium">
                  {entry.seen && (
                    <span className="inline-flex items-center gap-0.5 text-success font-semibold">
                      <Eye className="size-2.5" />
                      Seen
                    </span>
                  )}
                  {entry.stayDuration && (
                    <span className="px-1.5 py-0.5 rounded bg-muted text-foreground/75 font-bold tabular-nums">
                      {entry.stayDuration}
                    </span>
                  )}
                  <span className="tabular-nums">{entry.createdAt}</span>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px]">
                <span className="font-bold text-foreground">{entry.fromName}</span>
                <span className="text-[10px] text-muted-foreground">({entry.fromDesignation})</span>
                <ArrowRight className="size-3 text-muted-foreground mx-0.5 shrink-0" />
                <span className="font-bold text-primary">{entry.toName}</span>
                <span className="text-[10px] text-muted-foreground">({entry.toDesignation})</span>
              </div>

              {entry.remark && (
                <p className="mt-2 text-[11px] text-foreground/80 bg-muted/40 border border-border/50 rounded-lg px-2.5 py-1.5 leading-relaxed">
                  {entry.remark}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
