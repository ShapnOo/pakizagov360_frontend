import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import type { DynamicFieldDef } from "../../types/cspTypes";

interface DynamicFormRendererProps {
  fields: DynamicFieldDef[];
  values: Record<string, string | number | boolean>;
  errors?: Record<string, string>;
  language?: "en" | "bn";
  disabled?: boolean;
  onChange: (key: string, value: string | number | boolean) => void;
}

const SPAN_CLASS: Record<number, string> = {
  3: "md:col-span-3",
  4: "md:col-span-4",
  6: "md:col-span-6",
  12: "md:col-span-12",
};

export function DynamicFormRenderer({
  fields,
  values,
  errors = {},
  language = "en",
  disabled = false,
  onChange,
}: DynamicFormRendererProps) {
  const isBn = language === "bn";

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      {fields.map((field) => {
        const label = isBn ? field.labelBn : field.labelEn;
        const placeholder = isBn ? field.placeholderBn || field.placeholderEn : field.placeholderEn;
        const val = values[field.key];
        const error = errors[field.key];
        const defaultSpan = field.type === "textarea" || field.type === "checkbox" ? 12 : 6;
        const colClass = SPAN_CLASS[field.colSpan || defaultSpan] || "md:col-span-6";

        if (field.type === "select") {
          return (
            <div key={field.id} className={colClass}>
              <FormSelect
                label={label}
                required={field.required}
                disabled={disabled}
                value={String(val ?? "")}
                error={error}
                onChange={(e) => onChange(field.key, e.target.value)}
                options={(field.options || []).map((o) => ({
                  value: o.value,
                  label: isBn ? o.labelBn : o.labelEn,
                }))}
              />
            </div>
          );
        }

        if (field.type === "date") {
          return (
            <div key={field.id} className={colClass}>
              <FormDateField
                label={label}
                required={field.required}
                disabled={disabled}
                value={String(val ?? "")}
                error={error}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            </div>
          );
        }

        if (field.type === "textarea") {
          return (
            <div key={field.id} className={colClass}>
              <FormTextarea
                label={label}
                required={field.required}
                disabled={disabled}
                value={String(val ?? "")}
                error={error}
                placeholder={placeholder}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            </div>
          );
        }

        if (field.type === "checkbox") {
          return (
            <div key={field.id} className={colClass}>
              <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-border/80 bg-muted/20 text-xs font-semibold text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={Boolean(val)}
                  onChange={(e) => onChange(field.key, e.target.checked)}
                  className="size-4 accent-primary"
                />
                <span>{label}</span>
              </label>
            </div>
          );
        }

        return (
          <div key={field.id} className={colClass}>
            <FormInput
              label={label}
              type={field.type === "number" ? "number" : "text"}
              required={field.required}
              disabled={disabled}
              value={String(val ?? "")}
              error={error}
              placeholder={placeholder}
              onChange={(e) =>
                onChange(
                  field.key,
                  field.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value,
                )
              }
            />
          </div>
        );
      })}
    </div>
  );
}
