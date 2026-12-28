import type { TrafficLightStatus } from "@/components/shared/feedback/TrafficLightBadge";

export type PerformanceFramework = "GPMS_3YEAR" | "APA_ANNUAL";

export interface StrategicPlanItem {
  id: string;
  frameworkType: PerformanceFramework;
  fiscalYear: string;
  strategicObjective: string;
  activityName: string;
  kpiId: string;
  weight: number; // total active plan weight must equal 100
  targetValue: number;
  achievedValue: number;
  responsibleUnit: string;
  interMinistryDependency?: string;
  evidenceType: "SYSTEM_AUTO" | "OFFICIAL_ORDER" | "INSPECTION_REPORT" | "SURVEY";
  status: TrafficLightStatus;
}

export interface FiveAccountabilityTool {
  id: string;
  key: "CHARTER" | "GRS" | "NIS" | "RTI" | "EGOV";
  nameEn: string;
  nameBn: string;
  weight: number;
  score: number;
  maxScore: number;
  status: TrafficLightStatus;
  evidenceStatus: "VERIFIED" | "PENDING" | "MISSING";
  highlights: string[];
  ownerUnit: string;
  lastReviewedAt: string;
}

export interface QuarterlyEvidence {
  id: string;
  planItemId: string;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  achievedValue: number;
  manualOverrideReason?: string;
  evidenceFileName?: string;
  explanation?: string;
  correctiveAction?: string;
  recoveryTargetDate?: string;
  status: "SUBMITTED" | "VERIFIED" | "RETURNED";
  submittedBy: string;
  submittedAt: string;
}
