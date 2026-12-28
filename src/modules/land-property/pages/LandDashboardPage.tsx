import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  FileSignature,
  Handshake,
  Mail,
  MapPinned,
} from "lucide-react";
import { BarComparisonChart } from "@/components/shared/chart-card/BarComparisonChart";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { KpiGrid } from "@/components/shared/stat-card/KpiGrid";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { useAppStore } from "@/stores/useAppStore";
import {
  MUTATION_STATUS_META,
  POSSESSION_STATUS_META,
} from "../constants/landConstants";
import { useLandDb } from "../hooks/useLandDb";

interface LandDashboardPageProps {
  onNavigate: (to: string) => void;
}

export function LandDashboardPage({ onNavigate }: LandDashboardPageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useLandDb();

  const [officeFilter, setOfficeFilter] = useState("ALL");
  const [divisionFilter, setDivisionFilter] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");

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
    const totalDec = filteredLands.reduce((s, l) => s + l.totalAreaDecimal, 0);
    const totalAcres = Number((totalDec / 100).toFixed(2));
    const mutPending = filteredLands.filter((l) => l.mutationStatus !== "COMPLETED").length;
    const encroached = filteredLands.filter((l) => l.possessionStatus === "ENCROACHED" || l.hasActiveStay).length;
    const activeLeases = db.leases.filter(
      (x) => landIds.has(x.landId) && (x.status === "ACTIVE" || x.status === "EXPIRING_SOON"),
    ).length;
    const expiringLeases = db.leases.filter(
      (x) => landIds.has(x.landId) && x.status === "EXPIRING_SOON",
    ).length;
    const taxDues = db.taxes
      .filter((t) => landIds.has(t.landId) && t.status === "DUE")
      .reduce((s, t) => s + t.totalDemandBdt, 0);
    const rentDues = db.leases
      .filter((x) => landIds.has(x.landId))
      .reduce((s, x) => s + x.duesBdt, 0);
    const repliesAwaited = db.correspondence.filter(
      (c) => c.expectedReplyDate && !c.replyReceived,
    ).length;
    return {
      count: filteredLands.length,
      totalDec: Number(totalDec.toFixed(1)),
      totalAcres,
      mutPending,
      encroached,
      activeLeases,
      expiringLeases,
      totalDues: taxDues + rentDues,
      repliesAwaited,
    };
  }, [filteredLands, db.leases, db.taxes, db.correspondence, landIds]);

  const possessionData = useMemo(() => {
    const keys: Array<keyof typeof POSSESSION_STATUS_META> = [
      "OWN",
      "LEASED",
      "VACANT",
      "OTHER_OFFICE",
      "ENCROACHED",
    ];
    return keys.map((k) => ({
      name: isBn ? POSSESSION_STATUS_META[k].labelBn : POSSESSION_STATUS_META[k].labelEn,
      value: filteredLands.filter((l) => l.possessionStatus === k).length,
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

  const urgentItems = useMemo(() => {
    const list: Array<{
      id: string;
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
      .slice(0, 3)
      .forEach((c) =>
        list.push({
          id: c.id,
          type: "REPLY AWAITED",
          ref: c.smarokNo,
          title: c.subject,
          due: c.expectedReplyDate || c.issuedAt,
          severity: c.priority === "URGENT" ? "HIGH" : "MEDIUM",
          to: "/land-property/correspondence/replies-awaited",
        }),
      );
    return list.slice(0, 8);
  }, [db.encroachments, db.leases, db.correspondence, landIds]);

  const divisions = Array.from(new Set(db.lands.map((l) => l.geo.division)));
  const classes = Array.from(new Set(db.lands.map((l) => l.landClass)));

  return (
    <div className="space-y-5">
      {/* Header + Filters */}
      <div className="flex flex-wrap items-end justify-between gap-3 bg-card border border-border/80 rounded-2xl p-4 shadow-xs">
        <div className="space-y-0.5">
          <h1 className="text-lg font-extrabold tracking-tight text-foreground">
            {isBn ? "ভূমি ও সম্পত্তি ব্যবস্থাপনা ড্যাশবোর্ড" : "Land & Property Portfolio Dashboard"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {isBn ? db.settings.ministryNameBn : db.settings.ministryNameEn} •{" "}
            {stats.count} plots ({stats.totalAcres} ac)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full sm:w-auto sm:min-w-[500px]">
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
          subtitle={isBn ? "মন্ত্রণালয়ের নামে হয়নি" : "Awaiting Ministry Khatian"}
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

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <ChartCard
            title={isBn ? "দখলের অবস্থাভিত্তিক জমি" : "Portfolio by Possession Status"}
            subtitle={isBn ? "নিজ দখল, ইজারা, খালি ও অবৈধ দখল" : "Distribution across active plots"}
          >
            <BarComparisonChart
              data={possessionData}
              seriesLabel={isBn ? "প্লট সংখ্যা" : "Plots"}
            />
          </ChartCard>
        </div>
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

      {/* Urgent Action Queue */}
      <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
            {isBn ? "জরুরি করণীয় তালিকা" : "Urgent Action Queue"}
          </h2>
          <span className="text-[11px] font-semibold text-muted-foreground">
            {urgentItems.length} item(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-muted/40">
              <tr>
                <th className="px-4 py-2 text-left font-bold">Type</th>
                <th className="px-4 py-2 text-left font-bold">Ref No</th>
                <th className="px-4 py-2 text-left font-bold">Details</th>
                <th className="px-4 py-2 text-left font-bold">Target Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {urgentItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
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
