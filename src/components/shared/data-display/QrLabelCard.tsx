import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer } from "lucide-react";

interface QrLabelCardProps {
  code: string;
  title: string;
  subtitle?: string;
  orgLabel?: string;
  meta?: Array<{ label: string; value: string }>;
  size?: number;
  printable?: boolean;
}

export function QrLabelCard({
  code,
  title,
  subtitle,
  orgLabel = "Pakiza Gov360 • Asset Tag",
  meta = [],
  size = 96,
  printable = true,
}: QrLabelCardProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(code, { width: size * 2, margin: 1 })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [code, size]);

  return (
    <div className="rounded-xl border border-border bg-card p-3 shadow-xs flex items-center gap-3">
      <div
        className="shrink-0 rounded-lg border border-border bg-white p-1.5 flex items-center justify-center"
        style={{ width: size + 12, height: size + 12 }}
      >
        {dataUrl ? (
          <img src={dataUrl} alt={`QR ${code}`} width={size} height={size} className="block" />
        ) : (
          <div className="text-[10px] text-muted-foreground font-mono">QR…</div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-primary truncate">
          {orgLabel}
        </div>
        <div className="font-mono text-xs font-extrabold text-foreground truncate">{code}</div>
        <div className="text-xs font-bold text-foreground truncate">{title}</div>
        {subtitle && <div className="text-[10.5px] text-muted-foreground truncate">{subtitle}</div>}
        {meta.length > 0 && (
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-0.5 text-[10px] text-muted-foreground">
            {meta.map((m) => (
              <span key={m.label}>
                {m.label}: <strong className="text-foreground">{m.value}</strong>
              </span>
            ))}
          </div>
        )}
      </div>

      {printable && (
        <button
          type="button"
          onClick={() => window.print()}
          className="h-8 px-2.5 rounded-lg border border-border hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer print:hidden"
          title="Print QR Tag"
        >
          <Printer className="size-3.5" /> Print
        </button>
      )}
    </div>
  );
}
