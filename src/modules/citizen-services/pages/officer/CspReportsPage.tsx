import { useMemo } from "react";
import {
  AlertTriangle,
  Award,
  Banknote,
  CheckCircle2,
  Clock,
  Printer,
  Star,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { KpiGrid } from "@/components/shared/stat-card/KpiGrid";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { BarComparisonChart } from "@/components/shared/chart-card/BarComparisonChart";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { useAppStore } from "@/stores/useAppStore";
import { useCspDb } from "../../hooks/useCspDb";
import { getSlaStatus } from "../../utils/slaWorkingDays";
import { SlaCountdownBadge } from "../../components/shared/SlaCountdownBadge";
import type { ServiceApplication } from "../../types/cspTypes";

export type CspReportMode =
  | "PENDENCY_SLA"
  | "DISPOSAL"
  | "SERVICE_WISE"
  | "OFFICER_PERFORMANCE"
  | "PAYMENTS"
  | "FEEDBACK"
  | "CHARTER_COMPLIANCE";

const META: Record<CspReportMode, { en: string; bn: string }> = {
  PENDENCY_SLA: { en: "Pendency & SLA Report", bn: "অনিষ্পন্ন ও SLA প্রতিবেদন" },
  DISPOSAL: { en: "Disposal Report", bn: "নিষ্পত্তি প্রতিবেদন" },
  SERVICE_WISE: { en: "Service-Wise Report", bn: "সেবাভিত্তিক প্রতিবেদন" },
  OFFICER_PERFORMANCE: { en: "Officer Performance", bn: "কর্মকর্তা কার্যসম্পাদন" },
  PAYMENTS: { en: "Payment Report", bn: "পরিশোধ প্রতিবেদন" },
  FEEDBACK: { en: "Feedback Report", bn: "মতামত প্রতিবেদন" },
  CHARTER_COMPLIANCE: {
    en: "Citizen Charter Compliance",
    bn: "সেবা প্রতিশ্রুতি পরিপালন",
  },
};

const CLOSED_STATUSES = new Set([
  "CERTIFICATE_ISSUED",
  "REJECTED",
  "CLOSED",
  "WITHDRAWN",
]);

interface CspReportsPageProps {
  mode: CspReportMode;
  onNavigate: (to: string) => void;
}

export function CspReportsPage({ mode }: CspReportsPageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useCspDb();
  const meta = META[mode];

  const getServiceName = (id: string) => {
    const s = db.services.find((x) => x.id === id);
    return s ? (isBn ? s.nameBn : s.nameEn) : id;
  };

  const openApps = useMemo(
    () => db.applications.filter((a) => !CLOSED_STATUSES.has(a.status)),
    [db.applications],
  );

  const closedApps = useMemo(
    () => db.applications.filter((a) => CLOSED_STATUSES.has(a.status)),
    [db.applications],
  );

  const overdueCount = useMemo(
    () =>
      openApps.filter((a) => getSlaStatus(a.slaDueDate, a.slaPaused).state === "OVERDUE")
        .length,
    [openApps],
  );

  const serviceSummary = useMemo(() => {
    return db.services.map((srv) => {
      const apps = db.applications.filter((a) => a.serviceId === srv.id);
      const pending = apps.filter((a) => !CLOSED_STATUSES.has(a.status)).length;
      const disposed = apps.length - pending;
      const overdue = apps.filter(
        (a) =>
          !CLOSED_STATUSES.has(a.status) &&
          getSlaStatus(a.slaDueDate, a.slaPaused).state === "OVERDUE",
      ).length;
      const compliance =
        apps.length > 0
          ? Math.round(((apps.length - overdue) / apps.length) * 100)
          : 100;
      return {
        id: srv.id,
        code: srv.code,
        name: isBn ? srv.nameBn : srv.nameEn,
        slaDays: srv.slaWorkingDays,
        total: apps.length,
        pending,
        disposed,
        overdue,
        compliance,
      };
    });
  }, [db.services, db.applications, isBn]);

  const officerSummary = useMemo(() => {
    const map = new Map<
      string,
      { id: string; postId: string; assigned: number; pending: number; completed: number; overdue: number }
    >();
    for (const a of db.applications) {
      const postId = a.assignedOfficerPostId || "UNASSIGNED";
      const curr = map.get(postId) || {
        id: postId,
        postId,
        assigned: 0,
        pending: 0,
        completed: 0,
        overdue: 0,
      };
      curr.assigned += 1;
      if (CLOSED_STATUSES.has(a.status)) {
        curr.completed += 1;
      } else {
        curr.pending += 1;
        if (getSlaStatus(a.slaDueDate, a.slaPaused).state === "OVERDUE") {
          curr.overdue += 1;
        }
      }
      map.set(postId, curr);
    }
    return Array.from(map.values());
  }, [db.applications]);

  const paymentMethodData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of db.payments.filter((x) => x.status === "PAID")) {
      const key = p.method || "OTHER";
      map.set(key, (map.get(key) || 0) + p.totalAmount);
    }
    const palette = ["#1d4ed8", "#0b6e4f", "#f59e0b", "#7c3aed", "#0284c7", "#e11d48"];
    return Array.from(map.entries()).map(([name, value], i) => ({
      name,
      value,
      color: palette[i % palette.length],
    }));
  }, [db.payments]);

  const feedbackRows = useMemo(
    () => db.applications.filter((a) => Boolean(a.feedback)),
    [db.applications],
  );

  const avgRating = useMemo(() => {
    if (feedbackRows.length === 0) return "0.0";
    const sum = feedbackRows.reduce(
      (acc, a) => acc + (a.feedback?.overallRating || 0),
      0,
    );
    return (sum / feedbackRows.length).toFixed(1);
  }, [feedbackRows]);

  const totalCollected = useMemo(
    () =>
      db.payments
        .filter((p) => p.status === "PAID")
        .reduce((acc, p) => acc + p.totalAmount, 0),
    [db.payments],
  );

  const appCols: DataTableColumn<ServiceApplication>[] = [
    {
      key: "trackingNo",
      label: isBn ? "ট্র্যাকিং নম্বর" : "Tracking No",
      accessor: (a) => a.trackingNo,
      render: (a) => (
        <span className="font-bold text-primary tabular-nums">{a.trackingNo}</span>
      ),
    },
    {
      key: "service",
      label: isBn ? "সেবা" : "Service",
      accessor: (a) => getServiceName(a.serviceId),
      render: (a) => <span className="text-xs">{getServiceName(a.serviceId)}</span>,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (a) => a.status,
      render: (a) => (
        <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">
          {a.status.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "submitted",
      label: isBn ? "দাখিল" : "Submitted",
      accessor: (a) => a.submittedAt,
      render: (a) => <span className="tabular-nums text-xs">{a.submittedAt}</span>,
    },
    {
      key: "sla",
      label: isBn ? "সময়সীমা (SLA)" : "SLA",
      accessor: (a) => a.slaDueDate,
      render: (a) => (
        <SlaCountdownBadge
          dueDateIso={a.slaDueDate}
          paused={a.slaPaused}
          language={isBn ? "bn" : "en"}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5 printable-a4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "নাগরিক সেবা" : "Citizen Services" },
          { label: isBn ? "প্রতিবেদন ও তদারকি" : "Reports & Monitoring" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={{
          label: isBn ? "প্রিন্ট রিপোর্ট" : "Print Report",
          icon: Printer,
          onClick: () => window.print(),
        }}
      />

      <KpiGrid>
        <KpiStatCard
          label="Open Applications"
          value={openApps.length}
          subtitle="Active queue"
          colorToken="warning"
          icon={Clock}
          sparklineData={[5, 7, 8, 6, 9, openApps.length]}
        />
        <KpiStatCard
          label="SLA Overdue"
          value={overdueCount}
          subtitle="Needs escalation"
          colorToken="destructive"
          icon={AlertTriangle}
          sparklineData={[2, 3, 2, 4, 3, overdueCount]}
        />
        <KpiStatCard
          label="Disposed Cases"
          value={closedApps.length}
          subtitle="Issued / Rejected / Closed"
          colorToken="success"
          icon={CheckCircle2}
          sparklineData={[2, 3, 4, 5, 6, closedApps.length]}
        />
        <KpiStatCard
          label="Fees Collected"
          value={`৳${totalCollected.toLocaleString()}`}
          subtitle="Settled receipts"
          colorToken="primary"
          icon={Banknote}
          sparklineData={[1000, 2000, 3500, 4000, 5000, totalCollected]}
        />
      </KpiGrid>

      {mode === "PENDENCY_SLA" && (
        <DataTable
          data={openApps}
          columns={appCols}
          searchPlaceholder="Filter open applications..."
          exportFilename="csp-pendency-sla-report"
        />
      )}

      {mode === "DISPOSAL" && (
        <DataTable
          data={closedApps}
          columns={appCols}
          searchPlaceholder="Filter disposed applications..."
          exportFilename="csp-disposal-report"
        />
      )}

      {(mode === "SERVICE_WISE" || mode === "CHARTER_COMPLIANCE") && (
        <div className="space-y-4">
          <ChartCard title={mode === "CHARTER_COMPLIANCE" ? "Charter SLA Compliance (%)" : "Applications by Service"}>
            <BarComparisonChart
              data={serviceSummary.map((s) => ({
                name: s.name.split("(")[0].trim(),
                value: mode === "CHARTER_COMPLIANCE" ? s.compliance : s.total,
              }))}
              seriesLabel={mode === "CHARTER_COMPLIANCE" ? "Compliance %" : "Applications"}
            />
          </ChartCard>
          <DataTable
            data={serviceSummary}
            columns={[
              { key: "code", label: "Code", accessor: (s) => s.code, render: (s) => <span className="font-mono font-bold text-primary">{s.code}</span> },
              { key: "name", label: "Service", accessor: (s) => s.name, render: (s) => <span className="font-bold">{s.name}</span> },
              { key: "sla", label: "Charter SLA", accessor: (s) => s.slaDays, render: (s) => <span className="tabular-nums">{s.slaDays}d</span> },
              { key: "total", label: "Total", accessor: (s) => s.total, render: (s) => <span className="tabular-nums font-bold">{s.total}</span> },
              { key: "pending", label: "Pending", accessor: (s) => s.pending, render: (s) => <span className="tabular-nums">{s.pending}</span> },
              { key: "disposed", label: "Disposed", accessor: (s) => s.disposed, render: (s) => <span className="tabular-nums text-success font-semibold">{s.disposed}</span> },
              {
                key: "compliance",
                label: "Compliance %",
                accessor: (s) => s.compliance,
                render: (s) => (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums ${
                      s.compliance >= 80
                        ? "bg-success/15 text-success"
                        : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {s.compliance}%
                  </span>
                ),
              },
            ]}
            exportFilename={`csp-${mode.toLowerCase()}`}
          />
        </div>
      )}

      {mode === "OFFICER_PERFORMANCE" && (
        <DataTable
          data={officerSummary}
          columns={[
            { key: "postId", label: "Officer Desk / Post", accessor: (o) => o.postId, render: (o) => <span className="font-bold text-primary">{o.postId}</span> },
            { key: "assigned", label: "Assigned", accessor: (o) => o.assigned, render: (o) => <span className="tabular-nums font-bold">{o.assigned}</span> },
            { key: "pending", label: "Pending", accessor: (o) => o.pending, render: (o) => <span className="tabular-nums">{o.pending}</span> },
            { key: "completed", label: "Completed", accessor: (o) => o.completed, render: (o) => <span className="tabular-nums text-success font-bold">{o.completed}</span> },
            { key: "overdue", label: "Overdue", accessor: (o) => o.overdue, render: (o) => <span className={`tabular-nums font-bold ${o.overdue > 0 ? "text-destructive" : "text-muted-foreground"}`}>{o.overdue}</span> },
          ]}
          exportFilename="csp-officer-performance"
        />
      )}

      {mode === "PAYMENTS" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <ChartCard title="Collection by Channel">
            <DonutBreakdownChart data={paymentMethodData} centerLabel="BDT Paid" />
          </ChartCard>
          <div className="lg:col-span-2">
            <DataTable
              data={db.payments}
              columns={[
                { key: "receipt", label: "Receipt", accessor: (p) => p.receiptNo, render: (p) => <span className="font-bold text-primary tabular-nums">{p.receiptNo}</span> },
                { key: "service", label: "Service", accessor: (p) => p.serviceNameEn, render: (p) => <span className="text-xs">{p.serviceNameEn}</span> },
                { key: "method", label: "Method", accessor: (p) => p.method || "—", render: (p) => <span className="text-xs font-semibold">{p.method || "—"}</span> },
                { key: "amount", label: "Total", accessor: (p) => p.totalAmount, render: (p) => <span className="tabular-nums font-extrabold">৳{p.totalAmount.toLocaleString()}</span> },
                { key: "status", label: "Status", accessor: (p) => p.status, render: (p) => <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">{p.status}</span> },
              ]}
              exportFilename="csp-payment-report"
            />
          </div>
        </div>
      )}

      {mode === "FEEDBACK" && (
        <div className="space-y-4">
          <div className="rounded-xl bg-card border border-border/80 p-4 flex items-center gap-3 w-fit">
            <Star className="size-5 text-amber-500 fill-amber-500" />
            <div className="text-xs">
              <div className="text-muted-foreground font-semibold">Average Citizen Rating</div>
              <div className="text-lg font-extrabold text-foreground tabular-nums">
                {avgRating} / 5.0 <span className="text-xs font-normal text-muted-foreground">({feedbackRows.length} reviews)</span>
              </div>
            </div>
          </div>
          <DataTable
            data={feedbackRows}
            columns={[
              { key: "trackingNo", label: "Tracking No", accessor: (a) => a.trackingNo, render: (a) => <span className="font-bold text-primary tabular-nums">{a.trackingNo}</span> },
              { key: "service", label: "Service", accessor: (a) => getServiceName(a.serviceId), render: (a) => <span className="text-xs">{getServiceName(a.serviceId)}</span> },
              {
                key: "rating",
                label: "Rating",
                accessor: (a) => a.feedback?.overallRating || 0,
                render: (a) => (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600 tabular-nums">
                    <Award className="size-3.5" />
                    {a.feedback?.overallRating}/5
                  </span>
                ),
              },
              {
                key: "comment",
                label: "Citizen Comment",
                accessor: (a) => a.feedback?.comment || "—",
                render: (a) => <span className="text-xs text-muted-foreground">{a.feedback?.comment || "—"}</span>,
              },
            ]}
            emptyTitle="No citizen feedback submitted yet"
            exportFilename="csp-feedback-report"
          />
        </div>
      )}

      <PrintMetaFooter classification="REPORT" />
    </div>
  );
}
