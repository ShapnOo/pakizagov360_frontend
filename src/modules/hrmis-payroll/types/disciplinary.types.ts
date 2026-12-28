export interface DepartmentalProceeding {
  id: string;
  caseNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  allegationGround: "INEFFICIENCY" | "MISCONDUCT" | "DESERTION" | "CORRUPTION" | "SUBVERSION";
  chargeFramingDate: string;
  showCauseIssuedDate: string;
  replyDeadline: string;
  employeeReply?: string;
  isSuspended: boolean;
  suspensionDate?: string;
  subsistenceAllowanceMonthlyBdt: number;
  inquiryOfficerId?: string;
  inquiryOfficerName?: string;
  hearingDate?: string;
  penaltyCategory?: "EXONERATED" | "MINOR" | "MAJOR";
  specificPenalty?: string;
  finalOrderMemoNo?: string;
  appealFiled: boolean;
  status: "SHOW_CAUSE" | "INQUIRY" | "HEARING" | "ORDER_ISSUED" | "APPEALED" | "CLOSED";
}

export interface DisciplinaryAppeal {
  id: string;
  appealNo: string;
  proceedingId: string;
  employeeName: string;
  filedAt: string;
  grounds: string;
  decision?: "UPHELD" | "MODIFIED" | "EXONERATED" | "REMANDED";
  status: "FILED" | "UNDER_REVIEW" | "DECIDED";
}

export interface TribunalCourtCase {
  id: string;
  refNo: string;
  employeeName: string;
  courtName: string;
  caseNumber: string;
  nextDate: string;
  counselName: string;
  summary: string;
  status: "PENDING" | "STAY_ORDER" | "DISPOSED";
}

export interface HrmisAuditEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityRef: string;
  category: "PDS" | "PAYROLL" | "LEAVE" | "LPC" | "GPF" | "PENSION" | "DISCIPLINARY" | "PII_REVEAL" | "SETTINGS";
  details: string;
}
