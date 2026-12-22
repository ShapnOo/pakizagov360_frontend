import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./FormFieldWrapper";

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface FormSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
}

export function FormSelect({
  label,
  options,
  placeholder = "Select an option...",
  required,
  helperText,
  error,
  colSpan,
  id,
  ...props
}: FormSelectProps) {
  const autoId = useId();
  const selectId = id || autoId;
  const msgId = error || helperText ? `${selectId}-msg` : undefined;

  return (
    <FormFieldWrapper
      label={label}
      htmlFor={selectId}
      messageId={msgId}
      required={required}
      helperText={helperText}
      error={error}
      colSpan={colSpan}
    >
      <select
        {...props}
        id={selectId}
        aria-required={required || undefined}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={msgId}
        className={cn(
          "w-full h-10 px-3 rounded-lg bg-muted/20 border border-border/80 text-xs font-bold text-foreground outline-none transition-all focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-card disabled:opacity-55",
          error && "border-destructive focus:border-destructive focus:ring-destructive/20",
        )}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FormFieldWrapper>
  );
}
