import type { SurveyType } from "../constants/landConstants";

export interface DagEntry {
  dagNo: string;
  areaDecimal: number;
  share: number;
}

export interface RecordChainEntry {
  survey: SurveyType;
  khatianNo: string;
  recordedOwner: string;
  year: string;
}

export interface LandRecord {
  id: string;
  propertyNo: string;
  parcelId: string;
  name: string;
  officeId: string;
  geo: {
    division: string;
    district: string;
    upazila: string;
    unionWard: string;
    mouza: string;
    jlNo: string;
  };
  surveyType: SurveyType;
  khatianNo: string;
  dags: DagEntry[];
  totalAreaDecimal: number;
  mapAreaDecimal?: number;
  landClass: string;
  acquisitionMode:
    | "PURCHASE"
    | "ACQUISITION"
    | "ALLOTMENT"
    | "TRANSFER"
    | "DONATION"
    | "INHERITANCE"
    | "OTHER";
  acquisitionDate: string;
  deedOrOrderNo: string;
  mutationStatus: "COMPLETED" | "PENDING" | "IN_PROGRESS";
  mutatedKhatianNo?: string;
  possessionStatus: "OWN" | "LEASED" | "OTHER_OFFICE" | "ENCROACHED" | "VACANT";
  taxStatus: "UP_TO_DATE" | "DUE" | "EXEMPT";
  hasActiveStay: boolean;
  currentUse: string;
  boundaries?: { north: string; south: string; east: string; west: string };
  remarks?: string;
  recordChain: RecordChainEntry[];
  neighbors?: string[];
  /** Optional SVG polygon coordinates for interactive Mouza map */
  mapCoords?: string;
}

export interface BuildingRecord {
  id: string;
  buildingNo: string;
  buildingName: string;
  address: string;
  landId: string;
  buildingType: "OFFICE" | "RESIDENTIAL" | "WAREHOUSE" | "SHOP" | "OTHER";
  floors: number;
  floorAreaSqft: number;
  constructionYear?: number;
  holdingNo?: string;
  usageAndWing: string;
  condition: "GOOD" | "NEEDS_REPAIR" | "RISKY";
  remarks?: string;
}

export interface CustodyCheckoutLog {
  id: string;
  checkedOutBy: string;
  checkedOutAt: string;
  dueReturnDate: string;
  returnedAt?: string;
  purpose: string;
}

export interface LandDocument {
  id: string;
  entityType: "LAND" | "BUILDING" | "CASE";
  entityId: string;
  docType:
    | "DEED"
    | "KHATIAN"
    | "PORCHA"
    | "MOUZA_MAP"
    | "ALLOTMENT_ORDER"
    | "GAZETTE"
    | "AGREEMENT"
    | "DCR"
    | "DAKHILA"
    | "COURT_ORDER"
    | "OTHER";
  docNo: string;
  docDate: string;
  issuingAuthority: string;
  fileName: string;
  fileSizeKb: number;
  custodyOffice: string;
  almirahNo: string;
  physicalFileNo: string;
  securityLevel: "GENERAL" | "SENSITIVE" | "CONFIDENTIAL";
  expiryDate?: string;
  remarks?: string;
  checkoutLog?: CustodyCheckoutLog[];
}

export interface MutationStepRecord {
  stepOrder: number;
  titleEn: string;
  roleCode: string;
  actorName?: string;
  status: "COMPLETED" | "CURRENT" | "PENDING" | "RETURNED" | "REJECTED";
  actedAt?: string;
  remark?: string;
  slaDays: number;
}

export interface MutationProposal {
  id: string;
  proposalNo: string;
  landId: string;
  reason: "PURCHASE" | "ACQUISITION" | "ALLOTMENT" | "TRANSFER" | "DONATION" | "DECREE";
  currentRecordedOwner: string;
  proposedOwnerName: string;
  acLandOffice: string;
  urgency: "ORDINARY" | "URGENT" | "TOP_PRIORITY";
  proposalSummary: string;
  status:
    | "UNDER_VERIFICATION"
    | "HEARING_OBJECTION"
    | "AWAITING_APPROVAL"
    | "APPROVED_AWAITING_DCR"
    | "COMPLETED"
    | "REJECTED"
    | "RETURNED";
  createdAt: string;
  slaDueDate: string;
  acLandMemoRef?: string;
  hearingDate?: string;
  dcrReceiptNo?: string;
  dcrFeeBdt?: number;
  newKhatianNo?: string;
  submittedByPostId: string;
  isParked?: boolean;
  parkReason?: string;
  chain: MutationStepRecord[];
  verificationNote?: string;
  linkedDakNo?: string;
}

export interface CorrespondenceItem {
  id: string;
  smarokNo: string;
  kind: "NOTICE" | "APPLICATION" | "INTER_MINISTRY";
  noticeType?: "HEARING" | "EVICTION_1970" | "LEASE_CALL" | "TAX" | "GENERAL";
  landOrCaseId: string;
  subject: string;
  body: string;
  counterparty: string;
  issuedAt: string;
  expectedReplyDate?: string;
  replyReceived?: boolean;
  publishToPortal?: boolean;
  priority: "ORDINARY" | "URGENT";
  reminderCount: number;
  linkedDakNo?: string;
}

export interface LeaseRecord {
  id: string;
  leaseNo: string;
  landId: string;
  lesseeName: string;
  lesseeNidOrReg: string;
  lesseeMobile: string;
  lesseeAddress: string;
  purpose: string;
  startDate: string;
  endDate: string;
  salamiBdt: number;
  annualRentBdt: number;
  duesBdt: number;
  paymentSchedule: "ANNUAL" | "HALF_YEARLY" | "QUARTERLY" | "MONTHLY";
  status: "APPLICATION" | "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "TERMINATED";
  isAllotment?: boolean;
}

