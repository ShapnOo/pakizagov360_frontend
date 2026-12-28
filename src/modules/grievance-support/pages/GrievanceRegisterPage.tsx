import { useMemo, useState } from "react";
import { Eye, Printer } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { ComplaintProfile360Modal } from "../components/ComplaintProfile360Modal";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import {
  BD_DIVISIONS,
  canRoleViewComplaint,
  getMaskedComplainantExport,
  INTAKE_CHANNEL_LABELS,
  SENSITIVITY_OPTIONS,
} from "../constants/grievanceConstants";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import type { ComplaintRecord } from "../types";

export type RegisterSection = "all" | "active" | "anonymous" | "closed" | "rejected" | "reopened";

const REGISTER_META: Record<RegisterSection, { en: string; bn: string }> = {
  all: { en: "All Complaints", bn: "সকল অভিযোগ" },
  active: { en: "Active / In-Progress", bn: "চলমান অভিযোগ" },
  anonymous: { en: "Anonymous Complaints", bn: "বেনামী অভিযোগ" },
  closed: { en: "Resolved & Closed", bn: "নিষ্পত্তিকৃত ও বন্ধ" },
  rejected: { en: "Rejected / Non-Maintainable", bn: "বাতিল / অগ্রহণযোগ্য" },
  reopened: { en: "Reopened Cases", bn: "পুনঃখোলা অভিযোগ" },
};

export function GrievanceRegisterPage({ section }: { section: RegisterSection }) {
  const db = useGrievanceDb();
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";

  const [division, setDivision] = useState("ALL");
  const [sensitivity, setSensitivity] = useState("ALL");
  const [profileItem, setProfileItem] = useState<ComplaintRecord | null>(null);
  const [printItem, setPrintItem] = useState<ComplaintRecord | null>(null);

  const rows = useMemo(() => {
    return db.complaints.filter((c) => {
      if (!canRoleViewComplaint(c.sensitivity, activeRole)) return false;
      if (section === "active" && ["CLOSED", "REJECTED_NON_MAINTAINABLE", "MERGED_DUPLICATE"].includes(c.status)) return false;
      if (section === "anonymous" && !c.complainant.isAnonymous) return false;
      if (section === "closed" && c.status !== "CLOSED") return false;
      if (section === "rejected" && c.status !== "REJECTED_NON_MAINTAINABLE") return false;
      if (section === "reopened" && c.status !== "REOPENED" && c.reopenedCount === 0) return false;
      if (division !== "ALL" && c.division !== division) return false;
      if (sensitivity !== "ALL" && c.sensitivity !== sensitivity) return false;
      return true;
    });
  }, [db.complaints, section, division, sensitivity]);

  const columns: DataTableColumn<ComplaintRecord>[] = [
    {
      key: "trackingNo",
      label: "Tracking No",
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span>,
    },
    {
      key: "subject",
      label: "Subject & Channel",
      render: (r) => (
        <div className="min-w-[220px]">
          <p className="text-xs font-bold text-foreground line-clamp-1">
            {isBn && r.subjectBn ? r.subjectBn : r.subject}
          </p>
          <p className="text-[10.5px] text-muted-foreground">
            {INTAKE_CHANNEL_LABELS[r.channel]?.en} • {r.division}
          </p>
        </div>
      ),
    },
    {
      key: "complainant",
      label: "Complainant",
      accessor: (r) => getMaskedComplainantExport(r.complainant, activeRole),
      render: (r) => (
        <span className="text-xs font-medium">
          {getMaskedComplainantExport(r.complainant, activeRole)}
        </span>
      ),
    },
    {
      key: "sensitivity",
      label: "Sensitivity",
      render: (r) => <SensitivityBadge level={r.sensitivity} language={language} compact />,
    },
    {
      key: "slaDueDate",
      label: "SLA",
      sortable: true,
      render: (r) => <GrievanceSlaBadge complaint={r} holidays={db.holidays} language={language} />,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <GrievanceStatusBadge status={r.status} language={language} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setProfileItem(r)}
            className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
            title="Open Complaint Profile 360"
          >
            <Eye className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPrintItem(r)}
            className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
            title="Print Official Dossier"
          >
            <Printer className="size-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "অভিযোগ রেজিস্টার" : "Complaint Register" },
          { label: isBn ? REGISTER_META[section].bn : REGISTER_META[section].en },
        ]}
        statPills={[{ label: "Records", value: rows.length, tone: "primary" }]}
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FormSelect
            label="Division"
            value={division}
            onChange={(e) => setDivision(e.target.value || "ALL")}
            options={[{ value: "ALL", label: "All Divisions" }, ...BD_DIVISIONS.map((d) => ({ value: d, label: d }))]}
          />
          <FormSelect
            label="Sensitivity Tier"
            value={sensitivity}
            onChange={(e) => setSensitivity(e.target.value || "ALL")}
            options={[
              { value: "ALL", label: "All Tiers" },
              ...SENSITIVITY_OPTIONS.map((s) => ({ value: s.value, label: s.labelEn })),
            ]}
          />
        </div>

        <DataTable data={rows} columns={columns} exportFilename={`grievance-register-${section}`} />
      </div>

      <ComplaintProfile360Modal
        complaint={profileItem}
        open={Boolean(profileItem)}
        onClose={() => setProfileItem(null)}
      />

      {printItem && (
        <GovRecordViewModal
          open={Boolean(printItem)}
          onClose={() => setPrintItem(null)}
          title={`Official Dossier — ${printItem.trackingNo}`}
          formTitle="COMPLAINT REGISTER EXTRACT (GRS)"
          refNo={printItem.trackingNo}
          date={printItem.submittedAt}
          classification={printItem.sensitivity === "NORMAL" ? "INTERNAL" : "CONFIDENTIAL"}
          sections={[
            {
              title: "Complaint Details",
              fields: [
                { label: "Tracking No", value: printItem.trackingNo, mono: true },
                { label: "Status", value: printItem.status },
                { label: "Subject", value: printItem.subject, fullWidth: true },
                { label: "Description", value: printItem.description, fullWidth: true },
                { label: "Division", value: printItem.division },
                { label: "SLA Due Date", value: printItem.slaDueDate, mono: true },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
