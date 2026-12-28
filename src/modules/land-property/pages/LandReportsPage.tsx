import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  FileSignature,
  Handshake,
  History,
  MapPinned,
  Printer,
  ShieldAlert,
} from "lucide-react";
import { BarComparisonChart } from "@/components/shared/chart-card/BarComparisonChart";
import { ChartCard } from "@/components/shared/chart-card/ChartCard";
import { DonutBreakdownChart } from "@/components/shared/chart-card/DonutBreakdownChart";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { KpiGrid } from "@/components/shared/stat-card/KpiGrid";
import { KpiStatCard } from "@/components/shared/stat-card/KpiStatCard";
import { useAppStore } from "@/stores/useAppStore";
import {
  MUTATION_STATUS_META,
  POSSESSION_STATUS_META,
} from "../constants/landConstants";
import { useLandDb } from "../hooks/useLandDb";
import type {
  EncroachmentCase,
  LandAuditLog,
  LandRecord,
  LeaseRecord,
  MutationProposal,
  TaxRecord,
} from "../types/landTypes";

export type LandReportMode =
  | "PORTFOLIO"
  | "MUTATION_PENDENCY"
  | "LEASE_RENT"
  | "ENCROACHMENT"
  | "TAX_DUES"
  | "AUDIT_TRAIL";

const META: Record<LandReportMode, { en: string; bn: string }> = {
  PORTFOLIO: { en: "Portfolio Report", bn: "সম্পত্তি পোর্টফোলিও প্রতিবেদন" },
  MUTATION_PENDENCY: { en: "Mutation Pendency Report", bn: "নামজারি অনিষ্পন্ন প্রতিবেদন" },
  LEASE_RENT: { en: "Lease & Rent Report", bn: "ইজারা ও ভাড়া প্রতিবেদন" },
  ENCROACHMENT: { en: "Encroachment Report", bn: "অবৈধ দখল প্রতিবেদন" },
  TAX_DUES: { en: "Tax & Dues Report", bn: "কর ও বকেয়া প্রতিবেদন" },
  AUDIT_TRAIL: { en: "Audit Trail Report", bn: "অডিট ট্রেইল প্রতিবেদন" },
};

interface LandReportsPageProps {
  mode: LandReportMode;
  onNavigate: (to: string) => void;
}

