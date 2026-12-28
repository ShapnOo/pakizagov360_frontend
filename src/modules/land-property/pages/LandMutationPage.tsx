import { useMemo, useState } from "react";
import { CheckCircle2, Eye, FileSignature } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { LandProposalModal } from "../components/LandProposalModal";
import { useLandDb } from "../hooks/useLandDb";
import { createMutationProposal, recordMutationDcr } from "../services/landService";
import type { MutationProposal } from "../types/landTypes";

export type LandMutationMode =
  | "NEW"
  | "VERIFICATION"
  | "HEARING"
  | "AWAITING_DCR"
  | "REJECTED"
  | "REGISTER";

const META: Record<LandMutationMode, { en: string; bn: string }> = {
  NEW: { en: "New Mutation Proposal", bn: "নতুন নামজারি প্রস্তাব" },
  VERIFICATION: { en: "Under Verification", bn: "যাচাইয়ের অধীনে" },
  HEARING: { en: "Hearing & Objection", bn: "শুনানি ও আপত্তি" },
  AWAITING_DCR: { en: "Approved Awaiting DCR", bn: "ডিসিআর-এর অপেক্ষায়" },
  REJECTED: { en: "Rejected & Returned", bn: "বাতিল ও ফেরত" },
  REGISTER: { en: "Mutation Register", bn: "নামজারি রেজিস্টার" },
};

interface LandMutationPageProps {
  mode: LandMutationMode;
  onNavigate: (to: string) => void;
}

