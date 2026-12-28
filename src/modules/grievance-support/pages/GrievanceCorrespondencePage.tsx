import { useMemo, useState } from "react";
import { Eye, Plus, Printer } from "lucide-react";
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
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import { addCorrespondence } from "../services/grievanceService";
import type { CorrespondenceItem } from "../types";

export type CorrespondenceSection = "queries" | "notices" | "interim-replies" | "letters" | "eoffice-sync";

const META: Record<CorrespondenceSection, { en: string; bn: string; type: CorrespondenceItem["type"] }> = {
  queries: { en: "Query to Citizen (Form #9)", bn: "নাগরিকের নিকট ব্যাখ্যা চাওয়া", type: "QUERY_TO_CITIZEN" },
  notices: { en: "Formal Notices & Summons (Form #15)", bn: "আনুষ্ঠানিক নোটিশ ও সমন", type: "FORMAL_NOTICE" },
  "interim-replies": { en: "Interim Replies (SLA Delay)", bn: "অন্তর্বর্তীকালীন জবাব", type: "INTERIM_REPLY" },
  letters: { en: "Inter-Department Letters", bn: "আন্তঃবিভাগীয় পত্র", type: "INTER_DEPT_LETTER" },
  "eoffice-sync": { en: "e-Office Dak & Nothi Sync Log", bn: "ই-অফিস ডাক ও নথি সিঙ্ক লগ", type: "EOFFICE_SYNC" },
};

export function GrievanceCorrespondencePage({ section }: { section: CorrespondenceSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const meta = META[section];

  const [modalOpen, setModalOpen] = useState(false);
  const [viewItem, setViewItem] = useState<CorrespondenceItem | null>(null);
  const [complaintId, setComplaintId] = useState(db.complaints[0]?.id ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [eOfficeRefNo, setEOfficeRefNo] = useState("");

  const rows = useMemo(() => {
    if (section === "notices") {
      return db.correspondence.filter((c) => c.type === "FORMAL_NOTICE" || c.type === "SUMMONS");
    }
    return db.correspondence.filter((c) => c.type === meta.type);
  }, [db.correspondence, section, meta.type]);

  const handleSave = async () => {
    const c = db.complaints.find((x) => x.id === complaintId);
    if (!c || !subject.trim() || !body.trim()) {
      toast.error("Complaint, subject, and body are required.");
      return;
    }
    const ok = await confirm({ title: `Send & log "${meta.en}" for ${c.trackingNo}?`, confirmLabel: "Yes, Send" });
    if (!ok) return;
    addCorrespondence({
      complaintId: c.id,
      trackingNo: c.trackingNo,
      type: meta.type,
      direction: "OUTBOUND",
      subject,
      body,
      recipientName: recipientName || c.complainant.fullName || "Citizen",
      sentBy: "Tahmid Afsar Shapno",
      eOfficeRefNo: eOfficeRefNo || undefined,
      dakSyncStatus: eOfficeRefNo ? "SYNCED" : undefined,
      status: "SENT",
    });
    toast.success(`${meta.en} logged & sent.`);
    setModalOpen(false);
    setSubject("");
    setBody("");
    setRecipientName("");
    setEOfficeRefNo("");
  };

  const columns: DataTableColumn<CorrespondenceItem>[] = [
    { key: "trackingNo", label: "Tracking No", render: (r) => <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span> },
    {
      key: "subject",
      label: "Subject & Recipient",
      render: (r) => (
        <div className="min-w-[220px]">
          <p className="text-xs font-bold">{r.subject}</p>
          <p className="text-[10.5px] text-muted-foreground">To: {r.recipientName} • {r.sentAt.slice(0, 10)}</p>
        </div>
      ),
    },
    {
      key: "eOfficeRefNo",
      label: "e-Office Sync",
      render: (r) =>
        r.eOfficeRefNo ? (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
            {r.eOfficeRefNo} ({r.dakSyncStatus ?? "SYNCED"})
          </span>
        ) : (
          <span className="text-[11px] text-muted-foreground">—</span>
        ),
    },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setViewItem(r)} className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 cursor-pointer" title="View Official Notice">
            <Eye className="size-3.5" />
          </button>
          <button type="button" onClick={() => setViewItem(r)} className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 cursor-pointer" title="Print A4">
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
          { label: isBn ? "পত্রালাপ ও নোটিশ" : "Correspondence & Notice" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[{ label: "Records", value: rows.length, tone: "primary" }]}
        primaryAction={{ label: "Issue Notice / Letter", icon: Plus, onClick: () => setModalOpen(true) }}
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        <DataTable data={rows} columns={columns} exportFilename={`grievance-corr-${section}`} />
      </div>

      <ViewModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={meta.en}
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleSave} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">
              Send & Log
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
          <FormInput label="Recipient Name" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Auto-filled from complainant if empty" />
          <FormInput label="Subject *" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <FormInput label="e-Office Dak / Nothi Ref (optional)" value={eOfficeRefNo} onChange={(e) => setEOfficeRefNo(e.target.value)} placeholder="e.g. DAK-HQ-2026-501" />
          <FormTextarea label="Official Body *" value={body} onChange={(e) => setBody(e.target.value)} rows={4} />
        </div>
      </ViewModal>

      {viewItem && (
        <GovRecordViewModal
          open={Boolean(viewItem)}
          onClose={() => setViewItem(null)}
          title={viewItem.subject}
          formTitle={`OFFICIAL ${viewItem.type.replace(/_/g, " ")}`}
          refNo={viewItem.eOfficeRefNo ?? viewItem.trackingNo}
          date={viewItem.sentAt.slice(0, 10)}
          wingName="Grievance Redress Cell • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Dispatch Details",
              fields: [
                { label: "Tracking No", value: viewItem.trackingNo, mono: true },
                { label: "Recipient", value: viewItem.recipientName },
                { label: "Subject", value: viewItem.subject, fullWidth: true },
                { label: "Message", value: viewItem.body, fullWidth: true },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