export function LandReportsPage({ mode, onNavigate }: LandReportsPageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useLandDb();
  const meta = META[mode];

  const [officeFilter, setOfficeFilter] = useState("ALL");

  const filteredLands = useMemo(() => {
    if (officeFilter === "ALL") return db.lands;
    return db.lands.filter((l) => l.officeId === officeFilter);
  }, [db.lands, officeFilter]);

  const landIds = useMemo(() => new Set(filteredLands.map((l) => l.id)), [filteredLands]);
  const landById = useMemo(
    () => new Map(db.lands.map((l) => [l.id, l])),
    [db.lands],
  );
  const officeById = useMemo(
    () => new Map(db.offices.map((o) => [o.id, o.name.split("—")[0].trim()])),
    [db.offices],
  );

  const filteredMutations = useMemo(
    () => db.mutations.filter((m) => landIds.has(m.landId)),
    [db.mutations, landIds],
  );
  const filteredLeases = useMemo(
    () => db.leases.filter((l) => landIds.has(l.landId)),
    [db.leases, landIds],
  );
  const filteredEncroachments = useMemo(
    () => db.encroachments.filter((e) => landIds.has(e.landId)),
    [db.encroachments, landIds],
  );
  const filteredTaxes = useMemo(
    () => db.taxes.filter((t) => landIds.has(t.landId)),
    [db.taxes, landIds],
  );

  const handlePrint = () => {
    window.print();
  };

  // --- Columns per report mode ---
  const portfolioCols: DataTableColumn<LandRecord>[] = [
    {
      key: "propertyNo",
      label: isBn ? "সম্পত্তি নং" : "Property No",
      sortable: true,
      accessor: (r) => r.propertyNo,
      render: (r) => <span className="font-mono font-bold text-primary text-xs">{r.propertyNo}</span>,
    },
    {
      key: "name",
      label: isBn ? "নাম ও মৌজা" : "Name & Mouza",
      sortable: true,
      accessor: (r) => `${r.name} ${r.geo.mouza}`,
      render: (r) => (
        <div>
          <div className="font-bold text-xs text-foreground">{r.name}</div>
          <div className="text-[10.5px] text-muted-foreground">
            {r.geo.mouza} (JL {r.geo.jlNo}) • {officeById.get(r.officeId) || r.officeId}
          </div>
        </div>
      ),
    },
    {
      key: "area",
      label: isBn ? "আয়তন (শতাংশ)" : "Area (Dec)",
      sortable: true,
      accessor: (r) => r.totalAreaDecimal,
      render: (r) => <span className="tabular-nums font-semibold text-xs">{r.totalAreaDecimal.toFixed(2)}</span>,
    },
    {
      key: "mutation",
      label: isBn ? "নামজারি" : "Mutation",
      sortable: true,
      accessor: (r) => r.mutationStatus,
      render: (r) => {
        const m = MUTATION_STATUS_META[r.mutationStatus];
        return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${m.className}`}>
            {isBn ? m.labelBn : m.labelEn}
          </span>
        );
      },
    },
    {
      key: "possession",
      label: isBn ? "দখল" : "Possession",
      sortable: true,
      accessor: (r) => r.possessionStatus,
      render: (r) => {
        const p = POSSESSION_STATUS_META[r.possessionStatus];
        return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${p.className}`}>
            {isBn ? p.labelBn : p.labelEn}
          </span>
        );
      },
    },
    {
      key: "tax",
      label: isBn ? "খাজনা" : "Tax",
      sortable: true,
      accessor: (r) => r.taxStatus,
      render: (r) => (
        <span className="text-xs font-semibold text-muted-foreground">{r.taxStatus.replace(/_/g, " ")}</span>
      ),
    },
  ];

  const mutationCols: DataTableColumn<MutationProposal>[] = [
    {
      key: "proposalNo",
      label: isBn ? "প্রস্তাব নং" : "Proposal No",
      sortable: true,
      accessor: (m) => m.proposalNo,
      render: (m) => <span className="font-mono font-bold text-primary text-xs">{m.proposalNo}</span>,
    },
    {
      key: "plot",
      label: isBn ? "প্লট ও মালিক" : "Plot & Proposed Owner",
      accessor: (m) => `${landById.get(m.landId)?.propertyNo || m.landId} ${m.proposedOwnerName}`,
      render: (m) => (
        <div>
          <div className="font-bold text-xs text-foreground">{landById.get(m.landId)?.propertyNo || m.landId}</div>
          <div className="text-[10.5px] text-muted-foreground">{m.proposedOwnerName} • {m.acLandOffice}</div>
        </div>
      ),
    },
    {
      key: "reason",
      label: isBn ? "কারণ" : "Reason",
      sortable: true,
      accessor: (m) => m.reason,
      render: (m) => <span className="text-xs">{m.reason}</span>,
    },
    {
      key: "sla",
      label: isBn ? "এসএলএ তারিখ" : "SLA Due",
      sortable: true,
      accessor: (m) => m.slaDueDate,
      render: (m) => <span className="tabular-nums text-xs">{m.slaDueDate}</span>,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (m) => m.status,
      render: (m) => (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
          {m.status.replace(/_/g, " ")}
        </span>
      ),
    },
  ];

  const leaseCols: DataTableColumn<LeaseRecord>[] = [
    {
      key: "leaseNo",
      label: isBn ? "ইজারা নং" : "Lease No",
      sortable: true,
      accessor: (l) => l.leaseNo,
      render: (l) => <span className="font-mono font-bold text-primary text-xs">{l.leaseNo}</span>,
    },
    {
      key: "lessee",
      label: isBn ? "ইজারাদার" : "Lessee & Plot",
      accessor: (l) => `${l.lesseeName} ${landById.get(l.landId)?.propertyNo || l.landId}`,
      render: (l) => (
        <div>
          <div className="font-bold text-xs text-foreground">{l.lesseeName}</div>
          <div className="text-[10.5px] text-muted-foreground">{landById.get(l.landId)?.propertyNo || l.landId}</div>
        </div>
      ),
    },
    {
      key: "period",
      label: isBn ? "মেয়াদ" : "Term",
      accessor: (l) => l.endDate,
      render: (l) => <span className="tabular-nums text-xs">{l.startDate} → {l.endDate}</span>,
    },
    {
      key: "rent",
      label: isBn ? "বার্ষিক ভাড়া" : "Annual Rent",
      sortable: true,
      accessor: (l) => l.annualRentBdt,
      render: (l) => <span className="tabular-nums text-xs font-semibold">৳{l.annualRentBdt.toLocaleString()}</span>,
    },
    {
      key: "dues",
      label: isBn ? "বকেয়া" : "Dues",
      sortable: true,
      accessor: (l) => l.duesBdt,
      render: (l) => (
        <span className={`tabular-nums text-xs font-bold ${l.duesBdt > 0 ? "text-destructive" : "text-success"}`}>
          ৳{l.duesBdt.toLocaleString()}
        </span>
      ),
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (l) => l.status,
      render: (l) => (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet/15 text-violet">
          {l.status.replace(/_/g, " ")}
        </span>
      ),
    },
  ];

  const encCols: DataTableColumn<EncroachmentCase>[] = [
    {
      key: "caseNo",
      label: isBn ? "মামলা নং" : "Case No",
      sortable: true,
      accessor: (e) => e.caseNo,
      render: (e) => <span className="font-mono font-bold text-destructive text-xs">{e.caseNo}</span>,
    },
    {
      key: "encroacher",
      label: isBn ? "দখলদার ও প্লট" : "Encroacher & Plot",
      accessor: (e) => `${e.encroacherName} ${landById.get(e.landId)?.propertyNo || e.landId}`,
      render: (e) => (
        <div>
          <div className="font-bold text-xs text-foreground">{e.encroacherName}</div>
          <div className="text-[10.5px] text-muted-foreground">
            {landById.get(e.landId)?.propertyNo || e.landId} • Dag {e.affectedDagNos}
          </div>
        </div>
      ),
    },
    {
      key: "area",
      label: isBn ? "দখলকৃত জমি" : "Area (Dec)",
      sortable: true,
      accessor: (e) => e.encroachedAreaDecimal,
      render: (e) => <span className="tabular-nums text-xs font-semibold">{e.encroachedAreaDecimal}</span>,
    },
    {
      key: "type",
      label: isBn ? "ধরন" : "Type",
      sortable: true,
      accessor: (e) => e.encroachmentType,
      render: (e) => <span className="text-xs">{e.encroachmentType}</span>,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (e) => e.status,
      render: (e) => (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-destructive/12 text-destructive">
          {e.status.replace(/_/g, " ")}
        </span>
      ),
    },
  ];

  const taxCols: DataTableColumn<TaxRecord>[] = [
    {
      key: "land",
      label: isBn ? "প্লট ও অর্থবছর" : "Plot & FY",
      accessor: (t) => `${landById.get(t.landId)?.propertyNo || t.landId} ${t.fiscalYear}`,
      render: (t) => (
        <div>
          <div className="font-mono font-bold text-xs text-primary">{landById.get(t.landId)?.propertyNo || t.landId}</div>
          <div className="text-[10.5px] text-muted-foreground">FY {t.fiscalYear} • {t.taxType.replace(/_/g, " ")}</div>
        </div>
      ),
    },
    {
      key: "base",
      label: isBn ? "মূল কর" : "Base Demand",
      sortable: true,
      accessor: (t) => t.baseDemandBdt,
      render: (t) => <span className="tabular-nums text-xs">৳{t.baseDemandBdt.toLocaleString()}</span>,
    },
    {
      key: "penalty",
      label: isBn ? "জরিমানা (৬.২৫%)" : "Penalty (6.25%)",
      sortable: true,
      accessor: (t) => t.penaltyBdt,
      render: (t) => <span className="tabular-nums text-xs text-destructive">৳{t.penaltyBdt.toLocaleString()}</span>,
    },
    {
      key: "total",
      label: isBn ? "মোট দাবি" : "Total Demand",
      sortable: true,
      accessor: (t) => t.totalDemandBdt,
      render: (t) => <span className="tabular-nums text-xs font-bold">৳{t.totalDemandBdt.toLocaleString()}</span>,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (t) => t.status,
      render: (t) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            t.status === "PAID"
              ? "bg-success/15 text-success"
              : t.status === "DUE"
                ? "bg-rose/15 text-rose"
                : "bg-info/12 text-info"
          }`}
        >
          {t.status}
        </span>
      ),
    },
  ];

  const auditCols: DataTableColumn<LandAuditLog>[] = [
    {
      key: "time",
      label: isBn ? "সময়" : "Timestamp",
      sortable: true,
      accessor: (a) => a.timestamp,
      render: (a) => <span className="tabular-nums text-[11px] text-muted-foreground">{a.timestamp.slice(0, 19).replace("T", " ")}</span>,
    },
    {
      key: "actor",
      label: isBn ? "ব্যবহারকারী" : "Actor",
      accessor: (a) => `${a.actorName} ${a.actorRole}`,
      render: (a) => (
        <div>
          <div className="font-bold text-xs text-foreground">{a.actorName}</div>
          <div className="text-[10.5px] text-muted-foreground">{a.actorRole}</div>
        </div>
      ),
    },
    {
      key: "action",
      label: isBn ? "কার্যক্রম" : "Action",
      sortable: true,
      accessor: (a) => a.action,
      render: (a) => <span className="font-mono text-[10.5px] font-bold text-primary">{a.action}</span>,
    },
    {
      key: "ref",
      label: isBn ? "রেফারেন্স" : "Ref",
      accessor: (a) => `${a.entityType} ${a.entityRef}`,
      render: (a) => <span className="text-xs font-semibold">{a.entityType} • {a.entityRef}</span>,
    },
    {
      key: "summary",
      label: isBn ? "বিবরণ" : "Summary",
      accessor: (a) => a.summary,
      render: (a) => <span className="text-xs text-muted-foreground">{a.summary}</span>,
    },
  ];

  // --- Summary stats & chart data per report mode ---
  const summary = useMemo(() => {
    if (mode === "PORTFOLIO") {
      const totalDec = filteredLands.reduce((s, l) => s + l.totalAreaDecimal, 0);
      const mutated = filteredLands.filter((l) => l.mutationStatus === "COMPLETED").length;
      const buildings = db.buildings.filter((b) => landIds.has(b.landId)).length;
      const byOffice = db.offices.map((o) => ({
        name: o.name.split("—")[0].trim(),
        value: filteredLands.filter((l) => l.officeId === o.id).length,
      }));
      const byPossession = (["OWN", "LEASED", "VACANT", "OTHER_OFFICE", "ENCROACHED"] as const)
        .map((k) => ({
          name: isBn ? POSSESSION_STATUS_META[k].labelBn : POSSESSION_STATUS_META[k].labelEn,
          value: filteredLands.filter((l) => l.possessionStatus === k).length,
          color:
            k === "OWN"
              ? "#0b6e4f"
              : k === "LEASED"
                ? "#7c3aed"
                : k === "ENCROACHED"
                  ? "#e11d48"
                  : k === "VACANT"
                    ? "#64748b"
                    : "#2563eb",
        }))
        .filter((d) => d.value > 0);
      return {
        kpis: [
          { label: isBn ? "মোট প্লট" : "Total Plots", value: filteredLands.length, subtitle: `${(totalDec / 100).toFixed(2)} ac`, colorToken: "primary" as const, icon: MapPinned, spark: [12, 14, 15, 16, 17, filteredLands.length] },
          { label: isBn ? "মোট আয়তন" : "Total Area", value: `${totalDec.toFixed(1)}`, subtitle: isBn ? "শতাংশ" : "Decimals", colorToken: "info" as const, icon: MapPinned, spark: [200, 220, 240, 260, 270, Math.round(totalDec)] },
          { label: isBn ? "নামজারি সম্পন্ন" : "Mutated Plots", value: mutated, subtitle: `${filteredLands.length ? Math.round((mutated / filteredLands.length) * 100) : 0}% complete`, colorToken: "success" as const, icon: FileSignature, spark: [4, 5, 6, 7, 8, mutated] },
          { label: isBn ? "মোট ভবন" : "Buildings", value: buildings, subtitle: isBn ? "নিবন্ধিত" : "Registered structures", colorToken: "violet" as const, icon: Handshake, spark: [3, 4, 4, 5, 6, buildings] },
        ],
        barTitle: isBn ? "দপ্তরভিত্তিক প্লট" : "Plots by Office",
        barLabel: isBn ? "প্লট" : "Plots",
        barData: byOffice,
        donutTitle: isBn ? "দখল বিভাজন" : "Possession Breakdown",
        donutCenter: isBn ? "প্লট" : "Plots",
        donutData: byPossession,
      };
    }

    if (mode === "MUTATION_PENDENCY") {
      const pending = filteredMutations.filter((m) => m.status === "UNDER_VERIFICATION" || m.status === "HEARING_OBJECTION").length;
      const dcr = filteredMutations.filter((m) => m.status === "APPROVED_AWAITING_DCR").length;
      const done = filteredMutations.filter((m) => m.status === "COMPLETED").length;
      const statuses = ["UNDER_VERIFICATION", "HEARING_OBJECTION", "AWAITING_APPROVAL", "APPROVED_AWAITING_DCR", "COMPLETED", "RETURNED", "REJECTED"] as const;
      return {
        kpis: [
          { label: isBn ? "মোট প্রস্তাব" : "Total Proposals", value: filteredMutations.length, subtitle: isBn ? "সকল অবস্থা" : "All statuses", colorToken: "primary" as const, icon: FileSignature, spark: [2, 3, 4, 5, 6, filteredMutations.length] },
          { label: isBn ? "যাচাই / শুনানিতে" : "Verification / Hearing", value: pending, subtitle: isBn ? "অপেক্ষমান" : "In progress", colorToken: "warning" as const, icon: AlertTriangle, spark: [3, 2, 2, 3, 2, pending] },
          { label: isBn ? "ডিসিআর অপেক্ষায়" : "Awaiting DCR", value: dcr, subtitle: isBn ? "অনুমোদিত" : "Approved", colorToken: "info" as const, icon: Banknote, spark: [1, 1, 2, 1, 1, dcr] },
          { label: isBn ? "সম্পন্ন" : "Completed", value: done, subtitle: isBn ? "নতুন খতিয়ান জারি" : "New Khatian issued", colorToken: "success" as const, icon: FileSignature, spark: [0, 1, 1, 2, 2, done] },
        ],
        barTitle: isBn ? "অবস্থাভিত্তিক প্রস্তাব" : "Proposals by Status",
        barLabel: isBn ? "প্রস্তাব" : "Proposals",
        barData: statuses.map((s) => ({
          name: s.replace(/_/g, " ").slice(0, 14),
          value: filteredMutations.filter((m) => m.status === s).length,
        })).filter((d) => d.value > 0),
        donutTitle: isBn ? "নামজারির কারণ" : "By Reason",
        donutCenter: isBn ? "মোট" : "Total",
        donutData: Array.from(new Set(filteredMutations.map((m) => m.reason))).map((r, i) => ({
          name: r,
          value: filteredMutations.filter((m) => m.reason === r).length,
          color: ["#0b6e4f", "#2563eb", "#7c3aed", "#f59e0b", "#e11d48", "#0d9488"][i % 6],
        })),
      };
    }

    if (mode === "LEASE_RENT") {
      const active = filteredLeases.filter((l) => l.status === "ACTIVE" || l.status === "EXPIRING_SOON").length;
      const exp = filteredLeases.filter((l) => l.status === "EXPIRING_SOON").length;
      const annual = filteredLeases.reduce((s, l) => s + l.annualRentBdt, 0);
      const dues = filteredLeases.reduce((s, l) => s + l.duesBdt, 0);
      return {
        kpis: [
          { label: isBn ? "চলমান ইজারা" : "Active Leases", value: active, subtitle: isBn ? "অনুমোদিত" : "Active / Expiring", colorToken: "primary" as const, icon: Handshake, spark: [2, 2, 3, 3, 4, active] },
          { label: isBn ? "মেয়াদ শেষের পথে" : "Expiring Soon", value: exp, subtitle: isBn ? "৯০ দিনের মধ্যে" : "Within 90 days", colorToken: "warning" as const, icon: AlertTriangle, spark: [1, 1, 1, 2, 1, exp] },
          { label: isBn ? "বার্ষিক ভাড়া দাবি" : "Annual Rent", value: `৳${annual.toLocaleString()}`, subtitle: isBn ? "মোট নির্ধারিত" : "Scheduled rent", colorToken: "info" as const, icon: Banknote, spark: [100, 120, 140, 150, 160, Math.round(annual / 1000)] },
          { label: isBn ? "বকেয়া ভাড়া" : "Rent Arrears", value: `৳${dues.toLocaleString()}`, subtitle: isBn ? "আদায়যোগ্য" : "Recoverable dues", colorToken: "rose" as const, icon: Banknote, spark: [40, 35, 30, 28, 25, Math.round(dues / 1000)] },
        ],
        barTitle: isBn ? "অবস্থাভিত্তিক ইজারা" : "Leases by Status",
        barLabel: isBn ? "ইজারা" : "Leases",
        barData: Array.from(new Set(filteredLeases.map((l) => l.status))).map((s) => ({
          name: s.replace(/_/g, " "),
          value: filteredLeases.filter((l) => l.status === s).length,
        })),
        donutTitle: isBn ? "ইজারা বনাম বরাদ্দ" : "Lease vs Allotment",
        donutCenter: isBn ? "মোট" : "Total",
        donutData: [
          { name: "Lease", value: filteredLeases.filter((l) => !l.isAllotment).length, color: "#7c3aed" },
          { name: "Allotment", value: filteredLeases.filter((l) => l.isAllotment).length, color: "#2563eb" },
        ].filter((d) => d.value > 0),
      };
    }

    if (mode === "ENCROACHMENT") {
      const area = filteredEncroachments.reduce((s, e) => s + e.encroachedAreaDecimal, 0);
      const stay = filteredEncroachments.filter((e) => e.status === "COURT_STAY").length;
      const recovered = filteredEncroachments.filter((e) => e.status === "RECOVERED").length;
      return {
        kpis: [
          { label: isBn ? "মোট মামলা" : "Total Cases", value: filteredEncroachments.length, subtitle: isBn ? "নথিভুক্ত" : "Logged cases", colorToken: "destructive" as const, icon: ShieldAlert, spark: [2, 2, 3, 3, 3, filteredEncroachments.length] },
          { label: isBn ? "দখলকৃত জমি" : "Encroached Area", value: `${area.toFixed(1)}`, subtitle: isBn ? "শতাংশ" : "Decimals", colorToken: "warning" as const, icon: MapPinned, spark: [10, 12, 15, 14, 13, Math.round(area)] },
          { label: isBn ? "আদালতের স্থগিতাদেশ" : "Court Stay", value: stay, subtitle: isBn ? "কার্যক্রম স্থগিত" : "Action locked", colorToken: "rose" as const, icon: AlertTriangle, spark: [1, 1, 1, 1, 1, stay] },
          { label: isBn ? "উদ্ধারকৃত" : "Recovered", value: recovered, subtitle: isBn ? "দখলমুক্ত" : "Closed cases", colorToken: "success" as const, icon: ShieldAlert, spark: [0, 0, 1, 1, 1, recovered] },
        ],
        barTitle: isBn ? "অবস্থাভিত্তিক মামলা" : "Cases by Status",
        barLabel: isBn ? "মামলা" : "Cases",
        barData: Array.from(new Set(filteredEncroachments.map((e) => e.status))).map((s) => ({
          name: s.replace(/_/g, " "),
          value: filteredEncroachments.filter((e) => e.status === s).length,
        })),
        donutTitle: isBn ? "দখলের ধরন" : "Encroachment Type",
        donutCenter: isBn ? "মামলা" : "Cases",
        donutData: Array.from(new Set(filteredEncroachments.map((e) => e.encroachmentType))).map((t, i) => ({
          name: t,
          value: filteredEncroachments.filter((e) => e.encroachmentType === t).length,
          color: ["#e11d48", "#f59e0b", "#7c3aed", "#2563eb"][i % 4],
        })),
      };
    }

    if (mode === "TAX_DUES") {
      const demand = filteredTaxes.reduce((s, t) => s + t.totalDemandBdt, 0);
      const penalty = filteredTaxes.reduce((s, t) => s + t.penaltyBdt, 0);
      const paid = filteredTaxes.filter((t) => t.status === "PAID").reduce((s, t) => s + t.totalDemandBdt, 0);
      return {
        kpis: [
          { label: isBn ? "মোট কর রেকর্ড" : "Tax Assessments", value: filteredTaxes.length, subtitle: isBn ? "খাজনা ও হোল্ডিং" : "LD + Holding Tax", colorToken: "primary" as const, icon: Banknote, spark: [8, 9, 10, 11, 12, filteredTaxes.length] },
          { label: isBn ? "মোট দাবি" : "Total Demand", value: `৳${demand.toLocaleString()}`, subtitle: isBn ? "জরিমানাসহ" : "Incl. penalty", colorToken: "info" as const, icon: Banknote, spark: [50, 60, 70, 75, 80, Math.round(demand / 1000)] },
          { label: isBn ? "জরিমানা (৬.২৫%)" : "Penalty (6.25%)", value: `৳${penalty.toLocaleString()}`, subtitle: isBn ? "বকেয়া জরিমানা" : "Late interest", colorToken: "rose" as const, icon: AlertTriangle, spark: [2, 3, 4, 4, 5, Math.round(penalty / 100)] },
          { label: isBn ? "পরিশোধিত" : "Total Collected", value: `৳${paid.toLocaleString()}`, subtitle: isBn ? "ই-দাখিলা প্রাপ্ত" : "e-Dakhila verified", colorToken: "success" as const, icon: Banknote, spark: [20, 30, 35, 40, 42, Math.round(paid / 1000)] },
        ],
        barTitle: isBn ? "ধরনভিত্তিক কর দাবি" : "Demand by Tax Type",
        barLabel: isBn ? "টাকা (BDT)" : "BDT",
        barData: [
          { name: "LD Tax", value: filteredTaxes.filter((t) => t.taxType === "LD_TAX").reduce((s, t) => s + t.totalDemandBdt, 0) },
          { name: "Holding Tax", value: filteredTaxes.filter((t) => t.taxType === "HOLDING_TAX").reduce((s, t) => s + t.totalDemandBdt, 0) },
        ],
        donutTitle: isBn ? "পরিশোধের অবস্থা" : "Payment Status",
        donutCenter: isBn ? "রেকর্ড" : "Records",
        donutData: [
          { name: "Paid", value: filteredTaxes.filter((t) => t.status === "PAID").length, color: "#0b6e4f" },
          { name: "Due", value: filteredTaxes.filter((t) => t.status === "DUE").length, color: "#e11d48" },
          { name: "Exempt", value: filteredTaxes.filter((t) => t.status === "EXEMPT").length, color: "#2563eb" },
        ].filter((d) => d.value > 0),
      };
    }

    // AUDIT_TRAIL
    const actors = new Set(db.auditLogs.map((a) => a.actorName)).size;
    const landEvents = db.auditLogs.filter((a) => a.entityType === "LAND" || a.entityType === "MUTATION").length;
    const secEvents = db.auditLogs.filter((a) => a.action.includes("STAY") || a.action.includes("CUSTODY")).length;
    const actionCounts = new Map<string, number>();
    db.auditLogs.forEach((a) => actionCounts.set(a.action, (actionCounts.get(a.action) || 0) + 1));
    const entityCounts = new Map<string, number>();
    db.auditLogs.forEach((a) => entityCounts.set(a.entityType, (entityCounts.get(a.entityType) || 0) + 1));
    return {
      kpis: [
        { label: isBn ? "মোট লগ এন্ট্রি" : "Audit Events", value: db.auditLogs.length, subtitle: isBn ? "অপরিবর্তনীয়" : "Immutable log", colorToken: "primary" as const, icon: History, spark: [4, 6, 8, 10, 12, db.auditLogs.length] },
        { label: isBn ? "সক্রিয় ব্যবহারকারী" : "Unique Actors", value: actors, subtitle: isBn ? "অফিসার/অ্যাডমিন" : "Roles recorded", colorToken: "info" as const, icon: History, spark: [1, 2, 2, 3, 3, actors] },
        { label: isBn ? "ভূমি ও নামজারি" : "Land & Mutation", value: landEvents, subtitle: isBn ? "রেকর্ড পরিবর্তন" : "Register events", colorToken: "success" as const, icon: MapPinned, spark: [1, 2, 3, 4, 5, landEvents] },
        { label: isBn ? "নিরাপত্তা/হেফাজত" : "Stay & Custody", value: secEvents, subtitle: isBn ? "সংবেদনশীল কাজ" : "Sensitive actions", colorToken: "warning" as const, icon: ShieldAlert, spark: [0, 1, 1, 2, 2, secEvents] },
      ],
      barTitle: isBn ? "শীর্ষ কার্যক্রম" : "Top Actions",
      barLabel: isBn ? "সংখ্যা" : "Count",
      barData: Array.from(actionCounts.entries()).slice(0, 6).map(([name, value]) => ({ name: name.slice(0, 16), value })),
      donutTitle: isBn ? "এনটিটি ধরন" : "By Entity Type",
      donutCenter: isBn ? "লগ" : "Events",
      donutData: Array.from(entityCounts.entries()).map(([name, value], i) => ({
        name,
        value,
        color: ["#0b6e4f", "#2563eb", "#7c3aed", "#f59e0b", "#e11d48", "#0d9488"][i % 6],
      })),
    };
  }, [mode, filteredLands, filteredMutations, filteredLeases, filteredEncroachments, filteredTaxes, db.buildings, db.offices, db.auditLogs, landIds, isBn]);

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "প্রতিবেদনসমূহ" : "Reports" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={{
          label: isBn ? "প্রিন্ট প্রতিবেদন" : "Print Report",
          icon: Printer,
          onClick: handlePrint,
        }}
      />

      {mode !== "AUDIT_TRAIL" && (
        <div className="rounded-xl bg-card border border-border/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-muted-foreground">
            {isBn ? "দপ্তর অনুযায়ী প্রতিবেদন ফিল্টার করুন" : "Filter report data by office"}
          </div>
          <div className="w-full sm:w-72">
            <FormSelect
              label=""
              value={officeFilter}
              onChange={(e) => setOfficeFilter(e.target.value)}
              options={[
                { value: "ALL", label: isBn ? "সকল দপ্তর" : "All Offices" },
                ...db.offices.map((o) => ({ value: o.id, label: o.name.split("—")[0].trim() })),
              ]}
            />
          </div>
        </div>
      )}

      <KpiGrid>
        {summary.kpis.map((k) => (
          <KpiStatCard
            key={k.label}
            label={k.label}
            value={k.value}
            subtitle={k.subtitle}
            colorToken={k.colorToken}
            icon={k.icon}
            sparklineData={k.spark}
          />
        ))}
      </KpiGrid>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <ChartCard title={summary.barTitle} subtitle={isBn ? "লাইভ ডেটা বিশ্লেষণ" : "Live portfolio analytics"}>
            <BarComparisonChart data={summary.barData} seriesLabel={summary.barLabel} />
          </ChartCard>
        </div>
        <ChartCard title={summary.donutTitle} subtitle={isBn ? "অনুপাত বিভাজন" : "Distribution share"}>
          <DonutBreakdownChart data={summary.donutData} centerLabel={summary.donutCenter} />
        </ChartCard>
      </div>

      {mode === "PORTFOLIO" && (
        <DataTable
          columns={portfolioCols}
          data={filteredLands}
          exportFilename="land-portfolio-report"
          onRowClick={(r) => onNavigate(`/land-property/land-register/${r.id}`)}
        />
      )}
      {mode === "MUTATION_PENDENCY" && (
        <DataTable
          columns={mutationCols}
          data={filteredMutations}
          exportFilename="land-mutation-pendency-report"
          onRowClick={(m) => onNavigate(`/land-property/land-register/${m.landId}`)}
        />
      )}
      {mode === "LEASE_RENT" && (
        <DataTable
          columns={leaseCols}
          data={filteredLeases}
          exportFilename="land-lease-rent-report"
          onRowClick={(l) => onNavigate(`/land-property/land-register/${l.landId}`)}
        />
      )}
      {mode === "ENCROACHMENT" && (
        <DataTable
          columns={encCols}
          data={filteredEncroachments}
          exportFilename="land-encroachment-report"
          onRowClick={(e) => onNavigate(`/land-property/land-register/${e.landId}`)}
        />
      )}
      {mode === "TAX_DUES" && (
        <DataTable
          columns={taxCols}
          data={filteredTaxes}
          exportFilename="land-tax-dues-report"
          onRowClick={(t) => onNavigate(`/land-property/land-register/${t.landId}`)}
        />
      )}
      {mode === "AUDIT_TRAIL" && (
        <DataTable
          columns={auditCols}
          data={db.auditLogs}
          exportFilename="land-audit-trail-report"
        />
      )}
    </div>
  );
}
