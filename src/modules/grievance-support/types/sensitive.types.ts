export type RtiClockType =
  | "STANDARD_20D"
  | "MULTI_UNIT_30D"
  | "LIFE_LIBERTY_24H"
  | "APPEAL_15D"
  | "INFO_COMMISSION";

export interface RtiRequest {
  id: string;
  rtiNo: string;
  applicantName: string;
  mobile: string;
  email?: string;
  officeId: string;
  informationRequested: string;
  clockType: RtiClockType;
  submittedAt: string;
  dueDate: string;
  refusalDueDate: string;
  feePaidBdt: number;
  assignedOfficerId: string;
  assignedOfficerName: string;
  status: "RECEIVED" | "PROCESSING" | "PARTIAL_DISCLOSED" | "DISCLOSED" | "REFUSED_EXEMPTION" | "APPEALED" | "INFO_COMMISSION";
  attachedDocIds: string[];
  exemptionGround?: string;
  willfulDelayDays?: number;
  penaltyEstimateBdt?: number;
  replySummary?: string;
  repliedAt?: string;
}

export interface AccReferral {
  id: string;
  referralNo: string;
  complaintId: string;
  trackingNo: string;
  referralType: "ACC_106" | "DEPARTMENTAL_DISCIPLINARY" | "AUDIT_WING" | "POLICE_LAW_ENFORCEMENT";
  referredTo: string;
  summary: string;
  accRefNo?: string;
  referredBy: string;
  referredAt: string;
  status: "PREPARED" | "SENT" | "ACKNOWLEDGED" | "ACTION_TAKEN" | "CLOSED";
  lastUpdateNote?: string;
}

export interface SeaShCase {
  id: string;
  caseNo: string;
  complaintId: string;
  trackingNo: string;
  survivorConsentRecorded: boolean;
  safetyPlanActive: boolean;
  focalPointOfficerId: string;
  focalPointOfficerName: string;
  incidentCategory: "HARASSMENT" | "EXPLOITATION" | "ABUSE" | "DISCRIMINATION";
  supportReferralProvided: boolean;
  supportReferralDetails?: string;
  confidentialStatus: "INTAKE_SHIELDED" | "ACTIVE_INVESTIGATION" | "PROTECTIVE_ACTION" | "RESOLVED_CLOSED";
  lastReviewedAt: string;
}

export interface LegalLinkedCase {
  id: string;
  legalRefNo: string;
  complaintId: string;
  trackingNo: string;
  courtName: string;
  writOrCaseNo: string;
  legalStatus: "STAY_ORDER" | "HEARING_PENDING" | "REPLY_DUE" | "DISPOSED";
  nextDate?: string;
  governmentCounsel: string;
  summary: string;
  updatedAt: string;
}
