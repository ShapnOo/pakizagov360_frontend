const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatDigit(value: string | number, language: "en" | "bn"): string {
  return language === "bn" ? toBanglaDigits(value) : String(value);
}
