import { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { LandProposalModal } from "../components/LandProposalModal";
import { useLandDb } from "../hooks/useLandDb";
import type { MutationProposal } from "../types/landTypes";

export type LandDeskMode =
  | "INBOX"
  | "AWAITING_APPROVAL"
  | "RETURNED"
  | "FIELD_TASKS"
  | "PARKED";

const META: Record<LandDeskMode, { en: string; bn: string; descEn: string }> = {
  INBOX: { en: "My Desk — Inbox", bn: "আমার ডেস্ক — ইনবক্স", descEn: "Active mutation proposals awaiting desk action." },
  AWAITING_APPROVAL: { en: "Awaiting My Approval", bn: "অনুমোদনের অপেক্ষায়", descEn: "Proposals pending authority approval decision." },
  RETURNED: { en: "Returned To Me", bn: "ফেরত আসা ফাইল", descEn: "Proposals returned for clarification or missing docs." },
  FIELD_TASKS: { en: "Field Tasks", bn: "মাঠ পর্যায়ের কাজ", descEn: "Open encroachments & inspections requiring site visits." },
  PARKED: { en: "Parked & Follow-Up", bn: "স্থগিত ও ফলো-আপ", descEn: "Parked files awaiting external AC Land or DC updates." },
};

interface MyDeskQueuePageProps {
  mode: LandDeskMode;
  onNavigate: (to: string) => void;
}

export function MyDeskQueuePage({ mode, onNavigate }: MyDeskQueuePageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useLandDb();
  const [selected, setSelected] = useState<MutationProposal | null>(null);
  const meta = META[mode];

  const rows = useMemo(() => {
    if (mode === "AWAITING_APPROVAL") return db.mutations.filter((m) => m.status === "AWAITING_APPROVAL");
    if (mode === "RETURNED") return db.mutations.filter((m) => m.status === "RETURNED");
    if (mode === "PARKED") return db.mutations.filter((m) => m.isParked);
    if (mode === "INBOX")
      return db.mutations.filter(
        (m) =>
          m.status === "UNDER_VERIFICATION" ||
          m.status === "AWAITING_APPROVAL" ||
          m.status === "RETURNED" ||
          m.status === "HEARING_OBJECTION",
      );
    return [];
  }, [db.mutations, mode]);

  const columns: DataTableColumn<MutationProposal>[] = [
    { key: "proposalNo", label: "Proposal No", accessor: (m) => m.proposalNo, render: (m) => <span className="font-mono font-bold text-primary">{m.proposalNo}</span> },
    {
      key: "land",
      label: isBn ? "জমি / প্লট" : "Land Plot",
      accessor: (m) => db.lands.find((l) => l.id === m.landId)?.name || m.landId,
      render: (m) => {
        const l = db.lands.find((x) => x.id === m.landId);
        return (
          <div>
            <div className="font-bold text-foreground">{l?.name || m.landId}</div>
            <div className="text-[10.5px] text-muted-foreground">{l ? `${l.geo.mouza} • KH ${l.khatianNo}` : ""}</div>
          </div>
        );
      },
    },
    { key: "acLand", label: "AC Land Office", accessor: (m) => m.acLandOffice, render: (m) => <span className="text-xs">{m.acLandOffice}</span> },
    {
      key: "status",
      label: "Status",
      accessor: (m) => m.status,
      render: (m) => (
        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
          {m.status.replace(/_/g, " ")}
        </span>
      ),
    },
    { key: "slaDueDate", label: "SLA Due", accessor: (m) => m.slaDueDate, render: (m) => <span className="text-xs tabular-nums">{m.slaDueDate}</span> },
    {
      key: "actions",
      label: "Action",
      accessor: (m) => m.id,
      render: (m) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelected(m);
          }}
          className="h-7 px-2.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Eye className="size-3" />
          Review
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "আমার ডেস্ক" : "My Desk" },
          { label: isBn ? meta.bn : meta.en },
        ]}
      />

      {mode === "FIELD_TASKS" ? (
        <DataTable
          columns={[
            { key: "caseNo", label: "Case / Ref", accessor: (e) => e.caseNo, render: (e) => <span className="font-mono font-bold text-primary">{e.caseNo}</span> },
            { key: "encroacher", label: "Subject", accessor: (e) => e.encroacherName, render: (e) => <span className="font-semibold text-xs">{e.encroacherName}</span> },
            { key: "area", label: "Area (Dec)", accessor: (e) => e.encroachedAreaDecimal, render: (e) => <span className="tabular-nums text-xs">{e.encroachedAreaDecimal}</span> },
            { key: "status", label: "Status", accessor: (e) => e.status, render: (e) => <span className="px-2 py-0.5 rounded-full bg-destructive/12 text-destructive text-[10px] font-bold">{e.status.replace(/_/g, " ")}</span> },
            { key: "detected", label: "Detected", accessor: (e) => e.detectedDate, render: (e) => <span className="tabular-nums text-xs text-muted-foreground">{e.detectedDate}</span> },
          ]}
          data={db.encroachments.filter((e) => e.status !== "RECOVERED")}
          exportFilename="land-field-tasks"
          onRowClick={(e) => onNavigate(`/land-property/land-register/${e.landId}`)}
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          exportFilename={`land-desk-${mode.toLowerCase()}`}
          onRowClick={(m) => setSelected(m)}
        />
      )}

      <LandProposalModal
        proposal={selected}
        onClose={() => setSelected(null)}
        onOpenLand={(landId) => onNavigate(`/land-property/land-register/${landId}`)}
      />
    </div>
  );
}
