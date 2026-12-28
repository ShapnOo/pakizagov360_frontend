import { useMemo, useState } from "react";
import { Eye, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { EmployeeProfile360Modal } from "../components/EmployeeProfile360Modal";
import { EmployeeStatusBadge, LpcLockBadge } from "../components/EmployeeStatusBadge";
import { NPS_2015_BASE_PAY } from "../constants/hrmisConstants";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { saveEmployeePds } from "../services/hrmisService";
import type { EmployeeRecord, ServiceBookEntry } from "../types";

export type EmployeeRegisterSection = "directory" | "service-book" | "separated";

const META: Record<EmployeeRegisterSection, { en: string; bn: string }> = {
  directory: { en: "Employee Directory (PDS)", bn: "কর্মকর্তা-কর্মচারী তালিকা" },
  "service-book": { en: "Digital Service Book", bn: "ডিজিটাল সার্ভিস বুক" },
  separated: { en: "Retired & Separated", bn: "অবসরপ্রাপ্ত ও বিচ্ছিন্ন" },
};

export function HrmisEmployeeRegisterPage({ section }: { section: EmployeeRegisterSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [officeFilter, setOfficeFilter] = useState("ALL");
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [profileItem, setProfileItem] = useState<EmployeeRecord | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // New Employee Form (#2)
  const [nameEn, setNameEn] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [nid, setNid] = useState("");
  const [mobile, setMobile] = useState("");
  const [dob, setDob] = useState("1990-01-15");
  const [grade, setGrade] = useState("9");
  const [officeId, setOfficeId] = useState("OFF-HQ-01");
  const [isFF, setIsFF] = useState(false);

  const rows = useMemo(() => {
    return db.employees.filter((e) => {
      if (section === "separated" && !["RETIRED", "SEPARATED", "PRL"].includes(e.status)) return false;
      if (officeFilter !== "ALL" && e.currentOfficeId !== officeFilter) return false;
      if (gradeFilter !== "ALL" && String(e.grade) !== gradeFilter) return false;
      return true;
    });
  }, [db.employees, section, officeFilter, gradeFilter]);

  const handleSaveNewEmployee = async () => {
    if (!nameEn.trim() || !nid.trim() || !mobile.trim()) {
      toast.error("Name, NID, and Mobile are required.");
      return;
    }
    const ok = await confirm({ title: `Register new employee "${nameEn}"?`, confirmLabel: "Yes, Save Employee" });
    if (!ok) return;
    const g = Number(grade) || 9;
    const emp: EmployeeRecord = {
      id: `emp-${Date.now().toString(36)}`,
      employeeCode: `GOV-2026-${String(db.employees.length + 1).padStart(4, "0")}`,
      gemsId: `GEMS-${10000 + db.employees.length + 1}`,
      fullNameEn: nameEn.trim(),
      fullNameBn: nameBn.trim() || nameEn.trim(),
      gender: "MALE",
      religion: "ISLAM",
      dob,
      isFreedomFighter: isFF,
      retirementDate: "",
      nid: nid.trim(),
      mobile: mobile.trim(),
      presentAddress: "Dhaka",
      permanentAddress: "Dhaka",
      currentOfficeId: officeId,
      currentPostId: "pst-06",
      designationEn: g <= 9 ? "Assistant Secretary" : "Administrative Officer",
      designationBn: g <= 9 ? "সহকারী সচিব" : "প্রশাসনিক কর্মকর্তা",
      grade: g,
      step: 1,
      basicPay: NPS_2015_BASE_PAY[g]?.min ?? 22000,
      cadreType: g <= 9 ? "CADRE" : "NON_CADRE",
      budgetType: "REVENUE",
      houseRentTier: "DHAKA_METRO",
      status: "ACTIVE",
      joiningDate: new Date().toISOString().slice(0, 10),
      confirmed: false,
      ftcCompleted: false,
      deptExamPassed: false,
      lpcStatus: "CLEAR",
      gpfAccountNo: `GPF-DHK-${40000 + db.employees.length + 1}`,
      gpfSubscriptionPct: 10,
      gpfBalance: 0,
      earnedLeaveFullDays: 0,
      earnedLeaveHalfDays: 0,
      casualLeaveUsedThisYear: 0,
      childrenCount: 0,
      psrSubmitted: false,
      nominees: [{ id: `nom-${Date.now()}`, name: "Primary Nominee", relation: "Spouse", sharePct: 100 }],
      education: [],
      bankAccount: { bankName: "Sonali Bank PLC", branchName: "Secretariat Branch", accountNo: "000263499999", routingNo: "200271934" },
      updatedAt: new Date().toISOString(),
    };
    const res = saveEmployeePds(emp, true);
    if (res.ok) {
      toast.success(`Registered ${emp.employeeCode}`);
      setAddOpen(false);
      setNameEn(""); setNameBn(""); setNid(""); setMobile("");
    } else toast.error(res.error ?? "Failed");
  };

  const empCols: DataTableColumn<EmployeeRecord>[] = [
    {
      key: "fullNameEn",
      label: "Officer / Staff",
      render: (r) => (
        <div className="flex items-center gap-2.5 min-w-[210px]">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-extrabold text-primary">
            {r.fullNameEn.split(" ").map((w) => w[0]).slice(0, 2).join("")}
          </div>
          <div>
            <p className="text-xs font-extrabold text-foreground">{isBn ? r.fullNameBn : r.fullNameEn}</p>
            <p className="font-mono text-[10px] text-primary">{r.employeeCode} • {r.designationEn}</p>
          </div>
        </div>
      ),
    },
    { key: "grade", label: "Grade & Cadre", render: (r) => <GradeBadge grade={r.grade} cadreType={r.cadreType} compact /> },
    { key: "currentOfficeId", label: "Office", render: (r) => <span className="text-xs font-medium">{r.currentOfficeId}</span> },
    { key: "lpcStatus", label: "LPC", render: (r) => <LpcLockBadge status={r.lpcStatus} /> },
    { key: "status", label: "Status", render: (r) => <EmployeeStatusBadge status={r.status} /> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setProfileItem(r)} className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer" title="Open Employee Profile 360">
            <Eye className="size-3.5" />
          </button>
          <button type="button" onClick={() => setProfileItem(r)} className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer" title="Service Book">
            <Printer className="size-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const sbCols: DataTableColumn<ServiceBookEntry>[] = [
    { key: "entryDate", label: "Date", render: (r) => <span className="font-mono text-xs">{r.entryDate}</span> },
    { key: "memoNo", label: "Memo No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.memoNo}</span> },
    { key: "entryType", label: "Event", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.entryType}</span> },
    { key: "descriptionEn", label: "Description", render: (r) => <span className="text-xs">{r.descriptionEn}</span> },
    { key: "verifiedBy", label: "Verified By", render: (r) => <span className="text-xs text-muted-foreground">{r.verifiedBy}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "কর্মকর্তা-কর্মচারী রেজিস্টার" : "Employee Register" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[{ label: "Records", value: section === "service-book" ? db.serviceBook.length : rows.length, tone: "primary" }]}
        primaryAction={
          section === "directory"
            ? { label: "Add Employee (Form #2)", icon: Plus, onClick: () => setAddOpen(true) }
            : undefined
        }
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3">
        {section !== "service-book" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormSelect label="Office" value={officeFilter} onChange={(e) => setOfficeFilter(e.target.value || "ALL")} options={[{ value: "ALL", label: "All Offices" }, ...db.offices.map((o) => ({ value: o.id, label: o.nameEn }))]} />
            <FormSelect label="Grade" value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value || "ALL")} options={[{ value: "ALL", label: "All Grades (1–20)" }, ...Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1}` }))]} />
          </div>
        )}
        {section === "service-book" ? (
          <DataTable data={db.serviceBook} columns={sbCols} exportFilename="hrmis-service-book" />
        ) : (
          <DataTable data={rows} columns={empCols} exportFilename={`hrmis-${section}`} />
        )}
      </div>

      <EmployeeProfile360Modal employee={profileItem} open={Boolean(profileItem)} onClose={() => setProfileItem(null)} />

      <ViewModal
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Register New Employee — PDS (Form #2)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveNewEmployee} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Employee</button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Full Name (EN) *" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            <FormInput label="Full Name (BN)" value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="NID (10/13/17 digits) *" value={nid} onChange={(e) => setNid(e.target.value)} />
            <FormInput label="Mobile (01XXXXXXXXX) *" value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="Date of Birth" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
            <FormSelect label="Grade" value={grade} onChange={(e) => setGrade(e.target.value)} options={Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1}` }))} />
            <FormSelect label="Office" value={officeId} onChange={(e) => setOfficeId(e.target.value)} options={db.offices.map((o) => ({ value: o.id, label: o.code }))} />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={isFF} onChange={(e) => setIsFF(e.target.checked)} className="size-4 accent-primary" />
            Freedom Fighter (Retirement Age 60 instead of 59)
          </label>
        </div>
      </ViewModal>
    </div>
  );
}
