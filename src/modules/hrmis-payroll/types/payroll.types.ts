export interface PayFixationRecord {
  id: string;
  fixationNo: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  reason: "INITIAL_JOINING" | "PROMOTION" | "NEW_PAY_SCALE" | "HIGHER_GRADE" | "CORRECTION";
  payScaleName: string;
  grade: number;
  step: number;
  previousBasicPay: number;
  newBasicPay: number;
  effectiveDate: string;
  crossFyArrear: boolean;
  arrearAmountBdt: number;
  ibasFixationRefNo?: string;
  status: "DRAFT" | "VERIFIED" | "APPROVED";
}

export interface PayBillLine {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  grade: number;
  basicPay: number;
  houseRentBdt: number;
  medicalBdt: number;
  educationBdt: number;
  otherAllowancesBdt: number;
  grossPayBdt: number;
  gpfSubBdt: number;
  welfareFundBdt: number;
  groupInsuranceBdt: number;
  aitBdt: number;
  loanInstallmentBdt: number;
  totalDeductionBdt: number;
  netPayBdt: number;
  prlSplitNote?: string;
  suspensionSplitNote?: string;
  blockedReason?: string;
}

export interface MonthlyPayBill {
  id: string;
  billNo: string;
  officeId: string;
  officeName: string;
  billMonth: number;
  billYear: number;
  billType: "REGULAR" | "FESTIVAL_BONUS" | "BOISHAKHI" | "ARREAR" | "SUPPLEMENTARY";
  lines: PayBillLine[];
  totalGrossBdt: number;
  totalDeductionBdt: number;
  totalNetBdt: number;
  initiatedBy: string;
  verifiedBy?: string;
  approvedBy?: string;
  eftBatchNo?: string;
  status: "DRAFT" | "VERIFIED" | "APPROVED" | "DISBURSED";
  createdAt: string;
}

export interface PayComponentAdjustment {
  id: string;
  employeeId: string;
  employeeName: string;
  componentName: string;
  entryType: "ALLOWANCE" | "DEDUCTION";
  amountBdt: number;
  frequency: "RECURRING" | "ONE_TIME";
  startMonth: string;
  orderMemoNo: string;
  remarks: string;
  status: "ACTIVE" | "ENDED";
}

export interface OpeningBalanceEntry {
  id: string;
  employeeId: string;
  employeeCode: string;
  asOfDate: string;
  openingElFullDays: number;
  openingElHalfDays: number;
  openingGpfBalanceBdt: number;
  activeHouseLoanBalanceBdt: number;
  activeCarLoanBalanceBdt: number;
  sourceFileRef: string;
  verifiedByAccounts: boolean;
}
