interface QrCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
}

/**
 * Deterministic lightweight SVG QR-style matrix for frontend prototype verification slips.
 */
export function QrCodeDisplay({ value, size = 96, className = "" }: QrCodeDisplayProps) {
  const cells = 15;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inCorner = (rr: number, cc: number) =>
      rr >= 0 && rr < 4 && cc >= 0 && cc < 4;
    if (inCorner(r, c) || inCorner(r, cells - 1 - c) || inCorner(cells - 1 - r, c)) {
      const lr = r < 4 ? r : cells - 1 - r;
      const lc = c < 4 ? c : cells - 1 - c;
      return lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2);
    }
    return null;
  };

  const rects: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      const finder = isFinder(r, c);
      if (finder !== null) {
        if (finder) rects.push({ r, c });
        continue;
      }
      const seed = (hash ^ Math.imul(r + 11, 313) ^ Math.imul(c + 7, 977)) >>> 0;
      if (seed % 2 === 0) rects.push({ r, c });
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cells} ${cells}`}
      role="img"
      aria-label={`QR verification code for ${value}`}
      className={`rounded-md bg-white p-1.5 border border-slate-200 ${className}`}
    >
      <rect width={cells} height={cells} fill="#ffffff" />
      {rects.map(({ r, c }) => (
        <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" />
      ))}
    </svg>
  );
}
