import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { closeDisposalWithTreasury } from "../services/procService";
import type { DisposalAuction } from "../types/asset.types";

interface ProcDisposalPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcDisposalPage({ currentPath, onNavigate }: ProcDisposalPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "condemnation";

  const [closeTarget, setCloseTarget] = useState<DisposalAuction | null>(null);
  const [winner, setWinner] = useState("");
  const [bidAmt, setBidAmt] = useState("130000");
  const [challan, setChallan] = useState("");

  const cols: DataTableColumn<DisposalAuction>[] = [
    { key: "no", label: "Case No", accessor: (d) => d.caseNo, render: (d) => <span className="font-mono font-bold text-primary text-xs">{d.caseNo}</span> },
    { key: "summary", label: "Condemned Lot", accessor: (d) => d.assetSummary, render: (d) => <span className="font-bold text-xs">{d.assetSummary}</span> },
    { key: "reserve", label: "Reserve / Book Value", accessor: (d) => d.reservePriceBdt, render: (d) => <div className="text-xs tabular-nums"><strong>৳{d.reservePriceBdt.toLocaleString()}</strong> <span className="text-muted-foreground">(BV ৳{d.bookValueTotalBdt.toLocaleString()})</span></div> },
    { key: "challan", label: "Treasury Challan", accessor: (d) => d.treasuryChallanNo || "—", render: (d) => <span className="font-mono text-xs">{d.treasuryChallanNo || "Pending"}</span> },
    {
      key: "status",
      label: "Status / Gate",
      accessor: (d) => d.status,
      render: (d) =>
        d.status === "CLOSED" ? (
          <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Closed (Deposited)</span>
        ) : canWrite ? (
          <button type="button" onClick={(e) => { e.stopPropagation(); setCloseTarget(d); setBidAmt(String(d.reservePriceBdt)); }} className="h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <CheckCircle2 className="size-3" /> Record Treasury Deposit
          </button>
        ) : (
          <span className="text-xs font-bold">{d.status}</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "নিষ্পত্তি ও নিলাম" : "Disposal & Auction" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
      />

      <DataTable columns={cols} data={db.disposals} exportFilename={`proc-disposal-${sub}`} />

      {/* Form #20: Treasury Deposit Closure Gate */}
      <ViewModal open={Boolean(closeTarget)} onOpenChange={(o) => !o && setCloseTarget(null)} title="Close Auction Disposal — Treasury Deposit Gate (Form #20)">
        <div className="space-y-3">
          <FormInput label="Winning Bidder Name *" value={winner} onChange={(e) => setWinner(e.target.value)} placeholder="e.g. Dhaka Metal & Scrap" />
          <FormInput label="Winning Bid Amount (BDT)" type="number" value={bidAmt} onChange={(e) => setBidAmt(e.target.value)} />
          <FormInput label="Treasury Challan No (Mandatory Gate) *" value={challan} onChange={(e) => setChallan(e.target.value)} placeholder="e.g. TR-CHL-2026-9045" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCloseTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!closeTarget) return;
                const res = closeDisposalWithTreasury({
                  disposalId: closeTarget.id,
                  winningBidder: winner || "Auction Winner",
                  winningBidBdt: Number(bidAmt) || 0,
                  treasuryChallanNo: challan,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Disposal closed & asset retired after Treasury verification.");
                setCloseTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Close & Retire Assets
            </button>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
