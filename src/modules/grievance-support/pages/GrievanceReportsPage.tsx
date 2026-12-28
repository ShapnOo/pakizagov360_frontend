import { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { DEFAULT_GRIEVANCE_CATEGORIES, GRIEVANCE_OFFICES } from "../constants/grievanceConstants";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import { computeSlaStatus } from "../services/slaEngine";
import type { AuditEntry } from "../types";

export type ReportSection =
  | "grs-monthly"
  | "sla-aging"
  | "root-cause"
  | "workload"
  | "appeal-csat"
  | "audit-trail";

const META: Record<ReportSection, { en: string; bn: string }> = {
  "grs-monthly": { en: "GRS Monthly Progress (Cabinet Format)", bn: "মাসিক অগ্রগতি (মন্ত্রিপরিষদ ফরম্যাট)" },
  "sla-aging": { en: "SLA Compliance & Aging Analysis", bn: "এসএলএ ও সময়কাল বিশ্লেষণ" },
  "root-cause": { en: "Category & Office Root-Cause", bn: "ধরন ও দপ্তরভিত্তিক মূল কারণ" },
  workload: { en: "Officer Workload & Performance", bn: "কর্মকর্তার কর্মভার ও দক্ষতা" },
  "appeal-csat": { en: "Appeal, Reopen & CSAT Report", bn: "আপিল, পুনঃখোলা ও CSAT প্রতিবেদন" },
  "audit-trail": { en: "Full Audit Trail & Access Log", bn: "সম্পূর্ণ অডিট ট্রেইল ও অ্যাক্সেস লগ" },
};

interface GenericRow {
  id: string;
  label: string;
  c1: number | string;
  c2: number | string;
  c3: number | string;
  c4: number | string;
  c5: number | string;
}

export function GrievanceReportsPage({ section }: { section: ReportSection }) {
  const db = useGrievanceDb();
  const { language } = useAppStore();
  const isBn = language === "bn";
  const [printOpen, setPrintOpen] = useState(false);

  const grsMonthlyRows = useMemo<GenericRow[]>(() => {
    return GRIEVANCE_OFFICES.map((o) => {
      const items = db.complaints.filter((c) => c.officeId === o.id);
      const closed = items.filter((c) => c.status === "CLOSED").length;
      const nonM = items.filter((c) => c.status === "REJECTED_NON_MAINTAINABLE").length;
      const pending = Math.max(0, items.length - closed - nonM);
      const rate = items.length ? `${Math.round(((closed + nonM) / items.length) * 100)}%` : "—";
      return {
        id: o.id,
        label: o.name,
        c1: items.length,
        c2: closed,
        c3: nonM,
        c4: pending,
        c5: rate,
      };
    });
  }, [db.complaints]);

  const slaAgingRows = useMemo<GenericRow[]>(() => {
    const active = db.complaints.filter((c) => !["CLOSED", "REJECTED_NON_MAINTAINABLE"].includes(c.status));
    const buckets = { ON_TRACK: 0, DUE_SOON: 0, OVERDUE: 0, PAUSED: 0 };
    active.forEach((c) => {
      const h = computeSlaStatus(c, db.holidays).health;
      if (h in buckets) buckets[h as keyof typeof buckets] += 1;
    });
    return [
      { id: "b1", label: "On Track", c1: buckets.ON_TRACK, c2: "Within SLA", c3: "0%", c4: "Normal", c5: "Active" },
      { id: "b2", label: "Due Soon (≤3d)", c1: buckets.DUE_SOON, c2: "Interim Alert", c3: "Warning", c4: "GRO", c5: "Active" },
      { id: "b3", label: "Overdue (Breached)", c1: buckets.OVERDUE, c2: "Auto-Escalation", c3: "Critical", c4: "Appellate", c5: "Breach" },
      { id: "b4", label: "SLA Paused (Query)", c1: buckets.PAUSED, c2: "Awaiting Citizen", c3: "Frozen", c4: "CO", c5: "Paused" },
    ];
  }, [db.complaints, db.holidays]);

  const rootCauseRows = useMemo<GenericRow[]>(() => {
    return DEFAULT_GRIEVANCE_CATEGORIES.map((cat) => {
      const items = db.complaints.filter((c) => c.categoryCode === cat.code);
      const overdue = items.filter((c) => computeSlaStatus(c, db.holidays).health === "OVERDUE").length;
      const closed = items.filter((c) => c.status === "CLOSED").length;
      return {
        id: cat.code,
        label: cat.en,
        c1: items.length,
        c2: closed,
        c3: overdue,
        c4: items.length - closed,
        c5: items.length ? `${Math.round((closed / items.length) * 100)}%` : "—",
      };
    });
  }, [db.complaints, db.holidays]);

  const workloadRows = useMemo<GenericRow[]>(() => {
    const map = new Map<string, { total: number; closed: number; overdue: number }>();
    db.complaints.forEach((c) => {
      const name = c.assignedOfficerName ?? "Unassigned";
      const curr = map.get(name) ?? { total: 0, closed: 0, overdue: 0 };
      curr.total += 1;
      if (c.status === "CLOSED") curr.closed += 1;
      if (computeSlaStatus(c, db.holidays).health === "OVERDUE") curr.overdue += 1;
      map.set(name, curr);
    });
    return Array.from(map.entries()).map(([name, s]) => ({
      id: name,
      label: name,
      c1: s.total,
      c2: s.closed,
      c3: s.overdue,
      c4: s.total - s.closed,
      c5: s.total ? `${Math.round((s.closed / s.total) * 100)}%` : "—",
    }));
  }, [db.complaints, db.holidays]);

  const appealCsatRows = useMemo<GenericRow[]>(() => {
    const avg = db.csatFeedbacks.length
      ? (db.csatFeedbacks.reduce((s, f) => s + f.rating, 0) / db.csatFeedbacks.length).toFixed(2)
      : "0.00";
    return [
      { id: "ac1", label: "Appeals Filed", c1: db.appeals.length, c2: db.appeals.filter((a) => a.escalatedToCabinet).length, c3: db.appeals.filter((a) => a.status === "DECIDED").length, c4: "Appellate", c5: "Active" },
      { id: "ac2", label: "Reopened Cases", c1: db.complaints.filter((c) => c.reopenedCount > 0).length, c2: "—", c3: "—", c4: "GRO", c5: "Quality" },
      { id: "ac3", label: "CSAT Satisfaction", c1: db.csatFeedbacks.length, c2: `${avg}/5`, c3: db.csatFeedbacks.filter((f) => f.rating >= 4).length, c4: "Portal", c5: "Target ≥4.0" },
    ];
  }, [db.appeals, db.complaints, db.csatFeedbacks]);

  const rows =
    section === "grs-monthly"
      ? grsMonthlyRows
      : section === "sla-aging"
        ? slaAgingRows
        : section === "root-cause"
          ? rootCauseRows
          : section === "workload"
            ? workloadRows
            : appealCsatRows;

  const headers =
    section === "grs-monthly"
      ? ["Office", "Received", "Disposed", "Non-Maintainable", "Closing Pending", "Disposal %"]
      : section === "sla-aging"
        ? ["SLA Bucket", "Count", "Trigger", "Severity", "Owner", "State"]
        : section === "root-cause"
          ? ["Category", "Total", "Closed", "Overdue", "Pending", "Disposal %"]
          : section === "workload"
            ? ["Officer", "Assigned", "Closed", "Overdue", "Active", "Closure %"]
            : ["Metric", "Count", "Secondary", "Positive/Decided", "Scope", "Target"];

  const genericCols: DataTableColumn<GenericRow>[] = [
    { key: "label", label: headers[0], render: (r) => <span className="text-xs font-bold">{r.label}</span> },
    { key: "c1", label: headers[1], render: (r) => <span className="font-mono text-xs font-bold">{r.c1}</span> },
    { key: "c2", label: headers[2], render: (r) => <span className="text-xs">{r.c2}</span> },
    { key: "c3", label: headers[3], render: (r) => <span className="text-xs">{r.c3}</span> },
    { key: "c4", label: headers[4], render: (r) => <span className="text-xs">{r.c4}</span> },
    { key: "c5", label: headers[5], render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-blue-700">{r.c5}</span> },
  ];

  const auditCols: DataTableColumn<AuditEntry>[] = [
    { key: "timestamp", label: "Timestamp", render: (r) => <span className="font-mono text-[11px] text-muted-foreground">{r.timestamp.slice(0, 16).replace("T", " ")}</span> },
    { key: "trackingNo", label: "Ref", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.trackingNo ?? r.entityId}</span> },
    { key: "actorName", label: "Actor", render: (r) => <span className="text-xs font-semibold">{r.actorName} ({r.actorRole})</span> },
    { key: "action", label: "Action", render: (r) => <span className="text-xs font-bold">{r.action}</span> },
    { key: "fieldDiff", label: "Diff / Note", render: (r) => <span className="text-[11px] text-muted-foreground">{r.fieldDiff ?? "—"}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "অভিযোগ ও সহায়তা" : "Grievance & Support" },
          { label: isBn ? "প্রতিবেদনসমূহ" : "Reports" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={{ label: "Print Official A4", icon: Printer, onClick: () => setPrintOpen(true) }}
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        {section === "audit-trail" ? (
          <DataTable data={db.auditLogs} columns={auditCols} exportFilename="grievance-audit-trail" />
        ) : (
          <DataTable data={rows} columns={genericCols} exportFilename={`grievance-report-${section}`} />
        )}
      </div>

      {printOpen && (
        <GovRecordViewModal
          open={printOpen}
          onClose={() => setPrintOpen(false)}
          title={META[section].en}
          formTitle={section === "grs-monthly" ? "CABINET DIVISION GRS MONTHLY PROGRESS REPORT" : META[section].en.toUpperCase()}
          refNo={`GRS-REP-${section.toUpperCase()}-2026-12`}
          date="2026-12-28"
          wingName="Grievance Redress Cell • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Summary Metrics",
              fields: [
                { label: "Total Complaints", value: String(db.complaints.length) },
                { label: "Closed", value: String(db.complaints.filter((c) => c.status === "CLOSED").length) },
                { label: "Appeals", value: String(db.appeals.length) },
                { label: "RTI Act 2009", value: String(db.rtiRequests.length) },
                { label: "Helpdesk/333 Tickets", value: String(db.helpdeskTickets.length) },
                { label: "Audit Entries", value: String(db.auditLogs.length) },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
