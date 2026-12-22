import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./FormFieldWrapper";

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
}

interface FormRadioGroupProps {
  label: string;
  name: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
}

export function FormRadioGroup({
  label,
  name,
  options,
  value,
  onChange,
  required,
  helperText,
  error,
  colSpan,
}: FormRadioGroupProps) {
  return (
    <FormFieldWrapper
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      colSpan={colSpan}
    >
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <label
              key={opt.value}
              className={cn(
                "flex-1 min-w-[130px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-all",
                isSelected
                  ? "bg-primary/10 border-primary text-primary shadow-2xs"
                  : "bg-muted/20 border-border/80 text-foreground hover:bg-muted/50",
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={isSelected}
                onChange={() => onChange(opt.value)}
                className="accent-primary size-3.5 shrink-0"
              />
              <span className="truncate">{opt.label}</span>
            </label>
          );
        })}
      </div>
    </FormFieldWrapper>
  );
}
