import type { ProcurementMethod } from "../constants/procConstants";

export type PprRegime = "PPR_2025" | "PPR_2008";
export type PackageCategory = "GOODS" | "WORKS" | "PHYSICAL_SERVICES" | "CONSULTANT";
export type ApprovingTier = "PE" | "HOPE" | "MINISTRY" | "CCGP";

export type PackageStage =
  | "APP_PLANNED"
  | "REQUISITION_APPROVED"
  | "DOCUMENT_READY"
  | "PUBLISHED_EGP"
  | "OPENED_TOC"
  | "UNDER_EVALUATION"
  | "AWARD_APPROVED"
  | "NOA_ISSUED"
  | "CONTRACT_SIGNED"
  | "IN_EXECUTION"
  | "COMPLETED"
  | "CLOSED"
  | "COMPLAINT_PAUSED"
  | "CANCELLED_RETENDER";

export interface BeneficialOwner {
  name: string;
  nidOrPassport: string;
  ownershipPct: number;
}

export interface BoqLine {
  id: string;
  itemDesc: string;
  qty: number;
  unit: string;
  unitRateEstimate: number;
  rateBasis: "MARKET_SURVEY" | "PRIOR_CONTRACT" | "PWD_SCHEDULE";
}

export interface AppPackage {
  id: string;
  packageCode: string;
  fiscalYear: string;
  pprRegime: PprRegime;
  title: string;
  category: PackageCategory;
  method: ProcurementMethod;
  strategyNoteRule24: string;
  estimatedCostExclVat: number;
  budgetHeadCode: string;
  fundSource: "REVENUE" | "ADP_GOB" | "PROJECT_AID" | "OWN";
  budgetConfirmed: boolean;
  isAdvanceProcurement: boolean;
  egpTenderId?: string;
  stdTemplateCode?: string;
  publishDate?: string;
  submissionDeadline?: string;
  tenderValidityDays: number;
  openingDateTime?: string;
  noaIssueDate?: string;
  awardValueBdt?: number;
  awardedVendorId?: string;
  beneficialOwners?: BeneficialOwner[];
  stage: PackageStage;
  approvingTier: ApprovingTier;
  splittingAlertFlag: boolean;
  eOfficeNothiRef?: string;
  boqLines?: BoqLine[];
  coiSignedBy?: string[];
  altCheckTriggered?: boolean;
  altJustificationAccepted?: boolean;
}

export interface PurchaseRequisition {
  id: string;
  reqNo: string;
  reqType:
    | "PURCHASE"
    | "STORE_ISSUE"
    | "ASSET_EQUIPMENT"
    | "VEHICLE"
    | "MAINTENANCE_REPAIR"
    | "CUSTODY_TRANSFER"
    | "FRAMEWORK_CALL_OFF";
  requestingUnit: string;
  requestedBy: string;
  itemSummary: string;
  estimatedAmountBdt: number;
  neededByDate: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED" | "CONSOLIDATED";
  splittingWarning?: boolean;
  createdAt: string;
}

export interface TenderClarification {
  id: string;
  packageId: string;
  type: "CLARIFICATION" | "CORRIGENDUM" | "TIME_EXTENSION";
  referenceClause: string;
  text: string;
  newDeadline?: string;
  issuedAt: string;
}

export interface BidEntry {
  id: string;
  packageId: string;
  vendorId: string;
  readOutPriceBdt: number;
  technicalScore?: number;
  responsiveness: "PENDING" | "RESPONSIVE" | "NON_RESPONSIVE";
  reason?: string;
  isAbnormallyLow?: boolean;
  tenderSecurityPresent: boolean;
  debarmentPassed: boolean;
}

export interface BidderComplaint {
  id: string;
  complaintNo: string;
  packageId: string;
  complainantVendorId: string;
  stage: "PE" | "HOPE" | "REVIEW_PANEL";
  grounds: string;
  pausesAward: boolean;
  status: "OPEN" | "UPHELD" | "DISMISSED" | "RE_EVALUATE";
  decisionNote?: string;
  filedAt: string;
}
