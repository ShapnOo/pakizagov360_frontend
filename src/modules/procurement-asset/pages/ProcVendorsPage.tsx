import { useState } from "react";
import { Plus, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { addVendorProfile, toggleVendorDebarment } from "../services/procService";
import type { VendorProfile } from "../types/vehicle.types";

interface ProcVendorsPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcVendorsPage({ currentPath, onNavigate }: ProcVendorsPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();
  const isDebarView = currentPath.includes("/debarment");

  // Form #21: Add Vendor modal
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<VendorProfile["entityType"]>("LIMITED_COMPANY");
  const [licence, setLicence] = useState("");
  const [tin, setTin] = useState("");
  const [bin, setBin] = useState("");
  const [isStartup, setIsStartup] = useState(false);

  const cols: DataTableColumn<VendorProfile>[] = [
    {
      key: "name",
      label: "Vendor & Entity",
      sortable: true,
      accessor: (v) => v.vendorName,
      render: (v) => (
        <div>
          <div className="font-bold text-xs flex flex-wrap items-center gap-1.5">
            {v.vendorName}
            {v.isRegisteredStartup && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 text-[9px] font-extrabold">
                STARTUP (VDS 0%)
              </span>
            )}
          </div>
          <div className="text-[10.5px] text-muted-foreground">{v.tradeLicenceNo} • Exp {v.tradeLicenceExpiry}</div>
        </div>
      ),
    },
    { key: "tax", label: "TIN / BIN", accessor: (v) => `${v.tin} ${v.bin}`, render: (v) => <div className="font-mono text-[10.5px]">TIN: {v.tin}<br />BIN: {v.bin}</div> },
    { key: "bank", label: "Bank (Masked)", accessor: (v) => v.bankAccountMasked, render: (v) => <span className="text-xs font-mono">{v.bankAccountMasked}</span> },
    {
      key: "status",
      label: "BPPA Status",
      accessor: (v) => v.debarmentStatus,
      render: (v) =>
        v.debarmentStatus === "DEBARRED" ? (
          <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold inline-flex items-center gap-1">
            <ShieldAlert className="size-3" /> Debarred ({v.debarmentRef})
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold inline-flex items-center gap-1">
            <ShieldCheck className="size-3" /> Active
          </span>
        ),
    },
    {
      key: "action",
      label: "Action",
      render: (v) =>
        canWrite ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const nextDebar = v.debarmentStatus !== "DEBARRED";
              const res = toggleVendorDebarment(v.id, nextDebar, `BPPA-DEB-2026-${Math.floor(10 + Math.random() * 89)}`, profile.nameEn, activeRole);
              if (!res.ok) { toast.error(res.error); return; }
              toast.success(nextDebar ? `${v.vendorName} debarred.` : `${v.vendorName} reinstated.`);
            }}
            className="h-7 px-2.5 rounded-lg border border-border hover:bg-muted text-[10.5px] font-bold cursor-pointer"
          >
            {v.debarmentStatus === "DEBARRED" ? "Reinstate" : "Debar"}
          </button>
        ) : null,
    },
  ];

  const rows = isDebarView ? db.vendors.filter((v) => v.debarmentStatus === "DEBARRED") : db.vendors;

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "ভেন্ডর ও নিষেধাজ্ঞা" : "Vendors & Debarment" },
          { label: isDebarView ? "BPPA Debarment Check" : "Vendor Register" },
        ]}
        primaryAction={
          canWrite && !isDebarView
            ? { label: "+ Enlist Vendor (Form #21)", icon: Plus, onClick: () => setOpen(true) }
            : undefined
        }
      />

      <DataTable columns={cols} data={rows} exportFilename={`proc-vendors-${isDebarView ? "debarred" : "all"}`} />

      <ViewModal open={open} onOpenChange={(o) => !o && setOpen(false)} title="Enlist Vendor Profile (Form #21)">
        <div className="space-y-3">
          <FormInput label="Vendor Name *" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Entity Type" value={type} onChange={(e) => setType(e.target.value as VendorProfile["entityType"])} options={[{ value: "LIMITED_COMPANY", label: "Limited Company" }, { value: "PROPRIETORSHIP", label: "Proprietorship" }, { value: "JV", label: "Joint Venture" }, { value: "CONSULTANT", label: "Consultant" }]} />
            <FormInput label="Trade Licence No" value={licence} onChange={(e) => setLicence(e.target.value)} />
            <FormInput label="TIN *" value={tin} onChange={(e) => setTin(e.target.value)} />
            <FormInput label="BIN" value={bin} onChange={(e) => setBin(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={isStartup} onChange={(e) => setIsStartup(e.target.checked)} className="size-4 accent-primary" />
            <span>Registered Start-up (eligible for 0% VDS under Jul 2026 Rule 5)</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const res = addVendorProfile({
                  vendorName: name,
                  entityType: type,
                  tradeLicenceNo: licence || "TRAD/DSCC/NEW/2026",
                  tradeLicenceExpiry: "2027-06-30",
                  tin,
                  bin: bin || "000000000-0101",
                  bankAccountMasked: "Sonali Bank •••• 0000",
                  isRegisteredStartup: isStartup,
                  debarmentStatus: "ACTIVE",
                  beneficialOwners: [],
                }, profile.nameEn, activeRole);
                if (!res.ok) { toast.error(res.error); return; }
                toast.success(`Enlisted ${name}.`);
                setOpen(false);
                setName("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Vendor
            </button>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
