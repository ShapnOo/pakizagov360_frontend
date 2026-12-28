import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";

interface MaskedPiiFieldProps {
  value?: string | null;
  label?: string;
  maskText?: string;
  canReveal: boolean;
  onReveal?: () => void;
  language?: "en" | "bn";
  className?: string;
}

/**
 * Reveal-on-click masked PII field for Whistleblower (Act 2011) & SEA/SH protection.
 * Every reveal triggers the optional `onReveal` callback so the Audit Trail records access.
 */
export function MaskedPiiField({
  value,
  label,
  maskText = "[PROTECTED — ACT 2011]",
  canReveal,
  onReveal,
  language = "en",
  className = "",
}: MaskedPiiFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const confirm = useConfirm();

  const handleToggle = async () => {
    if (!canReveal) return;
    if (!revealed) {
      const ok = await confirm({
        title: language === "bn" ? "সুরক্ষিত পরিচয় প্রকাশ করবেন?" : "Reveal Protected Identity (Act 2011)?",
        description:
          language === "bn"
            ? "এই প্রকাশ অডিট ট্রেইলে স্থায়ীভাবে সংরক্ষিত হবে।"
            : "Under the Whistleblower Protection Act 2011, revealing protected PII writes an immutable entry to the Audit Trail.",
        confirmLabel: language === "bn" ? "হ্যাঁ, দেখুন" : "Yes, Reveal & Log",
        variant: "destructive",
      });
      if (!ok) return;
      setRevealed(true);
      onReveal?.();
    } else {
      setRevealed(false);
    }
  };

  if (!value) {
    return (
      <span className={`inline-flex items-center gap-1 text-xs italic text-muted-foreground ${className}`}>
        <Lock className="size-3 shrink-0" />
        <span>{language === "bn" ? "অপ্রকাশিত / বেনামী" : "Withheld / Anonymous"}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${className}`}>
      {label ? <span className="text-muted-foreground">{label}:</span> : null}
      {revealed ? (
        <span className="rounded bg-violet-500/10 px-1.5 py-0.5 font-mono font-semibold text-violet-900 dark:text-violet-200">
          {value}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-violet-800 dark:text-violet-300">
          <Lock className="size-2.5 shrink-0" />
          {maskText}
        </span>
      )}
      {canReveal ? (
        <button
          type="button"
          onClick={handleToggle}
          className="inline-flex items-center gap-0.5 rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] font-semibold text-foreground transition-colors hover:bg-muted"
          title={
            revealed
              ? language === "bn"
                ? "আবার লুকান"
                : "Mask again"
              : language === "bn"
                ? "পরিচয় দেখুন (অডিটে লগ হবে)"
                : "Reveal PII (logged to Audit Trail)"
          }
        >
          {revealed ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
          <span>{revealed ? (language === "bn" ? "লুকান" : "Hide") : language === "bn" ? "দেখুন" : "Reveal"}</span>
        </button>
      ) : (
        <span className="text-[10px] text-muted-foreground">
          ({language === "bn" ? "GRO/Legal সংরক্ষিত" : "GRO/Legal only"})
        </span>
      )}
    </span>
  );
}
