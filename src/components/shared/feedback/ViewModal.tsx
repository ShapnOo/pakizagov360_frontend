import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/useAppStore";

interface ViewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  badge?: ReactNode;
  size?: "md" | "lg" | "xl" | "2xl";
  fixedHeight?: boolean;
  showGovtHeader?: boolean;
  footerMeta?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ViewModalProps["size"]>, string> = {
  md: "max-w-3xl",
  lg: "max-w-4xl",
  xl: "max-w-5xl",
  "2xl": "max-w-6xl",
};

export function ViewModal({
  open,
  onOpenChange,
  title,
  subtitle,
  badge,
  size = "lg",
  fixedHeight = false,
  footerMeta,
  children,
  footer,
}: ViewModalProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#05141f]/60 backdrop-blur-[3px] animate-in fade-in duration-150" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            "fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex flex-col rounded-lg bg-card border border-border/90 shadow-[0_24px_64px_rgba(7,25,45,0.26)] overflow-hidden focus:outline-none animate-in fade-in zoom-in-95 duration-150",
            fixedHeight ? "h-[85vh] max-h-[85vh]" : "max-h-[90vh]",
            SIZE_CLASSES[size],
          )}
        >
          {/* Official Top Accent Strip */}
          <div
            data-print-hide
            className="h-1 shrink-0 print:hidden"
            style={{
              background: "linear-gradient(90deg, #006A4E 0%, #0B4F6C 60%, #1D4ED8 100%)",
            }}
          />

          {/* Clean Header — Accent Shade + Title & Subtitle only */}
          <div
            data-print-hide
            className="px-6 py-4 border-b border-border/80 bg-gradient-to-r from-[#f4faf8] via-card to-[#f4f7fc] dark:from-[#062119]/70 dark:via-card dark:to-[#0a1d36]/60 flex items-start justify-between gap-4 shrink-0 print:hidden"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Dialog.Title className="text-[16px] font-extrabold tracking-tight text-foreground truncate">
                  {title}
                </Dialog.Title>
                {badge}
              </div>
              {subtitle && (
                <p className="text-[12.5px] text-muted-foreground font-normal leading-snug line-clamp-2">
                  {subtitle}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="size-8 rounded-md border border-border/70 bg-card grid place-items-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0 print:hidden"
              aria-label="Close modal"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Structured Content Canvas */}
          <div className="flex-1 overflow-y-auto px-6 py-5 bg-muted/20">
            {children}
          </div>

          {/* Footer with Audit Strip */}
          {footer && (
            <div className="px-6 py-3.5 border-t border-border/80 bg-card flex items-center justify-between gap-4 shrink-0 print:hidden">
              <div className="hidden sm:inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-muted-foreground whitespace-nowrap">
                {footerMeta || (
                  <>
                    <ShieldCheck className="size-3.5 text-[#006A4E] dark:text-emerald-400 shrink-0" />
                    <span>
                      {isBn
                        ? "অফিসিয়াল ডিজিটাল রেকর্ড • অডিট সুরক্ষিত"
                        : "Official Digital Record • Audit Protected"}
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 ml-auto shrink-0">{footer}</div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
