import { useState } from "react";
import { ArrowRightLeft, Pencil, QrCode } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { QrLabelCard } from "@/components/shared/data-display/QrLabelCard";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, updateProcDb } from "../services/mockProcDb";
import { transferAssetCustody } from "../services/procService";
import type { FixedAsset } from "../types/asset.types";

interface ProcAssetsPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcAssetsPage({ currentPath, onNavigate }: ProcAssetsPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "register";

  const [viewingAsset, setViewingAsset] = useState<FixedAsset | null>(null);
  const [editingAsset, setEditingAsset] = useState<FixedAsset | null>(null);
  const [editRoom, setEditRoom] = useState("");
  const [editCond, setEditCond] = useState<FixedAsset["condition"]>("GOOD");
  const [editWarranty, setEditWarranty] = useState("");

  // Form #17: Custody Transfer modal
  const [xferOpen, setXferOpen] = useState(false);
  const [xferAssetId, setXferAssetId] = useState(db.assets[0]?.id || "");
  const [toCustodian, setToCustodian] = useState("");
  const [cond, setCond] = useState("GOOD");
  const [hrmisRef, setHrmisRef] = useState("");

  const cols: DataTableColumn<FixedAsset>[] = [
    { key: "code", label: "Asset Code", sortable: true, accessor: (a) => a.assetCode, render: (a) => <span className="font-mono font-bold text-primary text-xs">{a.assetCode}</span> },
    {
      key: "name",
      label: "Asset & Location",
      accessor: (a) => `${a.name} ${a.locationRoom}`,
      render: (a) => (
        <div>
          <div className="font-bold text-xs">{a.name}</div>
          <div className="text-[10.5px] text-muted-foreground">{a.locationRoom} • SN: {a.serialNo}</div>
        </div>
      ),
    },
    { key: "cust", label: "Custodian", accessor: (a) => a.custodianName, render: (a) => <span className="text-xs font-medium">{a.custodianName}</span> },
    { key: "nbv", label: "Book Value (NBV)", sortable: true, accessor: (a) => a.netBookValueBdt, render: (a) => <span className="tabular-nums font-bold text-xs">৳{a.netBookValueBdt.toLocaleString()}</span> },
    {
      key: "status",
      label: "Condition / QR",
      accessor: (a) => a.condition,
      render: (a) => (
        <div className="inline-flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.condition === "GOOD" ? "bg-success/15 text-success" : a.condition === "UNSERVICEABLE" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-amber-800"}`}>
            {a.condition}
          </span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setViewingAsset(a); }}
            className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <QrCode className="size-3" /> QR
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEditingAsset(a);
                setEditRoom(a.locationRoom);
                setEditCond(a.condition);
                setEditWarranty(a.warrantyExpiry || "");
              }}
              className="h-7 px-2 rounded-lg border border-border hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="size-3" /> Edit
            </button>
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
          { label: isBn ? "স্থায়ী সম্পদ ও হেফাজত" : "Fixed Assets & Custody" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "custody"
            ? { label: "+ Custody Handover (Form #17)", icon: ArrowRightLeft, onClick: () => setXferOpen(true) }
            : undefined
        }
      />

      {sub === "custody" ? (
        <DataTable
          columns={[
            { key: "code", label: "Asset", accessor: (c) => c.assetCode, render: (c) => <span className="font-mono font-bold text-primary text-xs">{c.assetCode}</span> },
            { key: "from", label: "From → To", accessor: (c) => `${c.fromCustodian} ${c.toCustodian}`, render: (c) => <span className="text-xs font-semibold">{c.fromCustodian} → <strong>{c.toCustodian}</strong></span> },
            { key: "date", label: "Date", accessor: (c) => c.handoverDate, render: (c) => <span className="tabular-nums text-xs">{c.handoverDate}</span> },
            { key: "hr", label: "HRMIS Clearance", accessor: (c) => c.hrmisTransferClearanceRef || "—", render: (c) => <span className="font-mono text-xs">{c.hrmisTransferClearanceRef || "—"}</span> },
          ]}
          data={db.custodyTransfers}
          exportFilename="proc-asset-custody"
        />
      ) : sub === "maintenance" || sub === "verification" || sub === "write-off" ? (
        <DataTable
          columns={[
            { key: "code", label: "Asset", accessor: (l) => l.assetCode, render: (l) => <span className="font-mono font-bold text-primary text-xs">{l.assetCode}</span> },
            { key: "act", label: "Action", accessor: (l) => l.actionType, render: (l) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{l.actionType}</span> },
            { key: "stat", label: "Physical Status", accessor: (l) => l.physicalStatus, render: (l) => <span className="text-xs font-semibold">{l.physicalStatus}</span> },
            { key: "cost", label: "Cost", accessor: (l) => l.costBdt, render: (l) => <span className="tabular-nums text-xs">৳{l.costBdt.toLocaleString()}</span> },
            { key: "notes", label: "Notes", accessor: (l) => l.notes, render: (l) => <span className="text-xs text-muted-foreground">{l.notes}</span> },
          ]}
          data={db.assetLogs}
          exportFilename={`proc-asset-${sub}`}
        />
      ) : (
        <DataTable columns={cols} data={db.assets} exportFilename="proc-asset-register" onRowClick={(a) => setViewingAsset(a)} />
      )}

      {/* Asset 360 QR Preview Modal */}
      <ViewModal open={Boolean(viewingAsset)} onOpenChange={(o) => !o && setViewingAsset(null)} title={viewingAsset ? `Asset Tag & Depreciation — ${viewingAsset.assetCode}` : "Asset"} size="md">
        {viewingAsset && (
          <div className="space-y-4 text-xs">
            <QrLabelCard
              code={viewingAsset.assetCode}
              title={viewingAsset.name}
              subtitle={`${viewingAsset.locationRoom} • Custodian: ${viewingAsset.custodianName}`}
              meta={[
                { label: "Cost", value: `৳${viewingAsset.purchaseCostBdt.toLocaleString()}` },
                { label: "NBV", value: `৳${viewingAsset.netBookValueBdt.toLocaleString()}` },
                { label: "Warranty", value: viewingAsset.warrantyExpiry || "—" },
              ]}
            />
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/35 border border-border p-3">
              <div><strong>Class:</strong> {viewingAsset.assetClass}</div>
              <div><strong>Serial No:</strong> {viewingAsset.serialNo}</div>
              <div><strong>Purchase Date:</strong> {viewingAsset.purchaseDate}</div>
              <div><strong>Useful Life:</strong> {viewingAsset.usefulLifeYears} yrs</div>
              <div><strong>Accum. Dep.:</strong> ৳{viewingAsset.accumulatedDepBdt.toLocaleString()}</div>
              <div><strong>Status:</strong> {viewingAsset.status}</div>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Edit Asset Modal */}
      <ViewModal open={Boolean(editingAsset)} onOpenChange={(o) => !o && setEditingAsset(null)} title={editingAsset ? `Edit Asset — ${editingAsset.assetCode}` : "Edit Asset"}>
        <div className="space-y-3">
          <FormInput label="Location / Room *" value={editRoom} onChange={(e) => setEditRoom(e.target.value)} />
          <FormSelect label="Condition" value={editCond} onChange={(e) => setEditCond(e.target.value as FixedAsset["condition"])} options={[{ value: "GOOD", label: "Good" }, { value: "NEEDS_REPAIR", label: "Needs Repair" }, { value: "UNSERVICEABLE", label: "Unserviceable" }]} />
          <FormInput label="Warranty Expiry" type="date" value={editWarranty} onChange={(e) => setEditWarranty(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingAsset(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!editingAsset) return;
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    {
                      ...curr,
                      assets: curr.assets.map((a) =>
                        a.id === editingAsset.id ? { ...a, locationRoom: editRoom.trim(), condition: editCond, warrantyExpiry: editWarranty || undefined } : a,
                      ),
                    },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "ASSET_UPDATED", category: "GENERAL", entityRef: editingAsset.assetCode, summary: `Updated room/condition for ${editingAsset.assetCode}.` },
                  ),
                );
                toast.success(`Updated ${editingAsset.assetCode}.`);
                setEditingAsset(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #17: Custody Transfer */}
      <ViewModal open={xferOpen} onOpenChange={(o) => !o && setXferOpen(false)} title="Asset Custody Handover (Form #17)">
        <div className="space-y-3">
          <FormSelect label="Asset" value={xferAssetId} onChange={(e) => setXferAssetId(e.target.value)} options={db.assets.map((a) => ({ value: a.id, label: `${a.assetCode} — ${a.name} (${a.custodianName})` }))} />
          <FormInput label="New Custodian *" value={toCustodian} onChange={(e) => setToCustodian(e.target.value)} placeholder="e.g. Farhana Yasmin" />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Condition" value={cond} onChange={(e) => setCond(e.target.value)} options={[{ value: "GOOD", label: "Good" }, { value: "NEEDS_REPAIR", label: "Needs Repair" }]} />
            <FormInput label="HRMIS Transfer LPC Ref" value={hrmisRef} onChange={(e) => setHrmisRef(e.target.value)} placeholder="e.g. HR-LPC-2026-22" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setXferOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const res = transferAssetCustody({
                  assetId: xferAssetId,
                  toCustodian,
                  condition: cond,
                  hrmisTransferClearanceRef: hrmisRef || undefined,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Asset custody transferred.");
                setXferOpen(false);
                setToCustodian("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Handover
            </button>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
