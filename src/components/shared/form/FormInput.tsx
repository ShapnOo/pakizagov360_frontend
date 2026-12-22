import { useId, type InputHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./FormFieldWrapper";

interface FormInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
  icon?: LucideIcon;
}

export function FormInput({
  label,
  required,
  helperText,
  error,
  colSpan,
  icon: Icon,
  id,
  ...props
}: FormInputProps) {
  const autoId = useId();
  const inputId = id || autoId;
  const msgId = error || helperText ? `${inputId}-msg` : undefined;

  return (
    <FormFieldWrapper
      label={label}
      htmlFor={inputId}
      messageId={msgId}
      required={required}
      helperText={helperText}
      error={error}
      colSpan={colSpan}
    >
      <div className="relative">
        {Icon && (
          <Icon className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        )}
        <input
          {...props}
          id={inputId}
          aria-required={required || undefined}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={msgId}
          className={cn(
            "w-full h-10 rounded-lg bg-muted/20 border border-border/80 text-xs font-bold text-foreground placeholder:text-muted-foreground/65 placeholder:font-medium outline-none transition-all focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-card disabled:opacity-55",
            Icon ? "pl-9 pr-3" : "px-3",
            error && "border-destructive focus:border-destructive focus:ring-destructive/20",
          )}
        />
      </div>
    </FormFieldWrapper>
  );
}
