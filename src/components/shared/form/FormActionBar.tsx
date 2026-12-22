interface FormActionBarProps {
  onReset?: () => void;
  onCancel?: () => void;
  onSecondarySubmit?: () => void;
  submitLabel?: string;
  secondarySubmitLabel?: string;
  resetLabel?: string;
  cancelLabel?: string;
  isSubmitting?: boolean;
}

export function FormActionBar({
  onReset,
  onCancel,
  onSecondarySubmit,
  submitLabel = "Save",
  secondarySubmitLabel,
  resetLabel = "Reset",
  cancelLabel = "Cancel",
  isSubmitting = false,
}: FormActionBarProps) {
  return (
    <div className="p-4 sm:p-5 bg-card border border-border/80 rounded-2xl shadow-xs flex flex-wrap items-center justify-end gap-3">
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-11 px-5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-extrabold uppercase tracking-wide text-foreground transition-colors cursor-pointer disabled:opacity-50"
        >
          {cancelLabel}
        </button>
      )}
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          disabled={isSubmitting}
          className="h-11 px-5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-extrabold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
        >
          {resetLabel}
        </button>
      )}
      {secondarySubmitLabel && onSecondarySubmit && (
        <button
          type="button"
          onClick={onSecondarySubmit}
          disabled={isSubmitting}
          className="h-11 px-6 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-extrabold uppercase tracking-wide transition-colors cursor-pointer disabled:opacity-50"
        >
          {secondarySubmitLabel}
        </button>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="h-11 px-8 rounded-xl bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-extrabold uppercase tracking-wide shadow-sm transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
      >
        {isSubmitting ? "Saving..." : submitLabel}
      </button>
    </div>
  );
}