export interface EncroachmentCase {
  id: string;
  caseNo: string;
  landId: string;
  encroacherName: string;
  encroachedAreaDecimal: number;
  affectedDagNos: string;
  encroachmentType: "STRUCTURE" | "CULTIVATION" | "COMMERCIAL" | "OTHER";
  detectedDate: string;
  source: "FIELD_OFFICE" | "INSPECTION" | "CITIZEN_COMPLAINT";
  status: "OPEN" | "NOTICE_ISSUED" | "UNDER_EVICTION" | "RECOVERED" | "COURT_STAY";
  evictionNoticeDate?: string;
  evictionVacateDays?: number;
  appealDeadline?: string;
  courtCaseNo?: string;
  hasBoundaryDispute?: boolean;
  remarks?: string;
}

export interface AcquisitionCase {
  id: string;
  caseNo: string;
  projectName: string;
  requestingOffice: string;
  acquiringEntityType: "GOVT_200_PREMIUM" | "PRIVATE_300_PREMIUM";
  mouza: string;
  khatianDagSummary: string;
  areaDecimal: number;
  dcOffice: string;
  stage: "SEC4_NOTICE" | "JOINT_LIST" | "HEARING" | "AWARD" | "GAZETTE" | "ADDED_TO_REGISTER";
  baseMarketValueBdt: number;
  structuresValueBdt: number;
  treesCropsValueBdt: number;
  severanceDamagesBdt: number;
  premiumBdt: number;
  totalAwardBdt: number;
  sec28ArbitratorDeadline?: string;
  gazetteDate?: string;
}

export interface HandoverRecord {
  id: string;
  orderNo: string;
  landId: string;
  direction: "TAKEOVER" | "HANDOVER" | "INTER_OFFICE";
  counterpartyOffice: string;
  orderDate: string;
  jointInspectionDate: string;
  partyASignatory: string;
  partyBSignatory: string;
  status: "PENDING" | "COMPLETED";
}

export interface TaxRecord {
  id: string;
  landId: string;
  taxType: "LD_TAX" | "HOLDING_TAX";
  fiscalYear: string;
  isExempt: boolean;
  exemptionOrderRef?: string;
  ratePerDecimal: number;
  baseDemandBdt: number;
  arrearsYears: number;
  penaltyBdt: number;
  totalDemandBdt: number;
  status: "PAID" | "DUE" | "EXEMPT";
  dakhilaNo?: string;
  paidDate?: string;
}

export interface ValuationRecord {
  id: string;
  landId: string;
  purpose: "ACCOUNTING" | "LEASE" | "DISPOSAL" | "ACQUISITION";
  valuerOrg: string;
  landValueBdt: number;
  buildingValueBdt: number;
  totalValueBdt: number;
  valuationDate: string;
  validUntil: string;
}

export interface MaintenanceRecord {
  id: string;
  landOrBuildingId: string;
  inspectionDate: string;
  inspectorName: string;
  condition: "GOOD" | "NEEDS_REPAIR" | "RISKY";
  workDescription: string;
  estimatedCostBdt: number;
  nextInspectionDate: string;
  status: "OPEN" | "COMPLETED";
}

export interface SurveyDemarcation {
  id: string;
  workOrderNo: string;
  landId: string;
  inspectionDate: string;
  mapSheetNo: string;
  measuredAreaDecimal: number;
  recordAreaDecimal: number;
  varianceDecimal: number;
  pillarsInstalled: number;
  boundariesMatch: boolean;
  reconciled: boolean;
  surveyorName: string;
  remarks?: string;
}

export interface OfficeUnit {
  id: string;
  name: string;
  level: "HQ" | "DIVISIONAL" | "DISTRICT" | "FIELD";
  parentOfficeId?: string;
  address: string;
  officerInCharge: string;
  status: "ACTIVE" | "INACTIVE";
}

export interface MouzaEntry {
  id: string;
  division: string;
  district: string;
  upazila: string;
  mouzaName: string;
  jlNo: string;
  latestSurvey: SurveyType;
  mapSheetCount: number;
  status: "ACTIVE" | "INACTIVE";
}

export interface ApprovalChainConfig {
  id: string;
  workType: "MUTATION" | "LEASE" | "EVICTION" | "ACQUISITION" | "DISPOSAL" | "NOTICE";
  thresholdNote: string;
  steps: { order: number; title: string; roleCode: string; slaDays: number }[];
  effectiveFrom: string;
}

export interface LandAuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityRef: string;
  summary: string;
}

export interface LandSettings {
  ministryNameEn: string;
  ministryNameBn: string;
  mutationAppFeeBdt: number;
  mutationDcrFeeBdt: number;
  mutationSlaDays: number;
  nextPropertySerial: number;
  nextProposalSerial: number;
  nextLeaseSerial: number;
  nextCaseSerial: number;
  nextSmarokSerial: number;
}

export interface LandMockDb {
  offices: OfficeUnit[];
  mouzas: MouzaEntry[];
  lands: LandRecord[];
  buildings: BuildingRecord[];
  documents: LandDocument[];
  mutations: MutationProposal[];
  correspondence: CorrespondenceItem[];
  leases: LeaseRecord[];
  encroachments: EncroachmentCase[];
  acquisitions: AcquisitionCase[];
  handovers: HandoverRecord[];
  taxes: TaxRecord[];
  valuations: ValuationRecord[];
  maintenance: MaintenanceRecord[];
  surveys: SurveyDemarcation[];
  approvalChains: ApprovalChainConfig[];
  auditLogs: LandAuditLog[];
  settings: LandSettings;
}
