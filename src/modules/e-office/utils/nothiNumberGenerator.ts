import type { NumberingConfig } from "@/modules/e-office/types/eOfficeTypes";

export const DEFAULT_NUMBERING_CONFIG: NumberingConfig = {
  ministryCode: "05",
  directorateCode: "00",
  geoCode: "0000",
  subOfficeCode: "130",
  year: "26",
  serialPadding: 4,
  nextNothiSerial: 43,
  nextSmarokSerial: 105,
  nextDakSerial: 189,
};

export function formatNothiNumber(
  config: NumberingConfig,
  sectionCode: string,
  subjectCode: string,
  serial: number,
  partIndex?: number,
): string {
  const paddedSerial = String(serial).padStart(config.serialPadding, "0");
  const base = `${config.ministryCode}.${config.directorateCode}.${config.geoCode}.${config.subOfficeCode}.${sectionCode}.${subjectCode}.${paddedSerial}.${config.year}`;
  return partIndex && partIndex > 0 ? `${base}(Part-${partIndex})` : base;
}

export function formatSmarokNumber(nothiNo: string, smarokSerial: number): string {
  return `${nothiNo}.${String(smarokSerial).padStart(3, "0")}`;
}

export function formatDiaryNumber(yearFull: number, serial: number): string {
  return `DAK-${yearFull}-${String(serial).padStart(5, "0")}`;
}

export function formatTrackingNumber(yearFull: number, serial: number): string {
  return `TRK-${yearFull}-${String(serial).padStart(5, "0")}`;
}
