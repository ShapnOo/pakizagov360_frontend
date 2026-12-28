import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
  isLoading?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  isLoading = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-[1px] animate-in fade-in duration-150" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[70] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-lg bg-card border border-border p-6 shadow-2xl focus:outline-none animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-start gap-3.5">
            <div
              className={cn(
                "size-10 rounded-xl flex items-center justify-center shrink-0",
                variant === "destructive"
                  ? "bg-destructive/12 text-destructive"
                  : "bg-primary/12 text-primary",
              )}
            >
              <AlertTriangle className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <Dialog.Title className="text-sm font-extrabold text-foreground">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="size-7 rounded-lg grid place-items-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold text-foreground transition-colors cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isLoading}
              className={cn(
                "h-9 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-60",
                variant === "destructive"
                  ? "bg-destructive hover:brightness-110 text-destructive-foreground"
                  : "bg-primary hover:bg-primary-glow text-primary-foreground",
              )}
            >
              {isLoading ? "Processing..." : confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
