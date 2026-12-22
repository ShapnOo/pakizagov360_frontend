import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface FormFieldWrapperProps {
  label: string;
  htmlFor?: string;
  messageId?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
  children: ReactNode;
  className?: string;
}

const COL_SPAN_CLASSES: Record<NonNullable<FormFieldWrapperProps["colSpan"]>, string> = {
  1: "",
  2: "md:col-span-2",
  3: "md:col-span-3",
  4: "md:col-span-2 lg:col-span-4",
};

export function FormFieldWrapper({
  label,
  htmlFor,
  messageId,
  required,
  helperText,
  error,
  colSpan = 1,
  children,
  className,
}: FormFieldWrapperProps) {
  return (
    <div className={cn("space-y-1.5", COL_SPAN_CLASSES[colSpan], className)}>
      <label
        htmlFor={htmlFor}
        className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
      >
        {label}
        {required && (
          <span className="text-destructive ml-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={messageId} role="alert" className="text-[11px] font-medium text-destructive">
          {error}
        </p>
      ) : helperText ? (
        <p id={messageId} className="text-[10.5px] font-medium text-muted-foreground">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
