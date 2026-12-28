import { useState } from "react";
import { CheckCircle2, UserPlus, XCircle } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { EmployeeStatusBadge } from "../components/EmployeeStatusBadge";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { decideLeaveApplication, saveProxyDelegation } from "../services/hrmisService";
import type { EmployeeRecord, LeaveApplication, ProxyDelegation } from "../types";

export type HrmisDeskSection = "inbox" | "approvals" | "returned" | "my-team";

const META: Record<HrmisDeskSection, { en: string; bn: string }> = {
  inbox: { en: "My Inbox & Proxy Delegation (Form #24)", bn: "আমার ইনবক্স ও প্রক্সি অর্পণ" },
  approvals: { en: "Awaiting My Approval", bn: "অনুমোদনের অপেক্ষায়" },
  returned: { en: "Returned to Me", bn: "ফেরতকৃত আবেদন" },
  "my-team": { en: "My Team", bn: "আমার দল" },
};

export function HrmisMyDeskPage({ section }: { section: HrmisDeskSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [proxyOpen, setProxyOpen] = useState(false);
  const [principal, setPrincipal] = useState("Farhana Rahman");
  const [delegate, setDelegate] = useState("Nazmul Karim");
  const [fromDate, setFromDate] = useState("2027-01-12");
  const [toDate, setToDate] = useState("2027-01-21");
  const [reason, setReason] = useState("Official Leave / Training");

  const pendingLeaves = db.leaveApps.filter((l) => l.status === "PENDING");
  const returnedLeaves = db.leaveApps.filter((l) => l.status === "RETURNED");

  const handleLeaveDecision = async (l: LeaveApplication, decision: "APPROVED" | "RETURNED") => {
    const ok = await confirm({
      title: `${decision === "APPROVED" ? "Approve" : "Return"} leave ${l.appNo}?`,
      description: `${l.employeeName} — ${l.totalDays}d ${l.leaveType}`,
      confirmLabel: decision === "APPROVED" ? "Yes, Approve" : "Yes, Return",
      variant: decision === "RETURNED" ? "destructive" : "default",
    });
    if (!ok) return;
    const res = decideLeaveApplication(l.id, decision);
    if (res.ok) toast.success(`Leave ${l.appNo} ${decision.toLowerCase()}.`);
    else toast.error(res.error ?? "Action failed");
  };

  const handleSaveProxy = async () => {
    const ok = await confirm({ title: "Save Proxy / Acting Approver Delegation?", confirmLabel: "Yes, Save" });
    if (!ok) return;
    const res = saveProxyDelegation({
      principalOfficerName: principal,
      delegateOfficerName: delegate,
      workflowScopes: ["Leave", "Transfer", "ACR"],
      fromDate,
      toDate,
      reason,
      isActive: true,
    });
    if (res.ok) {
      toast.success("Proxy delegation saved.");
      setProxyOpen(false);
    } else toast.error(res.error ?? "Failed");
  };

  const leaveCols: DataTableColumn<LeaveApplication>[] = [
    { key: "appNo", label: "Ref", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.appNo}</span> },
    { key: "employeeName", label: "Officer & Leave", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="text-[10.5px] text-muted-foreground">{r.leaveType} • {r.totalDays}d ({r.fromDate} → {r.toDate})</p></div> },
    { key: "isExBangladesh", label: "Track", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.isExBangladesh ? `Ex-BD (${r.destinationCountry})` : "Domestic"}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) =>
        r.status === "PENDING" ? (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => handleLeaveDecision(r, "APPROVED")} className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2 text-[10.5px] font-bold text-white cursor-pointer"><CheckCircle2 className="size-3" /> Approve</button>
            <button type="button" onClick={() => handleLeaveDecision(r, "RETURNED")} className="inline-flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2 text-[10.5px] font-bold text-rose-700 cursor-pointer"><XCircle className="size-3" /> Return</button>
          </div>
        ) : (
          <span className="text-[11px] font-bold">{r.status}</span>
        ),
    },
  ];

  const proxyCols: DataTableColumn<ProxyDelegation>[] = [
    { key: "principalOfficerName", label: "Principal Officer", render: (r) => <span className="text-xs font-bold">{r.principalOfficerName}</span> },
    { key: "delegateOfficerName", label: "Acting / Delegate", render: (r) => <span className="text-xs font-semibold text-primary">{r.delegateOfficerName}</span> },
    { key: "fromDate", label: "Window", render: (r) => <span className="font-mono text-xs">{r.fromDate} → {r.toDate}</span> },
    { key: "reason", label: "Reason", render: (r) => <span className="text-xs text-muted-foreground">{r.reason}</span> },
  ];

  const teamCols: DataTableColumn<EmployeeRecord>[] = [
    { key: "employeeCode", label: "ID", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.employeeCode}</span> },
    { key: "fullNameEn", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{isBn ? r.fullNameBn : r.fullNameEn}</p><p className="text-[10.5px] text-muted-foreground">{r.designationEn}</p></div> },
    { key: "grade", label: "Grade", render: (r) => <GradeBadge grade={r.grade} cadreType={r.cadreType} compact /> },
    { key: "status", label: "Status", render: (r) => <EmployeeStatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "আমার ডেস্ক" : "My Desk" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={
          section === "inbox"
            ? { label: "Proxy Delegation (Form #24)", icon: UserPlus, onClick: () => setProxyOpen(true) }
            : undefined
        }
      />

      {section === "inbox" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
            <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Pending Leave / GO Approvals</h3>
            <DataTable data={pendingLeaves} columns={leaveCols} exportFilename="hrmis-inbox-leaves" />
          </div>
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
            <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Active Proxy / Acting Delegations (Form #24)</h3>
            <DataTable data={db.proxyDelegations} columns={proxyCols} exportFilename="hrmis-proxies" />
          </div>
        </div>
      )}

      {section === "approvals" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable data={pendingLeaves} columns={leaveCols} exportFilename="hrmis-approvals" />
        </div>
      )}

      {section === "returned" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable data={returnedLeaves} columns={leaveCols} exportFilename="hrmis-returned" />
        </div>
      )}

      {section === "my-team" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable data={db.employees.slice(0, 12)} columns={teamCols} exportFilename="hrmis-my-team" />
        </div>
      )}

      <ViewModal
        open={proxyOpen}
        onOpenChange={setProxyOpen}
        title="Proxy / Acting Approver Delegation (Form #24)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setProxyOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveProxy} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Delegation</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Principal Officer" value={principal} onChange={(e) => setPrincipal(e.target.value)} options={db.employees.slice(0, 10).map((e) => ({ value: e.fullNameEn, label: e.fullNameEn }))} />
          <FormSelect label="Delegate / Acting Officer" value={delegate} onChange={(e) => setDelegate(e.target.value)} options={db.employees.slice(0, 10).map((e) => ({ value: e.fullNameEn, label: e.fullNameEn }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="From Date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <FormInput label="To Date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <FormInput label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      </ViewModal>
    </div>
  );
}
