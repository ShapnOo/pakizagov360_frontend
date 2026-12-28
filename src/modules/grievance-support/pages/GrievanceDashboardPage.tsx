import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Plus,
  ShieldAlert,
  Star,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { MaskedPiiField } from "@/components/shared/forms/MaskedPiiField";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { useAppStore } from "@/stores/useAppStore";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "../components/GrievanceStatusBadge";
import {
  BD_DIVISIONS,
  DEFAULT_GRIEVANCE_CATEGORIES,
  GRIEVANCE_OFFICES,
  INTAKE_CHANNEL_LABELS,
} from "../constants/grievanceConstants";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import { logPiiReveal } from "../services/grievanceService";
import { computeSlaStatus } from "../services/slaEngine";
import type { ComplaintRecord } from "../types";

const CHART_COLORS = ["#0B4F6C", "#006A4E", "#2563EB", "#D97706", "#7C3AED", "#DC2626", "#0D9488", "#475569"];

export function GrievanceDashboardPage({
  onNavigate,
}: {
  onNavigate?: (to: string) => void;
} = {}) {
  const db = useGrievanceDb();
  const navigate = (to: string) => {
    if (onNavigate) {
      onNavigate(to);
    } else if (typeof window !== "undefined") {
      window.history.pushState({}, "", to);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  };
  const { language, activeRole } = useAppStore();
  const isBn = language === "bn";

  const [division, setDivision] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [officeId, setOfficeId] = useState("ALL");
  const [viewItem, setViewItem] = useState<ComplaintRecord | null>(null);

  const canRevealPii = activeRole === "SUPER_ADMIN" || activeRole === "GRO" || activeRole === "LEGAL";

  const filtered = useMemo(() => {
    return db.complaints.filter((c) => {
      if (division !== "ALL" && c.division !== division) return false;
      if (category !== "ALL" && c.categoryCode !== category) return false;
      if (officeId !== "ALL" && c.officeId !== officeId) return false;
      return true;
    });
  }, [db.complaints, division, category, officeId]);

  const kpis = useMemo(() => {
    const active = filtered.filter(
      (c) => !["CLOSED", "REJECTED_NON_MAINTAINABLE", "MERGED_DUPLICATE"].includes(c.status),
    );
    const overdue = active.filter((c) => computeSlaStatus(c, db.holidays).health === "OVERDUE");
    const protectedCount = filtered.filter(
      (c) => c.sensitivity === "WHISTLEBLOWER_2011" || c.sensitivity === "SEA_SH_CONFIDENTIAL",
    );
    const remedyPending = filtered.filter((c) => c.status === "RESOLVED_REMEDY_PENDING");
    const pendingApprovals = db.resolutions.filter((r) => r.status === "IN_APPROVAL");
    const avgCsat = db.csatFeedbacks.length
      ? (db.csatFeedbacks.reduce((s, f) => s + f.rating, 0) / db.csatFeedbacks.length).toFixed(1)
      : "0.0";
    return {
      total: filtered.length,
      active: active.length,
      overdue: overdue.length,
      protectedCount: protectedCount.length,
      remedyPending: remedyPending.length,
      pendingApprovals: pendingApprovals.length,
      avgCsat,
    };
  }, [filtered, db.holidays, db.resolutions, db.csatFeedbacks]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => map.set(c.categoryCode, (map.get(c.categoryCode) ?? 0) + 1));
    return Array.from(map.entries()).map(([code, count]) => ({
      name: DEFAULT_GRIEVANCE_CATEGORIES.find((x) => x.code === code)?.en.split(" ")[0] ?? code,
      count,
    }));
  }, [filtered]);

  const divisionData = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => map.set(c.division, (map.get(c.division) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [filtered]);

  const statusPieData = useMemo(() => {
    const closed = filtered.filter((c) => c.status === "CLOSED").length;
    const investigating = filtered.filter((c) => c.status === "INVESTIGATING" || c.status === "HEARING_SCHEDULED").length;
    const appealed = filtered.filter((c) => c.status === "APPEALED").length;
    const pending = Math.max(0, filtered.length - closed - investigating - appealed);
    return [
      { name: "Active / Queue", value: pending },
      { name: "Investigating", value: investigating },
      { name: "Appealed", value: appealed },
      { name: "Closed", value: closed },
    ].filter((x) => x.value > 0);
  }, [filtered]);

  const channelData = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => {
      const label = INTAKE_CHANNEL_LABELS[c.channel]?.en.split(" ")[0] ?? c.channel;
      map.set(label, (map.get(label) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [filtered]);

  const urgentRows = useMemo(() => {
    return filtered
      .filter((c) => {
        const health = computeSlaStatus(c, db.holidays).health;
        return (
          health === "OVERDUE" ||
          health === "DUE_SOON" ||
          c.priority === "LIFE_LIBERTY_24H" ||
          c.sensitivity === "SEA_SH_CONFIDENTIAL" ||
          c.sensitivity === "WHISTLEBLOWER_2011"
        );
      })
      .slice(0, 8);
  }, [filtered, db.holidays]);

  const columns: DataTableColumn<ComplaintRecord>[] = [
    {
      key: "trackingNo",
      label: isBn ? "ট্র্যাকিং নম্বর" : "Tracking No",
      sortable: true,
      render: (r) => (
        <span className="font-mono text-xs font-extrabold text-primary">{r.trackingNo}</span>
      ),
    },
    {
      key: "subject",
      label: isBn ? "বিষয় ও বিভাগ" : "Subject & Division",
      render: (r) => (
        <div className="min-w-[200px]">
          <p className="text-xs font-bold text-foreground line-clamp-1">
            {isBn && r.subjectBn ? r.subjectBn : r.subject}
          </p>
          <p className="text-[10.5px] text-muted-foreground">
            {r.division} • {INTAKE_CHANNEL_LABELS[r.channel]?.en}
          </p>
        </div>
      ),
    },
    {
      key: "sensitivity",
      label: isBn ? "সংবেদনশীলতা" : "Sensitivity",
      render: (r) => <SensitivityBadge level={r.sensitivity} language={language} compact />,
    },
    {
      key: "slaDueDate",
      label: "SLA",
      sortable: true,
      render: (r) => <GrievanceSlaBadge complaint={r} holidays={db.holidays} language={language} />,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      render: (r) => <GrievanceStatusBadge status={r.status} language={language} />,
    },
    {
      key: "actions",
      label: isBn ? "কার্যক্রম" : "Actions",
      render: (r) => (
        <button
          type="button"
          onClick={() => setViewItem(r)}
          className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
          title="View Official Dossier"
        >
          <Eye className="size-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#063b2f] via-[#074d41] to-[#0b2a4a] p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-100">
              {isBn ? "জাতীয় অভিযোগ প্রতিকার কমান্ড সেন্টার" : "National Grievance Redress Command Center"}
            </span>
            <h1 className="text-xl font-extrabold tracking-tight">
              {isBn ? "অভিযোগ ও নাগরিক সহায়তা ড্যাশবোর্ড" : "Executive Grievance & Support Dashboard"}
            </h1>
            <p className="text-xs text-emerald-100/90">
              {filtered.length} {isBn ? "টি অভিযোগ" : "complaints"} • {db.rtiRequests.length} RTI Act 2009 • {db.helpdeskTickets.length} Helpdesk/333
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/grievance/intake/new")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              <Plus className="size-3.5" />
              {isBn ? "নতুন অভিযোগ" : "Log Complaint"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/grievance/sensitive/rti")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              RTI 2009 Vault
            </button>
            <button
              type="button"
              onClick={() => navigate("/grievance/reports/grs-monthly")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              {isBn ? "প্রতিবেদন" : "Cabinet Report"} <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/15 pt-4 sm:grid-cols-3">
          <FormSelect
            label=""
            value={division}
            onChange={(e) => setDivision(e.target.value || "ALL")}
            options={[{ value: "ALL", label: "All Divisions" }, ...BD_DIVISIONS.map((d) => ({ value: d, label: d }))]}
            placeholder="All Divisions"
          />
          <FormSelect
            label=""
            value={category}
            onChange={(e) => setCategory(e.target.value || "ALL")}
            options={[
              { value: "ALL", label: "All Categories" },
              ...DEFAULT_GRIEVANCE_CATEGORIES.map((c) => ({ value: c.code, label: c.en })),
            ]}
            placeholder="All Categories"
          />
          <FormSelect
            label=""
            value={officeId}
            onChange={(e) => setOfficeId(e.target.value || "ALL")}
            options={[
              { value: "ALL", label: "All Offices" },
              ...GRIEVANCE_OFFICES.map((o) => ({ value: o.id, label: o.name })),
            ]}
            placeholder="All Offices"
          />
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          { label: isBn ? "সক্রিয় অভিযোগ" : "Active Cases", value: kpis.active, sub: `of ${kpis.total} total`, icon: Clock, tone: "text-blue-700 bg-blue-50" },
          { label: isBn ? "মেয়াদোত্তীর্ণ" : "Overdue SLA", value: kpis.overdue, sub: "Interim reply needed", icon: AlertTriangle, tone: "text-rose-700 bg-rose-50" },
          { label: isBn ? "সুরক্ষিত / SEA-SH" : "Protected Vault", value: kpis.protectedCount, sub: "Act 2011 + SEA/SH", icon: ShieldAlert, tone: "text-violet-700 bg-violet-50" },
          { label: isBn ? "প্রতিকার অপেক্ষমাণ" : "Remedy Pending", value: kpis.remedyPending, sub: "Closure gate active", icon: CheckCircle2, tone: "text-amber-700 bg-amber-50" },
          { label: isBn ? "অনুমোদন অপেক্ষায়" : "Pending Approvals", value: kpis.pendingApprovals, sub: "In approval chain", icon: Clock, tone: "text-indigo-700 bg-indigo-50" },
          { label: isBn ? "গড় সন্তুষ্টি (CSAT)" : "Avg CSAT", value: `${kpis.avgCsat}/5`, sub: `${db.csatFeedbacks.length} ratings`, icon: Star, tone: "text-emerald-700 bg-emerald-50" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-border bg-card p-3.5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  {card.label}
                </p>
                <span className={`inline-flex size-7 shrink-0 items-center justify-center rounded-lg ${card.tone}`}>
                  <Icon className="size-3.5" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-foreground">{card.value}</p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* 4 Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
            {isBn ? "ধরনভিত্তিক অভিযোগ" : "Complaints by Category"}
          </h3>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0B4F6C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
            {isBn ? "অবস্থাভিত্তিক বিভাজন" : "Status Distribution"}
          </h3>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusPieData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {statusPieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
            {isBn ? "বিভাগভিত্তিক কর্মভার" : "Complaints by Division"}
          </h3>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={divisionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#006A4E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-foreground">
            {isBn ? "মাধ্যমভিত্তিক গ্রহণ" : "Intake Channel Mix"}
          </h3>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={channelData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Urgent Action Queue */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-foreground">
              {isBn ? "জরুরি করণীয় তালিকা" : "Urgent Attention Queue (Overdue, 24h RTI & Protected)"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {urgentRows.length} {isBn ? "টি অভিযোগ অগ্রাধিকার ভিত্তিতে প্রদর্শিত" : "priority items requiring officer review"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/grievance/register/all")}
            className="text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            View All Register →
          </button>
        </div>
        <DataTable data={urgentRows} columns={columns} exportFilename="grievance-urgent-queue" />
      </div>

      {/* Official BD Govt Printable Dossier */}
      {viewItem && (
        <GovRecordViewModal
          open={Boolean(viewItem)}
          onClose={() => setViewItem(null)}
          title={`Official Grievance Dossier — ${viewItem.trackingNo}`}
          formTitle="GRIEVANCE REDRESS CASE DOSSIER (CABINET DIVISION GRS)"
          refNo={viewItem.trackingNo}
          date={viewItem.submittedAt}
          classification={
            viewItem.sensitivity === "NORMAL" ? "INTERNAL" : "CONFIDENTIAL"
          }
          wingName="Grievance Redress Cell • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Case Overview",
              fields: [
                { label: "Tracking No", value: viewItem.trackingNo, mono: true },
                { label: "Status", value: <GrievanceStatusBadge status={viewItem.status} /> },
                { label: "Subject", value: viewItem.subject, fullWidth: true },
                { label: "Category", value: viewItem.categoryCode },
                { label: "Priority", value: viewItem.priority },
                { label: "Channel", value: INTAKE_CHANNEL_LABELS[viewItem.channel]?.en },
                { label: "Division / Office", value: `${viewItem.division} • ${viewItem.officeId}` },
                { label: "Description", value: viewItem.description, fullWidth: true },
              ],
            },
            {
              title: "Complainant & Protection Shield",
              fields: [
                {
                  label: "Sensitivity Tier",
                  value: <SensitivityBadge level={viewItem.sensitivity} />,
                },
                {
                  label: "Complainant Identity",
                  value:
                    viewItem.complainant.isWhistleblowerProtected || viewItem.sensitivity === "SEA_SH_CONFIDENTIAL" ? (
                      <MaskedPiiField
                        value={viewItem.complainant.fullName}
                        canReveal={canRevealPii}
                        onReveal={() => logPiiReveal(viewItem.id, viewItem.trackingNo, "fullName")}
                      />
                    ) : (
                      viewItem.complainant.fullName ?? "Anonymous"
                    ),
                },
                {
                  label: "Assigned Officer",
                  value: viewItem.assignedOfficerName ?? "Unassigned",
                },
                {
                  label: "SLA Due Date",
                  value: viewItem.slaDueDate,
                  mono: true,
                },
              ],
            },
          ]}
        />
      )}
    </div>
  );
}
