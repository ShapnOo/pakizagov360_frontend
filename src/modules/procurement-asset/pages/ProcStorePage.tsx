import { useMemo, useState } from "react";
import { ArrowRightLeft, Eye, PackageCheck, Pencil } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, updateProcDb } from "../services/mockProcDb";
import { createGrn, issueStockVoucher } from "../services/procService";
import type { GrnRecord, PhysicalStockCount, StockItem, StockVoucher } from "../types/store.types";

interface ProcStorePageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcStorePage({ currentPath, onNavigate }: ProcStorePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "ledger";

  // Form #14: GRN Modal
  const [grnOpen, setGrnOpen] = useState(false);
  const [cntNo, setCntNo] = useState(db.contracts[0]?.contractNo || "CNT-2026-001");
  const [challanNo, setChallanNo] = useState("");
  const [storeName, setStoreName] = useState("HQ Central Store");
  const [itemSummary, setItemSummary] = useState("");
  const [qty, setQty] = useState("1");
  const [unitCost, setUnitCost] = useState("30000");

  // Form #15: Issue/Return/Transfer Voucher Modal
  const [vchOpen, setVchOpen] = useState(false);
  const [vchType, setVchType] = useState<"ISSUE" | "RETURN" | "TRANSFER">("ISSUE");
  const [vchItemId, setVchItemId] = useState(db.stockItems[0]?.id || "");
  const [vchQty, setVchQty] = useState("1");
  const [vchTarget, setVchTarget] = useState("ICT Cell");

  // View / Edit Stock Item modals
  const [viewItem, setViewItem] = useState<StockItem | null>(null);
  const [viewGrn, setViewGrn] = useState<GrnRecord | null>(null);
  const [viewVoucher, setViewVoucher] = useState<StockVoucher | null>(null);
  const [editItem, setEditItem] = useState<StockItem | null>(null);
  const [editReorder, setEditReorder] = useState("20");
  const [editCost, setEditCost] = useState("0");

  // Form #16: Physical Stock Count modal
  const [cntOpen, setCntOpen] = useState(false);
  const [cntItemId, setCntItemId] = useState(db.stockItems[0]?.id || "");
  const [cntPhysical, setCntPhysical] = useState("0");
  const [cntRemarks, setCntRemarks] = useState("");

  const stockRows = useMemo(() => {
    if (sub === "alerts") {
      return db.stockItems.filter((s) => s.qtyOnHand <= s.reorderLevel || Boolean(s.expiryDate));
    }
    return db.stockItems;
  }, [db.stockItems, sub]);

  const stockCols: DataTableColumn<StockItem>[] = [
    { key: "sku", label: "SKU", sortable: true, accessor: (s) => s.sku, render: (s) => <span className="font-mono font-bold text-primary text-xs">{s.sku}</span> },
    { key: "name", label: "Item & Store", accessor: (s) => `${s.name} ${s.storeName}`, render: (s) => <div><div className="font-bold text-xs">{s.name}</div><div className="text-[10.5px] text-muted-foreground">{s.storeName} • {s.category}</div></div> },
    { key: "qty", label: "On Hand / Reorder", sortable: true, accessor: (s) => s.qtyOnHand, render: (s) => <span className={`tabular-nums font-bold text-xs ${s.qtyOnHand <= s.reorderLevel ? "text-destructive" : "text-foreground"}`}>{s.qtyOnHand} / {s.reorderLevel} {s.unit}</span> },
    { key: "val", label: "Unit Cost", sortable: true, accessor: (s) => s.unitCostBdt, render: (s) => <span className="tabular-nums text-xs">৳{s.unitCostBdt.toLocaleString()}</span> },
    {
      key: "alert",
      label: "Status / Actions",
      accessor: (s) => (s.qtyOnHand <= s.reorderLevel ? "REORDER" : s.expiryDate ? "EXPIRY" : "OK"),
      render: (s) => (
        <div className="inline-flex items-center gap-1.5">
          {s.qtyOnHand <= s.reorderLevel ? (
            <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">Low Stock</span>
          ) : s.expiryDate ? (
            <span className="px-2 py-0.5 rounded-full bg-warning/15 text-amber-800 text-[10px] font-bold">Exp {s.expiryDate}</span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Healthy</span>
          )}
          <button type="button" onClick={(e) => { e.stopPropagation(); setViewItem(s); }} className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <Eye className="size-3" /> View
          </button>
          {canWrite && (
            <button type="button" onClick={(e) => { e.stopPropagation(); setEditItem(s); setEditReorder(String(s.reorderLevel)); setEditCost(String(s.unitCostBdt)); }} className="h-7 px-2 rounded-lg border border-border hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
              <Pencil className="size-3" /> Edit
            </button>
          )}
        </div>
      ),
    },
  ];

  const grnCols: DataTableColumn<GrnRecord>[] = [
    { key: "grn", label: "GRN No", accessor: (g) => g.grnNo, render: (g) => <span className="font-mono font-bold text-primary text-xs">{g.grnNo}</span> },
    { key: "item", label: "Item & Contract", accessor: (g) => `${g.itemSummary} ${g.contractNo}`, render: (g) => <div className="text-xs"><div className="font-bold">{g.itemSummary}</div><div className="text-[10px] text-muted-foreground">{g.contractNo} • Challan {g.challanNo}</div></div> },
    { key: "qty", label: "Accepted / Ordered", accessor: (g) => g.acceptedQty, render: (g) => <span className="tabular-nums text-xs font-bold">{g.acceptedQty} / {g.orderedQty}</span> },
    { key: "cap", label: "Capitalization", accessor: (g) => (g.autoCapitalized ? "ASSET" : "STOCK"), render: (g) => g.autoCapitalized ? <span className="px-2 py-0.5 rounded-full bg-violet/15 text-violet text-[10px] font-bold">Auto-Capitalized</span> : <span className="text-xs text-muted-foreground">Consumable</span> },
    { key: "date", label: "Date", accessor: (g) => g.receivedAt, render: (g) => <span className="tabular-nums text-xs">{g.receivedAt}</span> },
    {
      key: "view",
      label: "View",
      render: (g) => (
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewGrn(g); }} className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "ভাণ্ডার ও মজুত" : "Store & Inventory" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "grn"
            ? { label: "Record GRN (Form #14)", icon: PackageCheck, onClick: () => setGrnOpen(true) }
            : canWrite && sub === "movements"
              ? { label: "Issue / Return Voucher", icon: ArrowRightLeft, onClick: () => setVchOpen(true) }
              : canWrite && sub === "physical-count"
                ? { label: "Log Stock Count (Form #16)", icon: PackageCheck, onClick: () => {
                    const found = db.stockItems.find((s) => s.id === cntItemId) || db.stockItems[0];
                    if (found) setCntPhysical(String(found.qtyOnHand));
                    setCntOpen(true);
                  } }
                : undefined
        }
      />

      {sub === "grn" ? (
        <DataTable columns={grnCols} data={db.grns} exportFilename="proc-grns" onRowClick={(g) => setViewGrn(g)} />
      ) : sub === "movements" ? (
        <DataTable
          columns={[
            { key: "no", label: "Voucher No", accessor: (v) => v.voucherNo, render: (v) => <span className="font-mono font-bold text-primary text-xs">{v.voucherNo}</span> },
            { key: "type", label: "Type", accessor: (v) => v.voucherType, render: (v) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{v.voucherType}</span> },
            { key: "item", label: "Item", accessor: (v) => v.itemName, render: (v) => <span className="font-bold text-xs">{v.itemName}</span> },
            { key: "qty", label: "Qty", accessor: (v) => v.qty, render: (v) => <span className="tabular-nums font-bold text-xs">{v.qty}</span> },
            { key: "unit", label: "Target Unit", accessor: (v) => v.targetUnit, render: (v) => <span className="text-xs">{v.targetUnit}</span> },
            {
              key: "view",
              label: "View",
              render: (v) => (
                <button type="button" onClick={(e) => { e.stopPropagation(); setViewVoucher(v); }} className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Eye className="size-3" /> View
                </button>
              ),
            },
          ]}
          data={db.vouchers}
          exportFilename="proc-stock-vouchers"
          onRowClick={(v) => setViewVoucher(v)}
        />
      ) : sub === "physical-count" ? (
        <DataTable
          columns={[
            { key: "no", label: "Count No", accessor: (c) => c.countNo, render: (c) => <span className="font-mono font-bold text-primary text-xs">{c.countNo}</span> },
            { key: "item", label: "Item", accessor: (c) => c.itemName, render: (c) => <span className="font-bold text-xs">{c.itemName}</span> },
            { key: "book", label: "Book Qty", accessor: (c) => c.bookQty, render: (c) => <span className="tabular-nums text-xs">{c.bookQty}</span> },
            { key: "phys", label: "Physical Qty", accessor: (c) => c.physicalQty, render: (c) => <span className="tabular-nums text-xs">{c.physicalQty}</span> },
            { key: "var", label: "Variance", accessor: (c) => c.variance, render: (c) => <span className={`font-bold tabular-nums text-xs ${c.variance !== 0 ? "text-destructive" : "text-success"}`}>{c.variance}</span> },
          ]}
          data={db.stockCounts}
          exportFilename="proc-physical-counts"
        />
      ) : (
        <DataTable columns={stockCols} data={stockRows} exportFilename={`proc-store-${sub}`} />
      )}

      {/* View Stock Item Modal */}
      <ViewModal open={Boolean(viewItem)} onOpenChange={(o) => !o && setViewItem(null)} title={viewItem ? `${viewItem.sku} — ${viewItem.name}` : "Stock Item"} size="md">
        {viewItem && (
          <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-muted/35 border border-border p-4 text-xs">
            <div><strong>SKU:</strong> <span className="font-mono">{viewItem.sku}</span></div>
            <div><strong>Category:</strong> {viewItem.category}</div>
            <div><strong>Store:</strong> {viewItem.storeName}</div>
            <div><strong>On Hand:</strong> <strong>{viewItem.qtyOnHand} {viewItem.unit}</strong></div>
            <div><strong>Reorder Level:</strong> {viewItem.reorderLevel} {viewItem.unit}</div>
            <div><strong>Unit Cost:</strong> ৳{viewItem.unitCostBdt.toLocaleString()}</div>
            <div><strong>Total Value:</strong> <strong className="text-primary">৳{(viewItem.qtyOnHand * viewItem.unitCostBdt).toLocaleString()}</strong></div>
            <div><strong>Last Moved:</strong> {viewItem.lastMovedAt}</div>
          </div>
        )}
      </ViewModal>

      {/* View GRN Modal */}
      <ViewModal open={Boolean(viewGrn)} onOpenChange={(o) => !o && setViewGrn(null)} title={viewGrn ? `${viewGrn.grnNo} — Goods Received Note` : "GRN Details"} size="md">
        {viewGrn && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">GRN No</span><strong className="font-mono text-primary">{viewGrn.grnNo}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Contract No</span><strong className="font-mono">{viewGrn.contractNo}</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Item Summary</span><strong>{viewGrn.itemSummary}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Challan No</span><strong className="font-mono">{viewGrn.challanNo}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Store</span><strong>{viewGrn.storeName}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Ordered / Accepted</span><strong className="tabular-nums">{viewGrn.orderedQty} / {viewGrn.acceptedQty}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Unit Cost</span><strong className="tabular-nums">৳{viewGrn.unitCostBdt.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Capitalization</span><strong>{viewGrn.autoCapitalized ? "Auto-Capitalized Asset" : "Consumable Stock"}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Received Date</span><strong className="tabular-nums">{viewGrn.receivedAt}</strong></div>
          </div>
        )}
      </ViewModal>

      {/* View Stock Voucher Modal */}
      <ViewModal open={Boolean(viewVoucher)} onOpenChange={(o) => !o && setViewVoucher(null)} title={viewVoucher ? `${viewVoucher.voucherNo} — Stock Voucher` : "Stock Voucher"} size="md">
        {viewVoucher && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Voucher No</span><strong className="font-mono text-primary">{viewVoucher.voucherNo}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Type</span><strong>{viewVoucher.voucherType}</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Item</span><strong>{viewVoucher.itemName}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Quantity</span><strong className="tabular-nums">{viewVoucher.qty}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Target Unit</span><strong>{viewVoucher.targetUnit}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Issued On</span><strong className="tabular-nums">{viewVoucher.issuedAt}</strong></div>
          </div>
        )}
      </ViewModal>

      {/* Edit Stock Item Modal */}
      <ViewModal open={Boolean(editItem)} onOpenChange={(o) => !o && setEditItem(null)} title={editItem ? `Edit Stock Item — ${editItem.sku}` : "Edit Stock Item"}>
        <div className="space-y-3">
          <FormInput label="Reorder Level" type="number" value={editReorder} onChange={(e) => setEditReorder(e.target.value)} />
          <FormInput label="Unit Cost (BDT)" type="number" value={editCost} onChange={(e) => setEditCost(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditItem(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!editItem) return;
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    {
                      ...curr,
                      stockItems: curr.stockItems.map((s) =>
                        s.id === editItem.id ? { ...s, reorderLevel: Math.max(0, Number(editReorder) || 0), unitCostBdt: Math.max(0, Number(editCost) || 0) } : s,
                      ),
                    },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "STOCK_ITEM_UPDATED", category: "GENERAL", entityRef: editItem.sku, summary: `Updated reorder/cost for ${editItem.sku}.` },
                  ),
                );
                toast.success(`Updated ${editItem.sku}.`);
                setEditItem(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #14: GRN Modal */}
      <ViewModal open={grnOpen} onOpenChange={(o) => !o && setGrnOpen(false)} title="Record Goods Received Note (GRN — Form #14)" subtitle={`Items ≥ ৳${db.settings.capitalizationThresholdBdt.toLocaleString()} auto-capitalize into Fixed Assets`}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Contract No" value={cntNo} onChange={(e) => setCntNo(e.target.value)} />
            <FormInput label="Challan No *" value={challanNo} onChange={(e) => setChallanNo(e.target.value)} placeholder="e.g. CHL-5521" />
            <FormInput label="Store Name" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
            <FormInput label="Quantity Accepted" type="number" value={qty} onChange={(e) => setQty(e.target.value)} />
          </div>
          <FormInput label="Item Description *" value={itemSummary} onChange={(e) => setItemSummary(e.target.value)} placeholder="e.g. Dell Rack Switch 48-Port" />
          <FormInput label="Unit Cost (BDT)" type="number" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setGrnOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const q = Math.max(1, Number(qty) || 1);
                const res = createGrn({
                  contractNo: cntNo,
                  challanNo: challanNo || `CHL-${Date.now().toString().slice(-4)}`,
                  storeName,
                  itemSummary: itemSummary || "Received Equipment",
                  orderedQty: q,
                  receivedQty: q,
                  acceptedQty: q,
                  unitCostBdt: Math.max(0, Number(unitCost) || 0),
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("GRN recorded!");
                setGrnOpen(false);
                setItemSummary("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save GRN
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #16: Physical Stock Count Modal */}
      <ViewModal open={cntOpen} onOpenChange={(o) => !o && setCntOpen(false)} title="Physical Stock Count (Form #16)" subtitle="Auto-calculates variance vs book ledger and flags discrepancies">
        <div className="space-y-3 text-xs">
          <FormSelect
            label="Stock Item *"
            value={cntItemId}
            onChange={(e) => {
              setCntItemId(e.target.value);
              const found = db.stockItems.find((s) => s.id === e.target.value);
              if (found) setCntPhysical(String(found.qtyOnHand));
            }}
            options={db.stockItems.map((s) => ({ value: s.id, label: `${s.sku} — ${s.name} (Book: ${s.qtyOnHand})` }))}
          />
          <FormInput label="Physical Counted Qty *" type="number" min="0" value={cntPhysical} onChange={(e) => setCntPhysical(e.target.value)} />
          <FormInput label="Remarks / Variance Note" value={cntRemarks} onChange={(e) => setCntRemarks(e.target.value)} placeholder="Describe shelf condition or discrepancy reason..." />
          {(() => {
            const book = db.stockItems.find((s) => s.id === cntItemId)?.qtyOnHand ?? 0;
            const variance = (Number(cntPhysical) || 0) - book;
            return (
              <div className="rounded-lg bg-muted/40 border border-border px-3 py-2 flex justify-between">
                <span>Book Qty: <strong>{book}</strong></span>
                <span className={variance !== 0 ? "text-destructive font-bold" : "text-success font-bold"}>
                  Variance: {variance > 0 ? `+${variance}` : variance} {variance !== 0 ? "(Investigation Required)" : "(Matched)"}
                </span>
              </div>
            );
          })()}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCntOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const item = db.stockItems.find((s) => s.id === cntItemId);
                if (!item) return;
                const phys = Math.max(0, Number(cntPhysical) || 0);
                const rec: PhysicalStockCount = {
                  id: `psc-${Date.now()}`,
                  countNo: `CNT-${new Date().getFullYear()}-${String(db.stockCounts.length + 1).padStart(3, "0")}`,
                  storeName: item.storeName,
                  countDate: new Date().toISOString().slice(0, 10),
                  itemName: item.name,
                  bookQty: item.qtyOnHand,
                  physicalQty: phys,
                  variance: phys - item.qtyOnHand,
                  remarks: cntRemarks.trim() || undefined,
                };
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    { ...curr, stockCounts: [rec, ...curr.stockCounts] },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "PHYSICAL_COUNT_LOGGED", category: "GENERAL", entityRef: rec.countNo, summary: `${item.sku}: book ${rec.bookQty} vs physical ${rec.physicalQty} (var ${rec.variance}).` },
                  ),
                );
                toast.success(`Logged stock count ${rec.countNo}.`);
                setCntOpen(false);
                setCntRemarks("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Count
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #15: Issue / Return / Transfer Voucher */}
      <ViewModal open={vchOpen} onOpenChange={(o) => !o && setVchOpen(false)} title="Stock Issue / Return / Transfer (Form #15)">
        <div className="space-y-3">
          <FormSelect label="Voucher Type" value={vchType} onChange={(e) => setVchType(e.target.value as "ISSUE" | "RETURN" | "TRANSFER")} options={[{ value: "ISSUE", label: "Issue to Unit" }, { value: "RETURN", label: "Return to Store" }, { value: "TRANSFER", label: "Inter-Store Transfer" }]} />
          <FormSelect label="Stock Item" value={vchItemId} onChange={(e) => setVchItemId(e.target.value)} options={db.stockItems.map((s) => ({ value: s.id, label: `${s.sku} — ${s.name} (${s.qtyOnHand} ${s.unit})` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Quantity" type="number" value={vchQty} onChange={(e) => setVchQty(e.target.value)} />
            <FormInput label="Target Unit / Store" value={vchTarget} onChange={(e) => setVchTarget(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVchOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const res = issueStockVoucher({
                  voucherType: vchType,
                  itemId: vchItemId,
                  qty: Number(vchQty) || 0,
                  targetUnit: vchTarget,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success(`${vchType} voucher processed.`);
                setVchOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Process Voucher
            </button>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
