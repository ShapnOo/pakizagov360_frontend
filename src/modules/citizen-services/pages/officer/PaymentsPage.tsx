import { useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Eye,
  Printer,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useCspDb } from "../../hooks/useCspDb";
import { appendCspAuditLog, updateCspDb } from "../../services/mockCspDb";
import { recordMockPayment } from "../../services/cspService";
import type { PaymentMethod, PaymentRecord } from "../../types/cspTypes";

export type CspPaymentMode =
  | "REGISTER"
  | "PENDING"
  | "REFUNDS"
  | "RECONCILIATION";

const META: Record<CspPaymentMode, { en: string; bn: string }> = {
  REGISTER: { en: "Payment Register", bn: "পেমেন্ট রেজিস্টার" },
  PENDING: { en: "Pending Payment", bn: "বকেয়া পরিশোধ" },
  REFUNDS: { en: "Refunds", bn: "অর্থ ফেরত (রিফান্ড)" },
  RECONCILIATION: { en: "Reconciliation", bn: "হিসাব সমন্বয়" },
};

const PAY_BADGE: Record<PaymentRecord["status"], string> = {
  PAID: "bg-success/15 text-success border-success/25",
  PENDING: "bg-warning/15 text-amber-700 dark:text-warning border-warning/30",
  FAILED: "bg-destructive/15 text-destructive border-destructive/25",
  REFUND_PENDING: "bg-info/15 text-info border-info/25",
  REFUNDED: "bg-muted text-muted-foreground border-border",
};

interface PaymentsPageProps {
  mode: CspPaymentMode;
  onNavigate: (to: string) => void;
}

