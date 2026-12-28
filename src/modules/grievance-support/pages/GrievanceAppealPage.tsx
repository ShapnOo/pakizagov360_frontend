import { useMemo, useState } from "react";
import { Gavel, Plus, Scale } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import { decideAppeal, fileAppeal } from "../services/grievanceService";
import { computeSlaStatus } from "../services/slaEngine";
import type { AppealRecord, ComplaintRecord } from "../types";

export type AppealSection = "queue" | "decisions" | "escalations" | "cabinet" | "history";

const META: Record<AppealSection, { en: string; bn: string }> = {
  queue: { en: "Appeal Intake & Queue (Form #14)", bn: "আপিল গ্রহণ ও তালিকা" },
  decisions: { en: "Appellate Hearings & Decisions", bn: "আপিল শুনানি ও সিদ্ধান্ত" },
  escalations: { en: "SLA Breach Auto-Escalations", bn: "এসএলএ লঙ্ঘন এসকেলেশন" },
  cabinet: { en: "Ministry / Cabinet Escalations", bn: "মন্ত্রণালয় / মন্ত্রিপরিষদ এসকেলেশন" },
  history: { en: "Appeal History & Outcomes", bn: "আপিলের ইতিহাস ও ফলাফল" },
};

export function GrievanceAppealPage({ section }: { section: AppealSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [fileOpen, setFileOpen] = useState(false);
  const [decideTarget, setDecideTarget] = useState<AppealRecord | null>(null);
  const [viewAppeal, setViewAppeal] = useState<AppealRecord | null>(null);

  // File form
  const [complaintId, setComplaintId] = useState(db.complaints[0]?.id ?? "");
  const [appellantName, setAppellantName] = useState("");
  const [reason, setReason] = useState("");
  const [relief, setRelief] = useState("");

  // Decide form
  const [decision, setDecision] = useState<NonNullable<AppealRecord["decision"]>>("MODIFIED");
  const [decisionOrder, setDecisionOrder] = useState("");
  const [escalateCabinet, setEscalateCabinet] = useState(false);

  const appealRows = useMemo(() => {
    if (section === "cabinet") return db.appeals.filter((a) => a.escalatedToCabinet);
    if (section === "history") return db.appeals.filter((a) => a.status === "DECIDED");
    return db.appeals;
  }, [db.appeals, section]);

  const escalationRows = useMemo(
    () =>
      db.complaints.filter(
        (c) => c.escalatedLevel > 0 || computeSlaStatus(c, db.holidays).health === "OVERDUE",
      ),
    [db.complaints, db.holidays],
  );

  const handleFileAppeal = async () => {
    if (!reason.trim()) {
      toast.error("Appeal grounds are required.");
      return;
    }
    const ok = await confirm({ title: "Submit this appeal officially?", confirmLabel: "Yes, Submit Appeal" });
    if (!ok) return;
    const res = fileAppeal(complaintId, reason, relief || "Re-examination of decision", appellantName || "Citizen");
    if (res.ok) {
      toast.success(`Appeal ${res.data?.appealNo} filed.`);
      setFileOpen(false);
      setReason("");
      setRelief("");
      setAppellantName("");
    }
  };

  const handleDecide = async () => {
    if (!decideTarget || !decisionOrder.trim()) {
      toast.error("Decision order is required.");
      return;
    }
    const ok = await confirm({ title: `Record appellate decision for ${decideTarget.appealNo}?`, confirmLabel: "Yes, Record Decision" });
    if (!ok) return;
    decideAppeal(decideTarget.id, decision, decisionOrder, escalateCabinet);
    toast.success(`Decision recorded for ${decideTarget.appealNo}.`);
    setDecideTarget(null);
    setDecisionOrder("");
    setEscalateCabinet(false);
  };

  const appealCols: DataTableColumn<AppealRecord>[] = [
    { key: "appealNo", label: "Appeal No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.appealNo}</span> },
    { key: "trackingNo", label: "Case Ref", render: (r) => <span className="font-mono text-xs font-bold">{r.trackingNo}</span> },
    { key: "reason", label: "Appellant & Grounds", render: (r) => <div className="min-w-[220px]"><p className="text-xs font-bold">{r.appellantName}</p><p className="text-[10.5px] text-muted-foreground line-clamp-1">{r.reason}</p></div> },
    { key: "slaDueDate", label: "SLA Due", render: (r) => <span className="font-mono text-xs">{r.slaDueDate}</span> },
    { key: "status", label: "Status", render: (r) => <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.escalatedToCabinet ? "bg-purple-50 text-purple-800" : r.status === "DECIDED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setViewAppeal(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-blue-50 px-2 text-[10.5px] font-bold text-blue-700 cursor-pointer">
            <Scale className="size-3" /> Order
          </button>
          {r.status !== "DECIDED" && (
            <button type="button" onClick={() => setDecideTarget(r)} className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-900 px-2 text-[10.5px] font-bold text-white cursor-pointer">
              <Gavel className="size-3" /> Decide
            </button>
          )}
        </div>
      ),
    },
  ];

  const escCols: DataTableColumn<ComplaintRecord>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span> },
    { key: "subject", label: "Subject", render: (r) => <span className="text-xs font-bold">{r.subject}</span> },
    { key: "escalatedLevel", label: "Escalation Level", render: (r) => <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">Level {r.escalatedLevel || 1}</span> },
    { key: "slaDueDate", label: "SLA", render: (r) => <GrievanceSlaBadge complaint={r} holidays={db.holidays} language={language} /> },
    { key: "status", label: "Status", render: (r) => <GrievanceStatusBadge status={r.status} language={language} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "আপিল ও এসকেলেশন" : "Appeal & Escalation" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={
          section === "queue"
            ? { label: "File Appeal", icon: Plus, onClick: () => setFileOpen(true) }
            : undefined
        }
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "escalations" ? (
          <DataTable data={escalationRows} columns={escCols} exportFilename="sla-escalations" />
        ) : (
          <DataTable data={appealRows} columns={appealCols} exportFilename={`appeals-${section}`} />
        )}
      </div>

      {/* Form #14: File Appeal */}
      <ViewModal
        open={fileOpen}
        onOpenChange={setFileOpen}
        title="File Appeal (Form #14)"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setFileOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleFileAppeal} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Submit Appeal</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Original Complaint" value={complaintId} onChange={(e) => setComplaintId(e.target.value)} options={db.complaints.map((c) => ({ value: c.id, label: `${c.trackingNo} — ${c.subject}` }))} />
          <FormInput label="Appellant Name" value={appellantName} onChange={(e) => setAppellantName(e.target.value)} />
          <FormTextarea label="Grounds for Appeal *" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
          <FormInput label="Requested Relief" value={relief} onChange={(e) => setRelief(e.target.value)} />
        </div>
      </ViewModal>

      {/* Decide Appeal */}
      {decideTarget && (
        <ViewModal
          open={Boolean(decideTarget)}
          onOpenChange={(o) => !o && setDecideTarget(null)}
          title={`Appellate Decision — ${decideTarget.appealNo}`}
          size="md"
          footer={
            <div className="flex w-full justify-end gap-2">
              <button type="button" onClick={() => setDecideTarget(null)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleDecide} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Record Decision</button>
            </div>
          }
        >
          <div className="space-y-3">
            <FormSelect
              label="Decision"
              value={decision}
              onChange={(e) => setDecision(e.target.value as NonNullable<AppealRecord["decision"]>)}
              options={[
                { value: "UPHELD_ORIGINAL", label: "Upheld Original Decision" },
                { value: "MODIFIED", label: "Modified Order" },
                { value: "REVERSED_REOPENED", label: "Reversed & Reopened" },
                { value: "REMANDED", label: "Remanded to GRO" },
                { value: "DISMISSED", label: "Dismissed" },
              ]}
            />
            <FormTextarea label="Appellate Order *" value={decisionOrder} onChange={(e) => setDecisionOrder(e.target.value)} rows={3} />
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input type="checkbox" checked={escalateCabinet} onChange={(e) => setEscalateCabinet(e.target.checked)} className="size-4 accent-primary" />
              Escalate to Ministry / Cabinet Division
            </label>
          </div>
        </ViewModal>
      )}

      {viewAppeal && (
        <GovRecordViewModal
          open={Boolean(viewAppeal)}
          onClose={() => setViewAppeal(null)}
          title={`Appellate Case — ${viewAppeal.appealNo}`}
          formTitle="APPELLATE AUTHORITY CASE RECORD"
          refNo={viewAppeal.appealNo}
          date={viewAppeal.filedAt}
          sections={[
            {
              title: "Appeal Summary",
              fields: [
                { label: "Appeal No", value: viewAppeal.appealNo, mono: true },
                { label: "Complaint Ref", value: viewAppeal.trackingNo, mono: true },
                { label: "Appellant", value: viewAppeal.appellantName },
                { label: "Status", value: viewAppeal.status },
                { label: "Grounds", value: viewAppeal.reason, fullWidth: true },
                { label: "Decision Order", value: viewAppeal.decisionOrder ?? "Pending decision", fullWidth: true },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
