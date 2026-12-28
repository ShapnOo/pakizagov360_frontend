import type { DataClassification } from "../constants/misConstants";

export type ChartType = "BAR" | "LINE" | "AREA" | "DONUT" | "TABLE";

export interface ReportDefinition {
  id: string;
  reportCode: string;
  title: string;
  purpose: string;
  selectedKpiIds: string[];
  dimensions: string[];
  fiscalYear: string;
  quarter: string;
  chartType: ChartType;
  comparisonMode: "NONE" | "PRIOR_PERIOD" | "YOY" | "TARGET";
  viewerRoles: string[];
  classification: DataClassification;
  createdBy: string;
  createdAt: string;
  isStandard?: boolean;
}

export interface ScheduledReport {
  id: string;
  reportId: string;
  frequency: "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY";
  deliveryTimeBst: string;
  recipients: string[];
  format: "PDF" | "CSV" | "BOTH";
  triggerCondition: "ALWAYS" | "ONLY_IF_RED" | "ONLY_ON_VARIANCE";
  endDate?: string;
  active: boolean;
  lastRunAt?: string;
}

export interface MeetingBriefPack {
  id: string;
  packNo: string;
  meetingType: "MONTHLY_COORDINATION" | "ADP_REVIEW" | "GPMS_QUARTERLY" | "SECRETARY_BRIEF";
  meetingDate: string;
  chairperson: string;
  period: string;
  includedModules: string[];
  includeRedExceptions: boolean;
  includePriorActionTracker: boolean;
  distributionList: string[];
  generatedBy: string;
  generatedAt: string;
}

export interface ExternalSubmission {
  id: string;
  submissionTitle: string;
  recipientBody: string;
  dueDate: string;
  submittedDate?: string;
  memoRefNo?: string;
  proofFileName?: string;
  status: "PENDING" | "DRAFTING" | "SUBMITTED" | "RETURNED";
}
