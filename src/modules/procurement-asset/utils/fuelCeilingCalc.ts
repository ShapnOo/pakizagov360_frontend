import { MOPA_FUEL_CEILINGS } from "../constants/procConstants";
import type { VehicleRecord } from "../types/vehicle.types";

/**
 * Computes MoPA monthly fuel ceiling adjusted by the 20% austerity cut toggle.
 */
export function getEffectiveFuelCeiling(
  vehicleClass: VehicleRecord["vehicleClass"],
  fuelType: VehicleRecord["fuelType"],
  austerityCutEnabled: boolean,
): { ceiling: number; unit: string; baseCeiling: number } {
  const cfg = MOPA_FUEL_CEILINGS[vehicleClass];
  const isCng = fuelType === "CNG";
  const baseCeiling = isCng ? cfg.cngCubicM : cfg.liquidLiters;
  const ceiling = austerityCutEnabled
    ? Math.round(baseCeiling * (1 - MOPA_FUEL_CEILINGS.austerityCutPct / 100))
    : baseCeiling;
  return {
    ceiling,
    baseCeiling,
    unit: isCng ? "m³" : "L",
  };
}

export function checkFuelIssueAgainstCeiling(params: {
  vehicleClass: VehicleRecord["vehicleClass"];
  fuelType: VehicleRecord["fuelType"];
  alreadyUsedThisMonth: number;
  requestedQty: number;
  austerityCutEnabled: boolean;
}): {
  ceiling: number;
  unit: string;
  projectedTotal: number;
  overCeiling: boolean;
  excessQty: number;
} {
  const { ceiling, unit } = getEffectiveFuelCeiling(
    params.vehicleClass,
    params.fuelType,
    params.austerityCutEnabled,
  );
  const projectedTotal = Number((params.alreadyUsedThisMonth + params.requestedQty).toFixed(1));
  const overCeiling = projectedTotal > ceiling;
  return {
    ceiling,
    unit,
    projectedTotal,
    overCeiling,
    excessQty: overCeiling ? Number((projectedTotal - ceiling).toFixed(1)) : 0,
  };
}
