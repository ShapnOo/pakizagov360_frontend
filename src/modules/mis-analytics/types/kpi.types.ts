import type { DataClassification, MisSourceModule } from "../constants/misConstants";
import type { TrafficLightStatus } from "@/components/shared/feedback/TrafficLightBadge";
import type { DataFreshnessState } from "@/components/shared/feedback/DataFreshnessPill";

export type KpiUnit = "COUNT" | "PERCENT" | "BDT" | "DAYS" | "HOURS" | "SCORE";
export type KpiPolarity = "HIGHER_BETTER" | "LOWER_BETTER";
export type KpiStatMethod = "MEDIAN_MEAN" | "SUM" | "RATIO";
export type KpiRefreshCadence = "REALTIME" | "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY";

export interface KpiDefinition {
  id: string;
  kpiCode: string;
  version: number;
  nameEn: string;
  nameBn: string;
  definition: string;
  formulaExpression: string;
  unit: KpiUnit;
  statMethod: KpiStatMethod;
  sourceModule: MisSourceModule;
  refreshFrequency: KpiRefreshCadence;
  ownerUnit: string;
  polarity: KpiPolarity;
  targetValue: number;
  amberThreshold: number;
  redThreshold: number;
  dimensions: string[];
  classification: DataClassification;
  sdgTargetCode?: string;
  benchmarkValue?: number;
  benchmarkSource?: string;
  effectiveFrom: string;
}

export interface KpiSnapshot {
  id: string;
  kpiId: string;
  fiscalYear: string;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  periodLabel: string;
  officeScopeId: string;
  value: number | null; // null => GREY_NO_DATA (never 0)
  medianValue?: number;
  meanValue?: number;
  oldestPendingDays?: number;
  denominator: number;
  priorPeriodValue?: number;
  status: TrafficLightStatus;
  freshness: DataFreshnessState;
  lastUpdatedAt: string;
  explanationSubmitted: boolean;
}

export interface ExceptionExplanation {
  id: string;
  kpiId: string;
  period: string;
  rootCauseCategory:
    | "STAFF_SHORTAGE"
    | "PROCUREMENT_DELAY"
    | "BUDGET_RELEASE"
    | "IT_DATA_GAP"
    | "LEGAL_STAY"
    | "OTHER";
  detailedCause: string;
  correctiveAction: string;
  expectedRecoveryDate: string;
  escalationSupportNeeded?: string;
  submittedBy: string;
  submittedAt: string;
  reviewed: boolean;
}

export interface FollowUpAction {
  id: string;
  actionNo: string;
  briefPackId?: string;
  kpiId?: string;
  directiveText: string;
  assignedUnit: string;
  dueDate: string;
  syncToEOfficeLetter: boolean;
  progressUpdate?: string;
  completionEvidence?: string;
  status: "OPEN" | "IN_PROGRESS" | "CLOSED" | "OVERDUE";
  createdAt: string;
}
