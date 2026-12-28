import { useMemo, useState } from "react";
import { CalendarPlus, Eye, FilePlus2, MapPinPlus, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { ComplaintProfile360Modal } from "../components/ComplaintProfile360Modal";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import {
  addEvidence,
  addHearing,
  addInvestigationReport,
  addSiteVisit,
  updateHearingMinutes,
} from "../services/grievanceService";
import type {
  ComplaintRecord,
  EvidenceItem,
  HearingRecord,
  InvestigationReport,
  SiteVisitRecord,
} from "../types";

export type InvestigationSection = "queue" | "site-visits" | "evidence" | "hearings" | "minutes" | "reports";

const META: Record<InvestigationSection, { en: string; bn: string }> = {
  queue: { en: "Investigation Queue", bn: "তদন্তের তালিকা" },
  "site-visits": { en: "Site Visits & Field Reports (Form #10)", bn: "সরেজমিন পরিদর্শন ও প্রতিবেদন" },
  evidence: { en: "Evidence & Document Vault", bn: "প্রমাণ ও ডকুমেন্ট ভল্ট" },
  hearings: { en: "Hearing Schedule & Calendar (Form #11)", bn: "শুনানির সময়সূচি" },
  minutes: { en: "Hearing Minutes & Attendance", bn: "শুনানির কার্যবিবরণী" },
  reports: { en: "Submitted Investigation Reports", bn: "জমাকৃত তদন্ত প্রতিবেদন" },
};

export function GrievanceInvestigationPage({ section }: { section: InvestigationSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [profileItem, setProfileItem] = useState<ComplaintRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Shared selector
  const [complaintId, setComplaintId] = useState(db.complaints[0]?.id ?? "");

  // Site visit form
  const [visitDate, setVisitDate] = useState("2026-12-30");
  const [location, setLocation] = useState("");
  const [purpose, setPurpose] = useState("");
  const [findings, setFindings] = useState("");

  // Evidence form
  const [fileName, setFileName] = useState("");
  const [docType, setDocType] = useState<EvidenceItem["documentType"]>("EVIDENCE");
  const [evDesc, setEvDesc] = useState("");

  // Hearing form
  const [hearingDate, setHearingDate] = useState("2027-01-05");
  const [hearingTime, setHearingTime] = useState("11:00 AM");
  const [venue, setVenue] = useState("Secretariat Hearing Room 2");
  const [agenda, setAgenda] = useState("");

  // Minutes edit
  const [minuteTarget, setMinuteTarget] = useState<HearingRecord | null>(null);
  const [minutesText, setMinutesText] = useState("");
  const [outcomeText, setOutcomeText] = useState("");

  // Report form
  const [repSummary, setRepSummary] = useState("");
  const [repFacts, setRepFacts] = useState("");
  const [repVerdict, setRepVerdict] = useState<InvestigationReport["allegationSubstantiated"]>("SUBSTANTIATED");

  const queueRows = useMemo(
    () =>
      db.complaints.filter((c) =>
        ["ASSIGNED", "INVESTIGATING", "HEARING_SCHEDULED", "REOPENED"].includes(c.status),
      ),
    [db.complaints],
  );

  const selectedComplaint = db.complaints.find((c) => c.id === complaintId);

  const handleSaveSiteVisit = async () => {
    if (!selectedComplaint || !location.trim()) {
      toast.error("Location is required.");
      return;
    }
    const ok = await confirm({ title: "Save site visit record?", confirmLabel: "Yes, Save" });
    if (!ok) return;
    addSiteVisit({
      complaintId: selectedComplaint.id,
      trackingNo: selectedComplaint.trackingNo,
      visitDate,
      location,
      officerId: "off-inv-01",
      officerName: "Md. Rafiqul Islam",
      purpose: purpose || "Field verification",
      findings: findings || "Scheduled for inspection.",
      recommendation: "Follow-up report upon completion.",
      photosAttached: 0,
      status: findings ? "COMPLETED" : "SCHEDULED",
    });
    toast.success("Site visit logged.");
    setModalOpen(false);
    setLocation("");
    setPurpose("");
    setFindings("");
  };

  const handleSaveEvidence = async () => {
    if (!selectedComplaint || !fileName.trim()) {
      toast.error("File name is required.");
      return;
    }
    const ok = await confirm({ title: `Upload "${fileName}" to case vault?`, confirmLabel: "Yes, Upload" });
    if (!ok) return;
    addEvidence({
      complaintId: selectedComplaint.id,
      fileName,
      fileType: "PDF",
      fileSizeLabel: "320 KB",
      documentType: docType,
      description: evDesc || "Uploaded to vault",
      uploadedBy: "Tahmid Afsar Shapno",
      uploadedByRole: "SUPER_ADMIN",
      isConfidential: docType === "INTERNAL_NOTE_SHEET",
      disclosableInRti: docType !== "INTERNAL_NOTE_SHEET",
    });
    toast.success(
      docType === "INTERNAL_NOTE_SHEET"
        ? "Uploaded as INTERNAL_NOTE_SHEET (auto-blocked from RTI disclosure)."
        : "Evidence uploaded to vault.",
    );
    setModalOpen(false);
    setFileName("");
    setEvDesc("");
  };

  const handleSaveHearing = async () => {
    if (!selectedComplaint || !agenda.trim()) {
      toast.error("Agenda is required.");
      return;
    }
    const ok = await confirm({ title: `Schedule hearing for ${selectedComplaint.trackingNo}?`, confirmLabel: "Yes, Schedule" });
    if (!ok) return;
    addHearing({
      complaintId: selectedComplaint.id,
      trackingNo: selectedComplaint.trackingNo,
      hearingDate,
      hearingTime,
      venue,
      mode: "HYBRID",
      presidingOfficerId: "off-gro-01",
      presidingOfficerName: "Farhana Rahman",
      attendees: ["Farhana Rahman", selectedComplaint.complainant.fullName ?? "Complainant"],
      agenda,
      status: "SCHEDULED",
    });
    toast.success("Hearing scheduled.");
    setModalOpen(false);
    setAgenda("");
  };

  const handleSaveReport = async () => {
    if (!selectedComplaint || !repSummary.trim()) {
      toast.error("Report summary is required.");
      return;
    }
    const ok = await confirm({ title: `Submit investigation report for ${selectedComplaint.trackingNo}?`, confirmLabel: "Yes, Submit Report" });
    if (!ok) return;
    addInvestigationReport({
      complaintId: selectedComplaint.id,
      trackingNo: selectedComplaint.trackingNo,
      investigatorId: "off-inv-01",
      investigatorName: "Md. Rafiqul Islam",
      summary: repSummary,
      factsFound: repFacts || repSummary,
      allegationSubstantiated: repVerdict,
      recommendedAction: "Proceed to GRO resolution draft.",
      remedySuggested: repVerdict === "SUBSTANTIATED" || repVerdict === "PARTIALLY_SUBSTANTIATED",
      status: "SUBMITTED",
    });
    toast.success("Investigation report submitted.");
    setModalOpen(false);
    setRepSummary("");
    setRepFacts("");
  };

  const queueCols: DataTableColumn<ComplaintRecord>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span> },
    { key: "subject", label: "Subject", render: (r) => <span className="text-xs font-bold">{r.subject}</span> },
    { key: "sensitivity", label: "Sensitivity", render: (r) => <SensitivityBadge level={r.sensitivity} language={language} compact /> },
    { key: "slaDueDate", label: "SLA", render: (r) => <GrievanceSlaBadge complaint={r} holidays={db.holidays} language={language} /> },
    { key: "status", label: "Status", render: (r) => <GrievanceStatusBadge status={r.status} language={language} /> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <button type="button" onClick={() => setProfileItem(r)} className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 cursor-pointer">
          <Eye className="size-3.5" />
        </button>
      ),
    },
  ];

  const visitCols: DataTableColumn<SiteVisitRecord>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackingNo}</span> },
    { key: "visitDate", label: "Visit Date", render: (r) => <span className="font-mono text-xs">{r.visitDate}</span> },
    { key: "location", label: "Location & Purpose", render: (r) => <div><p className="text-xs font-bold">{r.location}</p><p className="text-[10.5px] text-muted-foreground">{r.purpose}</p></div> },
    { key: "officerName", label: "Officer", render: (r) => <span className="text-xs">{r.officerName}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{r.status}</span> },
  ];

  const evidenceCols: DataTableColumn<EvidenceItem>[] = [
    { key: "fileName", label: "Document", render: (r) => <div><p className="text-xs font-bold">{r.fileName}</p><p className="text-[10.5px] text-muted-foreground">{r.description}</p></div> },
    { key: "documentType", label: "Type", render: (r) => <span className="font-mono text-[10.5px] font-bold">{r.documentType}</span> },
    { key: "disclosableInRti", label: "RTI Eligibility", render: (r) => <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.disclosableInRti ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{r.disclosableInRti ? "Disclosable" : "Sec 2 Excluded"}</span> },
    { key: "uploadedBy", label: "Uploaded By", render: (r) => <span className="text-xs">{r.uploadedBy}</span> },
  ];

  const hearingCols: DataTableColumn<HearingRecord>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackingNo}</span> },
    { key: "hearingDate", label: "Date & Time", render: (r) => <span className="font-mono text-xs">{r.hearingDate} • {r.hearingTime}</span> },
    { key: "venue", label: "Venue / Agenda", render: (r) => <div><p className="text-xs font-bold">{r.venue}</p><p className="text-[10.5px] text-muted-foreground">{r.minutesSummary ?? r.agenda}</p></div> },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            setMinuteTarget(r);
            setMinutesText(r.minutesSummary ?? "");
            setOutcomeText(r.outcome ?? "");
          }}
          className="h-7 rounded-lg bg-blue-50 px-2 text-[10.5px] font-bold text-blue-700 cursor-pointer"
        >
          Minutes
        </button>
      ),
    },
  ];

  const reportCols: DataTableColumn<InvestigationReport>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackingNo}</span> },
    { key: "summary", label: "Summary", render: (r) => <div><p className="text-xs font-bold">{r.summary}</p><p className="text-[10.5px] text-muted-foreground">{r.factsFound}</p></div> },
    { key: "allegationSubstantiated", label: "Verdict", render: (r) => <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.allegationSubstantiated}</span> },
    { key: "investigatorName", label: "Investigator", render: (r) => <span className="text-xs">{r.investigatorName}</span> },
  ];

  const actionConfig =
    section === "site-visits"
      ? { label: "Log Site Visit", icon: MapPinPlus, onClick: () => setModalOpen(true) }
      : section === "evidence"
        ? { label: "Upload Evidence", icon: FilePlus2, onClick: () => setModalOpen(true) }
        : section === "hearings"
          ? { label: "Schedule Hearing", icon: CalendarPlus, onClick: () => setModalOpen(true) }
          : section === "reports"
            ? { label: "Submit Report", icon: ScrollText, onClick: () => setModalOpen(true) }
            : undefined;

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "তদন্ত ও শুনানি" : "Investigation & Hearing" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={actionConfig}
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "queue" && <DataTable data={queueRows} columns={queueCols} exportFilename="inv-queue" />}
        {section === "site-visits" && <DataTable data={db.siteVisits} columns={visitCols} exportFilename="site-visits" />}
        {section === "evidence" && <DataTable data={db.evidence} columns={evidenceCols} exportFilename="evidence-vault" />}
        {(section === "hearings" || section === "minutes") && <DataTable data={db.hearings} columns={hearingCols} exportFilename="hearings" />}
        {section === "reports" && <DataTable data={db.investigationReports} columns={reportCols} exportFilename="inv-reports" />}
      </div>

      {/* Create Modal */}
      <ViewModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={actionConfig?.label ?? "Add Record"}
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={
                section === "site-visits"
                  ? handleSaveSiteVisit
                  : section === "evidence"
                    ? handleSaveEvidence
                    : section === "hearings"
                      ? handleSaveHearing
                      : handleSaveReport
              }
              className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer"
            >
              Save
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect
            label="Complaint"
            value={complaintId}
            onChange={(e) => setComplaintId(e.target.value)}
            options={db.complaints.map((c) => ({ value: c.id, label: `${c.trackingNo} — ${c.subject}` }))}
          />
          {section === "site-visits" && (
            <>
              <FormInput label="Visit Date" type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} />
              <FormInput label="Location *" value={location} onChange={(e) => setLocation(e.target.value)} />
              <FormInput label="Purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
              <FormTextarea label="Findings" value={findings} onChange={(e) => setFindings(e.target.value)} rows={2} />
            </>
          )}
          {section === "evidence" && (
            <>
              <FormInput label="File Name *" value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="e.g. Memo_Scan.pdf" />
              <FormSelect
                label="Document Type"
                value={docType}
                onChange={(e) => setDocType(e.target.value as EvidenceItem["documentType"])}
                options={[
                  { value: "EVIDENCE", label: "Evidence (Disclosable)" },
                  { value: "INTERNAL_NOTE_SHEET", label: "INTERNAL NOTE-SHEET (RTI Sec 2 Excluded)" },
                  { value: "HEARING_RECORD", label: "Hearing Record" },
                  { value: "REMEDY_PROOF", label: "Remedy Proof" },
                  { value: "OFFICIAL_LETTER", label: "Official Letter" },
                ]}
              />
              <FormTextarea label="Description" value={evDesc} onChange={(e) => setEvDesc(e.target.value)} rows={2} />
            </>
          )}
          {section === "hearings" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <FormInput label="Date" type="date" value={hearingDate} onChange={(e) => setHearingDate(e.target.value)} />
                <FormInput label="Time" value={hearingTime} onChange={(e) => setHearingTime(e.target.value)} />
              </div>
              <FormInput label="Venue" value={venue} onChange={(e) => setVenue(e.target.value)} />
              <FormTextarea label="Agenda *" value={agenda} onChange={(e) => setAgenda(e.target.value)} rows={2} />
            </>
          )}
          {section === "reports" && (
            <>
              <FormSelect
                label="Allegation Finding"
                value={repVerdict}
                onChange={(e) => setRepVerdict(e.target.value as InvestigationReport["allegationSubstantiated"])}
                options={[
                  { value: "SUBSTANTIATED", label: "Substantiated" },
                  { value: "PARTIALLY_SUBSTANTIATED", label: "Partially Substantiated" },
                  { value: "UNSUBSTANTIATED", label: "Unsubstantiated" },
                  { value: "INCONCLUSIVE", label: "Inconclusive" },
                ]}
              />
              <FormTextarea label="Summary *" value={repSummary} onChange={(e) => setRepSummary(e.target.value)} rows={2} />
              <FormTextarea label="Facts Found" value={repFacts} onChange={(e) => setRepFacts(e.target.value)} rows={2} />
            </>
          )}
        </div>
      </ViewModal>

      {/* Minutes Modal */}
      {minuteTarget && (
        <ViewModal
          open={Boolean(minuteTarget)}
          onOpenChange={(o) => !o && setMinuteTarget(null)}
          title={`Record Minutes — ${minuteTarget.trackingNo}`}
          size="md"
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" onClick={() => setMinuteTarget(null)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({ title: `Save hearing minutes for ${minuteTarget.trackingNo}?`, confirmLabel: "Yes, Save Minutes" });
                  if (!ok) return;
                  updateHearingMinutes(minuteTarget.id, minutesText, outcomeText, "HELD");
                  toast.success("Hearing minutes saved.");
                  setMinuteTarget(null);
                }}
                className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer"
              >
                Save Minutes
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <FormTextarea label="Minutes Summary" value={minutesText} onChange={(e) => setMinutesText(e.target.value)} rows={3} />
            <FormInput label="Outcome / Next Direction" value={outcomeText} onChange={(e) => setOutcomeText(e.target.value)} />
          </div>
        </ViewModal>
      )}

      <ComplaintProfile360Modal
        complaint={profileItem}
        open={Boolean(profileItem)}
        onClose={() => setProfileItem(null)}
      />
    </div>
  );
}
