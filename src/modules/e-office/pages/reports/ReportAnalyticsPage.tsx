import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Eye, FileSpreadsheet, Printer } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { BarComparisonChart } from "@/components/shared/chart-card/BarComparisonChart";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { StatusPill, type GenericStatus } from "@/components/shared/feedback/StatusPill";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { daysSince } from "@/modules/e-office/utils/slaCalculator";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type ReportMode =
  | "PENDENCY"
  | "DISPOSAL"
  | "DAK"
  | "MOVEMENT"
  | "POTROJARI"
  | "PERFORMANCE";

const REPORT_META: Record<ReportMode, { en: string; bn: string }> = {
  PENDENCY: { en: "Pendency Report (Appendix-29)", bn: "অনিষ্পন্ন প্রতিবেদন (ক্রোড়পত্র-২৯)" },
  DISPOSAL: { en: "Disposal Report", bn: "নিষ্পত্তি প্রতিবেদন" },
  DAK: { en: "Dak Report", bn: "ডাক প্রতিবেদন" },
  MOVEMENT: { en: "Nothi Movement Report", bn: "নথি গতিবিধি প্রতিবেদন" },
  POTROJARI: { en: "Potrojari Report", bn: "পত্রজারি প্রতিবেদন" },
  PERFORMANCE: { en: "Officer & Section Performance", bn: "কর্মকর্তা ও শাখা কর্মদক্ষতা" },
};

interface ReportRow {
  id: string;
  refNo: string;
  title: string;
  holder: string;
  days: number;
  status: GenericStatus;
  extra: string;
}

interface ReportAnalyticsPageProps {
  mode: ReportMode;
  onNavigate: (to: string) => void;
}

