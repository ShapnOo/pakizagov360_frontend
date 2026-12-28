import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ConfirmDialog } from "./ConfirmDialog";

export interface ConfirmOptions {
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive";
}

type ConfirmFn = (options?: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

const DEFAULT_OPTIONS: Required<ConfirmOptions> = {
  title: "Are you sure?",
  description: "Please confirm you want to proceed with this action.",
  confirmLabel: "Yes, Confirm",
  cancelLabel: "Cancel",
  variant: "default",
};

/**
 * Global "Are you sure?" confirmation dialog provider.
 * Renders ConfirmDialog above all ViewModals (z-[60]/z-[70]).
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Required<ConfirmOptions>>(DEFAULT_OPTIONS);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((result: boolean) => {
    setOpen(false);
    const resolve = resolverRef.current;
    resolverRef.current = null;
    if (resolve) resolve(result);
  }, []);

  const confirm = useCallback<ConfirmFn>((opts) => {
    // If a previous promise is still pending, resolve it as cancelled.
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
    setOptions({
      title: opts?.title ?? DEFAULT_OPTIONS.title,
      description: opts?.description ?? DEFAULT_OPTIONS.description,
      confirmLabel: opts?.confirmLabel ?? DEFAULT_OPTIONS.confirmLabel,
      cancelLabel: opts?.cancelLabel ?? DEFAULT_OPTIONS.cancelLabel,
      variant: opts?.variant ?? DEFAULT_OPTIONS.variant,
    });
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) settle(false);
        }}
        title={options.title}
        description={options.description}
        confirmLabel={options.confirmLabel}
        cancelLabel={options.cancelLabel}
        variant={options.variant}
        onConfirm={() => settle(true)}
      />
    </ConfirmContext.Provider>
  );
}

/**
 * Promise-based hook to prompt an "Are you sure?" modal before any
 * approve, save, submit, return, reject, transfer, merge, close, or delete action.
 */
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    return async (opts) => {
      if (typeof window !== "undefined") {
        return window.confirm(opts?.title ?? DEFAULT_OPTIONS.title);
      }
      return true;
    };
  }
  return ctx;
}
