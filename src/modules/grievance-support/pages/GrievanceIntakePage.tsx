import { useMemo, useState } from "react";
import { Eye, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { SensitivityBadge, type SensitivityLevel } from "@/components/shared/feedback/SensitivityBadge";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { AnonymousReceiptCard } from "../components/AnonymousReceiptCard";
import { ComplaintProfile360Modal } from "../components/ComplaintProfile360Modal";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import {
  BD_DIVISIONS,
  DEFAULT_GRIEVANCE_CATEGORIES,
  GRIEVANCE_OFFICES,
  GRIEVANCE_OFFICERS,
  INTAKE_CHANNEL_LABELS,
  RELATED_MODULE_LABELS,
  SENSITIVITY_OPTIONS,
  type ComplaintPriority,
  type IntakeChannel,
  type RelatedModuleCode,
} from "../constants/grievanceConstants";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import { createComplaint, updateComplaintStatus } from "../services/grievanceService";
import type { ComplaintRecord } from "../types";

export type IntakeSection = "new" | "portal-queue" | "helpline-333" | "dak-intake" | "drafts";

const META: Record<IntakeSection, { en: string; bn: string }> = {
  new: { en: "New Complaint Entry (Form #5)", bn: "নতুন অভিযোগ এন্ট্রি" },
  "portal-queue": { en: "Portal Submissions Queue", bn: "পোর্টাল থেকে প্রাপ্ত" },
  "helpline-333": { en: "Helpline 333 / Call Centre Log (Form #6)", bn: "হেল্পলাইন ৩৩৩ লগ" },
  "dak-intake": { en: "Dak / Letter & e-Office Intake", bn: "ডাক ও ই-অফিস গ্রহণ" },
  drafts: { en: "Draft / Incomplete Entries", bn: "খসড়া ও অসম্পূর্ণ এন্ট্রি" },
};

export function GrievanceIntakePage({ section }: { section: IntakeSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [categoryCode, setCategoryCode] = useState("SERVICE_DELAY");
  const [priority, setPriority] = useState<ComplaintPriority>("NORMAL");
  const [sensitivity, setSensitivity] = useState<SensitivityLevel>("NORMAL");
  const [channel, setChannel] = useState<IntakeChannel>(
    section === "helpline-333" ? "HELPLINE_333" : section === "dak-intake" ? "DAK_LETTER" : "COUNTER_WALKIN",
  );
  const [officeId, setOfficeId] = useState("OFF-HQ-01");
  const [division, setDivision] = useState("Dhaka");
  const [relatedModule, setRelatedModule] = useState<RelatedModuleCode>("NONE");
  const [relatedRefNo, setRelatedRefNo] = useState("");
  const [helpline333TicketNo, setHelpline333TicketNo] = useState("");
  const [eOfficeRefNo, setEOfficeRefNo] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [complainantName, setComplainantName] = useState("");
  const [complainantMobile, setComplainantMobile] = useState("");
  const [accusedOfficerId, setAccusedOfficerId] = useState("");

  const [receipt, setReceipt] = useState<{ trackingNo: string; pin?: string; submittedAt: string; subject: string } | null>(null);
  const [profileItem, setProfileItem] = useState<ComplaintRecord | null>(null);

  const queueRows = useMemo(() => {
    if (section === "portal-queue") {
      return db.complaints.filter((c) => c.channel === "CITIZEN_PORTAL" || c.channel === "ANONYMOUS_PORTAL");
    }
    if (section === "helpline-333") {
      return db.complaints.filter((c) => c.channel === "HELPLINE_333");
    }
    if (section === "dak-intake") {
      return db.complaints.filter((c) => c.channel === "DAK_LETTER" || c.channel === "EOFFICE_REFERRAL");
    }
    if (section === "drafts") {
      return db.complaints.filter((c) => c.status === "DRAFT");
    }
    return [];
  }, [db.complaints, section]);

  const handleSubmit = async (saveAsDraft = false) => {
    if (!subject.trim() || !description.trim()) {
      toast.error("Subject and description are required.");
      return;
    }
    const ok = await confirm({
      title: saveAsDraft ? "Save this complaint as draft?" : "Submit this complaint officially?",
      description: saveAsDraft
        ? "You can review and submit it later from Draft Entries."
        : "A tracking number (and 6-digit PIN if anonymous) will be generated and SLA clock started.",
      confirmLabel: saveAsDraft ? "Yes, Save Draft" : "Yes, Submit",
    });
    if (!ok) return;
    const accused = GRIEVANCE_OFFICERS.find((o) => o.id === accusedOfficerId);
    const res = createComplaint({
      subject,
      description,
      categoryCode,
      priority,
      sensitivity,
      channel: section === "helpline-333" ? "HELPLINE_333" : channel,
      officeId,
      division,
      relatedModule,
      relatedRefNo,
      helpline333TicketNo,
      eOfficeRefNo,
      isAnonymous,
      isWhistleblowerProtected: sensitivity === "WHISTLEBLOWER_2011",
      complainantName,
      complainantMobile,
      accusedOfficerId: accused?.id,
      accusedOfficerName: accused?.name,
      accusedUnitId: accused?.unitId,
      saveAsDraft,
    });
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Failed to save complaint.");
      return;
    }
    const { complaint, pin } = res.data;
    toast.success(saveAsDraft ? `Draft saved: ${complaint.trackingNo}` : `Logged: ${complaint.trackingNo}`);
    if (!saveAsDraft) {
      setReceipt({
        trackingNo: complaint.trackingNo,
        pin,
        submittedAt: complaint.submittedAt,
        subject: complaint.subject,
      });
    }
    setSubject("");
    setDescription("");
    setRelatedRefNo("");
    setHelpline333TicketNo("");
    setEOfficeRefNo("");
    setComplainantName("");
    setComplainantMobile("");
    setAccusedOfficerId("");
  };

  const columns: DataTableColumn<ComplaintRecord>[] = [
    {
      key: "trackingNo",
      label: "Tracking No",
      sortable: true,
      render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span>,
    },
    {
      key: "subject",
      label: "Subject",
      render: (r) => (
        <div className="min-w-[200px]">
          <p className="text-xs font-bold line-clamp-1">{r.subject}</p>
          <p className="text-[10.5px] text-muted-foreground">
            {INTAKE_CHANNEL_LABELS[r.channel]?.en}
            {r.helpline333TicketNo ? ` • ${r.helpline333TicketNo}` : ""}
            {r.eOfficeRefNo ? ` • ${r.eOfficeRefNo}` : ""}
          </p>
        </div>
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
            title="View Profile 360"
          >
            <Eye className="size-3.5" />
          </button>
          {section === "drafts" && (
            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({
                  title: `Submit draft ${r.trackingNo}?`,
                  description: "This moves the complaint into the active intake queue.",
                  confirmLabel: "Yes, Submit",
                });
                if (!ok) return;
                updateComplaintStatus(r.id, "SUBMITTED", "Submitted from draft queue.");
                toast.success(`${r.trackingNo} submitted.`);
              }}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2 text-[10.5px] font-bold text-white cursor-pointer"
            >
              <Send className="size-3" /> Submit
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "অভিযোগ গ্রহণ ও মাধ্যম" : "Intake & Channels" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={
          section === "new"
            ? undefined
            : [{ label: "Entries", value: queueRows.length, tone: "primary" }]
        }
      />

      {receipt && (
        <AnonymousReceiptCard
          trackingNo={receipt.trackingNo}
          pin={receipt.pin}
          submittedAt={receipt.submittedAt}
          subject={receipt.subject}
          language={language}
        />
      )}

      {(section === "new" || section === "helpline-333") && (
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-foreground">
                {section === "helpline-333"
                  ? "Log Helpline 333 Call-Centre Complaint (Form #6)"
                  : "Log New Complaint (Form #5)"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Auto-computes SLA working days, routes SEA/SH directly to focal point, and issues a 6-digit PIN if anonymous.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="size-4 accent-primary"
              />
              Anonymous Submission
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <FormSelect
              label="Intake Channel"
              value={section === "helpline-333" ? "HELPLINE_333" : channel}
              onChange={(e) => setChannel(e.target.value as IntakeChannel)}
              options={Object.entries(INTAKE_CHANNEL_LABELS).map(([v, l]) => ({ value: v, label: l.en }))}
            />
            <FormSelect
              label="Category"
              value={categoryCode}
              onChange={(e) => setCategoryCode(e.target.value)}
              options={DEFAULT_GRIEVANCE_CATEGORIES.map((c) => ({ value: c.code, label: c.en }))}
            />
            <FormSelect
              label="Sensitivity Tier"
              value={sensitivity}
              onChange={(e) => setSensitivity(e.target.value as SensitivityLevel)}
              options={SENSITIVITY_OPTIONS.map((s) => ({ value: s.value, label: s.labelEn }))}
            />
            <FormSelect
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
              options={[
                { value: "LOW", label: "Low" },
                { value: "NORMAL", label: "Normal" },
                { value: "HIGH", label: "High" },
                { value: "URGENT", label: "Urgent" },
                { value: "LIFE_LIBERTY_24H", label: "24h Life / Liberty (RTI)" },
              ]}
            />
            <FormSelect
              label="Division"
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              options={BD_DIVISIONS.map((d) => ({ value: d, label: d }))}
            />
            <FormSelect
              label="Receiving Office"
              value={officeId}
              onChange={(e) => setOfficeId(e.target.value)}
              options={GRIEVANCE_OFFICES.map((o) => ({ value: o.id, label: o.name }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FormInput
              label="Subject *"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Concise summary of the grievance"
            />
            <FormSelect
              label="Related ERP Module"
              value={relatedModule}
              onChange={(e) => setRelatedModule(e.target.value as RelatedModuleCode)}
              options={Object.entries(RELATED_MODULE_LABELS).map(([v, l]) => ({ value: v, label: l.en }))}
            />
            <FormInput
              label="Module / Case Ref No"
              value={relatedRefNo}
              onChange={(e) => setRelatedRefNo(e.target.value)}
              placeholder="e.g. LP-2026-0002 / LIC-CTG-712"
            />
            <FormInput
              label={section === "helpline-333" ? "Helpline 333 Ticket No" : "e-Office Dak / Nothi Ref"}
              value={section === "helpline-333" ? helpline333TicketNo : eOfficeRefNo}
              onChange={(e) =>
                section === "helpline-333"
                  ? setHelpline333TicketNo(e.target.value)
                  : setEOfficeRefNo(e.target.value)
              }
              placeholder={section === "helpline-333" ? "e.g. 333-2026-90455" : "e.g. NOTHI-LR-2026-091"}
            />
          </div>

          <FormTextarea
            label="Detailed Complaint Description *"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Describe facts, dates, service reference, and requested remedy..."
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {!isAnonymous && (
              <>
                <FormInput
                  label="Complainant Name"
                  value={complainantName}
                  onChange={(e) => setComplainantName(e.target.value)}
                  placeholder="Full name"
                />
                <FormInput
                  label="Mobile Number"
                  value={complainantMobile}
                  onChange={(e) => setComplainantMobile(e.target.value)}
                  placeholder="017XX-XXXXXX"
                />
              </>
            )}
            <FormSelect
              label="Accused Officer (COI Guard)"
              value={accusedOfficerId}
              onChange={(e) => setAccusedOfficerId(e.target.value)}
              options={[
                { value: "", label: "None / Not Specified" },
                ...GRIEVANCE_OFFICERS.map((o) => ({ value: o.id, label: `${o.name} (${o.unitId})` })),
              ]}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="h-9 rounded-lg border border-border bg-card px-4 text-xs font-bold cursor-pointer"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              <Plus className="size-3.5" /> Submit Complaint
            </button>
          </div>
        </div>
      )}

      {section !== "new" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable data={queueRows} columns={columns} exportFilename={`grievance-intake-${section}`} />
        </div>
      )}

      <ComplaintProfile360Modal
        complaint={profileItem}
        open={Boolean(profileItem)}
        onClose={() => setProfileItem(null)}
      />
    </div>
  );
}
