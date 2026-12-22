import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./FormFieldWrapper";

interface FormTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> {
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
}

export function FormTextarea({
  label,
  required,
  helperText,
  error,
  colSpan = 2,
  id,
  ...props
}: FormTextareaProps) {
  const autoId = useId();
  const areaId = id || autoId;
  const msgId = error || helperText ? `${areaId}-msg` : undefined;

  return (
    <FormFieldWrapper
      label={label}
      htmlFor={areaId}
      messageId={msgId}
      required={required}
      helperText={helperText}
      error={error}
      colSpan={colSpan}
    >
      <textarea
        {...props}
        id={areaId}
        aria-required={required || undefined}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={msgId}
        className={cn(
          "w-full min-h-24 p-3.5 rounded-lg bg-muted/20 border border-border/80 text-xs font-bold text-foreground placeholder:text-muted-foreground/65 placeholder:font-medium outline-none transition-all focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-card disabled:opacity-55 resize-y",
          error && "border-destructive focus:border-destructive focus:ring-destructive/20",
        )}
      />
    </FormFieldWrapper>
  );
}
