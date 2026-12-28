/**
 * Acquisition and Requisition of Immovable Property Act, 2017 — Section 9 Calculator
 * - Government / Ministry projects: 200% premium on market value (300% total)
 * - Private public-benefit projects: 300% premium on market value (400% total)
 * - Section 28 Arbitrator challenge deadline: 45 calendar days from award
 */
export interface AcquisitionCalcInput {
  acquiringEntityType: "GOVT_200_PREMIUM" | "PRIVATE_300_PREMIUM";
  baseMarketValueBdt: number;
  structuresValueBdt: number;
  treesCropsValueBdt: number;
  severanceDamagesBdt: number;
  awardDateIso?: string;
}

export interface AcquisitionCalcResult {
  premiumRatePct: number;
  premiumBdt: number;
  nonLandSubtotalBdt: number;
  totalAwardBdt: number;
  sec28ArbitratorDeadline?: string;
}

export function calculateAcquisitionAward(
  input: AcquisitionCalcInput,
): AcquisitionCalcResult {
  const base = Math.max(0, input.baseMarketValueBdt || 0);
  const structures = Math.max(0, input.structuresValueBdt || 0);
  const crops = Math.max(0, input.treesCropsValueBdt || 0);
  const severance = Math.max(0, input.severanceDamagesBdt || 0);

  const premiumRatePct = input.acquiringEntityType === "GOVT_200_PREMIUM" ? 200 : 300;
  const premiumBdt = Math.round((base * premiumRatePct) / 100);
  const nonLandSubtotalBdt = structures + crops + severance;
  const totalAwardBdt = base + premiumBdt + nonLandSubtotalBdt;

  let sec28ArbitratorDeadline: string | undefined;
  if (input.awardDateIso) {
    const dt = new Date(`${input.awardDateIso.slice(0, 10)}T00:00:00`);
    dt.setDate(dt.getDate() + 45);
    sec28ArbitratorDeadline = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  return {
    premiumRatePct,
    premiumBdt,
    nonLandSubtotalBdt,
    totalAwardBdt,
    sec28ArbitratorDeadline,
  };
}
