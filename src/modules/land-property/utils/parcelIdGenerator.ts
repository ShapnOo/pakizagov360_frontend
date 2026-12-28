/**
 * Immutable ULPIN-inspired Permanent Parcel ID & Ministry Property No generators.
 */
export function generatePropertyNo(serial: number, year = new Date().getFullYear()): string {
  return `LP-${year}-${String(serial).padStart(4, "0")}`;
}

export function generateParcelId(params: {
  division: string;
  district: string;
  upazila: string;
  jlNo: string;
  primaryDagNo: string;
}): string {
  const code = (s: string) => s.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 3) || "XX";
  const jl = params.jlNo.replace(/[^a-zA-Z0-9]/g, "").padStart(3, "0");
  const dag = params.primaryDagNo.replace(/[^a-zA-Z0-9]/g, "").padStart(3, "0");
  return `BD-LP-${code(params.division)}${code(params.district)}${jl}-${dag}`;
}

export function generateProposalNo(serial: number, year = new Date().getFullYear()): string {
  return `MUT-${year}-${String(serial).padStart(4, "0")}`;
}

export function generateLeaseNo(serial: number, year = new Date().getFullYear()): string {
  return `LSE-${year}-${String(serial).padStart(4, "0")}`;
}

export function generateCaseNo(prefix: string, serial: number, year = new Date().getFullYear()): string {
  return `${prefix}-${year}-${String(serial).padStart(4, "0")}`;
}
