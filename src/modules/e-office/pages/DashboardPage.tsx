import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowRight,
  BellRing,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  Flame,
  Inbox,
  MessageSquareMore,
  Send,
  ShieldAlert,
  Timer,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { KpiGrid } from "@/components/shared/stat-card/KpiGrid";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { AreaTrendChart } from "@/components/shared/chart-card/AreaTrendChart";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import { BarComparisonChart } from "@/components/shared/chart-card/BarComparisonChart";
import {
  PriorityBadge,
  type PriorityLevel,
} from "@/components/shared/feedback/PriorityBadge";
import { isDakMaskedForUser } from "@/modules/e-office/utils/delegation";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import {
  TREND_SERIES_BY_RANGE,
  WING_SECTIONS,
  type DateRangeKey,
  type ScopeKey,
  type StuckQueueRow,
} from "@/modules/e-office/data/dashboardMock";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { daysSince } from "@/modules/e-office/utils/slaCalculator";
import { toBanglaDigits } from "@/lib/formatters/banglaDigits";
import { useAppStore } from "@/stores/useAppStore";

interface DashboardPageProps {
  onNavigate: (to: string) => void;
}

const CHANNEL_LABELS: Record<string, { en: string; bn: string; color: string }> = {
  D_NOTHI: { en: "D-Nothi", bn: "ডি-নথি", color: "bg-primary" },
  PORTAL: { en: "Citizen Portal", bn: "নাগরিক পোর্টাল", color: "bg-emerald-500" },
  EMAIL: { en: "Email", bn: "ইমেইল", color: "bg-sky-500" },
  POST: { en: "Postal", bn: "ডাকযোগে", color: "bg-amber-500" },
  HAND: { en: "By Hand", bn: "বাহক মারফত", color: "bg-violet-500" },
  COURIER: { en: "Courier", bn: "কুরিয়ার", color: "bg-rose-500" },
};

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { activeRole, language } = useAppStore();
  const { db } = useEOfficeDb();
  const isBn = language === "bn";
  const canFilterSection =
    activeRole === "SUPER_ADMIN" || activeRole === "ADMIN" || activeRole === "AUTH" || activeRole === "AUD";

  const [dateRange, setDateRange] = useState<DateRangeKey>("30d");
  const [chartRange, setChartRange] = useState<"30d" | "90d" | "1y">("30d");
  const [sectionId, setSectionId] = useState<string>("ALL");
  const [priority, setPriority] = useState<PriorityLevel | "ALL">("ALL");
  const [viewingRow, setViewingRow] = useState<StuckQueueRow | null>(null);
  const [agendaTab, setAgendaTab] = useState<"MEETINGS" | "ACTIONS">("MEETINGS");
  const [scope, setScope] = useState<ScopeKey>(
    activeRole === "SUPER_ADMIN" || activeRole === "ADMIN" || activeRole === "AUTH" || activeRole === "AUD"
      ? "FULL_OFFICE"
      : activeRole === "SO"
        ? "MY_SECTION"
        : "MY_DESK",
  );

  const activeUserPost = useMemo(
    () => db.postHolders.find((p) => p.role === activeRole) || db.postHolders[0],
    [db.postHolders, activeRole],
  );

  const scopedNothis = useMemo(() => {
    return db.nothis.filter((n) => {
      if (scope === "MY_DESK" && n.currentHolderPostId !== activeUserPost.postId)
        return false;
      if (scope === "MY_SECTION" && n.sectionId !== activeUserPost.sectionId)
        return false;
      if (sectionId !== "ALL" && n.sectionId !== sectionId) return false;
      if (priority !== "ALL" && n.priority !== priority) return false;
      return true;
    });
  }, [db.nothis, scope, activeUserPost, sectionId, priority]);

  const scopedDaks = useMemo(() => {
    return db.daks.filter((d) => {
      if (scope === "MY_DESK" && d.assignedPostId !== activeUserPost.postId)
        return false;
      if (scope === "MY_SECTION" && d.sectionId !== activeUserPost.sectionId)
        return false;
      if (sectionId !== "ALL" && d.sectionId !== sectionId) return false;
      if (priority !== "ALL" && d.priority !== priority) return false;
      return true;
    });
  }, [db.daks, scope, activeUserPost, sectionId, priority]);

  const openItems = useMemo(() => {
    const openNothis = scopedNothis
      .filter((n) => n.status !== "CLOSED" && n.status !== "ARCHIVED")
      .map((n) => ({
        id: n.id,
        refNo: n.nothiNo,
        itemType: "NOTHI" as const,
        subjectEn: n.subject,
        subjectBn: n.subject,
        sectionId: n.sectionId,
        daysStuck: daysSince(n.lastMovedAt),
        priority: n.priority,
        holderPostId: n.currentHolderPostId,
        to: `/e-office/nothi/${n.id}`,
      }));

    const openDaks = scopedDaks
      .filter(
        (d) =>
          d.status !== "CLOSED" &&
          d.status !== "NO_ACTION" &&
          d.status !== "IN_NOTHI",
      )
      .map((d) => ({
        id: d.id,
        refNo: d.diaryNo,
        itemType: "DAK" as const,
        subjectEn: d.subject,
        subjectBn: d.subject,
        sectionId: d.sectionId || "sec-reg",
        daysStuck: daysSince(d.receivedDate),
        priority: d.priority,
        holderPostId: d.assignedPostId,
        to: `/e-office/dak/${d.id}`,
      }));

    return [...openNothis, ...openDaks];
  }, [scopedNothis, scopedDaks]);

  const kpis = useMemo(() => {
    const urgentCount = openItems.filter(
      (i) =>
        i.priority === "TOP_PRIORITY" ||
        i.priority === "IMMEDIATE" ||
        i.priority === "URGENT",
    ).length;
    const overdueCount = openItems.filter((i) => i.daysStuck > 30).length;
    const awaitingJariCount = db.potros.filter(
      (p) => p.status === "APPROVED_AWAITING_JARI",
    ).length;
    const approvalCount =
      scopedNothis.filter((n) => n.status === "AWAITING_APPROVAL").length +
      db.potros.filter((p) => p.status === "AWAITING_APPROVAL").length;
    const disposedCount =
      scopedNothis.filter((n) => n.status === "CLOSED" || n.status === "ARCHIVED")
        .length +
      scopedDaks.filter((d) => d.status === "CLOSED" || d.status === "NO_ACTION")
        .length;
    const avg =
      openItems.length > 0
        ? (
            openItems.reduce((sum, i) => sum + i.daysStuck, 0) / openItems.length
          ).toFixed(1)
        : "0.0";

    return {
      pending: openItems.length,
      urgent: urgentCount,
      overdue: overdueCount,
      awaitingApproval: approvalCount,
      awaitingJari: awaitingJariCount,
      disposed: disposedCount,
      avgDays: avg,
      unassignedDaks: db.daks.filter((d) => d.status === "UNASSIGNED").length,
      citizenDaks: scopedDaks.filter((d) => d.category === "CITIZEN").length,
      officialDaks: scopedDaks.filter((d) => d.category === "OFFICIAL").length,
    };
  }, [openItems, scopedNothis, scopedDaks, db.potros, db.daks]);

  const trendData = useMemo(() => {
    const base = TREND_SERIES_BY_RANGE[chartRange];
    const ratio = scope === "MY_DESK" ? 0.25 : scope === "MY_SECTION" ? 0.55 : 1;
    return base.map((pt) => ({
      label: pt.label,
      inflow: Math.max(1, Math.round(pt.inflow * ratio)),
      disposed: Math.max(1, Math.round(pt.disposed * ratio)),
    }));
  }, [chartRange, scope]);

  const agingData = useMemo(
    () => [
      {
        name: isBn ? "০–৩ দিন" : "0–3 Days",
        value: openItems.filter((i) => i.daysStuck <= 3).length,
        color: "var(--chart-2)",
      },
      {
        name: isBn ? "৪–৭ দিন" : "4–7 Days",
        value: openItems.filter((i) => i.daysStuck >= 4 && i.daysStuck <= 7).length,
        color: "var(--chart-1)",
      },
      {
        name: isBn ? "৮–১৫ দিন" : "8–15 Days",
        value: openItems.filter((i) => i.daysStuck >= 8 && i.daysStuck <= 15)
          .length,
        color: "var(--chart-3)",
      },
      {
        name: isBn ? "১৬–৩০ দিন" : "16–30 Days",
        value: openItems.filter((i) => i.daysStuck >= 16 && i.daysStuck <= 30)
          .length,
        color: "var(--chart-4)",
      },
      {
        name: isBn ? "৩০+ দিন" : ">30 Days",
        value: openItems.filter((i) => i.daysStuck > 30).length,
        color: "var(--chart-5)",
      },
    ],
    [openItems, isBn],
  );

  const sectionData = useMemo(() => {
    const sections = db.organogram.filter((o) => o.level === "SECTION").slice(0, 6);
    return sections.map((s) => ({
      name: isBn ? s.nameBn : s.nameEn.replace(" Section", ""),
      value:
        db.nothis.filter(
          (n) =>
            n.sectionId === s.id &&
            n.status !== "CLOSED" &&
            n.status !== "ARCHIVED",
        ).length +
        db.daks.filter(
          (d) =>
            d.sectionId === s.id &&
            d.status !== "CLOSED" &&
            d.status !== "NO_ACTION" &&
            d.status !== "IN_NOTHI",
        ).length,
    }));
  }, [db.organogram, db.nothis, db.daks, isBn]);

  const filteredQueue = useMemo<StuckQueueRow[]>(() => {
    return [...openItems]
      .sort((a, b) => b.daysStuck - a.daysStuck)
      .slice(0, 6)
      .map((item) => {
        const sec = db.organogram.find((o) => o.id === item.sectionId);
        const holder = findPostHolder(item.holderPostId);
        return {
          id: item.id,
          refNo: item.refNo,
          itemType: item.itemType,
          subjectEn: item.subjectEn,
          subjectBn: item.subjectBn,
          sectionId: item.sectionId,
          sectionEn: sec?.nameEn || "Central Registry",
          sectionBn: sec?.nameBn || "কেন্দ্রীয় রেজিস্ট্রি",
          holderNameEn: holder?.nameEn || "Unassigned",
          holderNameBn: holder?.nameBn || "অবন্টিত",
          holderPostEn: holder?.designationEn || "Registry Queue",
          holderPostBn: holder?.designationBn || "রেজিস্ট্রি তালিকা",
          daysStuck: item.daysStuck,
          priority: item.priority,
          to: item.to,
        };
      });
  }, [openItems, db.organogram]);

  // --- NEW: Potro & Dispatch Pipeline ---
  const potroPipeline = useMemo(() => {
    const total = Math.max(1, db.potros.length);
    return [
      {
        key: "DRAFT",
        labelEn: "Drafts",
        labelBn: "খসড়া পত্র",
        count: db.potros.filter((p) => p.status === "DRAFT").length,
        bar: "bg-slate-400",
        to: "/e-office/potro/drafts",
      },
      {
        key: "RETURNED",
        labelEn: "Returned for Revision",
        labelBn: "সংশোধনের জন্য ফেরত",
        count: db.potros.filter((p) => p.status === "RETURNED").length,
        bar: "bg-rose-500",
        to: "/e-office/potro/drafts",
      },
      {
        key: "AWAITING_APPROVAL",
        labelEn: "Awaiting Approval",
        labelBn: "অনুমোদনের অপেক্ষায়",
        count: db.potros.filter((p) => p.status === "AWAITING_APPROVAL").length,
        bar: "bg-amber-500",
        to: "/e-office/potro/awaiting-approval",
      },
      {
        key: "APPROVED_AWAITING_JARI",
        labelEn: "Approved — Ready for Jari",
        labelBn: "জারির অপেক্ষায়",
        count: db.potros.filter((p) => p.status === "APPROVED_AWAITING_JARI")
          .length,
        bar: "bg-sky-500",
        to: "/e-office/potro/awaiting-jari",
      },
      {
        key: "ISSUED",
        labelEn: "Issued (Potrojari)",
        labelBn: "জারিকৃত পত্র",
        count: db.potros.filter((p) => p.status === "ISSUED").length,
        bar: "bg-emerald-500",
        to: "/e-office/potro/issued",
      },
    ].map((item) => ({
      ...item,
      pct: Math.round((item.count / total) * 100),
    }));
  }, [db.potros]);

  const followUpCount = useMemo(
    () =>
      db.potros.filter(
        (p) => p.status === "ISSUED" && Boolean(p.expectedReplyDate),
      ).length,
    [db.potros],
  );

  // --- NEW: Dak Channel Breakdown ---
  const dakChannels = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of db.daks) {
      counts[d.receiptMode] = (counts[d.receiptMode] || 0) + 1;
    }
    const maxVal = Math.max(1, ...Object.values(counts));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([mode, count]) => ({
        mode,
        count,
        pct: Math.round((count / maxVal) * 100),
        meta: CHANNEL_LABELS[mode] || {
          en: mode,
          bn: mode,
          color: "bg-primary",
        },
      }));
  }, [db.daks]);

  // --- NEW: Officer Workload ---
  const officerWorkload = useMemo(() => {
    const rows = db.postHolders.map((p) => {
      const activeNothis = db.nothis.filter(
        (n) =>
          n.currentHolderPostId === p.postId &&
          n.status !== "CLOSED" &&
          n.status !== "ARCHIVED",
      ).length;
      const activeDaks = db.daks.filter(
        (d) =>
          d.assignedPostId === p.postId &&
          d.status !== "CLOSED" &&
          d.status !== "NO_ACTION" &&
          d.status !== "IN_NOTHI",
      ).length;
      const activeTasks = db.actionPoints.filter(
        (a) => a.responsiblePostId === p.postId && a.status !== "COMPLETED",
      ).length;
      return {
        ...p,
        activeNothis,
        activeDaks,
        activeTasks,
        totalLoad: activeNothis + activeDaks,
      };
    });
    const maxLoad = Math.max(1, ...rows.map((r) => r.totalLoad));
    return rows
      .sort((a, b) => b.totalLoad - a.totalLoad)
      .map((r) => ({ ...r, pct: Math.round((r.totalLoad / maxLoad) * 100) }));
  }, [db.postHolders, db.nothis, db.daks, db.actionPoints]);

  // --- NEW: Upcoming Meetings, Action Points, Audit Activity & Compliance Strip ---
  const upcomingMeetings = useMemo(
    () =>
      db.meetings
        .filter((m) => m.status === "UPCOMING" || m.status === "NOTICE_ISSUED")
        .sort((a, b) => a.meetingDate.localeCompare(b.meetingDate))
        .slice(0, 5),
    [db.meetings],
  );

  const priorityActions = useMemo(() => {
    const weight: Record<string, number> = {
      OVERDUE: 0,
      IN_PROGRESS: 1,
      PENDING: 2,
    };
    return db.actionPoints
      .filter((a) => a.status !== "COMPLETED")
      .sort(
        (a, b) =>
          (weight[a.status] ?? 9) - (weight[b.status] ?? 9) ||
          a.deadline.localeCompare(b.deadline),
      )
      .slice(0, 5);
  }, [db.actionPoints]);

  const overdueActionCount = useMemo(
    () => db.actionPoints.filter((a) => a.status === "OVERDUE").length,
    [db.actionPoints],
  );

  const recentActivity = useMemo(() => db.auditLogs.slice(0, 6), [db.auditLogs]);

  const complianceCounts = useMemo(
    () => ({
      pendingUo: db.uoNotes.filter((u) => u.status === "PENDING").length,
      dueReview: db.archives.filter((a) => a.status === "DUE_FOR_REVIEW").length,
      activeDelegations: db.delegations.filter((d) => d.active).length,
      pendingDestruction: db.destructions.filter((d) => d.status === "PENDING")
        .length,
    }),
    [db.uoNotes, db.archives, db.delegations, db.destructions],
  );

  const initialsOf = (name: string) =>
    name
      .replace(/^(Dr\.|Md\.|Engr\.)\s*/i, "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase();

  const fmt = (n: number) => (isBn ? toBanglaDigits(n) : String(n));

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto">
      {/* Clean Single-Row Filter & Scope Toolbar */}
      <div className="rounded-lg bg-card border border-border/75 px-4 py-2.5 shadow-xs flex flex-wrap items-center gap-2.5 justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-foreground pr-2.5 border-r border-border/70">
            <CalendarDays className="size-3.5 text-primary" />
            <span>{isBn ? "ড্যাশবোর্ড ফিল্টার" : "Filters"}</span>
          </div>

          <select
            value={dateRange}
            onChange={(e) => {
              const v = e.target.value as DateRangeKey;
              setDateRange(v);
              if (v !== "7d") setChartRange(v);
            }}
            aria-label="Date Range"
            className="h-8.5 px-2.5 rounded-lg bg-muted/55 border border-border/70 text-[11px] font-semibold text-foreground outline-none focus:border-primary"
          >
            <option value="7d">{isBn ? "গত ৭ দিন" : "Last 7 Days"}</option>
            <option value="30d">{isBn ? "গত ৩০ দিন" : "Last 30 Days"}</option>
            <option value="90d">{isBn ? "গত ৯০ দিন" : "Last 90 Days"}</option>
            <option value="1y">{isBn ? "গত ১ বছর" : "Last 1 Year"}</option>
          </select>

          {canFilterSection && (
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              aria-label="Wing or Section"
              className="h-8.5 px-2.5 rounded-lg bg-muted/55 border border-border/70 text-[11px] font-semibold text-foreground outline-none focus:border-primary"
            >
              {WING_SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {isBn ? s.labelBn : s.labelEn}
                </option>
              ))}
            </select>
          )}

          <select
            value={priority}
            onChange={(e) =>
              setPriority(e.target.value as PriorityLevel | "ALL")
            }
            aria-label="Priority"
            className="h-8.5 px-2.5 rounded-lg bg-muted/55 border border-border/70 text-[11px] font-semibold text-foreground outline-none focus:border-primary"
          >
            <option value="ALL">
              {isBn ? "সকল অগ্রাধিকার" : "All Priorities"}
            </option>
            <option value="TOP_PRIORITY">
              {isBn ? "সর্বোচ্চ অগ্রাধিকার" : "Top Priority"}
            </option>
            <option value="IMMEDIATE">
              {isBn ? "অবিলম্বে" : "Immediate"}
            </option>
            <option value="URGENT">{isBn ? "জরুরি" : "Urgent"}</option>
            <option value="REMINDER">{isBn ? "তাগিদপত্র" : "Reminder"}</option>
            <option value="ORDINARY">{isBn ? "সাধারণ" : "Ordinary"}</option>
          </select>
        </div>

        {/* Scope Toggle */}
        <div className="inline-flex items-center rounded-lg bg-muted/65 p-0.5 border border-border/60">
          {(
            [
              { key: "MY_DESK", en: "My Desk", bn: "আমার ডেস্ক" },
              { key: "MY_SECTION", en: "My Section", bn: "আমার শাখা" },
              { key: "FULL_OFFICE", en: "Full Office", bn: "সম্পূর্ণ অফিস" },
            ] as { key: ScopeKey; en: string; bn: string }[]
          ).map((item) => {
            const isActive = scope === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setScope(item.key)}
                className={`px-3 py-1.5 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                  isActive
                    ? "bg-card text-primary shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isBn ? item.bn : item.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 1 — 6 KPI Stat Cards */}
      <KpiGrid>
        <KpiStatCard
          label={isBn ? "ডেস্কে অনিষ্পন্ন" : "Pending on Desk"}
          value={kpis.pending}
          subtitle={
            isBn
              ? `দাপ্তরিক ${fmt(kpis.officialDaks)} • নাগরিক ${fmt(kpis.citizenDaks)}`
              : `Official ${kpis.officialDaks} • Citizen ${kpis.citizenDaks}`
          }
          delta="+4.2%"
          trend="up"
          colorToken="primary"
          icon={Inbox}
          sparklineData={[18, 22, 19, 25, 24, 28, 26, 30]}
          onClick={() => onNavigate("/e-office/my-desk/inbox")}
        />
        <KpiStatCard
          label={isBn ? "জরুরি / সর্বোচ্চ" : "Urgent / Top Priority"}
          value={kpis.urgent}
          subtitle={isBn ? "তাৎক্ষণিক নিষ্পত্তি" : "Needs fast action"}
          delta={`${fmt(kpis.unassignedDaks)} new`}
          trend="down"
          colorToken="rose"
          icon={Flame}
          sparklineData={[5, 8, 6, 9, 7, 11, 10, 12]}
          onClick={() => onNavigate("/e-office/dak/unassigned")}
        />
        <KpiStatCard
          label={isBn ? "মেয়াদোত্তীর্ণ (>৩০ দিন)" : "SLA Overdue / >30d"}
          value={kpis.overdue}
          subtitle={isBn ? "ক্রোড়পত্র-২৯ তালিকা" : "Appendix-29 queue"}
          delta="-11%"
          trend="up"
          colorToken="destructive"
          icon={AlertTriangle}
          sparklineData={[14, 13, 12, 14, 11, 10, 10, 9]}
          onClick={() => onNavigate("/e-office/reports/pendency")}
        />
        <KpiStatCard
          label={isBn ? "অনুমোদনের অপেক্ষায়" : "Awaiting Approval"}
          value={kpis.awaitingApproval}
          subtitle={
            isBn
              ? `পত্রজারি প্রস্তুত: ${fmt(kpis.awaitingJari)}`
              : `Ready for Jari: ${kpis.awaitingJari}`
          }
          delta={`+${fmt(kpis.awaitingJari)}`}
          trend="up"
          colorToken="warning"
          icon={FileCheck2}
          sparklineData={[12, 15, 13, 16, 19, 17, 21, 24]}
          onClick={() => onNavigate("/e-office/my-desk/awaiting-approval")}
        />
        <KpiStatCard
          label={isBn ? "এই মাসে নিষ্পত্তি" : "Disposed This Month"}
          value={kpis.disposed}
          subtitle={isBn ? "সম্পন্ন নথি ও ডাক" : "Closed & archived"}
          delta="+14.8%"
          trend="up"
          colorToken="success"
          icon={CheckCircle2}
          sparklineData={[28, 34, 38, 42, 46, 51, 55, 62]}
          onClick={() => onNavigate("/e-office/reports/disposal")}
        />
        <KpiStatCard
          label={isBn ? "গড় নিষ্পত্তি সময়" : "Avg. Disposal Time"}
          value={`${isBn ? toBanglaDigits(kpis.avgDays) : kpis.avgDays} ${isBn ? "দিন" : "Days"}`}
          subtitle={isBn ? "লক্ষ্যমাত্রা: ৫ দিন" : "Target: ≤ 5.0 Days"}
          delta="-0.4d"
          trend="up"
          colorToken="info"
          icon={Timer}
          sparklineData={[4.8, 4.5, 4.2, 4.0, 3.9, 3.7, 3.6, 3.4]}
          onClick={() => onNavigate("/e-office/reports/movement")}
        />
      </KpiGrid>
      <div className="-mt-2 text-right text-[10px] font-medium text-muted-foreground">
        {isBn
          ? "* সংখ্যাগুলো লাইভ রেকর্ড থেকে গণনা করা; ট্রেন্ড ডেল্টা ও স্পার্কলাইন ডেমো বেসলাইন।"
          : "* Counts are computed live from records; trend deltas & sparklines use demo baseline data."}
      </div>

      {/* Row 2 — Trend & Aging Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <ChartCard
          className="xl:col-span-2"
          title={
            isBn
              ? "ডাক ও নথি আগমন বনাম নিষ্পত্তি প্রবণতা"
              : "Dak & Nothi Inflow vs. Disposal Trend"
          }
          subtitle={
            isBn
              ? "সময়ের সাথে প্রাপ্ত ও নিষ্পত্তিকৃত নথির তুলনামূলক চিত্র"
              : "Received items compared with completed disposals over time"
          }
          tabs={[
            { key: "30d", label: "30d" },
            { key: "90d", label: "90d" },
            { key: "1y", label: "1y" },
          ]}
          activeTab={chartRange}
          onTabChange={(k) => setChartRange(k as "30d" | "90d" | "1y")}
        >
          <AreaTrendChart
            data={trendData}
            inflowLabel={isBn ? "আগমন" : "Inflow"}
            disposedLabel={isBn ? "নিষ্পত্তি" : "Disposed"}
            height={230}
          />
        </ChartCard>

        <ChartCard
          title={isBn ? "অনিষ্পন্ন সময়ের বিভাজন" : "Pendency Aging Breakdown"}
          subtitle={
            isBn
              ? "কত দিন ধরে ফাইলগুলো অনিষ্পন্ন রয়েছে"
              : "Distribution of open items by days pending"
          }
        >
          <DonutBreakdownChart
            data={agingData}
            centerLabel={isBn ? "মোট অনিষ্পন্ন" : "Total Open"}
            height={160}
          />
        </ChartCard>
      </div>

      {/* Row 3 — Section Bar Chart & Oldest Stuck Files Queue */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <ChartCard
          title={
            isBn ? "শাখাভিত্তিক অনিষ্পন্ন ফাইল" : "Section-wise Pending Files"
          }
          subtitle={
            isBn ? "শীর্ষ ৬টি শাখার বর্তমান অবস্থা" : "Top 6 sections by active queue"
          }
        >
          <BarComparisonChart
            data={sectionData}
            seriesLabel={isBn ? "অনিষ্পন্ন" : "Pending"}
            height={240}
          />
        </ChartCard>

        <div className="xl:col-span-2 rounded-lg bg-card border border-border/75 shadow-xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-[13px] font-bold tracking-tight text-foreground truncate">
                {isBn
                  ? "সর্বোচ্চ সময় আটকে থাকা ও জরুরি ফাইল"
                  : "Oldest Stuck Files & Urgent Queue"}
              </h3>
              <p className="text-[10.5px] text-muted-foreground mt-0.5 truncate">
                {isBn
                  ? "অগ্রাধিকার ভিত্তিতে দ্রুত পদক্ষেপের জন্য তালিকাভুক্ত"
                  : "Prioritized bottlenecks requiring immediate officer attention"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/e-office/reports/pendency")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer shrink-0"
            >
              <span>{isBn ? "সব দেখুন" : "View All"}</span>
              <ArrowRight className="size-3" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs whitespace-nowrap">
              <thead className="bg-muted/45 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border/70">
                <tr>
                  <th className="px-4 py-2.5 text-left">
                    {isBn ? "নথি / ডাক নম্বর" : "Nothi / Dak No"}
                  </th>
                  <th className="px-3 py-2.5 text-left">
                    {isBn ? "বিষয়" : "Subject"}
                  </th>
                  <th className="px-3 py-2.5 text-left">
                    {isBn ? "বর্তমান ধারক" : "Current Holder"}
                  </th>
                  <th className="px-3 py-2.5 text-center">
                    {isBn ? "দিন" : "Days"}
                  </th>
                  <th className="px-3 py-2.5 text-left">
                    {isBn ? "অগ্রাধিকার" : "Priority"}
                  </th>
                  <th className="px-4 py-2.5 text-right">
                    {isBn ? "পদক্ষেপ" : "Action"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredQueue.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-muted-foreground text-xs font-medium"
                    >
                      {isBn
                        ? "নির্বাচিত ফিল্টারে কোনো জরুরি ফাইল পাওয়া যায়নি।"
                        : "No stuck or urgent files match the selected filters."}
                    </td>
                  </tr>
                ) : (
                  filteredQueue.map((row) => {
                    const daysTone =
                      row.daysStuck >= 30
                        ? "bg-destructive/15 text-destructive"
                        : row.daysStuck >= 14
                          ? "bg-warning/15 text-amber-700 dark:text-warning"
                          : "bg-muted text-muted-foreground";

                    return (
                      <tr
                        key={row.id}
                        className="even:bg-muted/25 hover:bg-muted/50 transition-colors"
                      >
                        <td className="px-4 py-2.5 font-semibold text-primary">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-primary/10 text-[9px] font-extrabold text-primary">
                              {row.itemType}
                            </span>
                            <span className="tabular-nums">{row.refNo}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 max-w-[230px]">
                          <div className="truncate font-medium text-foreground">
                            {isBn ? row.subjectBn : row.subjectEn}
                          </div>
                          <div className="text-[9.5px] text-muted-foreground truncate">
                            {isBn ? row.sectionBn : row.sectionEn}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="size-6.5 rounded-lg bg-primary/10 text-primary text-[9.5px] font-extrabold flex items-center justify-center shrink-0">
                              {initialsOf(row.holderNameEn)}
                            </div>
                            <div className="leading-tight">
                              <div className="text-[11px] font-bold text-foreground">
                                {isBn ? row.holderNameBn : row.holderNameEn}
                              </div>
                              <div className="text-[9.5px] text-muted-foreground">
                                {isBn ? row.holderPostBn : row.holderPostEn}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${daysTone}`}
                          >
                            <Clock className="size-2.5" />
                            {fmt(row.daysStuck)}d
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <PriorityBadge
                            priority={row.priority}
                            language={language}
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setViewingRow(row)}
                            className="h-7 px-2.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[10.5px] font-bold transition-colors cursor-pointer"
                          >
                            {isBn ? "দেখুন" : "View"}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Row 4 — Executive Workflow Insights (Airy 3-Column Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Potro & Dispatch Pipeline */}
        <section className="rounded-lg bg-card border border-border/75 shadow-xs p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-bold tracking-tight text-foreground flex items-center gap-1.5">
                <Send className="size-3.5 text-primary" />
                <span>
                  {isBn ? "পত্রজারি পাইপলাইন" : "Potro & Dispatch Pipeline"}
                </span>
              </h3>
              <p className="text-[10.5px] text-muted-foreground mt-0.5">
                {isBn
                  ? `মোট ${fmt(db.potros.length)} টি পত্রের বর্তমান ধাপ`
                  : `Live lifecycle across ${db.potros.length} letters`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/e-office/potro/follow-up")}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-700 dark:text-amber-400 text-[10px] font-bold cursor-pointer hover:bg-amber-500/20 shrink-0"
            >
              <BellRing className="size-3" />
              {fmt(followUpCount)} {isBn ? "তাগিদ" : "Follow-up"}
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {potroPipeline.map((stage) => (
              <button
                key={stage.key}
                type="button"
                onClick={() => onNavigate(stage.to)}
                className="w-full text-left group cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                    {isBn ? stage.labelBn : stage.labelEn}
                  </span>
                  <span className="font-extrabold text-foreground tabular-nums">
                    {fmt(stage.count)}{" "}
                    <span className="text-[10px] font-medium text-muted-foreground">
                      ({fmt(stage.pct)}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${stage.bar}`}
                    style={{ width: `${Math.max(4, stage.pct)}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Dak Channel Mix */}
        <section className="rounded-lg bg-card border border-border/75 shadow-xs p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-bold tracking-tight text-foreground flex items-center gap-1.5">
                <Inbox className="size-3.5 text-primary" />
                <span>
                  {isBn ? "ডাক আগমন মাধ্যম" : "Dak Receipt Channel Mix"}
                </span>
              </h3>
              <p className="text-[10.5px] text-muted-foreground mt-0.5">
                {isBn
                  ? `দাপ্তরিক ${fmt(db.daks.filter((d) => d.category === "OFFICIAL").length)} • নাগরিক ${fmt(db.daks.filter((d) => d.category === "CITIZEN").length)}`
                  : `Official ${db.daks.filter((d) => d.category === "OFFICIAL").length} • Citizen ${db.daks.filter((d) => d.category === "CITIZEN").length}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/e-office/dak/register-list")}
              className="text-[11px] font-bold text-primary hover:underline cursor-pointer shrink-0"
            >
              {isBn ? "রেজিস্টার" : "Register"}
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {dakChannels.map((ch) => (
              <div key={ch.mode} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-foreground">
                    {isBn ? ch.meta.bn : ch.meta.en}
                  </span>
                  <span className="font-extrabold text-foreground tabular-nums">
                    {fmt(ch.count)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full ${ch.meta.color}`}
                    style={{ width: `${Math.max(6, ch.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Officer Workload Summary */}
        <section className="rounded-lg bg-card border border-border/75 shadow-xs p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-bold tracking-tight text-foreground flex items-center gap-1.5">
                <Users className="size-3.5 text-primary" />
                <span>
                  {isBn ? "কর্মকর্তাভিত্তিক কাজের চাপ" : "Officer Workload Balance"}
                </span>
              </h3>
              <p className="text-[10.5px] text-muted-foreground mt-0.5">
                {isBn
                  ? "সক্রিয় ডাক, নথি ও অ্যাকশন পয়েন্ট"
                  : "Active Dak, Nothi & pending meeting tasks"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/e-office/reports/performance")}
              className="text-[11px] font-bold text-primary hover:underline cursor-pointer shrink-0"
            >
              {isBn ? "রিপোর্ট" : "Report"}
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {officerWorkload.map((o) => (
              <div key={o.postId} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="size-6 rounded-md bg-primary/10 text-primary text-[9.5px] font-extrabold flex items-center justify-center shrink-0">
                      {initialsOf(o.nameEn)}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[11px] font-bold text-foreground truncate">
                        {isBn ? o.nameBn : o.nameEn}
                      </div>
                      <div className="text-[9.5px] text-muted-foreground truncate">
                        {isBn ? o.designationBn : o.designationEn}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 text-[10px] tabular-nums">
                    <span className="font-extrabold text-foreground">
                      {fmt(o.totalLoad)}
                    </span>
                    <span className="text-muted-foreground">
                      {" "}
                      ({fmt(o.activeNothis)}N · {fmt(o.activeDaks)}D)
                    </span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      o.totalLoad >= 5 ? "bg-amber-500" : "bg-primary"
                    }`}
                    style={{ width: `${Math.max(8, o.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 5 — Clean 2-Column Agenda (Tabbed) & Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-lg bg-card border border-border/75 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center rounded-lg bg-muted/65 p-0.5 border border-border/60">
              <button
                type="button"
                onClick={() => setAgendaTab("MEETINGS")}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  agendaTab === "MEETINGS"
                    ? "bg-card text-primary shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <CalendarClock className="size-3.5" />
                <span>{isBn ? "আসন্ন সভা" : "Meetings"}</span>
              </button>
              <button
                type="button"
                onClick={() => setAgendaTab("ACTIONS")}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  agendaTab === "ACTIONS"
                    ? "bg-card text-primary shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ClipboardList className="size-3.5" />
                <span>{isBn ? "সভার সিদ্ধান্ত" : "Action Points"}</span>
                {overdueActionCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-destructive/15 text-destructive text-[9px] font-extrabold tabular-nums">
                    {fmt(overdueActionCount)}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onNavigate(
                  agendaTab === "MEETINGS"
                    ? "/e-office/meetings/upcoming"
                    : "/e-office/meetings/action-points",
                )
              }
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer shrink-0"
            >
              <span>{isBn ? "সব দেখুন" : "View All"}</span>
              <ArrowRight className="size-3" />
            </button>
          </div>

          <div className="divide-y divide-border/55 flex-1">
            {agendaTab === "MEETINGS"
              ? upcomingMeetings.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onNavigate(
                        m.status === "NOTICE_ISSUED"
                          ? "/e-office/meetings/notices"
                          : "/e-office/meetings/upcoming",
                      )
                    }
                    className="w-full text-left px-5 py-3 hover:bg-muted/35 transition-colors flex items-center gap-3.5 cursor-pointer"
                  >
                    <div className="w-11 rounded-md bg-primary/8 border border-primary/15 py-1.5 text-center shrink-0 tabular-nums">
                      <div className="text-[9px] font-extrabold uppercase text-primary leading-none">
                        {m.meetingDate.slice(5, 7)}/{m.meetingDate.slice(2, 4)}
                      </div>
                      <div className="text-[14px] font-extrabold text-foreground leading-tight mt-0.5">
                        {m.meetingDate.slice(8, 10)}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-[12px] font-bold text-foreground truncate">
                        {m.title}
                      </div>
                      <div className="text-[10.5px] text-muted-foreground truncate tabular-nums">
                        {m.startTime}–{m.endTime} • {m.venueOrLink}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 ${
                        m.status === "NOTICE_ISSUED"
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {m.status === "NOTICE_ISSUED"
                        ? isBn
                          ? "নোটিশ জারি"
                          : "Notice"
                        : isBn
                          ? "আসন্ন"
                          : "Upcoming"}
                    </span>
                  </button>
                ))
              : priorityActions.map((ap) => {
                  const owner = findPostHolder(ap.responsiblePostId);
                  return (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => onNavigate("/e-office/meetings/action-points")}
                      className="w-full text-left px-5 py-3 hover:bg-muted/35 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[12px] font-bold text-foreground truncate">
                          {ap.decisionText}
                        </div>
                        <div className="text-[10.5px] text-muted-foreground flex items-center gap-2">
                          <span className="truncate">
                            {owner ? (isBn ? owner.nameBn : owner.nameEn) : "—"}
                          </span>
                          <span>•</span>
                          <span
                            className={`font-semibold tabular-nums shrink-0 ${
                              ap.status === "OVERDUE" ? "text-destructive" : ""
                            }`}
                          >
                            {ap.deadline}
                          </span>
                        </div>
                      </div>
                      <PriorityBadge priority={ap.priority} language={language} />
                    </button>
                  );
                })}
          </div>
        </section>

        {/* Recent Office Activity Timeline */}
        <section className="rounded-lg bg-card border border-border/75 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-bold tracking-tight text-foreground flex items-center gap-2">
              <Activity className="size-3.5 text-primary" />
              <span>
                {isBn ? "সাম্প্রতিক অফিস কার্যক্রম" : "Recent Office Activity"}
              </span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("/e-office/settings/audit-log")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer shrink-0"
            >
              <span>{isBn ? "অডিট লগ" : "Audit Log"}</span>
              <ArrowRight className="size-3" />
            </button>
          </div>
          <div className="px-5 py-3.5 flex-1">
            <div className="relative pl-5 space-y-3.5">
              <div className="absolute left-[5px] top-2 bottom-2 w-px bg-border" />
              {recentActivity.map((log) => (
                <div key={log.id} className="relative flex items-start justify-between gap-3">
                  <span className="absolute -left-5 top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[12px] font-semibold text-foreground line-clamp-1">
                      {log.summary}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground">
                      {log.actorName}
                    </div>
                  </div>
                  <span className="text-[10px] font-medium text-muted-foreground tabular-nums shrink-0 mt-0.5">
                    {log.timestamp.slice(5, 16).replace("T", " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Row 6 — Compact Governance & Compliance Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            labelEn: "Pending UO Notes",
            labelBn: "অনিষ্পন্ন ইউও নোট",
            value: complianceCounts.pendingUo,
            icon: MessageSquareMore,
            tone: "text-primary bg-primary/10",
            to: "/e-office/noting/uo-notes",
          },
          {
            labelEn: "Due for Archive Review",
            labelBn: "পর্যালোচনাযোগ্য নথি",
            value: complianceCounts.dueReview,
            icon: Archive,
            tone: "text-amber-700 dark:text-amber-400 bg-amber-500/12",
            to: "/e-office/archive/review-disposal",
          },
          {
            labelEn: "Active Delegations",
            labelBn: "সক্রিয় দায়িত্ব অর্পণ",
            value: complianceCounts.activeDelegations,
            icon: UserCheck,
            tone: "text-emerald-700 dark:text-emerald-400 bg-emerald-500/12",
            to: "/e-office/my-desk/delegated",
          },
          {
            labelEn: "Appendix-12 Proposals",
            labelBn: "বিনষ্টকরণ প্রস্তাব (ক্রোড়পত্র-১২)",
            value: complianceCounts.pendingDestruction,
            icon: Trash2,
            tone: "text-destructive bg-destructive/10",
            to: "/e-office/archive/destruction",
          },
        ].map((tile) => {
          const TileIcon = tile.icon;
          return (
            <button
              key={tile.labelEn}
              type="button"
              onClick={() => onNavigate(tile.to)}
              className="rounded-lg bg-card border border-border/75 hover:border-primary/40 shadow-xs p-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer"
            >
              <div
                className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${tile.tone}`}
              >
                <TileIcon className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[18px] font-extrabold text-foreground leading-tight tabular-nums">
                  {fmt(tile.value)}
                </div>
                <div className="text-[11px] font-semibold text-muted-foreground truncate">
                  {isBn ? tile.labelBn : tile.labelEn}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <ViewModal
        open={Boolean(viewingRow)}
        onOpenChange={(o) => !o && setViewingRow(null)}
        title={viewingRow?.refNo || ""}
        subtitle={
          viewingRow
            ? isBn
              ? viewingRow.subjectBn
              : viewingRow.subjectEn
            : undefined
        }
        badge={
          viewingRow ? (
            <PriorityBadge priority={viewingRow.priority} language={language} />
          ) : undefined
        }
        size="xl"
        footer={
          viewingRow && (
            <>
              <button
                type="button"
                onClick={() => setViewingRow(null)}
                className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const dest = viewingRow.to;
                  setViewingRow(null);
                  onNavigate(dest);
                }}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{isBn ? "বিস্তারিত খুলুন" : "Open Record"}</span>
                <ArrowRight className="size-3.5" />
              </button>
            </>
          )
        }
      >
        {viewingRow && (() => {
          const dak = viewingRow.itemType === "DAK" ? db.daks.find((d) => d.id === viewingRow.id) : undefined;
          const dakMasked = Boolean(
            dak && isDakMaskedForUser(dak, activeRole, activeUserPost.postId),
          );
          const nothi = viewingRow.itemType === "NOTHI" ? db.nothis.find((n) => n.id === viewingRow.id) : undefined;
          const lastNote = nothi?.notes[nothi.notes.length - 1];
          return (
            <div className="space-y-4 text-xs">
              {dakMasked && (
                <div className="rounded-lg border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-xs font-semibold text-foreground">
                  {isBn
                    ? "সিলকৃত / গোপনীয় ডাক — শুধুমাত্র নির্ধারিত প্রাপক বা অ্যাডমিন বিস্তারিত দেখতে পারবেন।"
                    : "Sealed / Confidential Correspondence — details are restricted to the recipient or Admin."}
                </div>
              )}
              <div className="rounded-lg bg-muted/30 border border-border/75 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "ধরন" : "Type"}
                  </span>
                  <strong className="text-primary">{viewingRow.itemType}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "শাখা" : "Section"}
                  </span>
                  <strong className="text-foreground">
                    {isBn ? viewingRow.sectionBn : viewingRow.sectionEn}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "গোপনীয়তা" : "Security"}
                  </span>
                  <strong>{dak?.securityLevel || nothi?.securityLevel || "ORDINARY"}</strong>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "অনিষ্পন্ন দিন" : "Days Stuck"}
                  </span>
                  <strong className="text-destructive tabular-nums inline-flex items-center gap-1">
                    <ShieldAlert className="size-3.5" />
                    {fmt(viewingRow.daysStuck)} {isBn ? "দিন" : "days"}
                  </strong>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    {isBn ? "বর্তমান ধারক" : "Current Holder"}
                  </span>
                  <strong className="text-foreground">
                    {isBn ? viewingRow.holderNameBn : viewingRow.holderNameEn}
                  </strong>
                  <span className="text-muted-foreground ml-1.5">
                    • {isBn ? viewingRow.holderPostBn : viewingRow.holderPostEn}
                  </span>
                </div>
                {dak && (
                  <>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">Received</span>
                      <strong className="tabular-nums">{dak.receivedDate}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">SLA Due</span>
                      <strong className="tabular-nums text-destructive">{dak.dueDate}</strong>
                    </div>
                  </>
                )}
                {nothi && (
                  <>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">Created</span>
                      <strong className="tabular-nums">{nothi.createdAt.slice(0, 10)}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">Status</span>
                      <strong>{nothi.status.replace(/_/g, " ")}</strong>
                    </div>
                  </>
                )}
              </div>

              {dak && (
                <div className="rounded-lg bg-card border border-border/75 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Sender</span>
                    <div className="font-bold text-foreground">{dak.senderName}</div>
                    <div className="text-muted-foreground">{dak.senderOrg}</div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Channel & Attachments</span>
                    <div className="font-bold text-foreground">{dak.category} • {dak.receiptMode.replace(/_/g, " ")}</div>
                    <div className="text-muted-foreground">{dak.attachments.length} attachment(s)</div>
                  </div>
                </div>
              )}

              {nothi && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg bg-card border border-border/75 p-3">
                      <div className="text-base font-extrabold text-primary tabular-nums">{nothi.notes.length}</div>
                      <div className="text-[10px] uppercase font-bold text-muted-foreground">Notes</div>
                    </div>
                    <div className="rounded-lg bg-card border border-border/75 p-3">
                      <div className="text-base font-extrabold text-foreground tabular-nums">{nothi.linkedDakIds.length}</div>
                      <div className="text-[10px] uppercase font-bold text-muted-foreground">Linked Daks</div>
                    </div>
                    <div className="rounded-lg bg-card border border-border/75 p-3">
                      <div className="text-base font-extrabold text-emerald-600 tabular-nums">{nothi.potroIds.length}</div>
                      <div className="text-[10px] uppercase font-bold text-muted-foreground">Linked Potros</div>
                    </div>
                  </div>
                  {lastNote && (
                    <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1">
                      <div className="flex justify-between gap-2 text-[10px] uppercase font-bold text-muted-foreground">
                        <span>Latest Note (#{lastNote.paragraphNo} • {lastNote.authorName})</span>
                        <span className="tabular-nums">{lastNote.createdAt.slice(0, 10)}</span>
                      </div>
                      <p className="text-foreground leading-relaxed">{lastNote.contentHtml}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}
      </ViewModal>
    </div>
  );
}
