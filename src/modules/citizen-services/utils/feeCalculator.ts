import type { ServiceDefinition } from "../types/cspTypes";

export interface FeeBreakdown {
  baseAmount: number;
  vatAmount: number;
  otherTaxAmount: number;
  totalAmount: number;
}

export function calculateServiceFee(
  service: Pick<ServiceDefinition, "feeType" | "baseFee" | "vatPercent" | "signboardTaxPerSqft">,
  formValues: Record<string, string | number | boolean> = {},
): FeeBreakdown {
  if (service.feeType === "FREE") {
    return { baseAmount: 0, vatAmount: 0, otherTaxAmount: 0, totalAmount: 0 };
  }

  let baseAmount = service.baseFee;
  let otherTaxAmount = 0;

  if (service.feeType === "FORMULA") {
    const signboardSqft = Number(formValues.signboardSizeSqft || 0);
    if (service.signboardTaxPerSqft && signboardSqft > 0) {
      otherTaxAmount += Math.round(signboardSqft * service.signboardTaxPerSqft);
    }
    const floors = Number(formValues.floorsOrFlats || 0);
    if (floors > 1) {
      baseAmount += (floors - 1) * 250;
    }
  }

  const vatAmount = Math.round(((baseAmount + otherTaxAmount) * service.vatPercent) / 100);
  const totalAmount = baseAmount + otherTaxAmount + vatAmount;

  return { baseAmount, vatAmount, otherTaxAmount, totalAmount };
}
