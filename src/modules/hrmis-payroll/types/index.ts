export * from "./organogram.types";
export * from "./employee.types";
export * from "./workflow.types";
export * from "./payroll.types";
export * from "./retirement.types";
export * from "./disciplinary.types";

import type { InstitutionProfile, OfficeUnit, PostChangeOrder, SanctionedPost } from "./organogram.types";
import type { AssetDeclarationRecord, EmployeeRecord, ServiceBookEntry, TrainingRecord } from "./employee.types";
import type {
  AcrRecord,
  AttendanceRecord,
  CandidateRecord,
  HrmisHoliday,
  LeaveApplication,
  LpcRecord,
  PassportNocRequest,
  PostingOrder,
  PromotionProposal,
  ProxyDelegation,
  RecruitmentCircular,
  SpecialAssignment,
} from "./workflow.types";
import type {
  MonthlyPayBill,
  OpeningBalanceEntry,
  PayComponentAdjustment,
  PayFixationRecord,
} from "./payroll.types";
import type { GpfAdvanceRequest, PensionCase } from "./retirement.types";
import type {
  DepartmentalProceeding,
  DisciplinaryAppeal,
  HrmisAuditEntry,
  TribunalCourtCase,
} from "./disciplinary.types";

export interface HrmisDbState {
  version: number;
  lastUpdated: string;
  institution: InstitutionProfile;
  offices: OfficeUnit[];
  posts: SanctionedPost[];
  postChangeOrders: PostChangeOrder[];
  employees: EmployeeRecord[];
  serviceBook: ServiceBookEntry[];
  assetDeclarations: AssetDeclarationRecord[];
  trainings: TrainingRecord[];
  circulars: RecruitmentCircular[];
  candidates: CandidateRecord[];
  postingOrders: PostingOrder[];
  lpcRecords: LpcRecord[];
  specialAssignments: SpecialAssignment[];
  leaveApps: LeaveApplication[];
  passportNocs: PassportNocRequest[];
  attendance: AttendanceRecord[];
  acrRecords: AcrRecord[];
  promotions: PromotionProposal[];
  proxyDelegations: ProxyDelegation[];
  holidays: HrmisHoliday[];
  payFixations: PayFixationRecord[];
  payBills: MonthlyPayBill[];
  payAdjustments: PayComponentAdjustment[];
  openingBalances: OpeningBalanceEntry[];
  gpfAdvances: GpfAdvanceRequest[];
  pensionCases: PensionCase[];
  proceedings: DepartmentalProceeding[];
  discAppeals: DisciplinaryAppeal[];
  courtCases: TribunalCourtCase[];
  auditLogs: HrmisAuditEntry[];
}
