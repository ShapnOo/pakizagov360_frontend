export interface RecruitmentCircular {
  id: string;
  circularNo: string;
  postId: string;
  postTitle: string;
  grade: number;
  vacancies: number;
  recruitmentAuthority: "PSC" | "MINISTRY_COMMITTEE" | "INTERNAL";
  publishDate: string;
  closingDate: string;
  quotaSplitSummary: string; // 93% Merit / 5% FF / 1% Ethnic / 1% Challenged
  applicantsCount: number;
  status: "DRAFT" | "PUBLISHED" | "SHORTLISTING" | "INTERVIEW" | "COMPLETED";
}

export interface CandidateRecord {
  id: string;
  circularId: string;
  rollNo: string;
  name: string;
  nid: string;
  dob: string;
  mobile: string;
  quotaCode: "MERIT" | "FF_CHILDREN" | "ETHNIC_MINORITY" | "DISABLED_THIRD_GENDER";
  writtenMarks: number;
  vivaMarks: number;
  totalMarks: number;
  meritPosition?: number;
  policeVerification: "PENDING" | "CLEARED" | "OBJECTION";
  medicalFit: "PENDING" | "FIT" | "UNFIT";
  status: "SHORTLISTED" | "SELECTED" | "REJECTED" | "JOINED";
}

export interface PostingOrder {
  id: string;
  memoNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  fromOfficeId: string;
  toOfficeId: string;
  toPostTitle: string;
  transferType: "ADMINISTRATIVE" | "REQUEST" | "ROTATION" | "PROMOTION";
  effectiveDate: string;
  joiningTimeDays: number;
  taDaApplicable: boolean;
  remarks: string;
  initiatedBy: string;
  status: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "LPC_ISSUED" | "JOINED" | "RETURNED";
}

export interface LpcRecord {
  id: string;
  lpcTrackingNo: string; // LPC-YYYY-XXXXX (Form ATC 5A)
  postingOrderId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  releasingOfficeId: string;
  receivingOfficeId: string;
  releaseDate: string;
  lastPaidMonth: string;
  basicPayAtRelease: number;
  nextIncrementDate: string;
  gpfAccountNo: string;
  gpfBalance: number;
  earnedLeaveFullDays: number;
  activeLoanBalanceBdt: number;
  assetClearanceChecked: boolean;
  joiningDateAtNewOffice?: string;
  status: "ISSUED_AWAITING_JOIN" | "JOINED_CLEARED";
}

export interface SpecialAssignment {
  id: string;
  employeeId: string;
  employeeName: string;
  assignmentType: "DEPUTATION" | "LIEN" | "ADDITIONAL_CHARGE" | "CURRENT_CHARGE";
  hostOrganization: string;
  startDate: string;
  endDate: string;
  retainLien: boolean;
  salaryPayingOffice: "PARENT" | "HOST";
  chargeAllowanceMonthlyBdt: number;
  lscAmountBdt: number; // Leave Salary Contribution
  pcAmountBdt: number; // Pension Contribution
  contributionBearingEntity: string;
  goMemoNo: string;
  status: "ACTIVE" | "COMPLETED";
}

export type LeaveType =
  | "EARNED_FULL"
  | "EARNED_HALF"
  | "CASUAL"
  | "MATERNITY"
  | "MEDICAL"
  | "RECREATION"
  | "STUDY"
  | "EOL_LWP";

export interface LeaveApplication {
  id: string;
  appNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  leaveType: LeaveType;
  isExBangladesh: boolean;
  destinationCountry?: string;
  passportNo?: string;
  passportExpiry?: string;
  goConditionsAccepted: boolean;
  fromDate: string;
  toDate: string;
  totalDays: number;
  convertHalfToFullMedical: boolean;
  reason: string;
  relievingOfficerName?: string;
  initiatedBy: string;
  memoNo?: string;
  status: "PENDING" | "APPROVED" | "RETURNED" | "REJECTED";
  createdAt: string;
}

export interface PassportNocRequest {
  id: string;
  memoNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  fatherName: string;
  motherName: string;
  nocPurpose: "OFFICIAL" | "PERSONAL" | "MEDICAL" | "PILGRIMAGE";
  passportType: "ORDINARY" | "OFFICIAL" | "DIPLOMATIC";
  validUntil: string;
  status: "PENDING" | "APPROVED" | "ISSUED";
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  officeId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: "PRESENT" | "LATE" | "ON_LEAVE" | "ABSENT" | "OFFICIAL_TOUR";
  correctionRequested?: boolean;
  correctionNote?: string;
}

export interface AcrRecord {
  id: string;
  assessmentYear: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  reportingOfficerId: string;
  reportingOfficerName: string;
  countersigningOfficerId: string;
  countersigningOfficerName: string;
  scoreNumeric: number; // Canonical 0–100
  overallGrade: string;
  integrityRemarks: string;
  hasAdverseRemark: boolean;
  adverseCommunicatedDate?: string;
  employeeRepresentation?: string;
  expungeDecision?: "RETAINED" | "EXPUNGED";
  status: "SELF_PENDING" | "RO_REVIEW" | "COUNTERSIGN_PENDING" | "FINALIZED";
}

export interface PromotionProposal {
  id: string;
  proposalNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  fromGrade: number;
  toGrade: number;
  targetPostTitle: string;
  serviceYears: number;
  ftcPassed: boolean;
  acrThresholdMet: boolean;
  noActiveMajorProceeding: boolean;
  dpcMeetingDate: string;
  recommendation: "RECOMMENDED" | "DEFERRED" | "NOT_RECOMMENDED";
  memoNo?: string;
  status: "DRAFT" | "DPC_PENDING" | "APPROVED" | "ORDERED";
}

export interface ProxyDelegation {
  id: string;
  principalOfficerName: string;
  delegateOfficerName: string;
  workflowScopes: string[];
  fromDate: string;
  toDate: string;
  reason: string;
  officeOrderMemoNo?: string;
  isActive: boolean;
}

export interface HrmisHoliday {
  id: string;
  date: string;
  nameEn: string;
  nameBn: string;
  type: "PUBLIC" | "EXECUTIVE" | "WEEKEND_OVERRIDE";
}