export function LandMutationPage({ mode, onNavigate }: LandMutationPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  // Form #4: New Mutation Proposal
  const [landId, setLandId] = useState(db.lands.find((l) => l.mutationStatus !== "COMPLETED")?.id || db.lands[0]?.id || "");
  const [reason, setReason] = useState<MutationProposal["reason"]>("ACQUISITION");
  const [proposedOwner, setProposedOwner] = useState("গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, পক্ষে গৃহায়ন ও সম্পত্তি মন্ত্রণালয়");
  const [acLandOffice, setAcLandOffice] = useState("AC Land Ramna");
  const [urgency, setUrgency] = useState<MutationProposal["urgency"]>("ORDINARY");
  const [summary, setSummary] = useState("");
  const [formErr, setFormErr] = useState("");

  // Review modal
  const [reviewing, setReviewing] = useState<MutationProposal | null>(null);

  // DCR & New Khatian modal
  const [dcrTarget, setDcrTarget] = useState<MutationProposal | null>(null);
  const [dcrReceiptNo, setDcrReceiptNo] = useState("");
  const [dcrFee, setDcrFee] = useState(String(db.settings.mutationAppFeeBdt + db.settings.mutationDcrFeeBdt));
  const [newKhatian, setNewKhatian] = useState("");

  const rows = useMemo(() => {
    if (mode === "VERIFICATION") return db.mutations.filter((m) => m.status === "UNDER_VERIFICATION");
    if (mode === "HEARING") return db.mutations.filter((m) => m.status === "HEARING_OBJECTION");
    if (mode === "AWAITING_DCR") return db.mutations.filter((m) => m.status === "APPROVED_AWAITING_DCR");
    if (mode === "REJECTED") return db.mutations.filter((m) => m.status === "REJECTED" || m.status === "RETURNED");
    return db.mutations;
  }, [db.mutations, mode]);

  const selectedLand = db.lands.find((l) => l.id === landId);
  const hasMandatoryDoc = selectedLand
    ? db.documents.some((d) => d.entityId === selectedLand.id && (d.docType === "KHATIAN" || d.docType === "DEED"))
    : false;

  const columns: DataTableColumn<MutationProposal>[] = [
    { key: "no", label: "Proposal No", accessor: (m) => m.proposalNo, render: (m) => <span className="font-mono font-bold text-primary text-xs">{m.proposalNo}</span> },
    {
      key: "land",
      label: "Land Plot",
      accessor: (m) => db.lands.find((l) => l.id === m.landId)?.name || m.landId,
      render: (m) => {
        const l = db.lands.find((x) => x.id === m.landId);
        return (
          <div>
            <div className="font-bold text-xs">{l?.name || m.landId}</div>
            <div className="text-[10px] text-muted-foreground">{l ? `${l.geo.mouza} • KH ${l.khatianNo}` : ""}</div>
          </div>
        );
      },
    },
    { key: "office", label: "AC Land Office", accessor: (m) => m.acLandOffice, render: (m) => <span className="text-xs">{m.acLandOffice}</span> },
    {
      key: "status",
      label: "Status",
      accessor: (m) => m.status,
      render: (m) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.status === "COMPLETED" ? "bg-success/15 text-success" : m.status === "REJECTED" ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-primary"}`}>
          {m.status.replace(/_/g, " ")}
        </span>
      ),
    },
    { key: "dcr", label: "DCR / New Khatian", accessor: (m) => m.newKhatianNo || m.dcrReceiptNo || "—", render: (m) => <span className="text-xs font-mono">{m.newKhatianNo || m.dcrReceiptNo || "—"}</span> },
    {
      key: "actions",
      label: "Action",
      accessor: (m) => m.id,
      render: (m) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setReviewing(m);
            }}
            className="h-7 px-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> Review
          </button>
          {canWrite && m.status === "APPROVED_AWAITING_DCR" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDcrTarget(m);
                setDcrReceiptNo("");
                setNewKhatian("");
              }}
              className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="size-3" /> Record DCR
            </button>
          )}
        </div>
      ),
    },
  ];

  const handleCreate = () => {
    setFormErr("");
    const res = createMutationProposal({
      landId,
      reason,
      proposedOwnerName: proposedOwner,
      acLandOffice,
      urgency,
      proposalSummary: summary,
      submittedByPostId: profile.postId,
      actorName: profile.nameEn,
      actorRole: activeRole,
    });
    if (!res.ok || !res.data) {
      setFormErr(res.error || "Could not submit proposal.");
      return;
    }
    toast.success(`Submitted Mutation Proposal ${res.data.proposalNo}.`);
    setSummary("");
    onNavigate("/land-property/mutation/verification");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "নামজারি" : "Mutation" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite && mode !== "NEW"
            ? { label: "+ New Proposal", icon: FileSignature, onClick: () => onNavigate("/land-property/mutation/new") }
            : undefined
        }
      />

      {mode === "NEW" ? (
        <div className="max-w-3xl rounded-2xl bg-card border border-border/80 p-6 shadow-xs space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-base font-extrabold text-foreground">New Mutation Proposal (e-Namjari)</h2>
            <p className="text-xs text-muted-foreground">
              Requires a Deed or Khatian in Document Vault. Standard fee: ৳{db.settings.mutationAppFeeBdt} + ৳{db.settings.mutationDcrFeeBdt} DCR • {db.settings.mutationSlaDays}d SLA.
            </p>
          </div>
          {formErr && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive">
              {formErr}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect label="Select Land Plot" value={landId} onChange={(e) => setLandId(e.target.value)} options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name} (${l.geo.mouza})` }))} />
            <FormSelect label="Mutation Reason" value={reason} onChange={(e) => setReason(e.target.value as MutationProposal["reason"])} options={[{ value: "ACQUISITION", label: "Acquisition" }, { value: "PURCHASE", label: "Purchase" }, { value: "ALLOTMENT", label: "Allotment" }, { value: "TRANSFER", label: "Transfer" }, { value: "DONATION", label: "Donation" }, { value: "DECREE", label: "Court Decree" }]} />
            <FormInput label="Proposed Owner Name" required value={proposedOwner} onChange={(e) => setProposedOwner(e.target.value)} />
            <FormInput label="AC Land Office" required value={acLandOffice} onChange={(e) => setAcLandOffice(e.target.value)} />
            <FormSelect label="Urgency" value={urgency} onChange={(e) => setUrgency(e.target.value as MutationProposal["urgency"])} options={[{ value: "ORDINARY", label: "Ordinary" }, { value: "URGENT", label: "Urgent" }, { value: "TOP_PRIORITY", label: "Top Priority" }]} />
            <div className="flex items-end">
              <div className={`w-full rounded-lg border px-3 py-2 text-[11px] font-bold ${hasMandatoryDoc ? "border-success/40 bg-success/10 text-success" : "border-destructive/40 bg-destructive/10 text-destructive"}`}>
                {hasMandatoryDoc ? "✓ Khatian / Deed verified in Vault" : "✗ Missing Khatian / Deed in Vault"}
              </div>
            </div>
          </div>
          <FormTextarea label="Proposal Summary (min 10 chars)" required value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Explain the basis for mutating this Khatian to the Ministry's name..." />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => onNavigate("/land-property/mutation/register")} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" disabled={!canWrite} onClick={handleCreate} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer disabled:opacity-45">
              Submit Proposal
            </button>
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          exportFilename={`land-mutation-${mode.toLowerCase()}`}
          onRowClick={(m) => setReviewing(m)}
        />
      )}

      <LandProposalModal
        proposal={reviewing}
        onClose={() => setReviewing(null)}
        onOpenLand={(id) => onNavigate(`/land-property/land-register/${id}`)}
      />

      {/* Record DCR & New Khatian Modal */}
      <ViewModal
        open={Boolean(dcrTarget)}
        onOpenChange={(o) => !o && setDcrTarget(null)}
        title="Record DCR & New Mutated Khatian"
        subtitle={dcrTarget ? `${dcrTarget.proposalNo} • Automatically marks plot COMPLETED` : undefined}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDcrTarget(null)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!dcrTarget) return;
                const res = recordMutationDcr({
                  proposalId: dcrTarget.id,
                  dcrReceiptNo,
                  dcrFeeBdt: Number(dcrFee) || 1170,
                  newKhatianNo: newKhatian,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Mutation completed! Plot updated to Khatian ${newKhatian}.`);
                setDcrTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Complete Mutation
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormInput label="DCR Receipt No" required value={dcrReceiptNo} onChange={(e) => setDcrReceiptNo(e.target.value)} placeholder="e.g. DCR-2026-1042" />
          <FormInput label="Total Fee Paid (BDT)" type="number" value={dcrFee} onChange={(e) => setDcrFee(e.target.value)} />
          <FormInput label="New Mutated Khatian No" required value={newKhatian} onChange={(e) => setNewKhatian(e.target.value)} placeholder="e.g. M-550/26" />
        </div>
      </ViewModal>
    </div>
  );
}
