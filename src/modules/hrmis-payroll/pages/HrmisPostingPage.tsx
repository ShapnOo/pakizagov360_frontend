import { useMemo, useState } from "react";
import { ArrowRightLeft, FileCheck2, Plus, Printer, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { LpcLockBadge } from "../components/EmployeeStatusBadge";
import { LpcCertificateModal } from "../components/HrmisOfficialPrintModals";
import { useHrmisDb } from "../hooks/useHrmisDb";
import {
  createPostingOrder,
  issueLpcForPosting,
  recordJoiningWithLpc,
  saveSpecialAssignment,
} from "../services/hrmisService";
import type { LpcRecord, PostingOrder, SpecialAssignment } from "../types";

export type PostingSection = "orders" | "requests" | "lpc-release" | "special-assignments";

const META: Record<PostingSection, { en: string; bn: string }> = {
  orders: { en: "Posting & Transfer Orders", bn: "পদায়ন ও বদলি আদেশ" },
  requests: { en: "Transfer Requests", bn: "বদলির আবেদন" },
  "lpc-release": { en: "LPC, Release & Joining", bn: "এলপিসি, অবমুক্তি ও যোগদান" },
  "special-assignments": { en: "Deputation, Lien & Charge", bn: "প্রেষণ, লিয়েন ও অতিরিক্ত দায়িত্ব" },
};

export function HrmisPostingPage({ section }: { section: PostingSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [orderOpen, setOrderOpen] = useState(false);
  const [specialOpen, setSpecialOpen] = useState(false);
  const [printOrder, setPrintOrder] = useState<PostingOrder | null>(null);
  const [printLpc, setPrintLpc] = useState<LpcRecord | null>(null);

  // Form #7: Posting Order
  const [poEmpId, setPoEmpId] = useState(db.employees[0]?.id ?? "");
  const [poToOfficeId, setPoToOfficeId] = useState(db.offices[1]?.id ?? db.offices[0]?.id ?? "");
  const [poPostTitle, setPoPostTitle] = useState("Deputy Secretary");
  const [poType, setPoType] = useState<PostingOrder["transferType"]>("ADMINISTRATIVE");
  const [poEffDate, setPoEffDate] = useState("2027-01-15");
  const [poJoiningDays, setPoJoiningDays] = useState("7");
  const [poRemarks, setPoRemarks] = useState("");

  // Form #9: Special Assignment (Deputation / Lien / Additional Charge)
  const [saEmpId, setSaEmpId] = useState(db.employees[0]?.id ?? "");
  const [saType, setSaType] = useState<SpecialAssignment["assignmentType"]>("DEPUTATION");
  const [saHost, setSaHost] = useState("Planning Commission");
  const [saStart, setSaStart] = useState("2027-01-01");
  const [saEnd, setSaEnd] = useState("2028-12-31");
  const [saLsc, setSaLsc] = useState("8500");
  const [saPc, setSaPc] = useState("11200");
  const [saChargeCap, setSaChargeCap] = useState("1500");
  const [saBearer, setSaBearer] = useState("Host Organization");

  const requests = useMemo(
    () => db.postingOrders.filter((p) => p.transferType === "REQUEST"),
    [db.postingOrders],
  );

  const handleCreateOrder = async () => {
    const emp = db.employees.find((e) => e.id === poEmpId) ?? db.employees[0];
    if (!emp || !poPostTitle.trim()) {
      toast.error("Select employee and target post title.");
      return;
    }
    const ok = await confirm({
      title: `Create Transfer Order for ${emp.fullNameEn}?`,
      description: `${emp.currentOfficeId} → ${poToOfficeId} (${poType})`,
      confirmLabel: "Yes, Create Order",
    });
    if (!ok) return;
    const res = createPostingOrder({
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: emp.fullNameEn,
      fromOfficeId: emp.currentOfficeId,
      toOfficeId: poToOfficeId,
      toPostTitle: poPostTitle.trim(),
      transferType: poType,
      effectiveDate: poEffDate,
      joiningTimeDays: Number(poJoiningDays) || 7,
      taDaApplicable: poType !== "REQUEST",
      remarks: poRemarks.trim() || "Issued in public interest.",
      initiatedBy: "Tahmid Afsar Shapno",
    });
    if (res.ok) {
      toast.success(`Transfer order ${res.data?.memoNo} created.`);
      setOrderOpen(false);
    } else {
      toast.error(res.error ?? "Failed to create transfer order.");
    }
  };

  const handleIssueLpc = async (po: PostingOrder) => {
    const ok = await confirm({
      title: `Issue LPC (Form ATC 5A) for ${po.employeeName}?`,
      description:
        "BR-02 Double-Salary Lock: HQ Pay Bill will immediately exclude this officer and receiving office will be blocked until Joining with LPC is recorded.",
      confirmLabel: "Yes, Issue LPC & Lock",
    });
    if (!ok) return;
    const res = issueLpcForPosting(po.id);
    if (res.ok && res.data) {
      toast.success(`LPC ${res.data.lpcTrackingNo} issued — Double-Salary Lock active.`);
      setPrintLpc(res.data);
    } else {
      toast.error(res.error ?? "Failed to issue LPC.");
    }
  };

  const handleRecordJoining = async (lpc: LpcRecord) => {
    const ok = await confirm({
      title: `Record Joining with LPC for ${lpc.employeeName}?`,
      description: `Clears BR-02 lock and moves officer to ${lpc.receivingOfficeId}.`,
      confirmLabel: "Yes, Record Joining",
    });
    if (!ok) return;
    const res = recordJoiningWithLpc(lpc.id);
    if (res.ok) toast.success(`Joining cleared for ${lpc.employeeName}.`);
    else toast.error(res.error ?? "Failed to record joining.");
  };

  const handleSaveSpecial = async () => {
    const emp = db.employees.find((e) => e.id === saEmpId) ?? db.employees[0];
    if (!emp || !saHost.trim()) {
      toast.error("Select employee and host organization.");
      return;
    }
    const ok = await confirm({
      title: `Record ${saType} for ${emp.fullNameEn}?`,
      description: `Host: ${saHost} • LSC: ৳${Number(saLsc || 0).toLocaleString("en-IN")} • PC: ৳${Number(saPc || 0).toLocaleString("en-IN")}`,
      confirmLabel: "Yes, Save Assignment",
    });
    if (!ok) return;
    const res = saveSpecialAssignment({
      employeeId: emp.id,
      employeeName: emp.fullNameEn,
      assignmentType: saType,
      hostOrganization: saHost.trim(),
      startDate: saStart,
      endDate: saEnd,
      retainLien: saType === "DEPUTATION" || saType === "LIEN",
      salaryPayingOffice: saType === "DEPUTATION" ? "HOST" : "PARENT",
      chargeAllowanceMonthlyBdt:
        saType === "ADDITIONAL_CHARGE" || saType === "CURRENT_CHARGE"
          ? Math.min(db.institution.chargeAllowanceCapBdt, Number(saChargeCap) || 1500)
          : 0,
      lscAmountBdt: Number(saLsc) || 0,
      pcAmountBdt: Number(saPc) || 0,
      contributionBearingEntity: saBearer.trim() || "Host Organization",
      goMemoNo: `GO-DEP-2026-${Math.floor(100 + Math.random() * 899)}`,
      status: "ACTIVE",
    });
    if (res.ok) {
      toast.success("Special assignment recorded.");
      setSpecialOpen(false);
    } else {
      toast.error(res.error ?? "Failed to save assignment.");
    }
  };

  const orderCols: DataTableColumn<PostingOrder>[] = [
    { key: "memoNo", label: "Memo No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.memoNo}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    { key: "fromOfficeId", label: "Movement", render: (r) => <span className="inline-flex items-center gap-1 text-xs">{r.fromOfficeId} <ArrowRightLeft className="size-3 text-muted-foreground" /> <strong>{r.toOfficeId}</strong></span> },
    { key: "effectiveDate", label: "Effective", render: (r) => <span className="font-mono text-xs">{r.effectiveDate}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setPrintOrder(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-blue-50 px-2 text-[10.5px] font-bold text-blue-700 cursor-pointer" title="Print Transfer Order GO">
            <Printer className="size-3" /> GO
          </button>
          {(r.status === "PENDING_APPROVAL" || r.status === "APPROVED") && (
            <button type="button" onClick={() => handleIssueLpc(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-amber-600 px-2 text-[10.5px] font-bold text-white cursor-pointer">
              <ShieldAlert className="size-3" /> Issue LPC
            </button>
          )}
        </div>
      ),
    },
  ];

  const lpcCols: DataTableColumn<LpcRecord>[] = [
    { key: "lpcTrackingNo", label: "LPC Tracking", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.lpcTrackingNo}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <div><p className="text-xs font-bold">{r.employeeName}</p><p className="font-mono text-[10px] text-muted-foreground">{r.employeeCode}</p></div> },
    { key: "releasingOfficeId", label: "From → To", render: (r) => <span className="text-xs">{r.releasingOfficeId} → <strong>{r.receivingOfficeId}</strong></span> },
    { key: "basicPayAtRelease", label: "Basic / GPF", render: (r) => <span className="font-mono text-[11px]">৳{r.basicPayAtRelease.toLocaleString("en-IN")} / ৳{r.gpfBalance.toLocaleString("en-IN")}</span> },
    { key: "status", label: "Lock Status", render: (r) => <LpcLockBadge status={r.status === "ISSUED_AWAITING_JOIN" ? "ISSUED_AWAITING_JOIN" : "CLEAR"} /> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setPrintLpc(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-blue-50 px-2 text-[10.5px] font-bold text-blue-700 cursor-pointer">
            <Printer className="size-3" /> ATC 5A
          </button>
          {r.status === "ISSUED_AWAITING_JOIN" && (
            <button type="button" onClick={() => handleRecordJoining(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-700 px-2 text-[10.5px] font-bold text-white cursor-pointer">
              <FileCheck2 className="size-3" /> Join & Clear
            </button>
          )}
        </div>
      ),
    },
  ];

  const saCols: DataTableColumn<SpecialAssignment>[] = [
    { key: "goMemoNo", label: "GO Memo", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.goMemoNo}</span> },
    { key: "employeeName", label: "Officer", render: (r) => <span className="text-xs font-bold">{r.employeeName}</span> },
    { key: "assignmentType", label: "Type", render: (r) => <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">{r.assignmentType}</span> },
    { key: "hostOrganization", label: "Host / Entity", render: (r) => <span className="text-xs">{r.hostOrganization}</span> },
    {
      key: "lscAmountBdt",
      label: "LSC / PC (BDT)",
      render: (r) => <span className="font-mono text-[11px]">৳{r.lscAmountBdt.toLocaleString("en-IN")} / ৳{r.pcAmountBdt.toLocaleString("en-IN")}</span>,
    },
    { key: "status", label: "Status", render: (r) => <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.status}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "পদায়ন ও বদলি" : "Posting & Transfer" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          {
            label: "Records",
            value:
              section === "orders"
                ? db.postingOrders.length
                : section === "requests"
                  ? requests.length
                  : section === "lpc-release"
                    ? db.lpcRecords.length
                    : db.specialAssignments.length,
            tone: "primary",
          },
        ]}
        primaryAction={
          section === "orders" || section === "requests"
            ? { label: "New Transfer Order (Form #7)", icon: Plus, onClick: () => setOrderOpen(true) }
            : section === "special-assignments"
              ? { label: "Add Deputation / Charge (Form #9)", icon: Plus, onClick: () => setSpecialOpen(true) }
              : undefined
        }
      />

      {section === "lpc-release" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Multi-Wing No-Dues Clearance Checklist (Before LPC / PPO Release)</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 text-[11px] font-bold">
            {[
              "1. Accounts & Loans",
              "2. IT & Assets (M-06)",
              "3. Library & Records",
              "4. Transport Pool",
              "5. Quarter / Estates",
              "6. Disciplinary Clear",
            ].map((item) => (
              <div key={item} className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 text-emerald-800 text-center">
                {item} ✓
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "orders" && <DataTable data={db.postingOrders} columns={orderCols} exportFilename="hrmis-posting-orders" />}
        {section === "requests" && <DataTable data={requests} columns={orderCols} exportFilename="hrmis-transfer-requests" />}
        {section === "lpc-release" && <DataTable data={db.lpcRecords} columns={lpcCols} exportFilename="hrmis-lpc-register" />}
        {section === "special-assignments" && <DataTable data={db.specialAssignments} columns={saCols} exportFilename="hrmis-special-assignments" />}
      </div>

      {/* Form #7: Posting Order */}
      <ViewModal
        open={orderOpen}
        onOpenChange={setOrderOpen}
        title="Create Posting / Transfer Order (Form #7)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setOrderOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleCreateOrder} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Create Order</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect
            label="Employee"
            value={poEmpId}
            onChange={(e) => setPoEmpId(e.target.value)}
            options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Target Office"
              value={poToOfficeId}
              onChange={(e) => setPoToOfficeId(e.target.value)}
              options={db.offices.map((o) => ({ value: o.id, label: o.nameEn }))}
            />
            <FormInput label="Target Post Title *" value={poPostTitle} onChange={(e) => setPoPostTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormSelect
              label="Transfer Type"
              value={poType}
              onChange={(e) => setPoType(e.target.value as PostingOrder["transferType"])}
              options={[
                { value: "ADMINISTRATIVE", label: "Administrative" },
                { value: "REQUEST", label: "On Request" },
                { value: "ROTATION", label: "Rotation" },
                { value: "PROMOTION", label: "Promotion" },
              ]}
            />
            <FormInput label="Effective Date" type="date" value={poEffDate} onChange={(e) => setPoEffDate(e.target.value)} />
            <FormInput label="Joining Time (Days)" type="number" value={poJoiningDays} onChange={(e) => setPoJoiningDays(e.target.value)} />
          </div>
          <FormInput label="Remarks" value={poRemarks} onChange={(e) => setPoRemarks(e.target.value)} />
        </div>
      </ViewModal>

      {/* Form #9: Special Assignment */}
      <ViewModal
        open={specialOpen}
        onOpenChange={setSpecialOpen}
        title="Deputation, Lien & Additional Charge (Form #9)"
        subtitle={`Charge allowance auto-capped at ৳${db.institution.chargeAllowanceCapBdt}/mo • Includes LSC & PC tracking`}
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setSpecialOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveSpecial} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Assignment</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Employee"
              value={saEmpId}
              onChange={(e) => setSaEmpId(e.target.value)}
              options={db.employees.map((e) => ({ value: e.id, label: `${e.employeeCode} — ${e.fullNameEn}` }))}
            />
            <FormSelect
              label="Assignment Type"
              value={saType}
              onChange={(e) => setSaType(e.target.value as SpecialAssignment["assignmentType"])}
              options={[
                { value: "DEPUTATION", label: "Deputation" },
                { value: "LIEN", label: "Lien" },
                { value: "ADDITIONAL_CHARGE", label: "Additional Charge" },
                { value: "CURRENT_CHARGE", label: "Current Charge" },
              ]}
            />
          </div>
          <FormInput label="Host Organization *" value={saHost} onChange={(e) => setSaHost(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Start Date" type="date" value={saStart} onChange={(e) => setSaStart(e.target.value)} />
            <FormInput label="End Date" type="date" value={saEnd} onChange={(e) => setSaEnd(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="LSC Amount (BDT)" type="number" value={saLsc} onChange={(e) => setSaLsc(e.target.value)} />
            <FormInput label="PC Amount (BDT)" type="number" value={saPc} onChange={(e) => setSaPc(e.target.value)} />
            <FormInput label="Charge Allow. (Cap 1500)" type="number" value={saChargeCap} onChange={(e) => setSaChargeCap(e.target.value)} />
          </div>
          <FormInput label="Contribution Bearing Entity" value={saBearer} onChange={(e) => setSaBearer(e.target.value)} />
        </div>
      </ViewModal>

      <LpcCertificateModal lpc={printLpc} open={Boolean(printLpc)} onClose={() => setPrintLpc(null)} />

      {printOrder && (
        <GovRecordViewModal
          open={Boolean(printOrder)}
          onClose={() => setPrintOrder(null)}
          title={`Transfer Order — ${printOrder.memoNo}`}
          formTitle="POSTING / TRANSFER ORDER (বদলি ও পদায়ন আদেশ)"
          refNo={printOrder.memoNo}
          date={printOrder.effectiveDate}
          wingName="Establishment Wing • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Order Details",
              fields: [
                { label: "Officer Name", value: printOrder.employeeName },
                { label: "Employee ID", value: printOrder.employeeCode, mono: true },
                { label: "From Office", value: printOrder.fromOfficeId },
                { label: "To Office & Post", value: `${printOrder.toOfficeId} — ${printOrder.toPostTitle}` },
                { label: "Transfer Type", value: printOrder.transferType },
                { label: "Joining Time", value: `${printOrder.joiningTimeDays} days` },
                { label: "TA/DA Applicable", value: printOrder.taDaApplicable ? "Yes (Public Interest)" : "No (On Request)" },
                { label: "Remarks", value: printOrder.remarks },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
