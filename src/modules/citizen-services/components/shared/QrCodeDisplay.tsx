import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrCodeDisplayProps {
  value: string;
  kind?: "CERT" | "TRACK" | "RAW";
  size?: number;
  className?: string;
}

/**
 * Renders a real, phone-scannable QR code encoding a verification URL.
 */
export function QrCodeDisplay({
  value,
  kind,
  size = 96,
  className = "",
}: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  const resolvedKind =
    kind ||
    (value.toUpperCase().startsWith("CERT")
      ? "CERT"
      : value.toUpperCase().startsWith("CSP") || value.toUpperCase().startsWith("TRK")
        ? "TRACK"
        : "RAW");

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://gov360.local";

  const payload =
    resolvedKind === "CERT"
      ? `${origin}/portal/verify?cert=${encodeURIComponent(value)}`
      : resolvedKind === "TRACK"
        ? `${origin}/portal/track?trk=${encodeURIComponent(value)}`
        : value;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [payload, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-md bg-white border border-slate-200 grid place-items-center text-[9px] text-slate-400 ${className}`}
      >
        QR
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={`Scannable QR verification code for ${value}`}
      title={payload}
      className={`rounded-md bg-white p-1 border border-slate-200 ${className}`}
    />
  );
}
