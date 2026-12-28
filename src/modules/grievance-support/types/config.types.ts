import type { SensitivityLevel } from "@/components/shared/feedback/SensitivityBadge";
import type { GrievanceRole } from "../constants/grievanceConstants";

export interface GrievanceTypeConfig {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
  defaultSlaWorkingDays: number;
  defaultSensitivity: SensitivityLevel;
  requiresRemedyVerification: boolean;
  active: boolean;
}

export interface SlaPolicyConfig {
  id: string;
  trackName: string;
  trackCode: string;
  primaryDays: number;
  interimReplyTriggerDays: number;
  escalationLevel1Days: number;
  escalationLevel2Days: number;
  workingDaysOnly: boolean;
  statutoryRef: string;
  active: boolean;
}

export interface FocalPointConfig {
  id: string;
  officeId: string;
  officeName: string;
  groOfficerName: string;
  groEmail: string;
  groPhone: string;
  appellateOfficerName: string;
  appellateEmail: string;
  seaShFocalName: string;
  active: boolean;
}

export interface ApprovalChainStepConfig {
  stepNo: number;
  role: GrievanceRole;
  label: string;
  slaHours: number;
  mandatory: boolean;
}

export interface ApprovalChainConfig {
  id: string;
  name: string;
  appliesTo: "NORMAL" | "SENSITIVE" | "WHISTLEBLOWER_2011" | "SEA_SH_CONFIDENTIAL" | "APPEAL";
  steps: ApprovalChainStepConfig[];
  active: boolean;
}

export interface TemplateConfig {
  id: string;
  code: string;
  titleEn: string;
  titleBn: string;
  channel: "NOTICE" | "LETTER" | "SMS" | "INTERIM_REPLY" | "EMAIL";
  subjectEn: string;
  bodyEn: string;
  bodyBn: string;
  active: boolean;
}

export interface NonMaintainableGroundConfig {
  id: string;
  code: string;
  labelEn: string;
  labelBn: string;
  statutoryClause: string;
  active: boolean;
}

export interface HolidayEntry {
  id: string;
  date: string;
  nameEn: string;
  nameBn: string;
  type: "PUBLIC" | "WEEKEND_OVERRIDE" | "EXECUTIVE";
}
