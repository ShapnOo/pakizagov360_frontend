import type { DataClassification, MisSourceModule } from "../constants/misConstants";
import type { DataFreshnessState } from "@/components/shared/feedback/DataFreshnessPill";
import type { ExceptionExplanation, FollowUpAction, KpiDefinition, KpiSnapshot } from "./kpi.types";
import type { FiveAccountabilityTool, QuarterlyEvidence, StrategicPlanItem } from "./performance.types";
import type { AdpProjectMetric, GisRegionMetric } from "./analytics.types";
import type { ExternalSubmission, MeetingBriefPack, ReportDefinition, ScheduledReport } from "./report.types";

export interface DataSourceRecord {
  id: string;
  sourceName: string;
  sourceType: "GOV360_MODULE" | "NATIONAL_SYSTEM" | "MANUAL_UPLOAD" | "SURVEY";
  sourceModule: MisSourceModule;
  stewardOfficer: string;
  expectedCadence: string;
  slaStaleHours: number;
  freshness: DataFreshnessState;
  lastSyncAt: string;
  completenessPct: number;
  linkedKpiIds: string[];
  knownLimitations?: string;
}

export interface DataQualityIssue {
  id: string;
  issueNo: string;
  issueType: "MISSING_OFFICE" | "STALE_FEED" | "SUM_MISMATCH" | "SUDDEN_SPIKE" | "SCHEMA_ERROR";
  sourceId: string;
  affectedOffice: string;
  description: string;
  impactedKpiIds: string[];
  assignedTo: string;
  dueDate: string;
  resolutionNote?: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
}

export interface ReconciliationItem {
  id: string;
  gov360Source: string;
  externalSystem: string;
  period: string;
  metricName: string;
  gov360Value: number;
  externalValue: number;
  variance: number;
  variancePct: number;
  varianceExplanation?: string;
  authoritativeFigure: "GOV360" | "EXTERNAL" | "UNDER_AUDIT";
  approvedBy?: string;
  status: "MATCHED" | "VARIANCE_EXPLAINED" | "PENDING_REVIEW";
}

export interface OpenDataDataset {
  id: string;
  datasetCode: string;
  title: string;
  topic: string;
  description: string;
  kpiIds: string[];
  granularity: "NATIONAL" | "DIVISION" | "DISTRICT" | "UPAZILA";
  updateFrequency: string;
  methodologyNote: string;
  license: string;
  piiAndSmallCellVerified: boolean;
  published: boolean;
  publishDate: string;
  downloadsCount: number;
}

export interface AlertRule {
  id: string;
  ruleName: string;
  targetType: "KPI_THRESHOLD" | "DATA_FRESHNESS" | "RECONCILIATION_VARIANCE";
  targetRef: string;
  operator: ">" | "<" | "STALE_HOURS_GT";
  thresholdValue: number;
  notifyRoles: string[];
  escalationRole: string;
  escalateAfterWorkingDays: number;
  messageTemplate: string;
  isActive: boolean;
}

export interface AlertEvent {
  id: string;
  ruleId: string;
  title: string;
  severity: "RED" | "AMBER";
  targetRef: string;
  triggeredAt: string;
  acknowledged: boolean;
  rootCause?: string;
  actionTaken?: string;
  resolutionEta?: string;
}

export interface MisAuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  category: "ACCESS" | "DEFINITION" | "EXPORT" | "OPEN_DATA" | "GOVERNANCE";
  entityRef: string;
  summary: string;
}

export interface MisRolePolicy {
  id: string;
  roleCode: string;
  roleLabel: string;
  allowedOfficeScope: "ALL" | "OWN_DIRECTORATE" | "OWN_DISTRICT" | "OWN_OFFICE";
  maxClassification: DataClassification;
  canExport: boolean;
  canEditKpiDefinition: boolean;
  canApproveOpenData: boolean;
}

export interface HierarchyNode {
  id: string;
  name: string;
  level: "MINISTRY" | "DIRECTORATE" | "DIVISION" | "DISTRICT" | "UPAZILA" | "OFFICE";
  parentId?: string;
  bbsGeoCode: string;
  effectiveFrom: string;
}

export interface MisSettings {
  defaultFiscalYear: string;
  defaultQuarter: "Q1" | "Q2" | "Q3" | "Q4";
  numberFormat: "LAKH_CRORE" | "NUMERIC";
  activeFramework: "GPMS_3YEAR" | "APA_ANNUAL";
  smallCellThreshold: number;
  topKpiIds: string[];
}

export interface MisMockDb {
  settings: MisSettings;
  kpis: KpiDefinition[];
  snapshots: KpiSnapshot[];
  explanations: ExceptionExplanation[];
  actions: FollowUpAction[];
  plans: StrategicPlanItem[];
  accountabilityTools: FiveAccountabilityTool[];
  evidences: QuarterlyEvidence[];
  adpProjects: AdpProjectMetric[];
  gisRegions: GisRegionMetric[];
  reports: ReportDefinition[];
  scheduledReports: ScheduledReport[];
  briefPacks: MeetingBriefPack[];
  submissions: ExternalSubmission[];
  sources: DataSourceRecord[];
  qualityIssues: DataQualityIssue[];
  reconciliations: ReconciliationItem[];
  openDataDatasets: OpenDataDataset[];
  alertRules: AlertRule[];
  alertEvents: AlertEvent[];
  rolePolicies: MisRolePolicy[];
  hierarchy: HierarchyNode[];
  auditLogs: MisAuditLog[];
}
