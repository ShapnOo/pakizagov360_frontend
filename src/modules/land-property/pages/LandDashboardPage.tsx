import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  FileSignature,
  FolderLock,
  Globe2,
  Handshake,
  Mail,
  MapPinned,
  Plus,
  Scale,
  ShieldCheck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { KpiGrid } from "@/components/shared/stat-card/KpiGrid";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { useAppStore } from "@/stores/useAppStore";
import { BangladeshLandMap } from "../components/BangladeshLandMap";
import {
  MUTATION_STATUS_META,
  POSSESSION_STATUS_META,
} from "../constants/landConstants";
import { useLandDb } from "../hooks/useLandDb";

interface LandDashboardPageProps {
  onNavigate: (to: string) => void;
}

const POSS_COLORS = ["#0f766e", "#7c3aed", "#2563eb", "#64748b", "#dc2626"];

export function LandDashboardPage({ onNavigate }: LandDashboardPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();

  const [officeFilter, setOfficeFilter] = useState("ALL");
  const [divisionFilter, setDivisionFilter] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [urgentTab, setUrgentTab] = useState<"ALL" | "HIGH" | "LEASE" | "REPLY">("ALL");

  const filteredLands = useMemo(() => {
    return db.lands.filter((l) => {
      if (officeFilter !== "ALL" && l.officeId !== officeFilter) return false;
      if (divisionFilter !== "ALL" && l.geo.division !== divisionFilter) return false;
      if (classFilter !== "ALL" && l.landClass !== classFilter) return false;
      return true;
    });
  }, [db.lands, officeFilter, divisionFilter, classFilter]);

  const landIds = useMemo(() => new Set(filteredLands.map((l) => l.id)), [filteredLands]);

  const stats = useMemo(() => {
    const count = filteredLands.length;
    const totalDec = filteredLands.reduce((s, l) => s + l.totalAreaDecimal, 0);
    const totalAcres = Number((totalDec / 100).toFixed(2));
    const mutCompleted = filteredLands.filter((l) => l.mutationStatus === "COMPLETED").length;
    const mutPending = count - mutCompleted;
    const encroached = filteredLands.filter((l) => l.possessionStatus === "ENCROACHED" || l.hasActiveStay).length;
    const clearPlots = count - encroached;
    const activeLeases = db.leases.filter(
      (x) => landIds.has(x.landId) && (x.status === "ACTIVE" || x.status === "EXPIRING_SOON"),
    ).length;
    const expiringLeases = db.leases.filter(
      (x) => landIds.has(x.landId) && x.status === "EXPIRING_SOON",
    ).length;
    const taxRows = db.taxes.filter((t) => landIds.has(t.landId));
    const taxPaidCount = taxRows.filter((t) => t.status === "PAID" || t.status === "EXEMPT").length;
    const taxDues = taxRows
      .filter((t) => t.status === "DUE")
      .reduce((s, t) => s + t.totalDemandBdt, 0);
    const rentDues = db.leases
      .filter((x) => landIds.has(x.landId))
      .reduce((s, x) => s + x.duesBdt, 0);
    const repliesAwaited = db.correspondence.filter(
      (c) => c.expectedReplyDate && !c.replyReceived,
    ).length;

    const completeDocs = filteredLands.filter((l) => {
      const lDocs = db.documents.filter((d) => d.entityId === l.id);
      const hasDeed = lDocs.some((d) => d.docType === "DEED" || d.docType === "ALLOTMENT_ORDER");
      const hasKhatian = lDocs.some((d) => d.docType === "KHATIAN");
      const hasMap = lDocs.some((d) => d.docType === "MOUZA_MAP");
      return hasDeed && hasKhatian && hasMap;
    }).length;

    const totalValuationCr =
      db.valuations
        .filter((v) => landIds.has(v.landId))
        .reduce((s, v) => s + v.totalValueBdt, 0) / 10_000_000;
    const totalAcqAwardCr = db.acquisitions.reduce((s, a) => s + a.totalAwardBdt, 0) / 10_000_000;
    const totalBldSqft = db.buildings
      .filter((b) => landIds.has(b.landId))
      .reduce((s, b) => s + b.floorAreaSqft, 0);
    const bldCount = db.buildings.filter((b) => landIds.has(b.landId)).length;
    const openSurveyMismatch = db.surveys.filter(
      (s) => landIds.has(s.landId) && !s.reconciled && Math.abs(s.varianceDecimal) > 0.01,
    ).length;

    return {
      count,
      totalDec: Number(totalDec.toFixed(1)),
      totalAcres,
      mutCompleted,
      mutPending,
      mutPct: count > 0 ? Math.round((mutCompleted / count) * 100) : 0,
      encroached,
      clearPct: count > 0 ? Math.round((clearPlots / count) * 100) : 0,
      activeLeases,
      expiringLeases,
      taxPaidPct: taxRows.length > 0 ? Math.round((taxPaidCount / taxRows.length) * 100) : 100,
      docCompletePct: count > 0 ? Math.round((completeDocs / count) * 100) : 0,
      totalDues: taxDues + rentDues,
      repliesAwaited,
      totalValuationCr: Number(totalValuationCr.toFixed(2)),
      totalAcqAwardCr: Number(totalAcqAwardCr.toFixed(2)),
      totalBldSqft,
      bldCount,
      openSurveyMismatch,
    };
  }, [filteredLands, db, landIds]);

  const possessionData = useMemo(() => {
    const keys: Array<keyof typeof POSSESSION_STATUS_META> = [
      "OWN",
      "LEASED",
      "VACANT",
      "OTHER_OFFICE",
      "ENCROACHED",
    ];
    return keys.map((k, idx) => ({
      name: isBn ? POSSESSION_STATUS_META[k].labelBn : POSSESSION_STATUS_META[k].labelEn,
      value: filteredLands.filter((l) => l.possessionStatus === k).length,
      color: POSS_COLORS[idx],
    }));
  }, [filteredLands, isBn]);

  const mutationData = useMemo(() => {
    return [
      {
        name: isBn ? MUTATION_STATUS_META.COMPLETED.labelBn : MUTATION_STATUS_META.COMPLETED.labelEn,
        value: filteredLands.filter((l) => l.mutationStatus === "COMPLETED").length,
        color: "#0b6e4f",
      },
      {
        name: isBn ? MUTATION_STATUS_META.IN_PROGRESS.labelBn : MUTATION_STATUS_META.IN_PROGRESS.labelEn,
        value: filteredLands.filter((l) => l.mutationStatus === "IN_PROGRESS").length,
        color: "#f59e0b",
      },
      {
        name: isBn ? MUTATION_STATUS_META.PENDING.labelBn : MUTATION_STATUS_META.PENDING.labelEn,
        value: filteredLands.filter((l) => l.mutationStatus === "PENDING").length,
        color: "#e11d48",
      },
    ].filter((d) => d.value > 0);
  }, [filteredLands, isBn]);

  const divisionBreakdown = useMemo(() => {
    const map = new Map<string, { division: string; plots: number; areaDec: number; pendingMut: number; risk: number }>();
    for (const l of filteredLands) {
      const curr = map.get(l.geo.division) || { division: l.geo.division, plots: 0, areaDec: 0, pendingMut: 0, risk: 0 };
      curr.plots += 1;
      curr.areaDec = Number((curr.areaDec + l.totalAreaDecimal).toFixed(1));
      if (l.mutationStatus !== "COMPLETED") curr.pendingMut += 1;
      if (l.possessionStatus === "ENCROACHED" || l.hasActiveStay) curr.risk += 1;
      map.set(l.geo.division, curr);
    }
    return Array.from(map.values()).sort((a, b) => b.areaDec - a.areaDec);
  }, [filteredLands]);

  const urgentItems = useMemo(() => {
    const list: Array<{
      id: string;
      category: "HIGH" | "LEASE" | "REPLY";
      type: string;
      ref: string;
      title: string;
      due: string;
      severity: "HIGH" | "MEDIUM";
      to: string;
    }> = [];
    db.encroachments
      .filter((e) => e.status !== "RECOVERED" && landIds.has(e.landId))
      .forEach((e) =>
        list.push({
          id: e.id,
          category: "HIGH",
          type: e.status === "COURT_STAY" ? "COURT STAY" : "ENCROACHMENT",
          ref: e.caseNo,
          title: `${e.encroacherName} (${e.encroachedAreaDecimal} dec)`,
          due: e.appealDeadline || e.detectedDate,
          severity: "HIGH",
          to: `/land-property/land-register/${e.landId}`,
        }),
      );
    db.leases
      .filter((l) => l.status === "EXPIRING_SOON" && landIds.has(l.landId))
      .forEach((l) =>
        list.push({
          id: l.id,
          category: "LEASE",
          type: "LEASE EXPIRING",
          ref: l.leaseNo,
          title: l.lesseeName,
          due: l.endDate,
          severity: "MEDIUM",
          to: "/land-property/lease-allotment/expiry-renewal",
        }),
      );
    db.correspondence
      .filter((c) => c.expectedReplyDate && !c.replyReceived)
      .forEach((c) =>
        list.push({
          id: c.id,
          category: "REPLY",
          type: "REPLY AWAITED",
          ref: c.smarokNo,
          title: c.subject,
          due: c.expectedReplyDate || c.issuedAt,
          severity: c.priority === "URGENT" ? "HIGH" : "MEDIUM",
          to: "/land-property/correspondence/replies-awaited",
        }),
      );
    if (urgentTab === "ALL") return list;
    return list.filter((i) => i.category === urgentTab);
  }, [db.encroachments, db.leases, db.correspondence, landIds, urgentTab]);

  const divisions = Array.from(new Set(db.lands.map((l) => l.geo.division)));
  const classes = Array.from(new Set(db.lands.map((l) => l.landClass)));

  const healthMeters = [
    { label: isBn ? "নামজারি সম্পন্ন" : "Mutation Completed", pct: stats.mutPct, sub: `${stats.mutCompleted}/${stats.count} plots`, color: "bg-emerald-600", icon: FileSignature, to: "/land-property/land-register/mutation-pending" },
    { label: isBn ? "খাজনা পরিশোধ" : "LD Tax Paid / Exempt", pct: stats.taxPaidPct, sub: "Current FY e-Dakhila", color: "bg-teal-600", icon: CheckCircle2, to: "/land-property/tax-valuation/ld-tax" },
    { label: isBn ? "কাগজপত্র পূর্ণতা" : "Document Vault Complete", pct: stats.docCompletePct, sub: "Deed + Khatian + Map", color: "bg-sky-600", icon: FolderLock, to: "/land-property/documents/missing" },
    { label: isBn ? "ঝুঁকিমুক্ত দখল" : "Clear Possession", pct: stats.clearPct, sub: `${stats.encroached} encroached/stay`, color: stats.clearPct >= 80 ? "bg-indigo-600" : "bg-rose-600", icon: ShieldCheck, to: "/land-property/encroachment-legal/cases" },
  ];

  return (
    <div className="space-y-5">
      {/* Executive Command Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-5 shadow-sm border border-emerald-800/40">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
              <MapPinned className="size-3" />
              {isBn ? "জাতীয় ভূমি ও সম্পত্তি কমান্ড সেন্টার" : "National Land & Property Command Center"}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {isBn ? "ভূমি ও সম্পত্তি ব্যবস্থাপনা ড্যাশবোর্ড" : "Land & Property Portfolio Dashboard"}
            </h1>
            <p className="text-xs text-emerald-100/80">
              {isBn ? db.settings.ministryNameBn : db.settings.ministryNameEn} •{" "}
              <strong className="text-white">{stats.count} plots</strong> ({stats.totalAcres} ac / {stats.totalDec} dec) •{" "}
              <strong className="text-white">{stats.bldCount} buildings</strong> ({stats.totalBldSqft.toLocaleString()} sq ft)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canWrite && (
              <button
                type="button"
                onClick={() => onNavigate("/land-property/land-register/all")}
                className="h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="size-3.5" /> {isBn ? "জমি রেজিস্টার" : "Land Register"}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("/land-property/survey-map/mouza-map")}
              className="h-9 px-3.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Globe2 className="size-3.5" /> {isBn ? "মৌজা ম্যাপ" : "Interactive Map"}
            </button>
            <button
              type="button"
              onClick={() => onNavigate("/land-property/reports/executive")}
              className="h-9 px-3.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              {isBn ? "প্রতিবেদন" : "Reports"} <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>

        {/* Inline Filters */}
        <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full sm:w-auto sm:min-w-[540px] text-foreground">
            <FormSelect
              label=""
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
              options={[
                { value: "ALL", label: isBn ? "সকল দপ্তর" : "All Offices" },
                ...db.offices.map((o) => ({ value: o.id, label: o.name.split("—")[0].trim() })),
              ]}
            />
            <FormSelect
              label=""
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              options={[
                { value: "ALL", label: isBn ? "সকল বিভাগ" : "All Divisions" },
                ...divisions.map((d) => ({ value: d, label: d })),
              ]}
            />
            <FormSelect
              label=""
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              options={[
                { value: "ALL", label: isBn ? "সকল শ্রেণি" : "All Classes" },
                ...classes.map((c) => ({ value: c, label: c })),
              ]}
            />
          </div>
          {(officeFilter !== "ALL" || divisionFilter !== "ALL" || classFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setOfficeFilter("ALL");
                setDivisionFilter("ALL");
                setClassFilter("ALL");
              }}
              className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer transition"
            >
              {isBn ? "ফিল্টার রিসেট" : "Reset Filters"}
            </button>
          )}
        </div>
      </div>

      {/* 6 Clickable KPI Cards */}
      <KpiGrid>
        <KpiStatCard
          label={isBn ? "মোট ভূমি পোর্টফোলিও" : "Total Land Portfolio"}
          value={`${stats.count}`}
          subtitle={`${stats.totalAcres} acres (${stats.totalDec} dec)`}
          colorToken="primary"
          icon={MapPinned}
          sparklineData={[14, 15, 16, 17, 17, stats.count]}
          onClick={() => onNavigate("/land-property/land-register/all")}
        />
        <KpiStatCard
          label={isBn ? "নামজারি বাকি" : "Mutation Pending"}
          value={stats.mutPending}
          subtitle={`${stats.mutPct}% completed`}
          colorToken="warning"
          icon={FileSignature}
          sparklineData={[12, 11, 10, 9, 8, stats.mutPending]}
          onClick={() => onNavigate("/land-property/land-register/mutation-pending")}
        />
        <KpiStatCard
          label={isBn ? "অবৈধ দখল / স্থগিতাদেশ" : "Encroached / Stay"}
          value={stats.encroached}
          subtitle={isBn ? "আইনগত পদক্ষেপ চলমান" : "Legal action required"}
          colorToken="destructive"
          icon={AlertTriangle}
          sparklineData={[4, 4, 3, 5, 4, stats.encroached]}
          onClick={() => onNavigate("/land-property/encroachment-legal/cases")}
        />
        <KpiStatCard
          label={isBn ? "চলমান ইজারা" : "Active Leases"}
          value={stats.activeLeases}
          subtitle={`${stats.expiringLeases} expiring in 90d`}
          colorToken="violet"
          icon={Handshake}
          sparklineData={[2, 3, 3, 4, 4, stats.activeLeases]}
          onClick={() => onNavigate("/land-property/lease-allotment/active")}
        />
        <KpiStatCard
          label={isBn ? "মোট কর ও ভাড়া বকেয়া" : "Tax & Rent Dues"}
          value={`৳${stats.totalDues.toLocaleString()}`}
          subtitle={isBn ? "খাজনা ও ইজারা বকেয়া" : "LD Tax + Lease arrears"}
          colorToken="rose"
          icon={Banknote}
          sparklineData={[180, 165, 150, 140, 130, Math.round(stats.totalDues / 1000)]}
          onClick={() => onNavigate("/land-property/tax-valuation/dues-notices")}
        />
        <KpiStatCard
          label={isBn ? "জবাবের অপেক্ষায়" : "Replies Awaited"}
          value={stats.repliesAwaited}
          subtitle={isBn ? "চিঠি ও নোটিশ" : "Inter-ministry / AC Land"}
          colorToken="info"
          icon={Mail}
          sparklineData={[3, 5, 4, 6, 4, stats.repliesAwaited]}
          onClick={() => onNavigate("/land-property/correspondence/replies-awaited")}
        />
      </KpiGrid>

      {/* Portfolio Health & Compliance Meters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {healthMeters.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.label}
              type="button"
              onClick={() => onNavigate(m.to)}
              className="text-left rounded-2xl bg-card border border-border/80 hover:border-primary/40 p-4 shadow-xs space-y-2.5 cursor-pointer transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5">
                  <Icon className="size-3.5 text-primary" /> {m.label}
                </span>
                <span className="text-sm font-extrabold tabular-nums text-foreground">{m.pct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div className={`h-full rounded-full transition-all ${m.color}`} style={{ width: `${m.pct}%` }} />
              </div>
              <div className="text-[10.5px] text-muted-foreground font-medium">{m.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Interactive BD Map + Stacked Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 rounded-2xl bg-card border border-border/80 p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-sm font-extrabold text-foreground">
                {isBn ? "বাংলাদেশ ভূমি পোর্টফোলিও মানচিত্র" : "Live Bangladesh Land Portfolio Map"}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {isBn ? "বিভাগ বা জেলায় ক্লিক করে ফিল্টার করুন" : "Click any Division or District to filter plots visually"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/land-property/survey-map/mouza-map")}
              className="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              Full Map →
            </button>
          </div>
          <BangladeshLandMap
            lands={filteredLands}
            isBn={isBn}
            selectedRegionKey={divisionFilter === "ALL" ? null : divisionFilter.toLowerCase()}
            onSelectRegion={(lvl, nameEn) => {
              if (lvl === "DIVISION") {
                setDivisionFilter((prev) => (prev === nameEn ? "ALL" : nameEn));
              }
            }}
          />
        </div>

        <div className="xl:col-span-5 flex flex-col gap-4">
          <ChartCard
            title={isBn ? "দখলের অবস্থাভিত্তিক জমি" : "Portfolio by Possession Status"}
            subtitle={isBn ? "নিজ দখল, ইজারা, খালি ও অবৈধ দখল" : "Distribution across active plots"}
          >
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={possessionData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 10.5 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10.5 }} />
                  <Tooltip />
                  <Bar dataKey="value" name={isBn ? "প্লট" : "Plots"} radius={[6, 6, 0, 0]} maxBarSize={42}>
                    {possessionData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard
            title={isBn ? "নামজারির অবস্থা" : "Mutation Status Breakdown"}
            subtitle={isBn ? "সম্পন্ন, চলমান ও বাকি" : "Khatian mutation progress"}
          >
            <DonutBreakdownChart
              data={mutationData}
              centerLabel={isBn ? "মোট প্লট" : "Total Plots"}
            />
          </ChartCard>
        </div>
      </div>

      {/* Valuation & Division Breakdown Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-4 rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-primary">
            {isBn ? "সম্পদ মূল্যায়ন ও সংক্ষিপ্তসার" : "Asset Valuation & Highlights"}
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 p-3">
              <span className="text-[10px] text-muted-foreground block">Portfolio Valuation</span>
              <strong className="text-base font-extrabold text-emerald-700 tabular-nums">৳{stats.totalValuationCr} Cr</strong>
            </div>
            <div className="rounded-xl bg-sky-500/8 border border-sky-500/20 p-3">
              <span className="text-[10px] text-muted-foreground block">Acq. Awards (Sec 9)</span>
              <strong className="text-base font-extrabold text-sky-700 tabular-nums">৳{stats.totalAcqAwardCr} Cr</strong>
            </div>
            <div className="rounded-xl bg-muted/40 border border-border p-3">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Building2 className="size-3" /> Buildings</span>
              <strong className="text-base font-extrabold tabular-nums">{stats.bldCount}</strong>
              <div className="text-[10px] text-muted-foreground">{stats.totalBldSqft.toLocaleString()} sq ft</div>
            </div>
            <div className="rounded-xl bg-amber-500/8 border border-amber-500/25 p-3">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Scale className="size-3" /> Survey Variance</span>
              <strong className="text-base font-extrabold text-amber-700 tabular-nums">{stats.openSurveyMismatch}</strong>
              <div className="text-[10px] text-muted-foreground">Open mismatches</div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-8 rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
              {isBn ? "বিভাগভিত্তিক জমির পরিমাণ ও ঝুঁকি" : "Division-wise Area & Risk Breakdown"}
            </h2>
            <span className="text-[11px] font-semibold text-muted-foreground">{divisionBreakdown.length} division(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-4 py-2 text-left font-bold">Division</th>
                  <th className="px-4 py-2 text-left font-bold">Plots</th>
                  <th className="px-4 py-2 text-left font-bold">Total Area</th>
                  <th className="px-4 py-2 text-left font-bold">Mutation Pending</th>
                  <th className="px-4 py-2 text-left font-bold">Encroached / Stay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {divisionBreakdown.map((d) => (
                  <tr
                    key={d.division}
                    onClick={() => setDivisionFilter((prev) => (prev === d.division ? "ALL" : d.division))}
                    className={`hover:bg-muted/40 cursor-pointer ${divisionFilter === d.division ? "bg-primary/5" : ""}`}
                  >
                    <td className="px-4 py-2 font-bold text-primary">{d.division}</td>
                    <td className="px-4 py-2 tabular-nums font-semibold">{d.plots}</td>
                    <td className="px-4 py-2 tabular-nums">{d.areaDec} dec ({(d.areaDec / 100).toFixed(2)} ac)</td>
                    <td className="px-4 py-2 tabular-nums">{d.pendingMut}</td>
                    <td className="px-4 py-2">
                      {d.risk > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">{d.risk} flagged</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Clear</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Enhanced Urgent Action Queue */}
      <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
            {isBn ? "জরুরি করণীয় তালিকা" : "Urgent Action Queue"} ({urgentItems.length})
          </h2>
          <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5 text-[10.5px]">
            {(
              [
                { k: "ALL", label: "All" },
                { k: "HIGH", label: "High Risk" },
                { k: "LEASE", label: "Leases" },
                { k: "REPLY", label: "Replies" },
              ] as const
            ).map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setUrgentTab(t.k)}
                className={`h-7 px-2.5 rounded-md font-bold cursor-pointer ${
                  urgentTab === t.k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-muted/40">
              <tr>
                <th className="px-4 py-2 text-left font-bold">Type</th>
                <th className="px-4 py-2 text-left font-bold">Ref No</th>
                <th className="px-4 py-2 text-left font-bold">Details</th>
                <th className="px-4 py-2 text-left font-bold">Target Date</th>
                <th className="px-4 py-2 text-right font-bold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {urgentItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                    No urgent actions for current filter.
                  </td>
                </tr>
              ) : (
                urgentItems.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => onNavigate(u.to)}
                    className="hover:bg-muted/40 cursor-pointer"
                  >
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.severity === "HIGH"
                            ? "bg-destructive/15 text-destructive"
                            : "bg-warning/15 text-amber-700 dark:text-warning"
                        }`}
                      >
                        {u.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-primary">{u.ref}</td>
                    <td className="px-4 py-2.5 font-semibold text-foreground">{u.title}</td>
                    <td className="px-4 py-2.5 tabular-nums text-muted-foreground">{u.due}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[10.5px] font-bold">
                        Open <ArrowRight className="size-3" />
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
