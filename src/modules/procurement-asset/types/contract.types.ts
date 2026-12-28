import type { VdsCategoryCode } from "../constants/procConstants";

export interface ContractMilestone {
  id: string;
  title: string;
  dueDate: string;
  amountPct: number;
  status: "PENDING" | "DELIVERED" | "INSPECTED" | "DELAYED";
}

export interface Contract {
  id: string;
  contractNo: string;
  packageId: string;
  vendorId: string;
  title: string;
  contractValueBdt: number;
  signingDate: string;
  completionDate: string;
  perfSecurityType: "BANK_GUARANTEE" | "PAY_ORDER";
  perfSecurityAmountBdt: number;
  perfSecurityExpiry: string;
  retentionPct: number;
  ldDailyRatePct: number;
  ldMaxPct: number;
  defectLiabilityMonths: number;
  status: "ACTIVE" | "DELAYED" | "COMPLETED" | "CLOSED";
  milestones: ContractMilestone[];
  acceptedQtyRatio: number; // 0..1 used for 3-way match checks
}

export interface ContractVariation {
  id: string;
  contractId: string;
  entryType: "VARIATION" | "TIME_EXTENSION" | "MEASUREMENT";
  description: string;
  valueDeltaBdt: number;
  extendedDate?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

export interface VdsAitBreakdown {
  grossAmountBdt: number;
  ldDeductionBdt: number;
  retentionDeductionBdt: number;
  vdsCategory: VdsCategoryCode;
  vdsRatePct: number;
  vdsAmountBdt: number;
  aitRatePct: number;
  aitAmountBdt: number;
  netPayableBdt: number;
}

export interface VendorBill {
  id: string;
  billNo: string;
  contractId: string;
  vendorId: string;
  billType: "RUNNING" | "FINAL" | "ADVANCE" | "RETENTION_RELEASE";
  linkedGrnRef: string;
  daysDelayed: number;
  billedQtyRatio: number; // must be <= contract.acceptedQtyRatio
  breakdown: VdsAitBreakdown;
  mushak66No?: string;
  status: "SUBMITTED" | "MATCHED" | "APPROVED" | "PAID" | "BLOCKED";
  submittedAt: string;
}
