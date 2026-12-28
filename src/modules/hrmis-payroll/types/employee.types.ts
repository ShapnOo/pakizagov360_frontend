import type { CadreType } from "@/components/shared/feedback/GradeBadge";
import type { HouseRentTier } from "../constants/hrmisConstants";

export type EmployeeStatus =
  | "ACTIVE"
  | "ON_LEAVE"
  | "ON_DEPUTATION"
  | "SUSPENDED"
  | "PRL"
  | "RETIRED"
  | "SEPARATED";

export type LpcStatus = "CLEAR" | "ISSUED_AWAITING_JOIN" | "PENDING_RECEIPT";

export interface NomineeEntry {
  id: string;
  name: string;
  relation: string;
  nid?: string;
  sharePct: number; // sum must === 100 (±0.001)
}

export interface EducationEntry {
  id: string;
  examTitle: string;
  institution: string;
  passingYear: number;
  resultGpa: string;
  subject: string;
}

export interface BankAccountInfo {
  bankName: string;
  branchName: string;
  accountNo: string;
  routingNo: string;
}

export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
export type MaritalStatus = "SINGLE" | "MARRIED" | "WIDOWED" | "DIVORCED";

export interface ChildEntry {
  id: string;
  name: string;
  dob: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  isDisabled?: boolean;
  isStudent?: boolean;
}

export interface EmployeeDocumentRef {
  id: string;
  docType: "NID" | "PASSPORT" | "BIRTH_CERT" | "EDU_CERT" | "APPOINTMENT_GO" | "FTC_CERT" | "MEDICAL_FIT" | "POLICE_VERIF" | "OTHER";
  title: string;
  refNo: string;
  uploadedAt: string;
  verified: boolean;
}

export interface EmployeeRecord {
  id: string;
  employeeCode: string; // GOV-2026-0142
  gemsId?: string;
  photoUrl?: string;
  fullNameEn: string;
  fullNameBn: string;
  fatherNameEn?: string;
  fatherNameBn?: string;
  motherNameEn?: string;
  motherNameBn?: string;
  maritalStatus?: MaritalStatus;
  spouseNameEn?: string;
  spouseNameBn?: string;
  spouseNid?: string;
  spouseOccupation?: string;
  bloodGroup?: BloodGroup;
  birthRegNo?: string;
  passportNo?: string;
  passportExpiry?: string;
  homeDistrict?: string;
  homeUpazila?: string;
  recruitmentQuota?: "MERIT" | "FF_CHILDREN" | "ETHNIC_MINORITY" | "DISABLED_THIRD_GENDER";
  disabilityNote?: string;
  emergencyContactName?: string;
  emergencyContactRelation?: string;
  emergencyContactPhone?: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  religion: "ISLAM" | "HINDUISM" | "BUDDHISM" | "CHRISTIANITY" | "OTHER";
  dob: string;
  isFreedomFighter: boolean;
  retirementDate: string;
  prlStartDate?: string;
  nid: string;
  tin?: string;
  mobile: string;
  email?: string;
  presentAddress: string;
  presentDistrict?: string;
  presentUpazila?: string;
  presentPostCode?: string;
  permanentAddress: string;
  permanentDistrict?: string;
  permanentUpazila?: string;
  permanentPostCode?: string;
  currentOfficeId: string;
  currentPostId: string;
  designationEn: string;
  designationBn: string;
  grade: number; // 1..20
  step: number;
  basicPay: number;
  cadreType: CadreType;
  batchLabel?: string;
  budgetType: "REVENUE" | "DEVELOPMENT";
  houseRentTier: HouseRentTier;
  status: EmployeeStatus;
  joiningDate: string;
  confirmed: boolean;
  ftcCompleted: boolean;
  ftcBatch?: string;
  deptExamPassed: boolean;
  lpcStatus: LpcStatus;
  lastRecreationLeaveDate?: string;
  gpfAccountNo: string;
  gpfSubscriptionPct: number; // 5..25
  gpfBalance: number;
  earnedLeaveFullDays: number; // 1/11 bucket
  earnedLeaveHalfDays: number; // 1/12 bucket
  casualLeaveUsedThisYear: number; // max 20/yr
  childrenCount: number;
  childrenDetails?: ChildEntry[];
  // PSR Income Tax Act 2023 Sec 264
  psrSubmitted: boolean;
  psrFiscalYear?: string;
  psrAckNo?: string;
  nominees: NomineeEntry[];
  education: EducationEntry[];
  documentRefs?: EmployeeDocumentRef[];
  bankAccount: BankAccountInfo;
  isChtPosted?: boolean;
  updatedAt: string;
}

export interface ServiceBookEntry {
  id: string;
  employeeId: string;
  entryDate: string;
  entryType: "APPOINTMENT" | "CONFIRMATION" | "POSTING" | "PROMOTION" | "INCREMENT" | "LEAVE" | "AWARD" | "PENALTY" | "PRL";
  memoNo: string;
  descriptionEn: string;
  descriptionBn?: string;
  verifiedBy: string;
}

export interface AssetDeclarationRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  fiscalYear: string;
  immovableValueBdt: number;
  movableValueBdt: number;
  liabilitiesBdt: number;
  submittedAt: string;
  status: "SUBMITTED" | "VERIFIED" | "PENDING" | "OVERDUE";
  notes?: string;
}

export interface TrainingRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  title: string;
  institute: string;
  locationType: "DOMESTIC" | "FOREIGN";
  isMandatoryFtc: boolean;
  startDate: string;
  endDate: string;
  foreignGoMemoNo?: string;
  status: "NOMINATED" | "ONGOING" | "COMPLETED";
}
