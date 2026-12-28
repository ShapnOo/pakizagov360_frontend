import { useMemo, useState } from "react";
import {
  Building2,
  FileCheck2,
  Megaphone,
  MessageSquareWarning,
  Printer,
  ReceiptText,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { useProcDb } from "../hooks/useProcDb";
import { fileBidderComplaint } from "../services/procService";

type VendorTab =
  | "NOTICES"
  | "PROFILE"
  | "CONTRACTS"
  | "DELIVERIES"
  | "BILLS"
  | "SECURITIES"
  | "COMPLAINTS";

const TABS: Array<{ id: VendorTab; to: string; label: string; icon: typeof Megaphone }> = [
  { id: "NOTICES", to: "/vendor/notices", label: "Public Tenders", icon: Megaphone },
  { id: "PROFILE", to: "/vendor/profile", label: "My Profile", icon: Building2 },
  { id: "CONTRACTS", to: "/vendor/contracts", label: "Contracts", icon: FileCheck2 },
  { id: "DELIVERIES", to: "/vendor/deliveries", label: "Deliveries", icon: Truck },
  { id: "BILLS", to: "/vendor/bills", label: "Bills & Mushak-6.6", icon: ReceiptText },
  { id: "SECURITIES", to: "/vendor/securities", label: "Securities", icon: ShieldCheck },
  { id: "COMPLAINTS", to: "/vendor/complaints", label: "Complaints", icon: MessageSquareWarning },
];

interface VendorPortalPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function VendorPortalPage({ currentPath, onNavigate }: VendorPortalPageProps) {
  const { db } = useProcDb();
  const activeVendor = db.vendors[0]; // Demo logged-in vendor: Padma Digital Systems Ltd.

  const tabMap: Record<string, VendorTab> = {
    "/vendor": "NOTICES",
    "/vendor/notices": "NOTICES",
    "/vendor/profile": "PROFILE",
    "/vendor/contracts": "CONTRACTS",
    "/vendor/deliveries": "DELIVERIES",
    "/vendor/bills": "BILLS",
    "/vendor/securities": "SECURITIES",
    "/vendor/complaints": "COMPLAINTS",
  };
  const activeTab = tabMap[currentPath] || "NOTICES";

  const myContracts = useMemo(() => db.contracts.filter((c) => c.vendorId === activeVendor?.id), [db.contracts, activeVendor]);
  const myBills = useMemo(() => db.bills.filter((b) => b.vendorId === activeVendor?.id), [db.bills, activeVendor]);
  const publicTenders = useMemo(() => db.packages.filter((p) => p.stage === "PUBLISHED_EGP" || p.stage === "OPENED_TOC" || p.stage === "UNDER_EVALUATION"), [db.packages]);

  const [cmpGrounds, setCmpGrounds] = useState("");
  const [cmpPkgCode, setCmpPkgCode] = useState(db.packages[0]?.id || "");

  return (
    <div className="min-h-dvh bg-[#f5f7fb] dark:bg-background text-foreground flex flex-col">
      {/* Standalone Vendor Portal Header — ZERO ERP access */}
      <header className="bg-slate-900 text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center">
              VP
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold">Pakiza Gov360 • Vendor Portal</div>
              <div className="text-[10.5px] text-white/70">Public e-Procurement Self-Service (BPPA / PPR 2025)</div>
            </div>
          </div>
          <div className="text-right text-xs">
            <div className="font-bold">{activeVendor?.vendorName}</div>
            <div className="text-[10px] text-emerald-300">TIN: {activeVendor?.tin} • Active</div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-5 py-6 space-y-5 flex-1">
        {/* Nav Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onNavigate(t.to)}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                  active ? "bg-slate-900 text-white border-slate-900 shadow-xs" : "bg-card text-foreground border-border hover:bg-muted"
                }`}
              >
                <Icon className="size-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {activeTab === "NOTICES" && (
          <div className="space-y-3">
            {publicTenders.map((p) => (
              <div key={p.id} className="rounded-2xl bg-card border border-border/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-xs font-bold text-primary">{p.packageCode} • {p.egpTenderId || "e-GP Notice"}</div>
                  <div className="text-sm font-extrabold">{p.title}</div>
                  <div className="text-xs text-muted-foreground">{p.method} • Deadline: {p.submissionDeadline || "TBA"} • Validity: {p.tenderValidityDays} days</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10.5px] font-bold">Open Notice</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === "PROFILE" && activeVendor && (
          <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3 text-xs">
            <h2 className="text-sm font-extrabold">Vendor Enlistment Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><strong>Company:</strong> {activeVendor.vendorName}</div>
              <div><strong>Entity Type:</strong> {activeVendor.entityType}</div>
              <div><strong>Trade Licence:</strong> {activeVendor.tradeLicenceNo} (Exp {activeVendor.tradeLicenceExpiry})</div>
              <div><strong>TIN / BIN:</strong> {activeVendor.tin} / {activeVendor.bin}</div>
              <div><strong>Bank (Masked):</strong> {activeVendor.bankAccountMasked}</div>
              <div><strong>BPPA Status:</strong> <span className="text-success font-bold">{activeVendor.debarmentStatus}</span></div>
            </div>
          </div>
        )}

        {(activeTab === "CONTRACTS" || activeTab === "SECURITIES" || activeTab === "DELIVERIES") && (
          <div className="space-y-3">
            {myContracts.map((c) => (
              <div key={c.id} className="rounded-2xl bg-card border border-border/80 p-4 shadow-xs text-xs space-y-1.5">
                <div className="flex justify-between font-bold">
                  <span className="font-mono text-primary">{c.contractNo}</span>
                  <span>{c.status}</span>
                </div>
                <div className="text-sm font-extrabold">{c.title}</div>
                <div className="text-muted-foreground">
                  Value: <strong>৳{c.contractValueBdt.toLocaleString()}</strong> • Completion: {c.completionDate} • Perf. Security: ৳{c.perfSecurityAmountBdt.toLocaleString()} (Exp {c.perfSecurityExpiry})
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "BILLS" && (
          <div className="space-y-3">
            {myBills.map((b) => (
              <div key={b.id} className="rounded-2xl bg-card border border-border/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-mono font-bold text-primary">{b.billNo} • Mushak-6.6: {b.mushak66No}</div>
                  <div className="font-semibold">Gross ৳{b.breakdown.grossAmountBdt.toLocaleString()} • VDS {b.breakdown.vdsRatePct}% (-৳{b.breakdown.vdsAmountBdt.toLocaleString()}) • Net <strong>৳{b.breakdown.netPayableBdt.toLocaleString()}</strong></div>
                </div>
                <button type="button" onClick={() => window.print()} className="h-8 px-3 rounded-lg border border-border font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Printer className="size-3.5" /> Mushak-6.6
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === "COMPLAINTS" && (
          <div className="max-w-xl rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-extrabold">File Formal PPR Complaint</h2>
            <FormInput label="Package ID" value={cmpPkgCode} onChange={(e) => setCmpPkgCode(e.target.value)} />
            <FormTextarea label="Complaint Grounds *" value={cmpGrounds} onChange={(e) => setCmpGrounds(e.target.value)} placeholder="Describe procurement irregularity or clause concern (min 15 chars)..." />
            <button
              type="button"
              onClick={() => {
                const res = fileBidderComplaint({
                  packageId: cmpPkgCode,
                  complainantVendorId: activeVendor?.id || "vnd-01",
                  stage: "PE",
                  grounds: cmpGrounds,
                  pausesAward: false,
                  actorName: activeVendor?.vendorName || "Vendor",
                  actorRole: "VENDOR_PORTAL",
                });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Formal complaint submitted.");
                setCmpGrounds("");
              }}
              className="h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              Submit Complaint
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
