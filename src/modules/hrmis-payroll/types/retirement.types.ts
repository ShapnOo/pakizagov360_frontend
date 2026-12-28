export interface GpfAdvanceRequest {
  id: string;
  refNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  currentBalanceBdt: number;
  withdrawalType: "REFUNDABLE" | "NON_REFUNDABLE" | "FINAL_SETTLEMENT";
  purpose: "MEDICAL" | "HOUSE_BUILDING" | "EDUCATION" | "MARRIAGE" | "RETIREMENT";
  requestedAmountBdt: number;
  installments: number; // 12–48 if refundable
  monthlyRecoveryBdt: number;
  completedAgeYears: number;
  initiatedBy: string;
  status: "PENDING" | "APPROVED" | "DISBURSED" | "REJECTED";
  createdAt: string;
}

export interface PensionCase {
  id: string;
  caseNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  caseType:
    | "REGULAR_RETIREMENT"
    | "VOLUNTARY_25YR"
    | "MEDICAL_INVALIDITY"
    | "FAMILY_PENSION_DEATH"
    | "COMPULSORY_RETIREMENT_PENALTY";
  dob: string;
  retirementDate: string;
  prlStartDate?: string;
  qualifyingServiceYears: number;
  lastBasicPayBdt: number;
  earnedLeaveEncashMonths: number; // capped 18
  grossPensionBdt: number;
  netMonthlyPensionBdt: number;
  gratuityBdt: number;
  lumpGrantBdt: number;
  immediateGrantBdt: number; // Funeral / Welfare lump grant (Death in service)
  welfareFundClaimStatus?: "NOT_APPLICABLE" | "PENDING" | "SANCTIONED";
  checklistCompletedCount: number;
  checklistTotalCount: number;
  ppoNo?: string;
  status: "FORECAST" | "PRL_ACTIVE" | "DOC_VERIFICATION" | "APPROVED" | "PPO_ISSUED";
}
