import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type SelectHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FormFieldWrapper } from "./FormFieldWrapper";

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableDropdownBaseProps {
  options: SelectOption[];
  value: string;
  onSelect: (val: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  disabled?: boolean;
  error?: boolean;
  id?: string;
  required?: boolean;
  ariaDescribedBy?: string;
  className?: string;
  allowClear?: boolean;
  clearLabel?: string;
  size?: "sm" | "md";
}

export function SearchableDropdown({
  options,
  value,
  onSelect,
  placeholder = "Select an option...",
  searchPlaceholder = "Type to search...",
  emptyLabel = "No matches found",
  disabled,
  error,
  id,
  required,
  ariaDescribedBy,
  className,
  allowClear = true,
  clearLabel,
  size = "md",
}: SearchableDropdownBaseProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUp: boolean;
  }>({ top: 0, left: 0, width: 240, openUp: false });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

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
        o.value.toLowerCase().includes(q) ||
        (o.sublabel && o.sublabel.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const estHeight = 280;
    const openUp = spaceBelow < estHeight && rect.top > spaceBelow;
    const width = Math.max(rect.width, 220);
    const left = Math.min(rect.left, window.innerWidth - width - 12);
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(12, left),
      width: Math.min(width, window.innerWidth - 24),
      openUp,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 20);
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
        setQuery("");
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const heightCls = size === "sm" ? "h-9 px-2.5 text-[11.5px]" : "h-10 px-3 text-xs";

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-required={required || undefined}
        aria-invalid={error || undefined}
        aria-describedby={ariaDescribedBy}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          "w-full rounded-lg bg-muted/20 border border-border/80 font-bold flex items-center justify-between gap-2 text-left transition-all cursor-pointer outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-card disabled:opacity-55 disabled:cursor-not-allowed",
          heightCls,
          error && "border-destructive focus:border-destructive focus:ring-destructive/20",
          open && "border-primary ring-2 ring-primary/15 bg-card",
          className,
        )}
      >
        <span
          className={cn(
            "truncate flex-1 min-w-0",
            selected ? "text-foreground" : "text-muted-foreground font-medium",
          )}
        >
          {selected ? selected.label : placeholder}
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          {allowClear && selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear selection"
              onClick={(e) => {
                e.stopPropagation();
                onSelect("");
              }}
              className="size-4 rounded hover:bg-muted grid place-items-center text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </span>
          )}
          <ChevronDown
            className={cn(
              "size-3.5 text-muted-foreground transition-transform duration-150",
              open && "rotate-180 text-primary",
            )}
          />
        </span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              top: coords.openUp ? undefined : coords.top,
              bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
            }}
            className="rounded-lg bg-popover border border-border shadow-2xl overflow-hidden animate-in fade-in duration-120 pointer-events-auto"
          >
            <div className="p-2 border-b border-border/70 bg-muted/25 relative">
              <Search className="size-3.5 absolute left-4.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-8 pl-8 pr-7 rounded-md bg-card border border-border/70 text-xs font-medium text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="size-5 rounded hover:bg-muted grid place-items-center text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            <div className="max-h-60 overflow-y-auto p-1 space-y-0.5">
              {allowClear && !query && (
                <button
                  type="button"
                  role="option"
                  aria-selected={!value}
                  onClick={() => {
                    onSelect("");
                    setOpen(false);
                    setQuery("");
                  }}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-left text-[11.5px] transition-colors cursor-pointer",
                    !value
                      ? "bg-primary/10 text-primary font-bold"
                      : "hover:bg-muted text-muted-foreground font-medium",
                  )}
                >
                  <span className="truncate">{clearLabel || placeholder}</span>
                  {!value && <Check className="size-3.5 text-primary shrink-0" />}
                </button>
              )}

              {filtered.length === 0 ? (
                <div className="px-3 py-5 text-center text-[11px] text-muted-foreground">
                  {emptyLabel}
                </div>
              ) : (
                filtered.map((opt) => {
                  const isActive = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        onSelect(opt.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={cn(
                        "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "hover:bg-muted text-foreground",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-snug break-words">
                          {opt.label}
                        </div>
                        {opt.sublabel && (
                          <div className="text-[10px] text-muted-foreground truncate mt-0.5">
                            {opt.sublabel}
                          </div>
                        )}
                      </div>
                      {isActive && <Check className="size-3.5 text-primary shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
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
  value,
  onChange,
  disabled,
}: FormSelectProps) {
  const autoId = useId();
  const selectId = id || autoId;
  const msgId = error || helperText ? `${selectId}-msg` : undefined;
  const strVal = typeof value === "string" ? value : value ? String(value) : "";

  const handleSelect = (nextVal: string) => {
    if (!onChange) return;
    const synthetic = {
      target: { value: nextVal },
      currentTarget: { value: nextVal },
    } as ChangeEvent<HTMLSelectElement>;
    onChange(synthetic);
  };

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
      <SearchableDropdown
        id={selectId}
        options={options}
        value={strVal}
        onSelect={handleSelect}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        error={Boolean(error)}
        ariaDescribedBy={msgId}
      />
    </FormFieldWrapper>
  );
}