export function ReportAnalyticsPage({ mode, onNavigate }: ReportAnalyticsPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const myPostId = DEMO_ROLE_PROFILES[activeRole].postId;
  const { db } = useEOfficeDb();
  const [appendix29Only, setAppendix29Only] = useState(false);
  const [viewing, setViewing] = useState<ReportRow | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const rows = useMemo<ReportRow[]>(() => {
    if (mode === "DAK") {
      return db.daks.map((d) => {
        const masked =
          d.isSealed &&
          d.assignedPostId !== myPostId &&
          !d.ccPostIds.includes(myPostId) &&
          activeRole !== "ADMIN" &&
          activeRole !== "SUPER_ADMIN";
        return {
          id: d.id,
          refNo: d.diaryNo,
          title: masked
            ? isBn
              ? "সিলকৃত / গোপনীয় ডাক"
              : "Sealed / Confidential Correspondence"
            : d.subject,
          holder: findPostHolder(d.assignedPostId)?.nameEn || "Unassigned",
          days: daysSince(d.receivedDate),
          status: d.status,
          extra: `${d.category} • ${d.receiptMode}`,
        };
      });
    }
    if (mode === "POTROJARI") {
      return db.potros.map((p) => ({
        id: p.id,
        refNo: p.smarokNo || p.nothiNo,
        title: p.subject,
        holder: findPostHolder(p.signatoryPostId)?.nameEn || "—",
        days: daysSince(p.updatedAt),
        status: p.status,
        extra: p.potroType.replace(/_/g, " "),
      }));
    }
    if (mode === "PERFORMANCE") {
      return db.postHolders.map((h) => {
        const heldNothis = db.nothis.filter((n) => n.currentHolderPostId === h.postId);
        const avgStay =
          heldNothis.length > 0
            ? Math.round(heldNothis.reduce((s, n) => s + daysSince(n.lastMovedAt), 0) / heldNothis.length)
            : 0;
        const closedCount = heldNothis.filter((n) => n.status === "CLOSED" || n.status === "ARCHIVED").length;
        return {
          id: h.postId,
          refNo: h.postId.toUpperCase(),
          title: isBn ? `${h.nameBn} (${h.designationBn})` : `${h.nameEn} (${h.designationEn})`,
          holder: isBn ? h.sectionNameBn : h.sectionNameEn,
          days: avgStay,
          status: "COMPLETED" as const,
          extra: `Open: ${heldNothis.length - closedCount} • Closed: ${closedCount}`,
        };
      });
    }
    if (mode === "MOVEMENT") {
      const mvs: ReportRow[] = [];
      for (const n of db.nothis) {
        for (const m of n.movements) {
          mvs.push({
            id: m.id,
            refNo: n.nothiNo,
            title: `${m.fromName} → ${m.toName}`,
            holder: m.action,
            days: daysSince(m.createdAt),
            status: n.status,
            extra: m.remark || m.createdAt.slice(0, 10),
          });
        }
      }
      return mvs;
    }
    const base = db.nothis.map((n) => ({
      id: n.id,
      refNo: n.nothiNo,
      title: n.subject,
      holder: findPostHolder(n.currentHolderPostId)?.nameEn || "—",
      days: daysSince(n.lastMovedAt),
      status: n.status,
      extra: `${n.notes.length} note(s)`,
    }));
    if (mode === "PENDENCY") {
      const openOnly = base.filter((r) => r.status !== "CLOSED" && r.status !== "ARCHIVED");
      return appendix29Only ? openOnly.filter((r) => r.days > 30) : openOnly;
    }
    if (mode === "DISPOSAL") {
      return base.filter((r) => r.status === "CLOSED" || r.status === "ARCHIVED");
    }
    return base;
  }, [db, mode, appendix29Only, isBn]);

  const barData = useMemo(() => {
    const sections = db.organogram.filter((o) => o.level === "SECTION").slice(0, 6);
    return sections.map((s) => ({
      name: isBn ? s.nameBn : s.nameEn.replace(" Section", ""),
      value: db.nothis.filter((n) => n.sectionId === s.id).length,
    }));
  }, [db.organogram, db.nothis, isBn]);

  const statusOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.status))).map((s) => ({ value: s, label: s.replace(/_/g, " ") })),
    [rows],
  );
  const holderOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.holder))).map((h) => ({ value: h, label: h })),
    [rows],
  );
  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filters.status && r.status !== filters.status) return false;
      if (filters.holder && r.holder !== filters.holder) return false;
      if (filters.aging === "0-7" && r.days > 7) return false;
      if (filters.aging === "8-15" && (r.days < 8 || r.days > 15)) return false;
      if (filters.aging === "16-30" && (r.days < 16 || r.days > 30)) return false;
      if (filters.aging === "30+" && r.days <= 30) return false;
      return true;
    });
  }, [rows, filters]);

  const donutData = useMemo(() => {
    const open = rows;
    return [
      { name: isBn ? "০–৭ দিন" : "0–7d", value: open.filter((r) => r.days <= 7).length, color: "var(--chart-2)" },
      { name: isBn ? "৮–৩০ দিন" : "8–30d", value: open.filter((r) => r.days > 7 && r.days <= 30).length, color: "var(--chart-3)" },
      { name: isBn ? "৩০+ দিন" : ">30d", value: open.filter((r) => r.days > 30).length, color: "var(--chart-5)" },
    ];
  }, [rows, isBn]);

  const columns: DataTableColumn<ReportRow>[] = [
    { key: "refNo", label: isBn ? "রেফারেন্স নং" : "Reference No", sortable: true, accessor: (r) => r.refNo, render: (r) => <span className="font-semibold text-primary tabular-nums">{r.refNo}</span> },
    { key: "title", label: isBn ? "বিবরণ" : "Subject / Name", sortable: true, accessor: (r) => r.title, render: (r) => <span className="font-bold text-foreground block max-w-[260px] truncate">{r.title}</span> },
    { key: "holder", label: isBn ? "দায়িত্বপ্রাপ্ত / শাখা" : "Holder / Section", accessor: (r) => r.holder, render: (r) => <span>{r.holder}</span> },
    { key: "days", label: isBn ? "দিন" : "Days", sortable: true, accessor: (r) => r.days, render: (r) => <span className="tabular-nums font-bold">{r.days}d</span> },
    { key: "extra", label: isBn ? "তথ্য" : "Detail", accessor: (r) => r.extra, render: (r) => <span className="text-muted-foreground">{r.extra}</span> },
    { key: "status", label: isBn ? "অবস্থা" : "Status", accessor: (r) => r.status, render: (r) => <StatusPill status={r.status} language={language} /> },
  ];

  const meta = REPORT_META[mode];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "প্রতিবেদন ও মনিটরিং" : "Reports & Monitoring" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        secondaryAction={
          mode === "PENDENCY"
            ? {
                label: appendix29Only
                  ? isBn
                    ? "সব দেখান"
                    : "Show All Open"
                  : isBn
                    ? "৩০+ দিন (ক্রোড়পত্র-২৯)"
                    : ">30 Days (Appendix-29)",
                icon: AlertTriangle,
                onClick: () => setAppendix29Only((v) => !v),
              }
            : undefined
        }
        primaryAction={{
          label: isBn ? "প্রিন্ট রিপোর্ট" : "Print Report",
          icon: Printer,
          onClick: () => window.print(),
        }}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiStatCard
          label={isBn ? "মোট রেকর্ড" : "Total Records"}
          value={rows.length}
          colorToken="primary"
          icon={FileSpreadsheet}
          sparklineData={[10, 14, 13, 18, 22, rows.length || 5]}
        />
        <KpiStatCard
          label={isBn ? "নিষ্পত্তির হার" : "Disposal Rate"}
          value={`${Math.round(
            (rows.filter((r) =>
              ["CLOSED", "ARCHIVED", "ISSUED", "COMPLETED", "NO_ACTION"].includes(r.status),
            ).length /
              Math.max(1, rows.length)) *
              100,
          )}%`}
          colorToken="success"
          icon={CheckCircle2}
          sparklineData={[30, 35, 38, 42, 44, 48]}
        />
        <KpiStatCard
          label={isBn ? "গড় সময়" : "Avg. Stay Time"}
          value={`${(
            rows.reduce((s, r) => s + r.days, 0) / Math.max(1, rows.length)
          ).toFixed(1)}d`}
          colorToken="info"
          icon={Clock}
          sparklineData={[12, 11, 10, 9, 8, 8]}
        />
        <KpiStatCard
          label={isBn ? "৩০+ দিন অনিষ্পন্ন" : ">30d Overdue"}
          value={rows.filter((r) => r.days > 30).length}
          colorToken="destructive"
          icon={AlertTriangle}
          sparklineData={[9, 8, 7, 7, 6, 5]}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <ChartCard
          className="xl:col-span-2"
          title={isBn ? "শাখাভিত্তিক তুলনামূলক চিত্র" : "Section-wise Breakdown"}
        >
          <BarComparisonChart data={barData} seriesLabel={isBn ? "সংখ্যা" : "Count"} height={210} />
        </ChartCard>
        <ChartCard title={isBn ? "সময়সীমা বিভাজন" : "Aging Distribution"}>
          <DonutBreakdownChart data={donutData} centerLabel={isBn ? "মোট" : "Total"} height={150} />
        </ChartCard>
      </div>

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Report Rows"}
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
            key: "status",
            label: isBn ? "অবস্থা" : "Status",
            type: "select",
            options: statusOptions,
          },
          {
            key: "holder",
            label: mode === "PERFORMANCE" ? (isBn ? "শাখা" : "Section") : isBn ? "ধারক / পদক্ষেপ" : "Holder / Action",
            type: "select",
            options: holderOptions,
          },
          {
            key: "aging",
            label: isBn ? "অনিষ্পন্ন সময়" : "Aging Bucket",
            type: "select",
            options: [
              { value: "0-7", label: isBn ? "০–৭ দিন" : "0–7 Days" },
              { value: "8-15", label: isBn ? "৮–১৫ দিন" : "8–15 Days" },
              { value: "16-30", label: isBn ? "১৬–৩০ দিন" : "16–30 Days" },
              { value: "30+", label: isBn ? "৩০+ দিন" : ">30 Days" },
            ],
          },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename={`report-${mode.toLowerCase()}`}
        onRowClick={(r) => setViewing(r)}
        rowActions={(r) => (
          <DataTableRowActions
            primary={{ label: isBn ? "দেখুন" : "View", icon: Eye, onClick: () => setViewing(r) }}
          />
        )}
      />

      <ViewModal
        open={Boolean(viewing)}
        onOpenChange={(o) => !o && setViewing(null)}
        eyebrow={isBn ? meta.bn : meta.en}
        title={viewing?.refNo || ""}
        subtitle={viewing?.title}
        badge={viewing ? <StatusPill status={viewing.status} language={language} /> : undefined}
        size="xl"
        footer={
          viewing && (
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
                onClick={() => setViewing(null)}
                className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </button>
              {(mode === "DAK" || mode === "POTROJARI" || mode === "PENDENCY" || mode === "DISPOSAL") && (
                <button
                  type="button"
                  onClick={() => {
                    const dest =
                      mode === "DAK"
                        ? `/e-office/dak/${viewing.id}`
                        : mode === "POTROJARI"
                          ? `/e-office/potro/${viewing.id}`
                          : `/e-office/nothi/${viewing.id}`;
                    setViewing(null);
                    onNavigate(dest);
                  }}
                  className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{isBn ? "পূর্ণাঙ্গ রেকর্ড খুলুন" : "Open Full Record"}</span>
                </button>
              )}
            </>
          )
        }
      >
        {viewing && (() => {
          const dak = mode === "DAK" ? db.daks.find((d) => d.id === viewing.id) : undefined;
          const potro = mode === "POTROJARI" ? db.potros.find((p) => p.id === viewing.id) : undefined;
          const nothi =
            mode === "PENDENCY" || mode === "DISPOSAL"
              ? db.nothis.find((n) => n.id === viewing.id)
              : mode === "MOVEMENT"
                ? db.nothis.find((n) => n.nothiNo === viewing.refNo)
                : undefined;
          const officer =
            mode === "PERFORMANCE"
              ? db.postHolders.find((h) => h.postId === viewing.id)
              : undefined;

          if (dak) {
            const sec = db.organogram.find((o) => o.id === dak.sectionId);
            const holder = findPostHolder(dak.assignedPostId);
            return (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-muted/30 border border-border/75 p-4">
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Category</span><strong>{dak.category}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Receipt Mode</span><strong>{dak.receiptMode.replace(/_/g, " ")}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Priority</span><strong>{dak.priority.replace(/_/g, " ")}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Security</span><strong>{dak.securityLevel}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Received Date</span><strong className="tabular-nums">{dak.receivedDate}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">SLA Due Date</span><strong className="tabular-nums text-destructive">{dak.dueDate}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Section</span><strong>{sec ? (isBn ? sec.nameBn : sec.nameEn) : "—"}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Tracking ID</span><strong className="tabular-nums text-primary">{dak.trackingNo || "—"}</strong></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Sender Information</span>
                    <div className="font-bold text-foreground">{dak.senderName}</div>
                    <div className="text-muted-foreground">{dak.senderOrg}</div>
                    {dak.senderContact && <div className="text-muted-foreground tabular-nums">Contact: {dak.senderContact}</div>}
                    {dak.originalRefNo && <div className="text-muted-foreground tabular-nums">Ref: {dak.originalRefNo}</div>}
                  </div>
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Assigned Officer</span>
                    <div className="font-bold text-foreground">{holder ? holder.nameEn : "Unassigned"}</div>
                    <div className="text-muted-foreground">{holder ? holder.designationEn : "Central Registry Queue"}</div>
                    {dak.linkedNothiId && <div className="text-primary font-semibold">Linked Nothi: {db.nothis.find((n) => n.id === dak.linkedNothiId)?.nothiNo}</div>}
                  </div>
                </div>
                {dak.remarks && (
                  <div className="rounded-lg bg-muted/25 border border-border/70 p-3.5">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">Remarks</span>
                    <p className="text-foreground">{dak.remarks}</p>
                  </div>
                )}
                <div className="rounded-lg bg-card border border-border/75 p-4 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Attachments ({dak.attachments.length})</span>
                  {dak.attachments.length === 0 ? (
                    <div className="text-muted-foreground">No files attached.</div>
                  ) : (
                    dak.attachments.map((att) => (
                      <div key={att.id} className="flex justify-between gap-2 py-1 border-b border-border/50 last:border-0">
                        <span className="font-semibold text-foreground">{att.name}</span>
                        <span className="text-muted-foreground tabular-nums">{(att.sizeBytes / 1024).toFixed(0)} KB</span>
                      </div>
                    ))
                  )}
                </div>
                {dak.movements.length > 0 && (
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Movement History ({dak.movements.length})</span>
                    {dak.movements.map((m) => (
                      <div key={m.id} className="flex justify-between gap-2 py-1 border-b border-border/50 last:border-0">
                        <span><strong>{m.fromName}</strong> → <strong>{m.toName}</strong> ({m.action})</span>
                        <span className="text-muted-foreground tabular-nums">{m.createdAt.slice(0, 10)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          if (potro) {
            const sig = findPostHolder(potro.signatoryPostId);
            return (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-muted/30 border border-border/75 p-4">
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Potro Type</span><strong>{potro.potroType.replace(/_/g, " ")}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Language</span><strong>{potro.language === "bn" ? "Bangla" : "English"}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Version</span><strong className="tabular-nums">v{potro.version}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Read Receipts</span><strong className="tabular-nums">{potro.readByPostIds.length} / {db.postHolders.length}</strong></div>
                  <div className="col-span-2"><span className="text-[10px] uppercase font-bold text-muted-foreground block">Parent Nothi</span><strong className="tabular-nums text-primary">{potro.nothiNo}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Issue Date</span><strong className="tabular-nums">{potro.issueDateIso || "Draft"}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Signatory</span><strong>{sig ? sig.nameEn : "—"}</strong></div>
                </div>
                <div className="rounded-lg bg-card border border-border/75 p-4 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Letter Body Summary</span>
                  <p className="leading-relaxed whitespace-pre-wrap text-foreground">
                    {potro.bodyHtml.replace(/<\/p>\s*<p>/gi, "\n\n").replace(/<[^>]*>/g, "")}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Recipients (TO: {potro.recipientsTo.length})</span>
                    {potro.recipientsTo.map((r) => (
                      <div key={r.id} className="text-foreground">{r.name}{r.organization ? ` • ${r.organization}` : ""}</div>
                    ))}
                  </div>
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Dispatch Logs ({potro.dispatchLogs.length})</span>
                    {potro.dispatchLogs.length === 0 ? (
                      <div className="text-muted-foreground">Not dispatched yet.</div>
                    ) : (
                      potro.dispatchLogs.map((dl) => (
                        <div key={dl.id} className="flex justify-between gap-2">
                          <span>{dl.channel} • {dl.recipientName}</span>
                          <strong className="text-primary">{dl.status}</strong>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          }

          if (nothi) {
            const sec = db.organogram.find((o) => o.id === nothi.sectionId);
            const holder = findPostHolder(nothi.currentHolderPostId);
            const creator = findPostHolder(nothi.createdByPostId);
            return (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-muted/30 border border-border/75 p-4">
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Type</span><strong className="text-primary">{nothi.nothiType}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Section</span><strong>{sec ? sec.nameEn : "—"}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Priority</span><strong>{nothi.priority.replace(/_/g, " ")}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Security</span><strong>{nothi.securityLevel}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Current Holder</span><strong>{holder ? holder.nameEn : "—"}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Created By</span><strong>{creator ? creator.nameEn : "—"}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Created</span><strong className="tabular-nums">{nothi.createdAt.slice(0, 10)}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Days Pending</span><strong className="tabular-nums text-destructive">{viewing.days}d</strong></div>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-primary tabular-nums">{nothi.notes.length}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Notes</div></div>
                  <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-foreground tabular-nums">{nothi.linkedDakIds.length}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Linked Daks</div></div>
                  <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-emerald-600 tabular-nums">{nothi.potroIds.length}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Linked Potros</div></div>
                </div>
                {nothi.notes.length > 0 && (
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Latest Note Paragraphs</span>
                    {nothi.notes.slice(-3).map((nt) => (
                      <div key={nt.id} className="rounded-md bg-muted/30 p-2.5 space-y-1">
                        <div className="flex justify-between gap-2 text-[10.5px]">
                          <strong>#{nt.paragraphNo} • {nt.authorName}</strong>
                          <span className="text-muted-foreground tabular-nums">{nt.createdAt.slice(0, 10)}</span>
                        </div>
                        <p className="text-foreground">{nt.contentHtml}</p>
                        {nt.decisionReason && <div className="text-[10.5px] text-primary font-semibold">Decision: {nt.decision} — {nt.decisionReason}</div>}
                      </div>
                    ))}
                  </div>
                )}
                {nothi.movements.length > 0 && (
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1.5">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Movement History ({nothi.movements.length})</span>
                    {nothi.movements.map((m) => (
                      <div key={m.id} className="flex justify-between gap-2 py-1 border-b border-border/50 last:border-0">
                        <span><strong>{m.fromName}</strong> → <strong>{m.toName}</strong> ({m.action})</span>
                        <span className="text-muted-foreground tabular-nums">{m.createdAt.slice(0, 10)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          if (officer) {
            const heldNothis = db.nothis.filter((n) => n.currentHolderPostId === officer.postId);
            const openDaks = db.daks.filter((d) => d.assignedPostId === officer.postId && d.status !== "CLOSED" && d.status !== "NO_ACTION");
            const tasks = db.actionPoints.filter((a) => a.responsiblePostId === officer.postId && a.status !== "COMPLETED");
            return (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg bg-muted/30 border border-border/75 p-4">
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Designation</span><strong>{officer.designationEn}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Section</span><strong>{officer.sectionNameEn}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Role</span><strong className="text-primary">{officer.role}</strong></div>
                  <div className="col-span-2"><span className="text-[10px] uppercase font-bold text-muted-foreground block">Email</span><strong>{officer.email}</strong></div>
                  <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Avg. Stay</span><strong className="tabular-nums">{viewing.days}d</strong></div>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-primary tabular-nums">{heldNothis.length}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Held Nothis</div></div>
                  <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-amber-600 tabular-nums">{openDaks.length}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Open Daks</div></div>
                  <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-rose-600 tabular-nums">{tasks.length}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Pending Tasks</div></div>
                </div>
              </div>
            );
          }

          return (
            <div className="rounded-lg bg-card border border-border/80 p-4 grid grid-cols-2 gap-3 text-xs">
              <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Holder / Section</span><strong>{viewing.holder}</strong></div>
              <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Days</span><strong className="tabular-nums">{viewing.days}d</strong></div>
              <div className="col-span-2"><span className="text-[10px] uppercase font-bold text-muted-foreground block">Summary</span><span>{viewing.extra}</span></div>
            </div>
          );
        })()}
      </ViewModal>
    </div>
  );
}
