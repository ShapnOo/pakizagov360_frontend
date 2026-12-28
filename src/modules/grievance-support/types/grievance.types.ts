import type { SensitivityLevel } from "@/components/shared/feedback/SensitivityBadge";
import type {
  ComplaintPriority,
  ComplaintStatus,
  GrievanceRole,
  IntakeChannel,
  RelatedModuleCode,
} from "../constants/grievanceConstants";

export interface ComplainantInfo {
  isAnonymous: boolean;
  isWhistleblowerProtected: boolean;
  fullName?: string;
  fullNameBn?: string;
  mobile?: string;
  email?: string;
  nid?: string;
  address?: string;
  division?: string;
  district?: string;
  gender?: "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";
  isEmployee?: boolean;
  employeeDesignation?: string;
}

export interface EvidenceItem {
  id: string;
  complaintId: string;
  fileName: string;
  fileType: "PDF" | "IMAGE" | "AUDIO" | "VIDEO" | "DOC";
  fileSizeLabel: string;
  documentType: "EVIDENCE" | "IDENTITY_PROOF" | "INTERNAL_NOTE_SHEET" | "HEARING_RECORD" | "REMEDY_PROOF" | "OFFICIAL_LETTER";
  description: string;
  uploadedBy: string;
  uploadedByRole: GrievanceRole;
  uploadedAt: string;
  isConfidential: boolean;
  disclosableInRti: boolean;
}

export interface SiteVisitRecord {
  id: string;
  complaintId: string;
  trackingNo: string;
  visitDate: string;
  location: string;
  officerId: string;
  officerName: string;
  purpose: string;
  findings: string;
  recommendation: string;
  photosAttached: number;
  gpsLabel?: string;
  status: "SCHEDULED" | "COMPLETED" | "POSTPONED";
  createdAt: string;
}

export interface HearingRecord {
  id: string;
  complaintId: string;
  trackingNo: string;
  hearingDate: string;
  hearingTime: string;
  venue: string;
  mode: "IN_PERSON" | "VIRTUAL" | "HYBRID";
  presidingOfficerId: string;
  presidingOfficerName: string;
  attendees: string[];
  agenda: string;
  minutesSummary?: string;
  outcome?: string;
  nextHearingDate?: string;
  status: "SCHEDULED" | "HELD" | "ADJOURNED" | "CANCELLED";
  createdAt: string;
}

export interface InvestigationReport {
  id: string;
  complaintId: string;
  trackingNo: string;
  investigatorId: string;
  investigatorName: string;
  submittedAt: string;
  summary: string;
  factsFound: string;
  allegationSubstantiated: "SUBSTANTIATED" | "PARTIALLY_SUBSTANTIATED" | "UNSUBSTANTIATED" | "INCONCLUSIVE";
  recommendedAction: string;
  remedySuggested: boolean;
  remedyDetails?: string;
  status: "DRAFT" | "SUBMITTED" | "ACCEPTED" | "RETURNED";
}

export interface CorrespondenceItem {
  id: string;
  complaintId: string;
  trackingNo: string;
  type: "QUERY_TO_CITIZEN" | "FORMAL_NOTICE" | "SUMMONS" | "INTERIM_REPLY" | "INTER_DEPT_LETTER" | "EOFFICE_SYNC";
  direction: "OUTBOUND" | "INBOUND";
  subject: string;
  body: string;
  recipientName: string;
  recipientOffice?: string;
  sentBy: string;
  sentAt: string;
  dueDate?: string;
  responseReceivedAt?: string;
  responseSummary?: string;
  eOfficeRefNo?: string;
  dakSyncStatus?: "SYNCED" | "PENDING" | "FAILED";
  status: "DRAFT" | "SENT" | "ACKNOWLEDGED" | "REPLIED";
}

export interface OpinionRequest {
  id: string;
  complaintId: string;
  trackingNo: string;
  requestedFromOfficeId: string;
  requestedFromOfficerName: string;
  requestedBy: string;
  question: string;
  dueDate: string;
  opinionText?: string;
  respondedAt?: string;
  status: "PENDING" | "RECEIVED" | "OVERDUE";
}

export interface ApprovalStepInstance {
  stepNo: number;
  role: GrievanceRole;
  officerId: string;
  officerName: string;
  status: "WAITING" | "PENDING" | "APPROVED" | "RETURNED" | "REJECTED";
  remarks?: string;
  actedAt?: string;
}

