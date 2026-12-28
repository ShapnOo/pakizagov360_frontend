import type { HouseRentTier, InstitutionType, PensionSchemeType } from "../constants/hrmisConstants";

export interface InstitutionProfile {
  institutionNameEn: string;
  institutionNameBn: string;
  institutionType: InstitutionType;
  pensionScheme: PensionSchemeType;
  retirementAgeGeneral: number; // 59 (65 autonomous)
  retirementAgeFF: number; // 60
  prlMaxMonths: number; // 12
  lumpGrantMaxMonths: number; // 18
  activePayScaleName: string; // e.g. NPS 2015 / NPS 2026
  chargeAllowanceCapBdt: number; // default 1500
  minChargeDays: number; // default 15
  pensionSurrenderRate: number; // 230–265
  gpfProfitSlabs: Array<{ upToBdt: number | null; ratePct: number }>;
  defaultQuotaSplit: Array<{ code: string; labelEn: string; pct: number }>;
}

export interface OfficeUnit {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
  parentOfficeId?: string;
  officeType: InstitutionType;
  division: string;
  district: string;
  houseRentTier: HouseRentTier;
  headOfficerName: string;
  active: boolean;
}

export interface SanctionedPost {
  id: string;
  postCode: string;
  officeId: string;
  wingOrBranch: string;
  titleEn: string;
  titleBn: string;
  grade: number; // 1..20
  sanctionedCount: number;
  filledCount: number;
  additionalChargeCount: number;
  budgetType: "REVENUE" | "DEVELOPMENT";
  recruitmentMode: "BCS_CADRE" | "NON_CADRE_PSC" | "DEPARTMENTAL" | "DIRECT" | "DEPUTATION";
  effectiveDate: string;
  memoNo: string;
  status: "ACTIVE" | "ABOLISHED" | "FROZEN";
}

export interface PostChangeOrder {
  id: string;
  orderNo: string;
  officeId: string;
  postTitle: string;
  grade: number;
  changeType: "CREATION" | "ABOLITION" | "UPGRADE" | "EXTENSION";
  countDelta: number;
  effectiveDate: string;
  memoNo: string;
  status: "PROPOSED" | "APPROVED" | "RETURNED";
}
