import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import type { LpcRecord, PayBillLine, PensionCase } from "../types";

export function LpcCertificateModal({
  lpc,
  open,
  onClose,
}: {
  lpc: LpcRecord | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!lpc) return null;
  return (
    <GovRecordViewModal
      open={open}
      onClose={onClose}
      title={`Last Pay Certificate (LPC) — ${lpc.lpcTrackingNo}`}
      formTitle="LAST PAY CERTIFICATE — BANGLADESH FORM ATC 5A (AUDIT CODE APP. 3)"
      refNo={lpc.lpcTrackingNo}
      date={lpc.releaseDate}
      wingName="Ministry of Public Infrastructure & Estates • Establishment & Accounts"
      sections={[
        {
          title: "Officer & Transfer Details",
          fields: [
            { label: "Employee Name", value: lpc.employeeName },
            { label: "Employee ID", value: lpc.employeeCode, mono: true },
            { label: "Releasing Office", value: lpc.releasingOfficeId },
            { label: "Receiving Office", value: lpc.receivingOfficeId },
            { label: "Release Date", value: lpc.releaseDate, mono: true },
            { label: "Last Paid Month", value: lpc.lastPaidMonth },
          ],
        },
        {
          title: "Pay, GPF & Leave Balances at Release",
          fields: [
            { label: "Basic Pay at Release", value: `৳${lpc.basicPayAtRelease.toLocaleString("en-IN")}`, mono: true },
            { label: "Next Increment Date", value: lpc.nextIncrementDate, mono: true },
            { label: "GPF Account No", value: lpc.gpfAccountNo, mono: true },
            { label: "GPF Balance", value: `৳${lpc.gpfBalance.toLocaleString("en-IN")}`, mono: true },
            { label: "Earned Leave (Full Avg Pay)", value: `${lpc.earnedLeaveFullDays} days` },
            { label: "Active Loan Balance", value: `৳${lpc.activeLoanBalanceBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Asset Clearance (Module 06)", value: lpc.assetClearanceChecked ? "Verified Clear ✓" : "Pending" },
            { label: "LPC Status", value: lpc.status.replace(/_/g, " ") },
          ],
        },
      ]}
    />
  );
}

export function PaySlipPrintModal({
  line,
  periodLabel,
  open,
  onClose,
}: {
  line: PayBillLine | null;
  periodLabel: string;
  open: boolean;
  onClose: () => void;
}) {
  if (!line) return null;
  return (
    <GovRecordViewModal
      open={open}
      onClose={onClose}
      title={`Monthly Pay Slip — ${line.employeeName}`}
      formTitle="MONTHLY PAY SLIP & SALARY CERTIFICATE (iBAS++ FORMAT)"
      refNo={`SLIP-${line.employeeCode}-${periodLabel.replace(/\s+/g, "-")}`}
      date={periodLabel}
      wingName="Accounts & Payroll Cell • Ministry of Public Infrastructure & Estates"
      sections={[
        {
          title: "Officer Information",
          fields: [
            { label: "Name", value: line.employeeName },
            { label: "Employee ID", value: line.employeeCode, mono: true },
            { label: "Grade", value: `Grade ${line.grade}` },
            { label: "Period", value: periodLabel },
          ],
        },
        {
          title: "Earnings (BDT)",
          fields: [
            { label: "Basic Pay", value: `৳${line.basicPay.toLocaleString("en-IN")}`, mono: true },
            { label: "House Rent", value: `৳${line.houseRentBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Medical Allowance", value: `৳${line.medicalBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Education Allowance", value: `৳${line.educationBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Other Allowances", value: `৳${line.otherAllowancesBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Gross Pay", value: `৳${line.grossPayBdt.toLocaleString("en-IN")}`, mono: true },
          ],
        },
        {
          title: "Deductions & Net Payable (BDT)",
          fields: [
            { label: "GPF Subscription", value: `৳${line.gpfSubBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Welfare Fund", value: `৳${line.welfareFundBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Group Insurance", value: `৳${line.groupInsuranceBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "AIT / Income Tax", value: `৳${line.aitBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Total Deductions", value: `৳${line.totalDeductionBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Net Payable", value: `৳${line.netPayBdt.toLocaleString("en-IN")}`, mono: true },
          ],
        },
      ]}
      notes={line.prlSplitNote ?? line.suspensionSplitNote ?? line.blockedReason}
    />
  );
}

export function PensionFormulaModal({
  item,
  open,
  onClose,
}: {
  item: PensionCase | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!item) return null;
  return (
    <GovRecordViewModal
      open={open}
      onClose={onClose}
      title={`Pension & Lump Grant Settlement — ${item.caseNo}`}
      formTitle="PENSION, GRATUITY & 18-MONTH LUMP GRANT ORDER (PPO SHEET)"
      refNo={item.ppoNo ?? item.caseNo}
      date={item.retirementDate}
      wingName="Pension & Retirement Cell • Chief Accounts Officer Format"
      sections={[
        {
          title: "Service & Retirement Details",
          fields: [
            { label: "Employee Name", value: item.employeeName },
            { label: "Employee ID", value: item.employeeCode, mono: true },
            { label: "Case Type", value: item.caseType.replace(/_/g, " ") },
            { label: "Qualifying Service", value: `${item.qualifyingServiceYears} years` },
            { label: "Retirement Date", value: item.retirementDate, mono: true },
            { label: "Last Basic Pay", value: `৳${item.lastBasicPayBdt.toLocaleString("en-IN")}`, mono: true },
          ],
        },
        {
          title: "Formula Breakdown (BDT)",
          fields: [
            { label: "Gross Monthly Pension", value: `৳${item.grossPensionBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Net Monthly Pension (50% retained)", value: `৳${item.netMonthlyPensionBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Gratuity (Commuted 50%)", value: `৳${item.gratuityBdt.toLocaleString("en-IN")}`, mono: true },
            { label: `Lump Grant (${item.earnedLeaveEncashMonths}m capped 18m)`, value: `৳${item.lumpGrantBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Death-in-Service Immediate Grant", value: `৳${item.immediateGrantBdt.toLocaleString("en-IN")}`, mono: true },
            { label: "Checklist Progress", value: `${item.checklistCompletedCount} / ${item.checklistTotalCount} docs verified` },
          ],
        },
      ]}
    />
  );
}
