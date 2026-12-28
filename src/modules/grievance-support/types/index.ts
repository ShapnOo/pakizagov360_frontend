export * from "./grievance.types";
export * from "./support.types";
export * from "./sensitive.types";
export * from "./config.types";

import type {
  AppealRecord,
  AuditEntry,
  ComplaintRecord,
  CorrespondenceItem,
  EvidenceItem,
  HearingRecord,
  InvestigationReport,
  OpinionRequest,
  ResolutionDraft,
  SiteVisitRecord,
  TimelineEvent,
} from "./grievance.types";
import type {
  CallbackRequest,
  CsatFeedback,
  HelpdeskTicket,
  KnowledgeArticle,
  ServiceGuide,
} from "./support.types";
import type {
  AccReferral,
  LegalLinkedCase,
  RtiRequest,
  SeaShCase,
} from "./sensitive.types";
import type {
  ApprovalChainConfig,
  FocalPointConfig,
  GrievanceTypeConfig,
  HolidayEntry,
  NonMaintainableGroundConfig,
  SlaPolicyConfig,
  TemplateConfig,
} from "./config.types";

export interface GrievanceDbState {
  version: number;
  lastUpdated: string;
  complaints: ComplaintRecord[];
  evidence: EvidenceItem[];
  siteVisits: SiteVisitRecord[];
  hearings: HearingRecord[];
  investigationReports: InvestigationReport[];
  correspondence: CorrespondenceItem[];
  opinionRequests: OpinionRequest[];
  resolutions: ResolutionDraft[];
  appeals: AppealRecord[];
  timelines: TimelineEvent[];
  auditLogs: AuditEntry[];
  helpdeskTickets: HelpdeskTicket[];
  callbacks: CallbackRequest[];
  knowledgeArticles: KnowledgeArticle[];
  serviceGuides: ServiceGuide[];
  csatFeedbacks: CsatFeedback[];
  rtiRequests: RtiRequest[];
  accReferrals: AccReferral[];
  seaShCases: SeaShCase[];
  legalCases: LegalLinkedCase[];
  grievanceTypes: GrievanceTypeConfig[];
  slaPolicies: SlaPolicyConfig[];
  focalPoints: FocalPointConfig[];
  approvalChains: ApprovalChainConfig[];
  templates: TemplateConfig[];
  nonMaintainableGrounds: NonMaintainableGroundConfig[];
  holidays: HolidayEntry[];
}