export function PaymentsPage({ mode, onNavigate }: PaymentsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const isReadOnly = activeRole === "AUD";
  const canReconcile =
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    activeRole === "AUTH";
  const { db } = useCspDb();
  const meta = META[mode];

  const [viewPay, setViewPay] = useState<PaymentRecord | null>(null);
  const [collectTarget, setCollectTarget] = useState<PaymentRecord | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("EKPAY");
  const [payRef, setPayRef] = useState("");
  const [refundTarget, setRefundTarget] = useState<PaymentRecord | null>(null);
  const [refundReason, setRefundReason] = useState("");

  const filteredData = useMemo(() => {
    if (mode === "PENDING")
      return db.payments.filter((p) => p.status === "PENDING");
    if (mode === "REFUNDS")
      return db.payments.filter(
        (p) => p.status === "REFUND_PENDING" || p.status === "REFUNDED",
      );
    if (mode === "RECONCILIATION")
      return db.payments.filter((p) => p.status === "PAID");
    return db.payments;
  }, [db.payments, mode]);

  const reconSummary = useMemo(() => {
    const paid = db.payments.filter((p) => p.status === "PAID");
    const totalCollected = paid.reduce((acc, p) => acc + p.totalAmount, 0);
    const totalReconciled = paid
      .filter((p) => p.reconciled)
      .reduce((acc, p) => acc + p.totalAmount, 0);
    const byMethod = new Map<string, number>();
    for (const p of paid) {
      const m = p.method || "UNKNOWN";
      byMethod.set(m, (byMethod.get(m) || 0) + p.totalAmount);
    }
    return { totalCollected, totalReconciled, byMethod };
  }, [db.payments]);

  const handleCollect = async () => {
    if (!collectTarget || isReadOnly) return;
    const ok = await confirm({ title: `Confirm payment collection for ${collectTarget.trackingNo}?`, confirmLabel: "Yes, Record Payment" });
    if (!ok) return;
    const res = recordMockPayment({
      paymentId: collectTarget.id,
      method: payMethod,
      transactionRef: payRef.trim() || undefined,
      actorName: profile.nameEn,
    });
    if (!res.ok) {
      toast.error(res.error || "Could not record payment.");
      return;
    }
    toast.success(`Recorded payment for ${collectTarget.trackingNo}.`);
    setCollectTarget(null);
    setPayRef("");
  };

  const handleProcessRefund = async () => {
    if (!refundTarget || !canReconcile) return;
    if (refundReason.trim().length < 5) {
      toast.error("Refund reason must be at least 5 characters.");
      return;
    }
    const ok = await confirm({ title: `Process refund for ${refundTarget.trackingNo}?`, confirmLabel: "Yes, Process Refund", variant: "destructive" });
    if (!ok) return;
    updateCspDb((curr) =>
      appendCspAuditLog(
        {
          ...curr,
          payments: curr.payments.map((p) =>
            p.id === refundTarget.id
              ? {
                  ...p,
                  status: "REFUNDED",
                  refundReason: refundReason.trim(),
                }
              : p,
          ),
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "PAYMENT_REFUNDED",
          entityType: "PAYMENT",
          entityRef: refundTarget.receiptNo,
          summary: `Refunded BDT ${refundTarget.totalAmount}: ${refundReason.trim()}`,
        },
      ),
    );
    toast.success(`Refund processed for ${refundTarget.receiptNo}.`);
    setRefundTarget(null);
    setRefundReason("");
  };

  const handleToggleReconcile = (pay: PaymentRecord) => {
    if (!canReconcile) return;
    updateCspDb((curr) =>
      appendCspAuditLog(
        {
          ...curr,
          payments: curr.payments.map((p) =>
            p.id === pay.id ? { ...p, reconciled: !p.reconciled } : p,
          ),
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: pay.reconciled ? "PAYMENT_UNRECONCILED" : "PAYMENT_RECONCILED",
          entityType: "PAYMENT",
          entityRef: pay.receiptNo,
          summary: `${pay.reconciled ? "Unmarked" : "Marked"} ${pay.receiptNo} reconciled.`,
        },
      ),
    );
    toast.success(
      `${pay.receiptNo} marked as ${pay.reconciled ? "pending" : "reconciled"}.`,
    );
  };

  const columns: DataTableColumn<PaymentRecord>[] = [
    {
      key: "receiptNo",
      label: isBn ? "রসিদ নম্বর" : "Receipt / Demand",
      accessor: (p) => `${p.receiptNo} ${p.demandNoteNo || ""}`,
      render: (p) => (
        <div>
          <div className="font-bold text-primary tabular-nums">{p.receiptNo}</div>
          {p.demandNoteNo && (
            <div className="text-[10.5px] font-semibold text-amber-600">
              {p.demandNoteNo}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "trackingNo",
      label: isBn ? "ট্র্যাকিং নম্বর" : "Tracking No",
      accessor: (p) => p.trackingNo,
      render: (p) => (
        <span className="font-semibold tabular-nums">{p.trackingNo}</span>
      ),
    },
    {
      key: "service",
      label: isBn ? "সেবা ও পর্যায়" : "Service",
      accessor: (p) => p.serviceNameEn,
      render: (p) => (
        <div>
          <div className="text-xs font-semibold">
            {isBn ? p.serviceNameBn : p.serviceNameEn}
          </div>
          <div className="text-[10.5px] text-muted-foreground">
            {p.stage === "DEMAND_NOTE" ? "Demand Note" : "Application Fee"}
          </div>
        </div>
      ),
    },
    {
      key: "amount",
      label: isBn ? "মোট টাকা" : "Total (BDT)",
      accessor: (p) => p.totalAmount,
      render: (p) => (
        <span className="font-extrabold tabular-nums">
          ৳{p.totalAmount.toLocaleString()}
        </span>
      ),
    },
    {
      key: "method",
      label: isBn ? "মাধ্যম" : "Method",
      accessor: (p) => p.method || "—",
      render: (p) => (
        <span className="text-[11px] font-semibold">
          {p.method ? p.method.replace(/_/g, " ") : "—"}
        </span>
      ),
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (p) => p.status,
      render: (p) => (
        <span
          className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${PAY_BADGE[p.status]}`}
        >
          {p.status.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "actions",
      label: isBn ? "কার্যক্রম" : "Actions",
      accessor: (p) => p.id,
      render: (p) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewPay(p)}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-bold inline-flex items-center cursor-pointer"
            title="View receipt"
          >
            <Eye className="size-3" />
          </button>
          {p.status === "PENDING" && !isReadOnly && (
            <button
              type="button"
              onClick={() => {
                setCollectTarget(p);
                setPayMethod("EKPAY");
              }}
              className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CreditCard className="size-3" />
              Mark Paid
            </button>
          )}
          {p.status === "PAID" && mode === "REGISTER" && canReconcile && (
            <button
              type="button"
              onClick={() => {
                setRefundTarget(p);
                setRefundReason("");
              }}
              className="h-7 px-2 rounded-lg border border-border hover:bg-muted text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              title="Refund"
            >
              <RotateCcw className="size-3" />
            </button>
          )}
          {p.status === "REFUND_PENDING" && canReconcile && (
            <button
              type="button"
              onClick={() => {
                setRefundTarget(p);
                setRefundReason(p.refundReason || "");
              }}
              className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold cursor-pointer"
            >
              Approve Refund
            </button>
          )}
          {mode === "RECONCILIATION" && (
            <button
              type="button"
              disabled={!canReconcile}
              onClick={() => handleToggleReconcile(p)}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                p.reconciled
                  ? "bg-success/15 text-success border border-success/25"
                  : "border border-border bg-card hover:bg-muted"
              }`}
            >
              <CheckCircle2 className="size-3" />
              {p.reconciled ? "Reconciled" : "Reconcile"}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "নাগরিক সেবা" : "Citizen Services" },
          { label: isBn ? "পরিশোধ" : "Payments" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          mode !== "PENDING" && !isReadOnly
            ? {
                label: isBn ? "বকেয়া পরিশোধ" : "Pending Payments",
                icon: CreditCard,
                onClick: () => onNavigate("/citizen-services/payments/pending"),
              }
            : undefined
        }
      />

      {isReadOnly && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="size-4 shrink-0" />
          Read-only mode: Auditor/Viewer role can inspect payments and reconciliation but cannot record mutations.
        </div>
      )}

      {mode === "RECONCILIATION" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl bg-card border border-border/80 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase text-muted-foreground">
              Total Collected
            </div>
            <div className="text-xl font-extrabold text-foreground tabular-nums mt-1">
              ৳{reconSummary.totalCollected.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-card border border-border/80 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase text-muted-foreground">
              Reconciled Amount
            </div>
            <div className="text-xl font-extrabold text-success tabular-nums mt-1">
              ৳{reconSummary.totalReconciled.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-card border border-border/80 p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase text-muted-foreground">
              Channels Breakdown
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {Array.from(reconSummary.byMethod.entries()).map(([m, amt]) => (
                <span
                  key={m}
                  className="px-2 py-0.5 rounded-md bg-muted text-[10.5px] font-bold tabular-nums"
                >
                  {m}: ৳{amt.toLocaleString()}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <DataTable
        data={filteredData}
        columns={columns}
        searchPlaceholder="Search receipts, demand notes, tracking numbers..."
        emptyTitle="No payment records in this view"
        exportFilename={`csp-payments-${mode.toLowerCase()}`}
      />

      {/* Receipt View Modal */}
      <ViewModal
        open={Boolean(viewPay)}
        onOpenChange={(open) => !open && setViewPay(null)}
        title="Payment Receipt Details"
        subtitle={viewPay ? `${viewPay.receiptNo} • ${viewPay.trackingNo}` : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="size-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={() => setViewPay(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        }
      >
        {viewPay && (
          <div className="space-y-3 text-xs printable-a4">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border p-4">
              <div><strong>Receipt No:</strong> {viewPay.receiptNo}</div>
              <div><strong>Status:</strong> {viewPay.status}</div>
              <div><strong>Tracking No:</strong> {viewPay.trackingNo}</div>
              <div><strong>Method:</strong> {viewPay.method || "Pending"}</div>
              <div><strong>Base Fee:</strong> ৳{viewPay.baseAmount.toLocaleString()}</div>
              <div><strong>VAT:</strong> ৳{viewPay.vatAmount.toLocaleString()}</div>
              <div><strong>Other Tax:</strong> ৳{viewPay.otherTaxAmount.toLocaleString()}</div>
              <div className="font-extrabold text-primary">
                Total: ৳{viewPay.totalAmount.toLocaleString()}
              </div>
              {viewPay.transactionRef && (
                <div className="col-span-2"><strong>TXN Ref:</strong> {viewPay.transactionRef}</div>
              )}
              {viewPay.refundReason && (
                <div className="col-span-2 text-destructive">
                  <strong>Refund Reason:</strong> {viewPay.refundReason}
                </div>
              )}
            </div>
            <PrintMetaFooter classification="PAYMENT RECEIPT" />
          </div>
        )}
      </ViewModal>

      {/* Collect Payment Modal */}
      <ViewModal
        open={Boolean(collectTarget)}
        onOpenChange={(open) => !open && setCollectTarget(null)}
        title="Record Payment"
        subtitle={collectTarget ? `${collectTarget.receiptNo} • ৳${collectTarget.totalAmount.toLocaleString()}` : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCollectTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCollect}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Paid
            </button>
          </div>
        }
      >
        <div className="space-y-3.5">
          <FormSelect
            label="Payment Channel"
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
            options={[
              { value: "EKPAY", label: "ekPay" },
              { value: "A_CHALLAN", label: "A-Challan" },
              { value: "MFS", label: "MFS (bKash/Nagad)" },
              { value: "CARD", label: "Card" },
              { value: "BANK", label: "Bank" },
              { value: "COUNTER", label: "Counter Cash" },
            ]}
          />
          <FormInput
            label="Transaction Reference (Optional)"
            value={payRef}
            onChange={(e) => setPayRef(e.target.value)}
            placeholder="Auto-generated if blank"
          />
        </div>
      </ViewModal>

      {/* Refund Modal */}
      <ViewModal
        open={Boolean(refundTarget)}
        onOpenChange={(open) => !open && setRefundTarget(null)}
        title="Process Refund"
        subtitle={refundTarget ? `${refundTarget.receiptNo} • ৳${refundTarget.totalAmount.toLocaleString()}` : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setRefundTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleProcessRefund}
              className="h-9 px-4 rounded-lg bg-destructive text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Refund
            </button>
          </div>
        }
      >
        <FormTextarea
          label="Refund Reason"
          required
          value={refundReason}
          onChange={(e) => setRefundReason(e.target.value)}
          placeholder="Explain why this fee is being refunded (min 5 chars)..."
        />
      </ViewModal>
    </div>
  );
}
