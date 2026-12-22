export function maskNid(nid?: string): string {
  if (!nid) return "—";
  const clean = nid.replace(/\s/g, "");
  if (clean.length <= 4) return "****";
  return `${"*".repeat(Math.max(clean.length - 4, 4))}${clean.slice(-4)}`;
}

export function maskPhone(phone?: string): string {
  if (!phone) return "—";
  const clean = phone.replace(/[\s-]/g, "");
  if (clean.length <= 4) return "****";
  return `${clean.slice(0, 3)}${"*".repeat(Math.max(clean.length - 6, 4))}${clean.slice(-3)}`;
}

export function maskEmail(email?: string): string {
  if (!email) return "—";
  const [user, domain] = email.split("@");
  if (!domain) return "****";
  const visible = user.slice(0, 2);
  return `${visible}***@${domain}`;
}
