import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  Banknote,
  Clock,
  FileText,
  Layers,
} from "lucide-react";
import { KpiGrid } from "@/components/shared/stat-card/KpiGrid";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import { BarComparisonChart } from "@/components/shared/chart-card/BarComparisonChart";
import { useCspDb } from "../../hooks/useCspDb";
import { CSP_STATUS_META } from "../../constants/cspConstants";
import { workingDaysRemaining } from "../../utils/slaWorkingDays";
import { SlaCountdownBadge } from "../../components/shared/SlaCountdownBadge";
import { MaskedValue } from "../../components/shared/MaskedValue";
import { ApplicationViewModal } from "../../components/officer/ApplicationViewModal";
import type { ServiceApplication } from "../../types/cspTypes";
import { useAppStore } from "@/stores/useAppStore";

interface OfficerDashboardPageProps {
  onNavigate: (to: string) => void;
}

export function OfficerDashboardPage({ onNavigate }: OfficerDashboardPageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useCspDb();
  const [selectedApp, setSelectedApp] = useState<ServiceApplication | null>(null);

  const stats = useMemo(() => {
    const total = db.applications.length;
    const closedStatuses = new Set(["CERTIFICATE_ISSUED", "REJECTED", "CLOSED", "WITHDRAWN"]);
    const pending = db.applications.filter((a) => !closedStatuses.has(a.status)).length;
    const overdue = db.applications.filter(
      (a) => !closedStatuses.has(a.status) && !a.slaPaused && workingDaysRemaining(a.slaDueDate) < 0,
    ).length;
    const issued = db.certificates.filter((c) => c.status === "VALID").length;
    const feeCollected = db.payments
      .filter((p) => p.status === "PAID")
      .reduce((sum, p) => sum + p.totalAmount, 0);
    const activeServices = db.services.filter((s) => s.status === "ACTIVE").length;
    return { total, pending, overdue, issued, feeCollected, activeServices };
  }, [db]);

  const stageData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const app of db.applications) {
      counts[app.status] = (counts[app.status] || 0) + 1;
    }
    const palette = ["#1d4ed8", "#0b6e4f", "#f59e0b", "#7c3aed", "#0284c7", "#e11d48", "#0d9488", "#6366f1"];
    return Object.entries(counts)
      .map(([status, value], idx) => ({
        name:
          CSP_STATUS_META[status as keyof typeof CSP_STATUS_META]?.[
            isBn ? "labelBn" : "labelEn"
          ] || status,
        value,
        color: palette[idx % palette.length],
      }));
  }, [db.applications, isBn]);

  const serviceVolumeData = useMemo(() => {
    return db.services.map((srv) => ({
      name: isBn ? srv.nameBn.split("(")[0].trim() : srv.nameEn.split("(")[0].trim(),
      value: db.applications.filter((a) => a.serviceId === srv.id).length,
    }));
  }, [db.services, db.applications, isBn]);

  const urgentQueue = useMemo(() => {
    const closedStatuses = new Set(["CERTIFICATE_ISSUED", "REJECTED", "CLOSED", "WITHDRAWN"]);
    return db.applications
      .filter((a) => !closedStatuses.has(a.status))
      .sort((a, b) => a.slaDueDate.localeCompare(b.slaDueDate))
      .slice(0, 6);
  }, [db.applications]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-foreground">
            {isBn ? "নাগরিক সেবা ড্যাশবোর্ড" : "Citizen Services Dashboard"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {isBn
              ? "আবেদন, SLA অবস্থা, সনদ ইস্যু ও রাজস্ব আদায়ের লাইভ সারসংক্ষেপ"
              : "Live overview of online/counter applications, SLA status, certificates, and fees"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("/portal")}
          className="h-9 px-3.5 rounded-lg border border-primary/30 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-bold cursor-pointer transition-colors"
        >
          {isBn ? "নাগরিক পোর্টাল দেখুন" : "Open Citizen Portal"}
        </button>
      </div>

      <KpiGrid>
        <KpiStatCard
          label={isBn ? "মোট আবেদন" : "Total Applications"}
          value={stats.total}
          subtitle={isBn ? "অনলাইন ও কাউন্টার" : "Online & counter"}
          colorToken="primary"
          icon={FileText}
          sparklineData={[8, 11, 13, 12, 16, 18, stats.total]}
          onClick={() => onNavigate("/citizen-services/applications/all")}
        />
        <KpiStatCard
          label={isBn ? "চলমান আবেদন" : "Pending Processing"}
          value={stats.pending}
          subtitle={isBn ? "যাচাই ও অনুমোদন" : "In workflow"}
          colorToken="warning"
          icon={Clock}
          sparklineData={[6, 9, 10, 11, 10, 12, stats.pending]}
          onClick={() => onNavigate("/citizen-services/my-desk/inbox")}
        />
        <KpiStatCard
          label={isBn ? "SLA মেয়াদোত্তীর্ণ" : "SLA Overdue"}
          value={stats.overdue}
          subtitle={isBn ? "তাৎক্ষণিক পদক্ষেপ" : "Needs action"}
          colorToken="destructive"
          icon={AlertTriangle}
          sparklineData={[4, 3, 5, 4, 3, 2, stats.overdue]}
          onClick={() => onNavigate("/citizen-services/reports/pendency-sla")}
        />
        <KpiStatCard
          label={isBn ? "ইস্যুকৃত সনদ" : "Certificates Issued"}
          value={stats.issued}
          subtitle={isBn ? "QR যাচাইযোগ্য" : "QR verifiable"}
          colorToken="success"
          icon={Award}
          sparklineData={[1, 2, 3, 4, 4, 5, stats.issued]}
          onClick={() => onNavigate("/citizen-services/certificates/issued")}
        />
        <KpiStatCard
          label={isBn ? "আদায়কৃত ফি" : "Fees Collected"}
          value={`৳ ${stats.feeCollected.toLocaleString()}`}
          subtitle={isBn ? "একপে ও এ-চালান" : "ekPay & A-Challan"}
          colorToken="info"
          icon={Banknote}
          sparklineData={[1500, 2800, 3400, 4200, 5100, 6200, stats.feeCollected]}
          onClick={() => onNavigate("/citizen-services/payments/register")}
        />
        <KpiStatCard
          label={isBn ? "সক্রিয় সেবা" : "Active Services"}
          value={stats.activeServices}
          subtitle={isBn ? "সেবা প্রতিশ্রুতিসহ" : "Charter published"}
          colorToken="violet"
          icon={Layers}
          sparklineData={[2, 2, 3, 3, 4, 4, stats.activeServices]}
          onClick={() => onNavigate("/citizen-services/catalogue/services")}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <ChartCard
          className="xl:col-span-2"
          title={isBn ? "সেবাভিত্তিক আবেদনের সংখ্যা" : "Service-Wise Application Volume"}
        >
          <BarComparisonChart
            data={serviceVolumeData}
            seriesLabel={isBn ? "আবেদন" : "Applications"}
          />
        </ChartCard>
        <ChartCard title={isBn ? "ধাপ অনুযায়ী আবেদন" : "Applications by Stage"}>
          <DonutBreakdownChart
            data={stageData}
            centerLabel={isBn ? "আবেদন" : "Total Apps"}
          />
        </ChartCard>
      </div>

      {/* Priority SLA Watch Queue */}
      <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/70 flex items-center justify-between gap-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-foreground">
            {isBn ? "জরুরি ও পুরাতন SLA তালিকা" : "Oldest / Priority SLA Queue"}
          </div>
          <button
            type="button"
            onClick={() => onNavigate("/citizen-services/applications/all")}
            className="text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            {isBn ? "সব দেখুন" : "View All"}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/40 border-b border-border/70 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 text-left">Tracking No</th>
                <th className="px-4 py-2.5 text-left">Service</th>
                <th className="px-4 py-2.5 text-left">Applicant</th>
                <th className="px-4 py-2.5 text-left">NID (Masked)</th>
                <th className="px-4 py-2.5 text-left">SLA Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {urgentQueue.map((app) => {
                const srv = db.services.find((s) => s.id === app.serviceId);
                return (
                  <tr
                    key={app.id}
                    onClick={() => setSelectedApp(app)}
                    className="hover:bg-muted/40 cursor-pointer"
                  >
                    <td className="px-4 py-2.5 font-extrabold text-primary tabular-nums">
                      {app.trackingNo}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-foreground">
                      {srv ? (isBn ? srv.nameBn : srv.nameEn) : "—"}
                    </td>
                    <td className="px-4 py-2.5">{app.applicantName}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      <MaskedValue value={app.applicantNid} kind="NID" />
                    </td>
                    <td className="px-4 py-2.5">
                      <SlaCountdownBadge
                        dueDateIso={app.slaDueDate}
                        paused={app.slaPaused}
                        language={language}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ApplicationViewModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
      />
    </div>
  );
}
