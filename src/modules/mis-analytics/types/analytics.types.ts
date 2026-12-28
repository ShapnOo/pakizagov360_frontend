import type { MisSourceModule } from "../constants/misConstants";
import type { TrafficLightStatus } from "@/components/shared/feedback/TrafficLightBadge";
import type { DataFreshnessState } from "@/components/shared/feedback/DataFreshnessPill";

export interface AdpProjectMetric {
  id: string;
  projectCode: string;
  projectName: string;
  ministryWing: string;
  totalAllocationCr: number;
  gobAllocationCr: number;
  paAllocationCr: number;
  radpRevisedCr: number;
  expenditureCr: number;
  physicalProgressPct: number;
  financialProgressPct: number;
  slowMovingFlag: boolean;
  completionDate: string;
  status: TrafficLightStatus;
}

export interface GisRegionMetric {
  id: string;
  level: "DIVISION" | "DISTRICT";
  nameEn: string;
  nameBn: string;
  division: string;
  bbsGeoCode: string;
  reportedOffices: number;
  totalOffices: number;
  charterCompliancePct: number | null;
  grievanceDisposalPct: number | null;
  vacancyRatePct: number | null;
  adpProgressPct: number | null;
  filePendencyCount: number | null;
  denominator: number;
  freshness: DataFreshnessState;
  lastUpdatedAt: string;
}

export interface DrilldownRecord {
  id: string;
  refNo: string;
  title: string;
  office: string;
  sourceModule: MisSourceModule;
  metricValue: string;
  ageDays: number;
  status: string;
  deepLink: string;
}

export interface DomainMetricRow {
  id: string;
  category: string;
  label: string;
  office: string;
  value: number;
  target: number;
  unit: string;
  medianDays?: number;
  meanDays?: number;
  denominator: number;
  status: TrafficLightStatus;
}
