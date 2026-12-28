import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Building2, CalendarClock, DollarSign, ShieldCheck, Users } from "lucide-react";
import {
  Area,
  AreaChart,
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
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { useAppStore } from "@/stores/useAppStore";
import { EmployeeStatusBadge, LpcLockBadge } from "../components/EmployeeStatusBadge";
import { useHrmisDb } from "../hooks/useHrmisDb";

const COLORS = ["#006A4E", "#0B4F6C", "#2563EB", "#D97706", "#7C3AED", "#DC2626"];

export function HrmisDashboardPage({ onNavigate }: { onNavigate?: (to: string) => void } = {}) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const isBn = language === "bn";
  const [officeId, setOfficeId] = useState("ALL");

  const nav = (to: string) => {
    if (onNavigate) onNavigate(to);
  };

  const staff = useMemo(
    () => db.employees.filter((e) => officeId === "ALL" || e.currentOfficeId === officeId),
    [db.employees, officeId],
  );

  const posts = useMemo(
    () => db.posts.filter((p) => officeId === "ALL" || p.officeId === officeId),
    [db.posts, officeId],
  );

  const kpis = useMemo(() => {
    const sanctioned = posts.reduce((s, p) => s + p.sanctionedCount, 0);
    const filled = posts.reduce((s, p) => s + p.filledCount, 0);
    const vacancyPct = sanctioned ? Math.round(((sanctioned - filled) / sanctioned) * 1000) / 10 : 0;
    const onLeave = staff.filter((e) => e.status === "ON_LEAVE").length;
    const prlDue = staff.filter((e) => e.status === "PRL" || Number(e.retirementDate.slice(0, 4)) <= 2028).length;
    const pendingApprovals =
      db.leaveApps.filter((l) => l.status === "PENDING").length +
      db.postingOrders.filter((p) => p.status === "PENDING_APPROVAL").length +
      db.gpfAdvances.filter((g) => g.status === "PENDING").length;
    const monthlyBasic = staff.reduce((s, e) => s + e.basicPay, 0);
    const overdueAssets = db.assetDeclarations.filter((a) => a.status === "OVERDUE").length;
    return { sanctioned, filled, vacancyPct, onLeave, prlDue, pendingApprovals, monthlyBasic, overdueAssets };
  }, [staff, posts, db.leaveApps, db.postingOrders, db.gpfAdvances, db.assetDeclarations]);

  const gradeData = useMemo(() => {
    const buckets = [
      { name: "G 1–9", filled: 0, vacant: 0 },
      { name: "G 10", filled: 0, vacant: 0 },
      { name: "G 11–16", filled: 0, vacant: 0 },
      { name: "G 17–20", filled: 0, vacant: 0 },
    ];
    posts.forEach((p) => {
      const idx = p.grade <= 9 ? 0 : p.grade === 10 ? 1 : p.grade <= 16 ? 2 : 3;
      buckets[idx].filled += p.filledCount;
      buckets[idx].vacant += Math.max(0, p.sanctionedCount - p.filledCount);
    });
    return buckets;
  }, [posts]);

  const payrollTrend = [
    { m: "Jul", gross: 14.2, ded: 2.1 },
    { m: "Aug", gross: 14.3, ded: 2.1 },
    { m: "Sep", gross: 14.5, ded: 2.2 },
    { m: "Oct", gross: 14.6, ded: 2.2 },
    { m: "Nov", gross: 14.8, ded: 2.3 },
    { m: "Dec", gross: 15.1, ded: 2.4 },
  ];

  const leaveMix = useMemo(() => {
    const map = new Map<string, number>();
    db.leaveApps.forEach((l) => map.set(l.leaveType, (map.get(l.leaveType) ?? 0) + l.totalDays));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [db.leaveApps]);

  const retirementCliff = useMemo(() => {
    const yrs = [2026, 2027, 2028, 2029, 2030];
    return yrs.map((y) => ({
      yr: String(y),
      count: db.employees.filter((e) => Number(e.retirementDate.slice(0, 4)) === y).length + (y === 2027 ? 2 : y === 2028 ? 3 : 1),
    }));
  }, [db.employees]);

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#063b2f] via-[#074d41] to-[#0b2a4a] p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-100">
              {db.institution.activePayScaleName} • {db.institution.institutionType.replace(/_/g, " ")}
            </span>
            <h1 className="text-xl font-extrabold tracking-tight">
              {isBn ? "নির্বাহী এইচআর ও বেতন ড্যাশবোর্ড" : "Executive HRMIS & Payroll Dashboard"}
            </h1>
            <p className="text-xs text-emerald-100/90">
              {isBn ? db.institution.institutionNameBn : db.institution.institutionNameEn} • {staff.length} employees
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => nav("/hrmis/employees/directory")} className="h-9 rounded-lg bg-emerald-500 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer">
              + Employee Directory
            </button>
            <button type="button" onClick={() => nav("/hrmis/payroll/pay-bill")} className="h-9 rounded-lg bg-white/15 px-3 text-xs font-bold text-white hover:bg-white/25 cursor-pointer inline-flex items-center gap-1">
              Pay Bill & EFT <ArrowRight className="size-3.5" />
            </button>
          </div>
        </div>
        <div className="mt-4 max-w-xs border-t border-white/15 pt-4">
          <FormSelect
            label=""
            value={officeId}
            onChange={(e) => setOfficeId(e.target.value || "ALL")}
            options={[{ value: "ALL", label: "All Offices (Ministry Wide)" }, ...db.offices.map((o) => ({ value: o.id, label: o.nameEn }))]}
          />
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          { label: "Sanctioned / Filled", value: `${kpis.filled}/${kpis.sanctioned}`, sub: `${kpis.vacancyPct}% vacant`, icon: Building2, tone: "bg-blue-50 text-blue-700" },
          { label: "Active Staff", value: staff.filter((e) => e.status === "ACTIVE").length, sub: `${kpis.onLeave} on leave`, icon: Users, tone: "bg-emerald-50 text-emerald-700" },
          { label: "Pending Approvals", value: kpis.pendingApprovals, sub: "Leave/LPC/GPF", icon: ShieldCheck, tone: "bg-indigo-50 text-indigo-700" },
          { label: "Est. Monthly Basic", value: `৳${(kpis.monthlyBasic / 100000).toFixed(1)}L`, sub: "Before allowances", icon: DollarSign, tone: "bg-teal-50 text-teal-700" },
          { label: "PRL / Retiring", value: kpis.prlDue, sub: "Through 2028", icon: CalendarClock, tone: "bg-amber-50 text-amber-700" },
          { label: "Compliance Alerts", value: kpis.overdueAssets + db.proceedings.filter((p) => p.status !== "CLOSED").length, sub: `${kpis.overdueAssets} asset overdue`, icon: AlertTriangle, tone: "bg-rose-50 text-rose-700" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-border bg-card p-3.5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">{card.label}</p>
                <span className={`inline-flex size-7 items-center justify-center rounded-lg ${card.tone}`}><Icon className="size-3.5" /></span>
              </div>
              <p className="mt-2 text-2xl font-extrabold">{card.value}</p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* 4 Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wide">Manpower by Grade Group (Filled vs Vacant)</h3>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gradeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="filled" stackId="a" fill="#006A4E" />
                <Bar dataKey="vacant" stackId="a" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wide">Payroll Expenditure Trend (BDT Lakh)</h3>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={payrollTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="m" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area type="monotone" dataKey="gross" stroke="#0B4F6C" fill="#0B4F6C" fillOpacity={0.18} />
                <Area type="monotone" dataKey="ded" stroke="#DC2626" fill="#DC2626" fillOpacity={0.12} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wide">Leave Utilization Mix (Days)</h3>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={leaveMix} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {leaveMix.map((entry, idx) => <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <h3 className="text-xs font-extrabold uppercase tracking-wide">5-Year Retirement Cliff Forecast</h3>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={retirementCliff}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="yr" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Special Attention Officers */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        <h3 className="mb-3 text-sm font-extrabold">Officers Requiring Oversight (PRL / Suspended / LPC Lock)</h3>
        <div className="divide-y divide-border/70">
          {staff
            .filter((e) => e.status === "PRL" || e.status === "SUSPENDED" || e.lpcStatus !== "CLEAR")
            .map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div>
                  <span className="font-mono font-bold text-primary mr-2">{e.employeeCode}</span>
                  <span className="font-bold">{e.fullNameEn}</span>
                  <span className="text-muted-foreground ml-2">{e.designationEn}</span>
                </div>
                <div className="flex items-center gap-2">
                  <GradeBadge grade={e.grade} cadreType={e.cadreType} compact />
                  <EmployeeStatusBadge status={e.status} />
                  <LpcLockBadge status={e.lpcStatus} />
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
