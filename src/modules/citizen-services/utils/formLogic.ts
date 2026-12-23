import type { DynamicFieldDef } from "../types/cspTypes";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** Converts Bangla digits (০-৯) to ASCII English digits (0-9) for validation/math. */
export function normalizeDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => String(BN_DIGITS.indexOf(ch)));
}

export function formatFieldNumber(index: number, format: "en" | "bn" = "en"): string {
  const padded = String(index).padStart(2, "0");
  return format === "bn" ? `${toBanglaDigits(padded)}।` : `${padded}.`;
}

/** Evaluates Show-If conditional logic for a dynamic field. */
export function isFieldVisible(
  field: DynamicFieldDef,
  values: Record<string, string | number | boolean>,
): boolean {
  const cond = field.conditionalOn;
  if (!cond || !cond.fieldKey) return true;
  const raw = values[cond.fieldKey];
  const actual = raw === undefined || raw === null ? "" : String(raw);
  const expected = cond.value ?? "";
  switch (cond.operator || "equals") {
    case "not_equals":
      return actual !== expected;
    case "contains":
      return actual.toLowerCase().includes(expected.toLowerCase());
    case "not_empty":
      return actual.trim().length > 0;
    case "equals":
    default:
      return actual === expected;
  }
}

/** Evaluates a simple safe arithmetic formula referencing {fieldKey} placeholders. */
export function evalSimpleFormula(
  formula: string | undefined,
  values: Record<string, string | number | boolean>,
): string {
  if (!formula || !formula.trim()) return "";
  try {
    const expr = formula.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) => {
      const v = values[key];
      const num = Number(normalizeDigits(String(v ?? "0")));
      return Number.isFinite(num) ? String(num) : "0";
    });
    // Allow only safe arithmetic characters
    if (!/^[0-9+\-*/().\s]+$/.test(expr)) return "";
    // eslint-disable-next-line no-new-func
    const res = Function(`"use strict"; return (${expr});`)();
    if (typeof res === "number" && Number.isFinite(res)) {
      return Number.isInteger(res) ? String(res) : res.toFixed(2);
    }
    return "";
  } catch {
    return "";
  }
}

/** Validates a single field value against its configured validation rule. */
export function validateDynamicField(
  field: DynamicFieldDef,
  rawValue: string | number | boolean | undefined,
  isBn = false,
): string | null {
  if (
    field.type === "section_heading" ||
    field.type === "note_block" ||
    field.type === "page_break" ||
    field.type === "calculated"
  ) {
    return null;
  }
  const str = rawValue === undefined || rawValue === null ? "" : String(rawValue).trim();
  if (field.required && (!str || (field.type === "checkbox" && rawValue === false))) {
    return field.validation?.customError || (isBn ? "এই ঘরটি আবশ্যক" : "This field is required.");
  }
  if (!str) return null;
  const normalized = normalizeDigits(str);
  const v = field.validation;
  if (!v) return null;

  if (field.type === "number") {
    const num = Number(normalized);
    if (v.min !== undefined && Number.isFinite(num) && num < v.min) {
      return v.customError || (isBn ? `সর্বনিম্ন মান ${v.min}` : `Minimum value is ${v.min}.`);
    }
    if (v.max !== undefined && Number.isFinite(num) && num > v.max) {
      return v.customError || (isBn ? `সর্বোচ্চ মান ${v.max}` : `Maximum value is ${v.max}.`);
    }
  } else {
    if (v.min !== undefined && normalized.length < v.min) {
      return v.customError || (isBn ? `কমপক্ষে ${v.min} অক্ষর দিন` : `Minimum ${v.min} characters required.`);
    }
    if (v.max !== undefined && normalized.length > v.max) {
      return v.customError || (isBn ? `সর্বোচ্চ ${v.max} অক্ষর অনুমোদিত` : `Maximum ${v.max} characters allowed.`);
    }
  }
  if (v.pattern) {
    try {
      const re = new RegExp(v.pattern);
      if (!re.test(normalized)) {
        return v.customError || (isBn ? "সঠিক ফরম্যাটে তথ্য দিন" : "Invalid format.");
      }
    } catch {
      // Ignore invalid user-entered regex
    }
  }
  return null;
}
