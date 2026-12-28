import { useMemo, useState } from "react";
import { Handshake, Lock } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useLandDb } from "../hooks/useLandDb";
import { checkPreTransferGuard, createLeaseRecord } from "../services/landService";
import type { LeaseRecord } from "../types/landTypes";

export type LandLeaseMode =
  | "APPLICATIONS"
  | "ACTIVE"
  | "ALLOTMENTS"
  | "RENT_DUES"
  | "EXPIRY_RENEWAL";

const META: Record<LandLeaseMode, { en: string; bn: string }> = {
  APPLICATIONS: { en: "Lease Applications", bn: "ইজারা আবেদন" },
  ACTIVE: { en: "Active Leases", bn: "চলমান ইজারা" },
  ALLOTMENTS: { en: "Allotments", bn: "বরাদ্দসমূহ" },
  RENT_DUES: { en: "Rent & Dues", bn: "ভাড়া ও বকেয়া" },
  EXPIRY_RENEWAL: { en: "Expiry & Renewal", bn: "মেয়াদ ও নবায়ন" },
};

interface LandLeasePageProps {
  mode: LandLeaseMode;
  onNavigate: (to: string) => void;
}

export function LandLeasePage({ mode, onNavigate }: LandLeasePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  const [open, setOpen] = useState(false);
  const [landId, setLandId] = useState(db.lands[0]?.id || "");
  const [lesseeName, setLesseeName] = useState("");
  const [lesseeNid, setLesseeNid] = useState("");
  const [lesseeMobile, setLesseeMobile] = useState("");
  const [lesseeAddress, setLesseeAddress] = useState("");
  const [purpose, setPurpose] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("2031-12-31");
  const [salami, setSalami] = useState("0");
  const [annualRent, setAnnualRent] = useState("120000");
  const [schedule, setSchedule] = useState<LeaseRecord["paymentSchedule"]>("ANNUAL");
  const [isAllotment, setIsAllotment] = useState(mode === "ALLOTMENTS");

  const guard = useMemo(() => checkPreTransferGuard(landId), [landId, db.lands]);

  const rows = useMemo(() => {
    if (mode === "APPLICATIONS") return db.leases.filter((l) => l.status === "APPLICATION");
    if (mode === "ACTIVE") return db.leases.filter((l) => l.status === "ACTIVE");
    if (mode === "ALLOTMENTS") return db.leases.filter((l) => l.isAllotment);
    if (mode === "RENT_DUES") return db.leases.filter((l) => l.duesBdt > 0);
    if (mode === "EXPIRY_RENEWAL") return db.leases.filter((l) => l.status === "EXPIRING_SOON" || l.status === "EXPIRED");
    return db.leases;
  }, [db.leases, mode]);

  const cols: DataTableColumn<LeaseRecord>[] = [
    { key: "leaseNo", label: "Lease No", accessor: (l) => l.leaseNo, render: (l) => <span className="font-mono font-bold text-primary text-xs">{l.leaseNo}</span> },
    {
      key: "lessee",
      label: "Lessee & Plot",
      accessor: (l) => `${l.lesseeName} ${l.landId}`,
      render: (l) => (
        <div>
          <div className="font-bold text-xs">{l.lesseeName}</div>
          <div className="text-[10.5px] text-muted-foreground">{db.lands.find((x) => x.id === l.landId)?.propertyNo || l.landId} • {l.purpose}</div>
        </div>
      ),
    },
    { key: "period", label: "Term", accessor: (l) => `${l.startDate} ${l.endDate}`, render: (l) => <span className="text-xs tabular-nums">{l.startDate} → {l.endDate}</span> },
    { key: "rent", label: "Annual Rent", accessor: (l) => l.annualRentBdt, render: (l) => <span className="text-xs font-bold tabular-nums">৳{l.annualRentBdt.toLocaleString()}</span> },
    { key: "dues", label: "Dues", accessor: (l) => l.duesBdt, render: (l) => <span className={`text-xs font-bold tabular-nums ${l.duesBdt > 0 ? "text-destructive" : "text-success"}`}>৳{l.duesBdt.toLocaleString()}</span> },
    { key: "status", label: "Status", accessor: (l) => l.status, render: (l) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${l.status === "EXPIRING_SOON" ? "bg-warning/15 text-amber-800" : l.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-primary/10 text-primary"}`}>{l.status.replace(/_/g, " ")}</span> },
  ];

  const handleSave = () => {
    if (!lesseeName.trim() || !lesseeNid.trim() || !lesseeMobile.trim()) {
      toast.error("Lessee name, NID/Reg, and mobile are required.");
      return;
    }
    const res = createLeaseRecord(
      {
        landId,
        lesseeName: lesseeName.trim(),
        lesseeNidOrReg: lesseeNid.trim(),
        lesseeMobile: lesseeMobile.trim(),
        lesseeAddress: lesseeAddress.trim() || "Dhaka",
        purpose: purpose.trim() || "Commercial Use",
        startDate,
        endDate,
        salamiBdt: Number(salami) || 0,
        annualRentBdt: Number(annualRent) || 0,
        paymentSchedule: schedule,
        isAllotment,
      },
      profile.nameEn,
      activeRole,
    );
    if (!res.ok || !res.data) {
      toast.error(res.error || "Pre-Transfer Guard blocked lease.");
      return;
    }
    toast.success(`Created ${res.data.leaseNo}.`);
    setOpen(false);
    setLesseeName("");
    setLesseeNid("");
    setLesseeMobile("");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "ইজারা ও বরাদ্দ" : "Lease & Allotment" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite
            ? { label: "+ New Lease / Allotment", icon: Handshake, onClick: () => setOpen(true) }
            : undefined
        }
      />

      <DataTable
        columns={cols}
        data={rows}
        exportFilename={`land-lease-${mode.toLowerCase()}`}
        onRowClick={(l) => onNavigate(`/land-property/land-register/${l.landId}`)}
      />

      {/* Form #10: New Lease / Allotment with Live Pre-Transfer Guard */}
      <ViewModal
        open={open}
        onOpenChange={(o) => !o && setOpen(false)}
        title="New Lease / Allotment Agreement"
        subtitle="Enforces Land Crime Prevention Act 2023 Pre-Transfer Guard"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              disabled={!guard.allowed}
              onClick={handleSave}
              className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer disabled:opacity-45"
            >
              Execute Lease
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          {!guard.allowed && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive space-y-1">
              <div className="font-extrabold inline-flex items-center gap-1.5">
                <Lock className="size-3.5" /> Pre-Transfer Guard Blocked This Plot
              </div>
              <ul className="list-disc pl-5 text-[11px] font-medium">
                {guard.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect label="Select Land Plot" value={landId} onChange={(e) => setLandId(e.target.value)} options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name}` }))} />
            <FormInput label="Lessee Name / Org" required value={lesseeName} onChange={(e) => setLesseeName(e.target.value)} />
            <FormInput label="NID / Trade Reg No" required value={lesseeNid} onChange={(e) => setLesseeNid(e.target.value)} />
            <FormInput label="Mobile Number" required value={lesseeMobile} onChange={(e) => setLesseeMobile(e.target.value)} />
            <FormInput label="Address" value={lesseeAddress} onChange={(e) => setLesseeAddress(e.target.value)} />
            <FormInput label="Purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
            <FormInput label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <FormInput label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            <FormInput label="Salami (BDT)" type="number" value={salami} onChange={(e) => setSalami(e.target.value)} />
            <FormInput label="Annual Rent (BDT)" type="number" value={annualRent} onChange={(e) => setAnnualRent(e.target.value)} />
            <FormSelect label="Payment Schedule" value={schedule} onChange={(e) => setSchedule(e.target.value as LeaseRecord["paymentSchedule"])} options={[{ value: "ANNUAL", label: "Annual" }, { value: "HALF_YEARLY", label: "Half-Yearly" }, { value: "QUARTERLY", label: "Quarterly" }, { value: "MONTHLY", label: "Monthly" }]} />
            <label className="flex items-center gap-2 text-xs font-semibold pt-6 cursor-pointer">
              <input type="checkbox" checked={isAllotment} onChange={(e) => setIsAllotment(e.target.checked)} className="size-4 accent-primary" />
              <span>Mark as Govt. Allotment</span>
            </label>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
