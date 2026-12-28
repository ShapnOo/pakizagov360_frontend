import { useMemo, useState } from "react";
import { FormSelect } from "@/components/shared/form/FormSelect";

export type LandAreaUnit = "DECIMAL" | "ACRE" | "KATHA" | "BIGHA" | "SQFT";

const UNIT_TO_DECIMAL: Record<LandAreaUnit, number> = {
  DECIMAL: 1,
  ACRE: 100,
  KATHA: 1.65,
  BIGHA: 33,
  SQFT: 1 / 435.6,
};

const UNIT_LABELS: Record<LandAreaUnit, { en: string; bn: string }> = {
  DECIMAL: { en: "Decimal", bn: "শতক" },
  ACRE: { en: "Acre", bn: "একর" },
  KATHA: { en: "Katha", bn: "কাঠা" },
  BIGHA: { en: "Bigha", bn: "বিঘা" },
  SQFT: { en: "Sq Ft", bn: "বর্গফুট" },
};

interface LandAreaInputProps {
  label: string;
  /** Canonical value stored in Decimals (শতক) */
  valueDecimal: number;
  onChangeDecimal: (nextDecimal: number) => void;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  language?: "en" | "bn";
}

function round(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return "0";
  return Number(n.toFixed(digits)).toLocaleString();
}

export function LandAreaInput({
  label,
  valueDecimal,
  onChangeDecimal,
  required = false,
  error,
  disabled = false,
  language = "en",
}: LandAreaInputProps) {
  const isBn = language === "bn";
  const [unit, setUnit] = useState<LandAreaUnit>("DECIMAL");

  const displayValue = useMemo(() => {
    if (!Number.isFinite(valueDecimal) || valueDecimal <= 0) return "";
    const converted = valueDecimal / UNIT_TO_DECIMAL[unit];
    return String(Number(converted.toFixed(4)));
  }, [valueDecimal, unit]);

  const dec = Number.isFinite(valueDecimal) && valueDecimal > 0 ? valueDecimal : 0;

  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-bold uppercase tracking-wide text-foreground block">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      <div className="grid grid-cols-12 gap-2 items-center">
        <input
          type="number"
          step="any"
          min="0"
          disabled={disabled}
          value={displayValue}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === "") {
              onChangeDecimal(0);
              return;
            }
            const parsed = Number(raw);
            if (!Number.isFinite(parsed) || parsed < 0) return;
            onChangeDecimal(Number((parsed * UNIT_TO_DECIMAL[unit]).toFixed(4)));
          }}
          placeholder={`0.00 (${isBn ? UNIT_LABELS[unit].bn : UNIT_LABELS[unit].en})`}
          className={`col-span-7 h-10 px-3 rounded-xl bg-muted/20 border text-xs font-bold text-foreground outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary disabled:opacity-50 ${
            error ? "border-destructive" : "border-border"
          }`}
        />
        <div className="col-span-5">
          <FormSelect
            label=""
            disabled={disabled}
            value={unit}
            onChange={(e) => setUnit(e.target.value as LandAreaUnit)}
            options={(Object.keys(UNIT_LABELS) as LandAreaUnit[]).map((u) => ({
              value: u,
              label: isBn ? `${UNIT_LABELS[u].bn} (${UNIT_LABELS[u].en})` : `${UNIT_LABELS[u].en} (${UNIT_LABELS[u].bn})`,
            }))}
          />
        </div>
      </div>

      {dec > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10.5px] text-muted-foreground tabular-nums">
          <span>
            <strong className="text-foreground">{round(dec, 2)}</strong> {isBn ? "শতক" : "dec"}
          </span>
          <span>•</span>
          <span>
            <strong className="text-foreground">{round(dec / 100, 4)}</strong> {isBn ? "একর" : "ac"}
          </span>
          <span>•</span>
          <span>
            <strong className="text-foreground">{round(dec / 1.65, 2)}</strong> {isBn ? "কাঠা" : "katha"}
          </span>
          <span>•</span>
          <span>
            <strong className="text-foreground">{round(dec / 33, 2)}</strong> {isBn ? "বিঘা" : "bigha"}
          </span>
          <span>•</span>
          <span>
            <strong className="text-foreground">{round(dec * 435.6, 0)}</strong> {isBn ? "বর্গফুট" : "sq ft"}
          </span>
        </div>
      )}

      {error && <div className="text-[10.5px] font-semibold text-destructive">{error}</div>}
    </div>
  );
}
