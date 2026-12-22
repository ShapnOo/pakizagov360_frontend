import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { maskEmail, maskNid, maskPhone } from "../../utils/maskPii";
import { appendCspAuditLog, updateCspDb } from "../../services/mockCspDb";
import { useAppStore } from "@/stores/useAppStore";

interface MaskedValueProps {
  value?: string;
  kind?: "NID" | "PHONE" | "EMAIL";
  canReveal?: boolean;
  onReveal?: () => void;
}

export function MaskedValue({
  value,
  kind = "NID",
  canReveal = false,
  onReveal,
}: MaskedValueProps) {
  const [revealed, setRevealed] = useState(false);
  const { activeRole } = useAppStore();

  if (!value) return <span className="text-muted-foreground">—</span>;

  const masked =
    kind === "PHONE" ? maskPhone(value) : kind === "EMAIL" ? maskEmail(value) : maskNid(value);

  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums font-medium">
      <span>{revealed ? value : masked}</span>
      {canReveal && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!revealed) {
              updateCspDb((curr) =>
                appendCspAuditLog(curr, {
                  actorName: activeRole,
                  actorRole: activeRole,
                  action: "PII_REVEALED",
                  entityType: kind,
                  entityRef: masked,
                  summary: `Revealed masked ${kind} value (${masked}).`,
                }),
              );
              onReveal?.();
            }
            setRevealed((v) => !v);
          }}
          className="text-muted-foreground hover:text-primary cursor-pointer"
          aria-label={revealed ? "Mask value" : "Reveal value"}
          title={revealed ? "Hide PII" : "Reveal PII (audited)"}
        >
          {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </button>
      )}
    </span>
  );
}