export interface ResolutionDraft {
  id: string;
  complaintId: string;
  trackingNo: string;
  outcomeType: "UPHELD_REMEDY" | "PARTIAL_REMEDY" | "NO_MERIT_CLOSED" | "NON_MAINTAINABLE" | "REFERRED_DISCIPLINARY" | "REFERRED_ACC";
  summary: string;
  orderText: string;
  nonMaintainableGroundCode?: string;
  nonMaintainableJustification?: string;
  remedyRequired: boolean;
  remedyDescription?: string;
  remedyDueDate?: string;
  remedyVerified?: boolean;
  remedyVerifiedBy?: string;
  remedyVerifiedAt?: string;
  remedyProofNote?: string;
  citizenNotifiedAt?: string;
  approvalSteps: ApprovalStepInstance[];
  draftedBy: string;
  draftedAt: string;
  status: "DRAFT" | "IN_APPROVAL" | "RETURNED" | "APPROVED" | "EXECUTED" | "CLOSED";
}

export interface AppealRecord {
  id: string;
  appealNo: string;
  complaintId: string;
  trackingNo: string;
  appellantName: string;
  isAnonymous: boolean;
  filedAt: string;
  reason: string;
  requestedRelief: string;
  assignedAppellateId: string;
  assignedAppellateName: string;
  slaDueDate: string;
  hearingDate?: string;
  decision?: "UPHELD_ORIGINAL" | "MODIFIED" | "REVERSED_REOPENED" | "REMANDED" | "DISMISSED";
  decisionOrder?: string;
  decidedAt?: string;
  escalatedToCabinet: boolean;
  cabinetRefNo?: string;
  status: "FILED" | "UNDER_REVIEW" | "HEARING_SCHEDULED" | "DECIDED" | "ESCALATED_CABINET";
}

export interface TimelineEvent {
  id: string;
  complaintId: string;
  timestamp: string;
  actorName: string;
  actorRole: GrievanceRole | "CITIZEN" | "SYSTEM";
  action: string;
  details: string;
  type: "INTAKE" | "ASSIGN" | "COI" | "INVESTIGATION" | "HEARING" | "CORRESPONDENCE" | "DECISION" | "REMEDY" | "APPEAL" | "AUDIT" | "TRANSFER";
}

export interface AuditEntry {
  id: string;
  entityType: "COMPLAINT" | "EVIDENCE" | "RESOLUTION" | "APPEAL" | "RTI" | "WHISTLEBLOWER" | "SEA_SH" | "HELPDESK" | "CONFIG" | "PII_REVEAL";
  entityId: string;
  trackingNo?: string;
  actorName: string;
  actorRole: GrievanceRole | "CITIZEN" | "SYSTEM";
  action: string;
  fieldDiff?: string;
  ipLabel?: string;
  timestamp: string;
}

export interface ComplaintRecord {
  id: string;
  trackingNo: string;
  pinHash?: string; // 6-digit PIN stored for anonymous portal tracking demo
  subject: string;
  subjectBn?: string;
  description: string;
  categoryCode: string;
  subCategory?: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  sensitivity: SensitivityLevel;
  channel: IntakeChannel;
  officeId: string;
  division: string;
  district?: string;
  relatedModule: RelatedModuleCode;
  relatedRefNo?: string;
  eOfficeRefNo?: string;
  helpline333TicketNo?: string;
  acc106RefNo?: string;
  complainant: ComplainantInfo;
  accusedOfficerId?: string;
  accusedOfficerName?: string;
  accusedUnitId?: string;
  assignedOfficerId?: string;
  assignedOfficerName?: string;
  assignedRole?: GrievanceRole;
  slaTargetWorkingDays: number;
  submittedAt: string;
  slaDueDate: string;
  slaPaused: boolean;
  slaPauseReason?: string;
  interimReplySentCount: number;
  lastInterimReplyAt?: string;
  escalatedLevel: 0 | 1 | 2 | 3; // 0 none, 1 GRO, 2 Appellate, 3 Cabinet
  remedyRequired: boolean;
  remedyVerified: boolean;
  remedyVerifiedBy?: string;
  remedyVerifiedAt?: string;
  nonMaintainableGroundCode?: string;
  duplicateOfId?: string;
  mergedIds?: string[];
  tags: string[];
  closedAt?: string;
  reopenedCount: number;
  csatScore?: 1 | 2 | 3 | 4 | 5;
  updatedAt: string;
}
