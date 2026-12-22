import { useMemo, useState } from "react";
import { ArrowRight, Eye, Printer } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { NothiViewModal } from "@/modules/e-office/components/RecordViewModals";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { isNothiMaskedForUser } from "@/modules/e-office/utils/delegation";
import type { NothiItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface DecisionRow {
  id: string;
  nothiId: string;
  nothiNo: string;
  subject: string;
  decisionDate: string;
  summary: string;
  authority: string;
  designation: string;
  decision: "APPROVED" | "REJECTED";
  securityLevel: NothiItem["securityLevel"];
  masked: boolean;
}

interface ApprovedDecisionsPageProps {
  onNavigate: (to: string) => void;
}

export function ApprovedDecisionsPage({ onNavigate }: ApprovedDecisionsPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [viewingDecision, setViewingDecision] = useState<DecisionRow | null>(null);
  const [viewingNothi, setViewingNothi] = useState<NothiItem | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const rows = useMemo<DecisionRow[]>(() => {
    const out: DecisionRow[] = [];
    for (const nothi of db.nothis) {
      const masked = isNothiMaskedForUser(nothi, db.daks, activeRole, profile.postId);
      for (const note of nothi.notes) {
        if (note.decision === "APPROVED" || note.decision === "REJECTED") {
          out.push({
            id: note.id,
            nothiId: nothi.id,
            nothiNo: nothi.nothiNo,
            subject: masked
              ? isBn ? "গোপনীয় নথি (সীমিত)" : "Confidential Nothi (restricted)"
              : nothi.subject,
            decisionDate: note.createdAt.slice(0, 10),
            summary: masked
              ? isBn ? "সিদ্ধান্তের বিবরণ সংরক্ষিত।" : "Decision summary masked (confidential record)."
              : note.decisionReason || note.contentHtml,
            authority: note.authorName,
            designation: note.authorDesignation,
            decision: note.decision,
            securityLevel: nothi.securityLevel,
            masked,
          });
        }
      }
    }
    return out;
  }, [db.nothis, db.daks, activeRole, profile.postId, isBn]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filters.decision && r.decision !== filters.decision) return false;
      if (filters.authority && r.authority !== filters.authority) return false;
      if (filters.fromDate && r.decisionDate < filters.fromDate) return false;
      if (filters.toDate && r.decisionDate > filters.toDate) return false;
      return true;
    });
  }, [rows, filters]);

  const authorities = useMemo(
    () => Array.from(new Set(rows.map((r) => r.authority))),
    [rows],
  );

  const columns: DataTableColumn<DecisionRow>[] = [
    {
      key: "decisionDate",
      label: isBn ? "সিদ্ধান্তের তারিখ" : "Decision Date",
      sortable: true,
      accessor: (r) => r.decisionDate,
      render: (r) => <span className="tabular-nums text-muted-foreground">{r.decisionDate}</span>,
    },
    {
      key: "nothiNo",
      label: isBn ? "নথি নম্বর" : "Nothi No",
      sortable: true,
      accessor: (r) => r.nothiNo,
      render: (r) => <span className="font-semibold text-primary tabular-nums">{r.nothiNo}</span>,
    },
    {
      key: "subject",
      label: isBn ? "বিষয়" : "Subject",
      accessor: (r) => r.subject,
      render: (r) => <span className="font-bold text-foreground block max-w-[230px] truncate">{r.subject}</span>,
    },
    {
      key: "summary",
      label: isBn ? "সিদ্ধান্তের সারসংক্ষেপ" : "Decision Summary",
      accessor: (r) => r.summary,
      render: (r) => <span className="text-foreground/85 block max-w-[260px] truncate">{r.summary}</span>,
    },
    {
      key: "authority",
      label: isBn ? "অনুমোদনকারী" : "Approving Authority",
      accessor: (r) => r.authority,
      render: (r) => (
        <div className="leading-tight">
          <div className="text-[11px] font-bold text-foreground">{r.authority}</div>
          <div className="text-[9.5px] text-muted-foreground">{r.designation}</div>
        </div>
      ),
    },
    {
      key: "decision",
      label: isBn ? "সিদ্ধান্ত" : "Decision",
      accessor: (r) => r.decision,
      render: (r) => <StatusPill status={r.decision} language={language} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "নোট ও অনুমোদন" : "Noting & Approval" },
          { label: isBn ? "অনুমোদিত সিদ্ধান্তবহি (ক্রোড়পত্র-৩০)" : "Approved Decisions (Appendix-30)" },
        ]}
        statPills={[{ label: isBn ? "মোট সিদ্ধান্ত" : "Decisions", value: rows.length, tone: "success" }]}
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Decisions"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={rows.length}
        filteredCount={filteredRows.length}
        onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilters({})}
        defaultOpen={false}
        fields={[
          {
            key: "decision",
            label: isBn ? "সিদ্ধান্ত" : "Decision",
            type: "select",
            options: [
              { value: "APPROVED", label: "Approved" },
              { value: "REJECTED", label: "Rejected" },
            ],
          },
          {
            key: "authority",
            label: isBn ? "অনুমোদনকারী" : "Approving Authority",
            type: "select",
            options: authorities.map((a) => ({ value: a, label: a })),
          },
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
          { key: "toDate", label: isBn ? "তারিখ পর্যন্ত" : "To Date", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename="appendix-30-decisions"
        emptyTitle={isBn ? "কোনো চূড়ান্ত সিদ্ধান্ত নথিভুক্ত নেই" : "No final decisions logged yet"}
        emptyDescription={isBn ? "নথি অনুমোদন বা নামঞ্জুর করলে এখানে স্বয়ংক্রিয়ভাবে তালিকাভুক্ত হবে।" : "Approve or reject a Note paragraph in any Nothi to populate this register."}
        onRowClick={(r) => setViewingDecision(r)}
        rowActions={(r) => (
          <DataTableRowActions
            primary={{
              label: "View Decision",
              icon: Eye,
              onClick: () => setViewingDecision(r),
            }}
          />
        )}
      />

      <ViewModal
        open={Boolean(viewingDecision)}
        onOpenChange={(o) => !o && setViewingDecision(null)}
        title={viewingDecision?.nothiNo || ""}
        subtitle={viewingDecision?.subject}
        badge={viewingDecision ? <StatusPill status={viewingDecision.decision} language={language} /> : undefined}
        size="lg"
        footer={
          viewingDecision && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5 text-primary" />
                <span>{isBn ? "প্রিন্ট" : "Print"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const found = db.nothis.find((n) => n.id === viewingDecision.nothiId) || null;
                  setViewingDecision(null);
                  setViewingNothi(found);
                }}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{isBn ? "সংশ্লিষ্ট নথি দেখুন" : "Open Linked Nothi"}</span>
                <ArrowRight className="size-3.5" />
              </button>
            </>
          )
        }
      >
        {viewingDecision && (
          <div className="a4-printable space-y-4 text-xs">
            <div className="rounded-lg bg-muted/30 border border-border/75 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Decision Date</span>
                <strong className="tabular-nums">{viewingDecision.decisionDate}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Approving Authority</span>
                <strong>{viewingDecision.authority}</strong>
                <div className="text-[10.5px] text-muted-foreground">{viewingDecision.designation}</div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Classification</span>
                <strong className="text-primary">{viewingDecision.securityLevel.replace(/_/g, " ")}</strong>
              </div>
            </div>
            <div className="rounded-lg bg-card border border-border/80 p-4 space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                {isBn ? "সিদ্ধান্তের পূর্ণ বিবরণ" : "Recorded Decision Summary"}
              </span>
              <p className={`text-xs leading-relaxed ${viewingDecision.masked ? "italic text-muted-foreground" : "text-foreground"}`}>
                {viewingDecision.summary}
              </p>
            </div>
            <PrintMetaFooter classification={viewingDecision.securityLevel} />
          </div>
        )}
      </ViewModal>

      <NothiViewModal
        nothi={viewingNothi}
        onClose={() => setViewingNothi(null)}
        onOpenFull={(id) => onNavigate(`/e-office/nothi/${id}`)}
      />
    </div>
  );
}
