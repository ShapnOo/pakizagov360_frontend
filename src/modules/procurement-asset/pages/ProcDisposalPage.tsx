import { useState } from "react";
import { CheckCircle2, Eye, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, updateProcDb } from "../services/mockProcDb";
import { closeDisposalWithTreasury } from "../services/procService";
import type { DisposalAuction } from "../types/asset.types";

interface ProcDisposalPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcDisposalPage({ currentPath, onNavigate }: ProcDisposalPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "condemnation";

  const [closeTarget, setCloseTarget] = useState<DisposalAuction | null>(null);
  const [winner, setWinner] = useState("");
  const [bidAmt, setBidAmt] = useState("130000");
  const [challan, setChallan] = useState("");

  // View & Edit Disposal modals
  const [viewing, setViewing] = useState<DisposalAuction | null>(null);
  const [editing, setEditing] = useState<DisposalAuction | null>(null);
  const [eReserve, setEReserve] = useState("");
  const [eAuctionDate, setEAuctionDate] = useState("");

  // Create Condemnation Lot modal
  const [newOpen, setNewOpen] = useState(false);
  const [newSummary, setNewSummary] = useState("");
  const [newBookVal, setNewBookVal] = useState("250000");
  const [newReserve, setNewReserve] = useState("150000");
  const [newAuctionDate, setNewAuctionDate] = useState("");

  const openEdit = (d: DisposalAuction) => {
    setEditing(d);
    setEReserve(String(d.reservePriceBdt));
    setEAuctionDate(d.auctionDate || "");
  };

  const cols: DataTableColumn<DisposalAuction>[] = [
    { key: "no", label: "Case No", accessor: (d) => d.caseNo, render: (d) => <span className="font-mono font-bold text-primary text-xs">{d.caseNo}</span> },
    { key: "summary", label: "Condemned Lot", accessor: (d) => d.assetSummary, render: (d) => <span className="font-bold text-xs">{d.assetSummary}</span> },
    { key: "reserve", label: "Reserve / Book Value", accessor: (d) => d.reservePriceBdt, render: (d) => <div className="text-xs tabular-nums"><strong>৳{d.reservePriceBdt.toLocaleString()}</strong> <span className="text-muted-foreground">(BV ৳{d.bookValueTotalBdt.toLocaleString()})</span></div> },
    { key: "challan", label: "Treasury Challan", accessor: (d) => d.treasuryChallanNo || "—", render: (d) => <span className="font-mono text-xs">{d.treasuryChallanNo || "Pending"}</span> },
    {
      key: "status",
      label: "Status / Gate",
      accessor: (d) => d.status,
      render: (d) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setViewing(d); }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> View
          </button>
          {canWrite && d.status !== "CLOSED" && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); openEdit(d); }}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="size-3" /> Edit
            </button>
          )}
          {d.status === "CLOSED" ? (
            <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Closed (Deposited)</span>
          ) : canWrite ? (
            <button type="button" onClick={(e) => { e.stopPropagation(); setCloseTarget(d); setBidAmt(String(d.reservePriceBdt)); }} className="h-7 px-2.5 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
              <CheckCircle2 className="size-3" /> Record Deposit
            </button>
          ) : (
            <span className="text-xs font-bold">{d.status}</span>
          )}
        </div>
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
        primaryAction={
          canWrite ? { label: "New Condemnation Lot", icon: Plus, onClick: () => setNewOpen(true) } : undefined
        }
      />

      <DataTable columns={cols} data={db.disposals} exportFilename={`proc-disposal-${sub}`} />

      {/* Create New Condemnation Lot Modal */}
      <ViewModal open={newOpen} onOpenChange={(o) => !o && setNewOpen(false)} title="Create Condemnation / Auction Lot (Form #20)">
        <div className="space-y-3 text-xs">
          <FormInput label="Condemned Lot Summary *" value={newSummary} onChange={(e) => setNewSummary(e.target.value)} placeholder="e.g. Lot of 8 Unserviceable Desktops & Printers" />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Total Book Value (BDT)" type="number" min="0" value={newBookVal} onChange={(e) => setNewBookVal(e.target.value)} />
            <FormInput label="Reserve Price (BDT) *" type="number" min="1" value={newReserve} onChange={(e) => setNewReserve(e.target.value)} />
          </div>
          <FormInput label="Planned Auction Date" type="date" value={newAuctionDate} onChange={(e) => setNewAuctionDate(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!newSummary.trim() || (Number(newReserve) || 0) <= 0) { toast.error("Summary and Reserve Price (> 0) are required."); return; }
                const caseNo = `DSP-2026-${String(db.disposals.length + 1).padStart(3, "0")}`;
                const lot: DisposalAuction = {
                  id: `dsp-${Date.now()}`,
                  caseNo,
                  assetIds: [],
                  assetSummary: newSummary.trim(),
                  bookValueTotalBdt: Math.max(0, Number(newBookVal) || 0),
                  reservePriceBdt: Math.max(1, Number(newReserve) || 1),
                  auctionDate: newAuctionDate || undefined,
                  status: "CONDEMNED",
                };
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    { ...curr, disposals: [lot, ...curr.disposals] },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "DISPOSAL_CREATED", category: "GENERAL", entityRef: caseNo, summary: `Created condemnation lot ${caseNo} (reserve ৳${lot.reservePriceBdt.toLocaleString()}).` },
                  ),
                );
                toast.success(`Created condemnation lot ${caseNo}.`);
                setNewOpen(false);
                setNewSummary("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Create Lot
            </button>
          </div>
        </div>
      </ViewModal>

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
              onClick={async () => {
                if (!closeTarget) return;
                const ok = await confirm({ title: `Close disposal ${closeTarget.caseNo} & retire assets?`, description: "Treasury challan will be verified and linked assets permanently retired.", confirmLabel: "Yes, Close & Retire", variant: "destructive" });
                if (!ok) return;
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

      {/* View Disposal Detail Modal */}
      <ViewModal open={Boolean(viewing)} onOpenChange={(o) => !o && setViewing(null)} title={viewing ? `${viewing.caseNo} — Disposal Case Details` : "Disposal Case Details"}>
        {viewing && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
              <div><span className="text-[10px] text-muted-foreground block">Case No</span><strong className="font-mono text-primary">{viewing.caseNo}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Status</span><span className="font-bold">{viewing.status}</span></div>
              <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Condemned Lot Summary</span><strong>{viewing.assetSummary}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Total Book Value</span><strong className="tabular-nums">৳{viewing.bookValueTotalBdt.toLocaleString()}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Reserve Price</span><strong className="tabular-nums">৳{viewing.reservePriceBdt.toLocaleString()}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Auction Date</span><span className="tabular-nums font-semibold">{viewing.auctionDate || "Not scheduled"}</span></div>
              <div><span className="text-[10px] text-muted-foreground block">Treasury Challan</span><span className="font-mono font-semibold">{viewing.treasuryChallanNo || "Pending"}</span></div>
              {viewing.winningBidder && (
                <>
                  <div><span className="text-[10px] text-muted-foreground block">Winning Bidder</span><strong>{viewing.winningBidder}</strong></div>
                  <div><span className="text-[10px] text-muted-foreground block">Winning Bid</span><strong className="tabular-nums text-emerald-700">৳{(viewing.winningBidBdt || 0).toLocaleString()}</strong></div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2">
              {canWrite && viewing.status !== "CLOSED" && (
                <button type="button" onClick={() => { const t = viewing; setViewing(null); openEdit(t); }} className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Pencil className="size-3" /> Edit Lot
                </button>
              )}
              <button type="button" onClick={() => setViewing(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Edit Disposal Reserve / Auction Date Modal */}
      <ViewModal open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)} title={editing ? `Edit Disposal — ${editing.caseNo}` : "Edit Disposal"}>
        {editing && (
          <div className="space-y-3">
            <FormInput label="Reserve Price (BDT)" type="number" value={eReserve} onChange={(e) => setEReserve(e.target.value)} />
            <FormInput label="Auction Date" type="date" value={eAuctionDate} onChange={(e) => setEAuctionDate(e.target.value)} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  updateProcDb((d) => {
                    const next = {
                      ...d,
                      disposals: d.disposals.map((x) =>
                        x.id === editing.id
                          ? { ...x, reservePriceBdt: Math.max(0, Number(eReserve) || 0), auctionDate: eAuctionDate || undefined }
                          : x,
                      ),
                    };
                    return appendProcAuditLog(next, {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "DISPOSAL_UPDATED",
                      category: "GENERAL",
                      entityRef: editing.caseNo,
                      summary: `Updated reserve/auction date for ${editing.caseNo}`,
                    });
                  });
                  toast.success(`Updated disposal case ${editing.caseNo}.`);
                  setEditing(null);
                }}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        )}
      </ViewModal>
    </div>
  );
}
