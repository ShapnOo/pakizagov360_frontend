import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./FormFieldWrapper";
import type { SelectOption } from "./FormSelect";

interface FormSearchableSelectProps {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  colSpan?: 1 | 2 | 3 | 4;
  disabled?: boolean;
}

export function FormSearchableSelect({
  label,
  options,
  value,
  onChange,
  placeholder = "Search & select...",
  required,
  helperText,
  error,
  colSpan,
  disabled,
}: FormSearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q)),
    );
  }, [options, query]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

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
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "w-full h-10 px-3 rounded-xl bg-muted/20 border border-border/80 text-xs font-bold flex items-center justify-between gap-2 text-left transition-all cursor-pointer focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-card disabled:opacity-55",
            error && "border-destructive",
          )}
        >
          <span className={cn("truncate", selected ? "text-foreground" : "text-muted-foreground font-medium")}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown className={cn("size-3.5 text-muted-foreground shrink-0 transition-transform", open && "rotate-180")} />
        </button>

        {open && (
          <div className="absolute left-0 right-0 top-11 z-50 rounded-xl bg-popover border border-border shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
            <div className="p-2 border-b border-border/70 relative">
              <Search className="size-3.5 absolute left-4.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type to filter..."
                autoFocus
                className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-muted/70 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-[11px] text-muted-foreground">
                  No matches found
                </div>
              ) : (
                filtered.map((opt) => {
                  const isActive = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={cn(
                        "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer",
                        isActive ? "bg-primary/10 text-primary" : "hover:bg-muted text-foreground",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="text-[10px] text-muted-foreground truncate">{opt.sublabel}</div>
                        )}
                      </div>
                      {isActive && <Check className="size-3.5 text-primary shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </FormFieldWrapper>
  );
}
