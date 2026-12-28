import { useMemo, useState } from "react";
import { Paperclip, Plus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { MaskedPiiField } from "@/components/shared/forms/MaskedPiiField";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { RtiClockBanner } from "../components/RtiClockBanner";
import { GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import { GRIEVANCE_OFFICES } from "../constants/grievanceConstants";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import {
  addAccReferral,
  attachDocToRti,
  createRtiRequest,
  logPiiReveal,
  updateSeaShCase,
} from "../services/grievanceService";
import type {
  AccReferral,
  ComplaintRecord,
  LegalLinkedCase,
  RtiClockType,
  RtiRequest,
  SeaShCase,
} from "../types";

export type SensitiveSection = "whistleblower" | "sea-sh" | "rti" | "referrals" | "legal-cases";

const META: Record<SensitiveSection, { en: string; bn: string }> = {
  whistleblower: { en: "Whistleblower Vault (Act 2011)", bn: "তথ্যপ্রকাশকারী সুরক্ষা ভল্ট" },
  "sea-sh": { en: "SEA/SH Confidential Track", bn: "গোপনীয় SEA/SH ট্র্যাক" },
  rti: { en: "RTI Act 2009 Requests (Form #16)", bn: "তথ্য অধিকার (RTI) আবেদন" },
  referrals: { en: "ACC (106) & Disciplinary Referrals", bn: "দুদক (১০৬) ও বিভাগীয় রেফারেল" },
  "legal-cases": { en: "Legal & Court-Linked Cases", bn: "আইন ও আদালত-সংশ্লিষ্ট মামলা" },
};

export function GrievanceSensitivePage({ section }: { section: SensitiveSection }) {
  const db = useGrievanceDb();
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const canRevealPii = activeRole === "SUPER_ADMIN" || activeRole === "GRO" || activeRole === "LEGAL";

  const [rtiModalOpen, setRtiModalOpen] = useState(false);
  const [attachTarget, setAttachTarget] = useState<RtiRequest | null>(null);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState(db.evidence[0]?.id ?? "");
  const [refModalOpen, setRefModalOpen] = useState(false);

  // RTI form
  const [rtiName, setRtiName] = useState("");
  const [rtiMobile, setRtiMobile] = useState("");
  const [rtiOffice, setRtiOffice] = useState("OFF-HQ-01");
  const [rtiClock, setRtiClock] = useState<RtiClockType>("STANDARD_20D");
  const [rtiInfo, setRtiInfo] = useState("");

  // Referral form
  const [refComplaintId, setRefComplaintId] = useState(db.complaints[0]?.id ?? "");
  const [refType, setRefType] = useState<AccReferral["referralType"]>("ACC_106");
  const [refTo, setRefTo] = useState("Anti-Corruption Commission (Segunbagicha HQ)");
  const [refSummary, setRefSummary] = useState("");

  const whistleRows = useMemo(
    () => db.complaints.filter((c) => c.sensitivity === "WHISTLEBLOWER_2011" || c.complainant.isWhistleblowerProtected),
    [db.complaints],
  );

  const handleCreateRti = async () => {
    if (!rtiName.trim() || !rtiInfo.trim()) {
      toast.error("Applicant name and requested information are required.");
      return;
    }
    const ok = await confirm({ title: "Register this RTI Act 2009 request?", description: "Statutory clock starts immediately.", confirmLabel: "Yes, Register" });
    if (!ok) return;
    createRtiRequest({
      applicantName: rtiName,
      mobile: rtiMobile || "017XX-XXXXXX",
      officeId: rtiOffice,
      informationRequested: rtiInfo,
      clockType: rtiClock,
      feePaidBdt: rtiClock === "LIFE_LIBERTY_24H" ? 0 : 20,
    });
    toast.success("RTI Act 2009 request registered with statutory clock.");
    setRtiModalOpen(false);
    setRtiName("");
    setRtiMobile("");
    setRtiInfo("");
  };

  const handleAttachDoc = async () => {
    if (!attachTarget || !selectedEvidenceId) return;
    const ok = await confirm({ title: `Attach document to RTI reply ${attachTarget.rtiNo}?`, description: "RTI Sec 2 Note-Sheet Exclusion guard will validate eligibility.", confirmLabel: "Yes, Attach" });
    if (!ok) return;
    const res = attachDocToRti(attachTarget.id, selectedEvidenceId);
    if (res.ok) {
      toast.success("Document attached to RTI reply.");
      setAttachTarget(null);
    } else {
      toast.error(res.error ?? "Blocked by RTI Sec 2 Note-Sheet Exclusion.");
    }
  };

  const handleCreateReferral = async () => {
    const c = db.complaints.find((x) => x.id === refComplaintId);
    if (!c || !refSummary.trim()) {
      toast.error("Complaint and summary are required.");
      return;
    }
    const ok = await confirm({ title: `Create ${refType} referral for ${c.trackingNo}?`, confirmLabel: "Yes, Create Referral" });
    if (!ok) return;
    addAccReferral({
      complaintId: c.id,
      trackingNo: c.trackingNo,
      referralType: refType,
      referredTo: refTo,
      summary: refSummary,
      referredBy: "Tahmid Afsar Shapno",
      status: "PREPARED",
    });
    toast.success("Referral prepared & logged.");
    setRefModalOpen(false);
    setRefSummary("");
  };

  const wbCols: DataTableColumn<ComplaintRecord>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span> },
    { key: "subject", label: "Protected Disclosure", render: (r) => <span className="text-xs font-bold">{r.subject}</span> },
    {
      key: "complainant",
      label: "Protected Identity (Act 2011)",
      render: (r) => (
        <MaskedPiiField
          value={r.complainant.fullName}
          canReveal={canRevealPii}
          onReveal={() => logPiiReveal(r.id, r.trackingNo, "whistleblower.fullName")}
          language={language}
        />
      ),
    },
    { key: "sensitivity", label: "Shield", render: (r) => <SensitivityBadge level={r.sensitivity} language={language} compact /> },
    { key: "status", label: "Status", render: (r) => <GrievanceStatusBadge status={r.status} language={language} /> },
  ];

  const seaCols: DataTableColumn<SeaShCase>[] = [
    { key: "caseNo", label: "Case No", render: (r) => <span className="font-mono text-xs font-extrabold text-rose-700">{r.caseNo}</span> },
    { key: "trackingNo", label: "Ref", render: (r) => <span className="font-mono text-xs font-bold">{r.trackingNo}</span> },
    { key: "focalPointOfficerName", label: "Designated Focal Point", render: (r) => <span className="text-xs font-semibold">{r.focalPointOfficerName}</span> },
    {
      key: "survivorConsentRecorded",
      label: "Consent / Safety Plan",
      render: (r) => (
        <span className="text-[11px] font-bold">
          {r.survivorConsentRecorded ? "Consent ✓" : "Pending"} • {r.safetyPlanActive ? "Safety Active ✓" : "No Plan"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <button
          type="button"
          onClick={async () => {
            const ok = await confirm({ title: `Toggle safety plan for ${r.caseNo}?`, confirmLabel: "Yes, Update" });
            if (!ok) return;
            updateSeaShCase(r.id, { safetyPlanActive: !r.safetyPlanActive });
            toast.success("SEA/SH safety plan updated.");
          }}
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-rose-50 px-2 text-[10.5px] font-bold text-rose-700 cursor-pointer"
        >
          <ShieldCheck className="size-3" /> Toggle Safety Plan
        </button>
      ),
    },
  ];

  const rtiCols: DataTableColumn<RtiRequest>[] = [
    { key: "rtiNo", label: "RTI No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.rtiNo}</span> },
    { key: "informationRequested", label: "Applicant & Request", render: (r) => <div className="min-w-[220px]"><p className="text-xs font-bold">{r.applicantName}</p><p className="text-[10.5px] text-muted-foreground line-clamp-1">{r.informationRequested}</p></div> },
    { key: "clockType", label: "Statutory Clock", render: (r) => <RtiClockBanner clockType={r.clockType} dueDate={r.dueDate} compact language={language} /> },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <button
          type="button"
          onClick={() => setAttachTarget(r)}
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-sky-50 px-2 text-[10.5px] font-bold text-sky-800 cursor-pointer"
        >
          <Paperclip className="size-3" /> Attach Doc
        </button>
      ),
    },
  ];

  const refCols: DataTableColumn<AccReferral>[] = [
    { key: "referralNo", label: "Referral No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.referralNo}</span> },
    { key: "trackingNo", label: "Case", render: (r) => <span className="font-mono text-xs">{r.trackingNo}</span> },
    { key: "referredTo", label: "Agency & Summary", render: (r) => <div><p className="text-xs font-bold">{r.referredTo}</p><p className="text-[10.5px] text-muted-foreground">{r.summary}</p></div> },
    { key: "referralType", label: "Type", render: (r) => <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">{r.referralType}</span> },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{r.status}</span> },
  ];

  const legalCols: DataTableColumn<LegalLinkedCase>[] = [
    { key: "legalRefNo", label: "Ref", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.legalRefNo}</span> },
    { key: "courtName", label: "Court & Case No", render: (r) => <div><p className="text-xs font-bold">{r.courtName}</p><p className="text-[10.5px] text-muted-foreground">{r.writOrCaseNo}</p></div> },
    { key: "legalStatus", label: "Status", render: (r) => <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">{r.legalStatus}</span> },
    { key: "nextDate", label: "Next Date", render: (r) => <span className="font-mono text-xs">{r.nextDate ?? "—"}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "সংবেদনশীল ও আইনগত" : "Sensitive & Legal" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={
          section === "rti"
            ? { label: "New RTI Request", icon: Plus, onClick: () => setRtiModalOpen(true) }
            : section === "referrals"
              ? { label: "Create Referral", icon: Plus, onClick: () => setRefModalOpen(true) }
              : undefined
        }
      />

      {section === "rti" && <RtiClockBanner language={language} />}

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "whistleblower" && <DataTable data={whistleRows} columns={wbCols} exportFilename="whistleblower-vault" />}
        {section === "sea-sh" && <DataTable data={db.seaShCases} columns={seaCols} exportFilename="sea-sh-cases" />}
        {section === "rti" && <DataTable data={db.rtiRequests} columns={rtiCols} exportFilename="rti-requests" />}
        {section === "referrals" && <DataTable data={db.accReferrals} columns={refCols} exportFilename="acc-referrals" />}
        {section === "legal-cases" && <DataTable data={db.legalCases} columns={legalCols} exportFilename="legal-cases" />}
      </div>

      {/* Form #16: New RTI */}
      <ViewModal
        open={rtiModalOpen}
        onOpenChange={setRtiModalOpen}
        title="Register RTI Act 2009 Request (Form #16)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setRtiModalOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleCreateRti} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Register</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormInput label="Applicant Name *" value={rtiName} onChange={(e) => setRtiName(e.target.value)} />
          <FormInput label="Mobile" value={rtiMobile} onChange={(e) => setRtiMobile(e.target.value)} />
          <FormSelect label="Office" value={rtiOffice} onChange={(e) => setRtiOffice(e.target.value)} options={GRIEVANCE_OFFICES.map((o) => ({ value: o.id, label: o.name }))} />
          <FormSelect
            label="Statutory Clock"
            value={rtiClock}
            onChange={(e) => setRtiClock(e.target.value as RtiClockType)}
            options={[
              { value: "STANDARD_20D", label: "Standard — 20 Working Days (Sec 9(1))" },
              { value: "MULTI_UNIT_30D", label: "Multi-Unit — 30 Working Days (Sec 9(2))" },
              { value: "LIFE_LIBERTY_24H", label: "EMERGENCY — 24 Hours Life/Liberty (Sec 9(4))" },
            ]}
          />
          <FormTextarea label="Information Requested *" value={rtiInfo} onChange={(e) => setRtiInfo(e.target.value)} rows={3} />
        </div>
      </ViewModal>

      {/* Attach Doc w/ RTI Sec 2 Note-Sheet Exclusion Guard */}
      {attachTarget && (
        <ViewModal
          open={Boolean(attachTarget)}
          onOpenChange={(o) => !o && setAttachTarget(null)}
          title={`Attach Document to ${attachTarget.rtiNo}`}
          subtitle="RTI Act 2009 Sec 2 Guard automatically blocks internal Note-Sheets."
          size="md"
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" onClick={() => setAttachTarget(null)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleAttachDoc} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Attach to Reply</button>
            </div>
          }
        >
          <FormSelect
            label="Select Vault Document"
            value={selectedEvidenceId}
            onChange={(e) => setSelectedEvidenceId(e.target.value)}
            options={db.evidence.map((e) => ({
              value: e.id,
              label: `${e.fileName} — ${e.disclosableInRti ? "Disclosable" : "INTERNAL NOTE-SHEET (BLOCKED)"}`,
            }))}
          />
        </ViewModal>
      )}

      {/* Referral Modal */}
      <ViewModal
        open={refModalOpen}
        onOpenChange={setRefModalOpen}
        title="Create ACC (106) / Disciplinary Referral"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setRefModalOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleCreateReferral} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Referral</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Complaint" value={refComplaintId} onChange={(e) => setRefComplaintId(e.target.value)} options={db.complaints.map((c) => ({ value: c.id, label: `${c.trackingNo} — ${c.subject}` }))} />
          <FormSelect
            label="Referral Type"
            value={refType}
            onChange={(e) => setRefType(e.target.value as AccReferral["referralType"])}
            options={[
              { value: "ACC_106", label: "ACC (106) Corruption Referral" },
              { value: "DEPARTMENTAL_DISCIPLINARY", label: "Departmental Disciplinary" },
              { value: "AUDIT_WING", label: "Audit Wing" },
              { value: "POLICE_LAW_ENFORCEMENT", label: "Law Enforcement" },
            ]}
          />
          <FormInput label="Referred To" value={refTo} onChange={(e) => setRefTo(e.target.value)} />
          <FormTextarea label="Summary *" value={refSummary} onChange={(e) => setRefSummary(e.target.value)} rows={3} />
        </div>
      </ViewModal>
    </div>
  );
}
