import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./FormFieldWrapper";
import type { SelectOption } from "./FormSelect";

interface FormMultiSelectProps {
  label: string;
  options: SelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
}

export function FormMultiSelect({
  label,
  options,
  values,
  onChange,
  placeholder = "Select one or more...",
  required,
  helperText,
  error,
  colSpan,
}: FormMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const toggle = (val: string) => {
    if (values.includes(val)) {
      onChange(values.filter((v) => v !== val));
    } else {
      onChange([...values, val]);
    }
  };

  return (
    <FormFieldWrapper
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      colSpan={colSpan}
    >
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "w-full min-h-10 px-2.5 py-1.5 rounded-xl bg-muted/20 border border-border/80 text-xs flex items-center justify-between gap-2 text-left transition-all cursor-pointer focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-card",
            error && "border-destructive",
          )}
        >
          <div className="flex flex-wrap gap-1 flex-1 min-w-0">
            {values.length === 0 ? (
              <span className="text-muted-foreground font-medium px-0.5">{placeholder}</span>
            ) : (
              values.map((val) => {
                const opt = options.find((o) => o.value === val);
                return (
                  <span
                    key={val}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10.5px] font-bold"
                  >
                    <span className="truncate max-w-[140px]">{opt?.label || val}</span>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggle(val);
                      }}
                      className="hover:text-destructive cursor-pointer"
                    >
                      <X className="size-2.5" />
                    </span>
                  </span>
                );
              })
            )}
          </div>
          <ChevronDown className={cn("size-3.5 text-muted-foreground shrink-0 transition-transform", open && "rotate-180")} />
        </button>

        {open && (
          <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 rounded-xl bg-popover border border-border shadow-xl p-1 max-h-56 overflow-y-auto space-y-0.5">
            {options.map((opt) => {
              const checked = values.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggle(opt.value)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer",
                    checked ? "bg-primary/10 text-primary" : "hover:bg-muted text-foreground",
                  )}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{opt.label}</div>
                    {opt.sublabel && (
                      <div className="text-[10px] text-muted-foreground truncate">{opt.sublabel}</div>
                    )}
                  </div>
                  {checked && <Check className="size-3.5 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </FormFieldWrapper>
  );
}
