import { useMemo, useState } from "react";
import { CheckCircle2, Eye, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import type { DispatchLog } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface DispatchRow extends DispatchLog {
  smarokNo: string;
  subject: string;
}

interface DispatchRegisterPageProps {
  onNavigate: (to: string) => void;
}

export function DispatchRegisterPage({ onNavigate }: DispatchRegisterPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [selected, setSelected] = useState<DispatchRow | null>(null);
  const [editing, setEditing] = useState<DispatchRow | null>(null);
  const [receiverName, setReceiverName] = useState("");
  const [proofDate, setProofDate] = useState(new Date().toISOString().slice(0, 10));
  const [failureReason, setFailureReason] = useState("");
  const [confirmProof, setConfirmProof] = useState<{
    type: "DELIVERED" | "FAILED";
    row: DispatchRow;
  } | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const [channel, setChannel] = useState<DispatchLog["channel"]>("POST");
  const [dispatchDate, setDispatchDate] = useState(new Date().toISOString().slice(0, 10));
  const [trackingNo, setTrackingNo] = useState("");

  const rows = useMemo<DispatchRow[]>(() => {
    const out: DispatchRow[] = [];
    for (const potro of db.potros) {
      for (const log of potro.dispatchLogs) {
        out.push({
          ...log,
          smarokNo: potro.smarokNo || potro.nothiNo,
          subject: potro.subject,
        });
      }
    }
    return out;
  }, [db.potros]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filters.channel && r.channel !== filters.channel) return false;
      if (filters.status && r.status !== filters.status) return false;
      if (filters.fromDate && r.dispatchDate < filters.fromDate) return false;
      if (filters.toDate && r.dispatchDate > filters.toDate) return false;
      return true;
    });
  }, [rows, filters]);

  const handleSaveDispatch = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল প্রেরণ তথ্য পরিবর্তন করতে পারবেন না।" : "Read-only role: Auditors cannot update dispatch logs.");
      return;
    }
    if (!editing) return;
    if (editing.status === "DELIVERED") {
      toast.error(
        isBn
          ? "ইতোমধ্যে ডেলিভারি নিশ্চিত হওয়া রেকর্ড পরিবর্তন করা যাবে না।"
          : "Cannot modify dispatch log: this item is already marked Delivered.",
      );
      return;
    }
    if (channel !== "EMAIL" && !trackingNo.trim()) {
      toast.error(
        isBn
          ? "ডাক / কুরিয়ার / পিয়ন বুকের জন্য ট্র্যাকিং বা পিয়ন বুক নং আবশ্যক।"
          : "Tracking or Peon Book No. is required for physical dispatch.",
      );
      return;
    }
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          potros: curr.potros.map((p) =>
            p.id === editing.potroId
              ? {
                  ...p,
                  dispatchLogs: p.dispatchLogs.map((l) =>
                    l.id === editing.id
                      ? {
                          ...l,
                          channel,
                          dispatchDate,
                          trackingOrPeonNo: trackingNo || undefined,
                          status: "DISPATCHED" as const,
                        }
                      : l,
                  ),
                }
              : p,
          ),
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "DISPATCH_UPDATED",
          entityType: "DISPATCH",
          entityRef: editing.smarokNo,
          summary: `Logged dispatch via ${channel} (${trackingNo || "No tracking #"}).`,
        },
      ),
    );
    toast.success(isBn ? "প্রেরণ তথ্য হালনাগাদ হয়েছে।" : "Dispatch log updated.");
    setEditing(null);
  };

  const handleMarkDelivered = (row: DispatchRow) => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল ডেলিভারি নিশ্চিত করতে পারবেন না।" : "Read-only role: Auditors cannot mark deliveries.");
      return;
    }
    if (!receiverName.trim()) {
      toast.error(isBn ? "প্রাপক / গ্রহণকারীর নাম লিখুন।" : "Please enter receiver name for acknowledgement.");
      return;
    }
    const remark = `Received by ${receiverName.trim()} on ${proofDate}.`;
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          potros: curr.potros.map((p) =>
            p.id === row.potroId
              ? {
                  ...p,
                  dispatchLogs: p.dispatchLogs.map((l) =>
                    l.id === row.id
                      ? {
                          ...l,
                          status: "DELIVERED" as const,
                          receiverName: receiverName.trim(),
                          deliveredDate: proofDate,
                          remarks: remark,
                        }
                      : l,
                  ),
                }
              : p,
          ),
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "DISPATCH_DELIVERED",
          entityType: "DISPATCH",
          entityRef: row.smarokNo,
          summary: remark,
        },
      ),
    );
    setSelected((prev) =>
      prev && prev.id === row.id
        ? { ...prev, status: "DELIVERED", receiverName: receiverName.trim(), deliveredDate: proofDate, remarks: remark }
        : prev,
    );
    setReceiverName("");
    toast.success(isBn ? "ডেলিভারি / প্রাপ্তিস্বীকার নিশ্চিত হয়েছে।" : "Marked as Delivered & acknowledged.");
  };

  const handleMarkFailed = (row: DispatchRow) => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল ব্যর্থ চিহ্নিত করতে পারবেন না।" : "Read-only role: Auditors cannot mark deliveries.");
      return;
    }
    if (!failureReason.trim()) {
      toast.error(isBn ? "ব্যর্থতার কারণ লিখুন।" : "Please enter a failure reason.");
      return;
    }
    const remark = `[FAILED] ${failureReason.trim()} (${proofDate})`;
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          potros: curr.potros.map((p) =>
            p.id === row.potroId
              ? {
                  ...p,
                  dispatchLogs: p.dispatchLogs.map((l) =>
                    l.id === row.id
                      ? {
                          ...l,
                          status: "FAILED" as const,
                          remarks: remark,
                        }
                      : l,
                  ),
                }
              : p,
          ),
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "DISPATCH_FAILED",
          entityType: "DISPATCH",
          entityRef: row.smarokNo,
          summary: remark,
        },
      ),
    );
    setSelected((prev) =>
      prev && prev.id === row.id ? { ...prev, status: "FAILED", remarks: remark } : prev,
    );
    setFailureReason("");
    toast.error(isBn ? "প্রেরণ ব্যর্থ (Failed) হিসেবে চিহ্নিত হয়েছে।" : "Dispatch marked as FAILED.");
  };

  const columns: DataTableColumn<DispatchRow>[] = [
    {
      key: "smarokNo",
      label: isBn ? "স্মারক নং" : "Memo / Smarok No",
      sortable: true,
      accessor: (r) => r.smarokNo,
      render: (r) => <span className="font-semibold text-primary tabular-nums">{r.smarokNo}</span>,
    },
    {
      key: "recipientName",
      label: isBn ? "প্রাপক" : "Recipient",
      sortable: true,
      accessor: (r) => r.recipientName,
      render: (r) => <span className="font-bold text-foreground">{r.recipientName}</span>,
    },
    {
      key: "channel",
      label: isBn ? "মাধ্যম" : "Channel",
      accessor: (r) => r.channel,
      render: (r) => (
        <span className="px-2 py-0.5 rounded-full bg-info/12 text-info text-[10px] font-bold">
          {r.channel.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "dispatchDate",
      label: isBn ? "তারিখ" : "Dispatch Date",
      sortable: true,
      accessor: (r) => r.dispatchDate,
      render: (r) => <span className="tabular-nums text-muted-foreground">{r.dispatchDate}</span>,
    },
    {
      key: "tracking",
      label: isBn ? "ট্র্যাকিং / পিয়ন বুক" : "Tracking / Peon No",
      accessor: (r) => r.trackingOrPeonNo || "",
      render: (r) => <span className="tabular-nums font-medium">{r.trackingOrPeonNo || "—"}</span>,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (r) => r.status,
      render: (r) => <StatusPill status={r.status} language={language} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "পত্র ও জারি" : "Potro & Dispatch" },
          { label: isBn ? "প্রেরণ রেজিস্টার" : "Dispatch Register" },
        ]}
        statPills={[
          { label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" },
          {
            label: isBn ? "সম্পন্ন" : "Delivered",
            value: rows.filter((r) => r.status === "DELIVERED").length,
            tone: "success",
          },
        ]}
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Dispatch Log"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={rows.length}
        filteredCount={filteredRows.length}
        onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilters({})}
        defaultOpen={false}
        fields={[
          {
            key: "channel",
            label: isBn ? "মাধ্যম" : "Channel",
            type: "select",
            options: [
              { value: "POST", label: "Post" },
              { value: "COURIER", label: "Courier" },
              { value: "PEON_BOOK", label: "Peon Book" },
              { value: "EMAIL", label: "Email" },
            ],
          },
          {
            key: "status",
            label: isBn ? "অবস্থা" : "Status",
            type: "select",
            options: [
              { value: "PENDING", label: "Pending" },
              { value: "DISPATCHED", label: "Dispatched" },
              { value: "DELIVERED", label: "Delivered" },
              { value: "FAILED", label: "Failed" },
            ],
          },
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
          { key: "toDate", label: isBn ? "তারিখ পর্যন্ত" : "To Date", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename="dispatch-register"
        onRowClick={(r) => setSelected(r)}
        rowActions={(r) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "দেখুন" : "View",
              icon: Eye,
              onClick: () => setSelected(r),
            }}
            secondary={{
              label: isBn ? "প্রেরণ লগ" : "Log Dispatch",
              icon: Send,
              onClick: () => {
                setEditing(r);
                setChannel(r.channel);
                setDispatchDate(r.dispatchDate);
                setTrackingNo(r.trackingOrPeonNo || "");
              },
            }}
          />
        )}
      />

      <ViewModal
        open={Boolean(selected)}
        onOpenChange={(o) => {
          if (!o) {
            setSelected(null);
            setReceiverName("");
            setFailureReason("");
          }
        }}
        title={selected?.smarokNo || ""}
        subtitle={selected?.subject}
        badge={selected ? <StatusPill status={selected.status} language={language} /> : undefined}
        size="lg"
        footer={
          <div className="flex items-center gap-2">
            {selected && (
              <button
                type="button"
                onClick={() => {
                  const pId = selected.potroId;
                  setSelected(null);
                  onNavigate(`/e-office/potro/${pId}`);
                }}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "পত্র খুলুন" : "Open Potro"}
              </button>
            )}
            {selected && selected.status !== "DELIVERED" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (!failureReason.trim()) {
                      toast.error(isBn ? "ব্যর্থতার কারণ লিখুন।" : "Please enter a failure reason.");
                      return;
                    }
                    setConfirmProof({ type: "FAILED", row: selected });
                  }}
                  className="h-9 px-3.5 rounded-lg border border-destructive/35 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="size-3.5" />
                  <span>{isBn ? "ব্যর্থ" : "Mark Failed"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!receiverName.trim()) {
                      toast.error(isBn ? "প্রাপক / গ্রহণকারীর নাম লিখুন।" : "Please enter receiver name for acknowledgement.");
                      return;
                    }
                    setConfirmProof({ type: "DELIVERED", row: selected });
                  }}
                  className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="size-3.5" />
                  <span>{isBn ? "ডেলিভারি নিশ্চিত করুন" : "Mark Delivered"}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              {isBn ? "বন্ধ করুন" : "Close"}
            </button>
          </div>
        }
      >
        {selected && (() => {
          const parentPotro = db.potros.find((p) => p.id === selected.potroId);
          return (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg bg-muted/30 border border-border/75 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="col-span-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "প্রাপক" : "Recipient"}
                  </span>
                  <strong className="text-foreground">{selected.recipientName}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "মাধ্যম" : "Channel"}
                  </span>
                  <strong className="text-primary">{selected.channel.replace(/_/g, " ")}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "প্রেরণের তারিখ" : "Dispatch Date"}
                  </span>
                  <strong className="tabular-nums">{selected.dispatchDate}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "ট্র্যাকিং / পিয়ন বুক" : "Tracking / Peon No"}
                  </span>
                  <strong className="tabular-nums">{selected.trackingOrPeonNo || "—"}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "পত্রের ধরন" : "Potro Type"}
                  </span>
                  <strong>{parentPotro ? parentPotro.potroType.replace(/_/g, " ") : "—"}</strong>
                </div>
              </div>
              {parentPotro && (
                <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "পত্রের সারসংক্ষেপ" : "Letter Summary"}
                  </span>
                  <div className="font-semibold text-foreground">{parentPotro.subject}</div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">
                    Nothi: {parentPotro.nothiNo} • Issue Date: {parentPotro.issueDateIso || "—"} • Read Receipts: {parentPotro.readByPostIds.length}/{db.postHolders.length}
                  </div>
                </div>
              )}
              {selected.remarks && (
                <div className="rounded-lg bg-card border border-border/75 p-3.5">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                    {isBn ? "প্রাপ্তিস্বীকার / মন্তব্য" : "Acknowledgement / Remarks"}
                  </span>
                  <p className="text-foreground">{selected.remarks}</p>
                </div>
              )}
              {selected.status !== "DELIVERED" && (
                <div className="rounded-lg bg-muted/25 border border-border/75 p-4 space-y-3">
                  <span className="text-[10px] uppercase font-bold text-foreground block">
                    {isBn ? "ডেলিভারি প্রমাণ বা ব্যর্থতার তথ্য" : "Delivery Proof or Failure Report"}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormInput
                      label={isBn ? "গ্রহণকারীর নাম (ডেলিভারির জন্য)" : "Receiver Name (for Delivered)"}
                      value={receiverName}
                      onChange={(e) => setReceiverName(e.target.value)}
                      placeholder="e.g., Md. Karim, Office Assistant"
                    />
                    <FormDateField
                      label={isBn ? "তারিখ" : "Ack / Event Date"}
                      value={proofDate}
                      onChange={(e) => setProofDate(e.target.value)}
                    />
                  </div>
                  <FormInput
                    label={isBn ? "ব্যর্থতার কারণ (Mark Failed-এর জন্য)" : "Failure Reason (if marking Failed)"}
                    value={failureReason}
                    onChange={(e) => setFailureReason(e.target.value)}
                    placeholder="e.g., Recipient office relocated / returned undelivered"
                  />
                </div>
              )}
            </div>
          );
        })()}
      </ViewModal>

      <ViewModal
        open={Boolean(editing)}
        onOpenChange={(o) => !o && setEditing(null)}
        title={isBn ? "প্রেরণ তথ্য হালনাগাদ" : "Update Dispatch Log"}
        subtitle={editing?.smarokNo}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleSaveDispatch}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="size-3.5" />
              <span>{isBn ? "সংরক্ষণ" : "Mark Dispatched"}</span>
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FormSelect
            label={isBn ? "প্রেরণের মাধ্যম" : "Dispatch Channel"}
            required
            value={channel}
            onChange={(e) => setChannel(e.target.value as DispatchLog["channel"])}
            options={[
              { value: "POST", label: isBn ? "ডাকযোগে" : "Post" },
              { value: "COURIER", label: isBn ? "কুরিয়ার" : "Courier" },
              { value: "PEON_BOOK", label: isBn ? "পিয়ন বুক" : "Peon Book" },
              { value: "EMAIL", label: isBn ? "ই-মেইল" : "Email" },
            ]}
          />
          <FormDateField
            label={isBn ? "প্রেরণের তারিখ" : "Dispatch Date"}
            required
            value={dispatchDate}
            onChange={(e) => setDispatchDate(e.target.value)}
          />
          <FormInput
            label={isBn ? "ট্র্যাকিং / পিয়ন বুক নং" : "Tracking / Peon Book No"}
            required={channel !== "EMAIL"}
            value={trackingNo}
            onChange={(e) => setTrackingNo(e.target.value)}
            placeholder="PB-2026-041"
          />
        </div>
      </ViewModal>

      <ConfirmDialog
        open={Boolean(confirmProof)}
        onOpenChange={(o) => !o && setConfirmProof(null)}
        title={
          confirmProof?.type === "DELIVERED"
            ? isBn
              ? "ডেলিভারি / প্রাপ্তিস্বীকার নিশ্চিতকরণ"
              : "Confirm Delivery Acknowledgement?"
            : isBn
              ? "প্রেরণ ব্যর্থতা নিশ্চিতকরণ"
              : "Confirm Failed Delivery?"
        }
        description={
          confirmProof?.type === "DELIVERED"
            ? `${confirmProof.row.smarokNo} → ${receiverName.trim()} (${proofDate})`
            : `${confirmProof?.row.smarokNo || ""} — ${failureReason.trim()}`
        }
        confirmLabel={
          confirmProof?.type === "DELIVERED"
            ? isBn
              ? "হ্যাঁ, নিশ্চিত করুন"
              : "Yes, Mark Delivered"
            : isBn
              ? "হ্যাঁ, ব্যর্থ চিহ্নিত করুন"
              : "Yes, Mark Failed"
        }
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        variant={confirmProof?.type === "FAILED" ? "destructive" : "default"}
        onConfirm={() => {
          if (!confirmProof) return;
          const { type, row } = confirmProof;
          setConfirmProof(null);
          if (type === "DELIVERED") handleMarkDelivered(row);
          else handleMarkFailed(row);
        }}
      />
    </div>
  );
}
