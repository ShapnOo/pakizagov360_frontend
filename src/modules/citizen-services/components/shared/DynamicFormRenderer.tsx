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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {fields.map((field) => {
        const label = isBn ? field.labelBn : field.labelEn;
        const placeholder = isBn ? field.placeholderBn || field.placeholderEn : field.placeholderEn;
        const val = values[field.key];
        const error = errors[field.key];

        if (field.type === "select") {
          return (
            <FormSelect
              key={field.id}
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
          );
        }

        if (field.type === "date") {
          return (
            <FormDateField
              key={field.id}
              label={label}
              required={field.required}
              disabled={disabled}
              value={String(val ?? "")}
              error={error}
              onChange={(e) => onChange(field.key, e.target.value)}
            />
          );
        }

        if (field.type === "textarea") {
          return (
            <FormTextarea
              key={field.id}
              label={label}
              required={field.required}
              disabled={disabled}
              colSpan={2}
              value={String(val ?? "")}
              error={error}
              placeholder={placeholder}
              onChange={(e) => onChange(field.key, e.target.value)}
            />
          );
        }

        if (field.type === "checkbox") {
          return (
            <label
              key={field.id}
              className="md:col-span-2 flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-border/80 bg-muted/20 text-xs font-semibold text-foreground cursor-pointer"
            >
              <input
                type="checkbox"
                disabled={disabled}
                checked={Boolean(val)}
                onChange={(e) => onChange(field.key, e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>{label}</span>
            </label>
          );
        }

        return (
          <FormInput
            key={field.id}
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
        );
      })}
    </div>
  );
}
