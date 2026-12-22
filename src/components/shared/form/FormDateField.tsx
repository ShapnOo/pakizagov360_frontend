import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./FormFieldWrapper";

interface FormDateFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> {
  label: string;
  required?: boolean;
  banglaDatePreview?: string;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
}

export function FormDateField({
  label,
  required,
  banglaDatePreview,
  helperText,
  error,
  colSpan,
  ...props
}: FormDateFieldProps) {
  const combinedHelper = banglaDatePreview
    ? helperText
      ? `${helperText} • ${banglaDatePreview}`
      : banglaDatePreview
    : helperText;

  return (
    <FormFieldWrapper
      label={label}
      required={required}
      helperText={combinedHelper}
      error={error}
      colSpan={colSpan}
    >
      <input
        type="date"
        {...props}
        className={cn(
          "w-full h-10 px-3 rounded-lg bg-muted/20 border border-border/80 text-xs font-bold text-foreground outline-none transition-all focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-card disabled:opacity-55",
          error && "border-destructive focus:border-destructive focus:ring-destructive/20",
        )}
      />
    </FormFieldWrapper>
  );
}
