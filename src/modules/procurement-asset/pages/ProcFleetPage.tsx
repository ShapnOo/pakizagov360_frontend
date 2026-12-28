import { useState } from "react";
import { CheckCircle2, Eye, Fuel, Navigation, Pencil } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, updateProcDb } from "../services/mockProcDb";
import { closeVehicleRepair, issueVehicleFuel, logVehicleTrip } from "../services/procService";
import { getEffectiveFuelCeiling } from "../utils/fuelCeilingCalc";
import type { FuelIssueRecord, TripLogEntry, VehicleMaintenanceRecord, VehicleRecord } from "../types/vehicle.types";

interface ProcFleetPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcFleetPage({ currentPath, onNavigate }: ProcFleetPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "vehicles";

  // Trip Log modal
  const [tripOpen, setTripOpen] = useState(false);
  const [tripVehId, setTripVehId] = useState(db.vehicles[0]?.id || "");
  const [tripPurpose, setTripPurpose] = useState("");
  const [tripEndOdo, setTripEndOdo] = useState("43000");

  // Fuel Issue modal (MoPA ceiling guard)
  const [fuelOpen, setFuelOpen] = useState(false);
  const [fuelVehId, setFuelVehId] = useState(db.vehicles[0]?.id || "");
  const [fuelQty, setFuelQty] = useState("25");
  const [fuelMemo, setFuelMemo] = useState("");

  // Old Spare Parts gate modal
  const [repTarget, setRepTarget] = useState<VehicleMaintenanceRecord | null>(null);
  const [oldPartsReturned, setOldPartsReturned] = useState(false);

  // View & Edit Vehicle modals
  const [viewingVeh, setViewingVeh] = useState<VehicleRecord | null>(null);
  const [viewingTrip, setViewingTrip] = useState<TripLogEntry | null>(null);
  const [viewingFuel, setViewingFuel] = useState<FuelIssueRecord | null>(null);
  const [viewingRepair, setViewingRepair] = useState<VehicleMaintenanceRecord | null>(null);
  const [editingVeh, setEditingVeh] = useState<VehicleRecord | null>(null);
  const [eDriver, setEDriver] = useState("");
  const [eStatus, setEStatus] = useState<VehicleRecord["status"]>("ACTIVE");
  const [eFitExp, setEFitExp] = useState("");
  const [eTaxExp, setETaxExp] = useState("");
  const [eInsExp, setEInsExp] = useState("");

  const openEditVeh = (v: VehicleRecord) => {
    setEditingVeh(v);
    setEDriver(v.assignedDriver);
    setEStatus(v.status);
    setEFitExp(v.fitnessExpiry);
    setETaxExp(v.taxTokenExpiry);
    setEInsExp(v.insuranceExpiry);
  };

  const vehCols: DataTableColumn<VehicleRecord>[] = [
    { key: "reg", label: "Reg No", sortable: true, accessor: (v) => v.regNo, render: (v) => <span className="font-mono font-bold text-primary text-xs">{v.regNo}</span> },
    { key: "model", label: "Model & Driver", accessor: (v) => `${v.model} ${v.assignedDriver}`, render: (v) => <div><div className="font-bold text-xs">{v.model}</div><div className="text-[10.5px] text-muted-foreground">{v.assignedDriver} • {v.fuelType}</div></div> },
    {
      key: "fuel",
      label: "Fuel / MoPA Ceiling",
      accessor: (v) => v.monthlyFuelUsed,
      render: (v) => {
        const { ceiling, unit } = getEffectiveFuelCeiling(v.vehicleClass, v.fuelType, db.settings.austerityCutEnabled);
        const over = v.monthlyFuelUsed > ceiling;
        return (
          <span className={`tabular-nums font-bold text-xs ${over ? "text-destructive" : "text-foreground"}`}>
            {v.monthlyFuelUsed} / {ceiling} {unit} {over && "⚠"}
          </span>
        );
      },
    },
    { key: "fit", label: "Fitness Expiry", accessor: (v) => v.fitnessExpiry, render: (v) => <span className="tabular-nums text-xs">{v.fitnessExpiry}</span> },
    { key: "status", label: "Status", accessor: (v) => v.status, render: (v) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${v.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-warning/15 text-amber-800"}`}>{v.status}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (v) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setViewingVeh(v); }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> View
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); openEditVeh(v); }}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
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
          { label: isBn ? "ফ্লিট ও জ্বালানি" : "Fleet & Fuel" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "fuel"
            ? { label: "+ Issue Fuel (MoPA Cap)", icon: Fuel, onClick: () => setFuelOpen(true) }
            : canWrite && sub === "logbook"
              ? { label: "+ Log Trip (Form #19)", icon: Navigation, onClick: () => setTripOpen(true) }
              : undefined
        }
      />

      {sub === "logbook" ? (
        <DataTable
          columns={[
            { key: "date", label: "Date", accessor: (t) => t.tripDate, render: (t) => <span className="tabular-nums text-xs">{t.tripDate}</span> },
            { key: "veh", label: "Vehicle", accessor: (t) => t.vehicleId, render: (t) => <span className="font-mono font-bold text-primary text-xs">{db.vehicles.find((v) => v.id === t.vehicleId)?.regNo || t.vehicleId}</span> },
            { key: "driver", label: "Driver", accessor: (t) => t.driverName, render: (t) => <span className="text-xs font-semibold">{t.driverName}</span> },
            { key: "purpose", label: "Purpose", accessor: (t) => t.purpose, render: (t) => <span className="text-xs">{t.purpose}</span> },
            { key: "km", label: "Distance", accessor: (t) => t.distanceKm, render: (t) => <span className="tabular-nums font-bold text-xs">{t.distanceKm} km</span> },
            { key: "view", label: "View", render: (t) => <button type="button" onClick={(e) => { e.stopPropagation(); setViewingTrip(t); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"><Eye className="size-3" /> View</button> },
          ]}
          data={db.trips}
          exportFilename="proc-fleet-logbook"
          onRowClick={(t) => setViewingTrip(t)}
        />
      ) : sub === "fuel" ? (
        <DataTable
          columns={[
            { key: "reg", label: "Reg No", accessor: (f) => f.regNo, render: (f) => <span className="font-mono font-bold text-primary text-xs">{f.regNo}</span> },
            { key: "qty", label: "Issued / Ceiling", accessor: (f) => f.quantityIssued, render: (f) => <span className={`tabular-nums font-bold text-xs ${f.overCeiling ? "text-destructive" : "text-foreground"}`}>{f.quantityIssued} / {f.monthlyCeiling}</span> },
            { key: "flag", label: "MoPA Status", accessor: (f) => (f.overCeiling ? "OVER" : "OK"), render: (f) => f.overCeiling ? <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">Over Ceiling (Memo)</span> : <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Compliant</span> },
            { key: "memo", label: "Approval Memo", accessor: (f) => f.approvalMemo || "—", render: (f) => <span className="font-mono text-xs">{f.approvalMemo || "—"}</span> },
            { key: "date", label: "Date", accessor: (f) => f.issuedAt, render: (f) => <span className="tabular-nums text-xs">{f.issuedAt}</span> },
            { key: "view", label: "View", render: (f) => <button type="button" onClick={(e) => { e.stopPropagation(); setViewingFuel(f); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"><Eye className="size-3" /> View</button> },
          ]}
          data={db.fuelIssues}
          exportFilename="proc-fleet-fuel"
          onRowClick={(f) => setViewingFuel(f)}
        />
      ) : sub === "maintenance" ? (
        <DataTable
          columns={[
            { key: "reg", label: "Vehicle", accessor: (r) => r.regNo, render: (r) => <span className="font-mono font-bold text-primary text-xs">{r.regNo}</span> },
            { key: "work", label: "Work Summary", accessor: (r) => r.workSummary, render: (r) => <span className="font-bold text-xs">{r.workSummary}</span> },
            { key: "cost", label: "Cost", accessor: (r) => r.costBdt, render: (r) => <span className="tabular-nums text-xs font-bold">৳{r.costBdt.toLocaleString()}</span> },
            { key: "parts", label: "Old Parts Returned", accessor: (r) => (r.oldPartsReturnedToStore ? "YES" : "NO"), render: (r) => r.oldPartsReturnedToStore ? <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Returned</span> : <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">Pending Gate</span> },
            {
              key: "action",
              label: "Actions",
              render: (r) => (
                <div className="inline-flex items-center gap-1">
                  <button type="button" onClick={(e) => { e.stopPropagation(); setViewingRepair(r); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"><Eye className="size-3" /> View</button>
                  {r.status === "OPEN" && canWrite ? (
                    <button type="button" onClick={(e) => { e.stopPropagation(); setRepTarget(r); setOldPartsReturned(false); }} className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
                      <CheckCircle2 className="size-3" /> Close Bill
                    </button>
                  ) : (
                    <span className="text-[10.5px] font-bold text-muted-foreground">{r.status}</span>
                  )}
                </div>
              ),
            },
          ]}
          data={db.vehicleRepairs}
          exportFilename="proc-fleet-repairs"
          onRowClick={(r) => setViewingRepair(r)}
        />
      ) : (
        <DataTable columns={vehCols} data={db.vehicles} exportFilename="proc-fleet-vehicles" />
      )}

      {/* Trip Log Modal */}
      <ViewModal open={tripOpen} onOpenChange={(o) => !o && setTripOpen(false)} title="Log Vehicle Trip (Form #19)">
        <div className="space-y-3">
          <FormSelect label="Vehicle" value={tripVehId} onChange={(e) => setTripVehId(e.target.value)} options={db.vehicles.map((v) => ({ value: v.id, label: `${v.regNo} — ${v.model} (${v.currentOdometerKm} km)` }))} />
          <FormInput label="Trip Purpose *" value={tripPurpose} onChange={(e) => setTripPurpose(e.target.value)} placeholder="e.g. Ministry meeting at Planning Commission" />
          <FormInput label="End Odometer (km)" type="number" value={tripEndOdo} onChange={(e) => setTripEndOdo(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTripOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const v = db.vehicles.find((x) => x.id === tripVehId);
                const res = logVehicleTrip({ vehicleId: tripVehId, driverName: v?.assignedDriver || "Driver", purpose: tripPurpose, endOdometerKm: Number(tripEndOdo) || 0, actorName: profile.nameEn, actorRole: activeRole });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Trip logged.");
                setTripOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Trip
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Fuel Issue Modal */}
      <ViewModal open={fuelOpen} onOpenChange={(o) => !o && setFuelOpen(false)} title="Issue Fuel (MoPA Ceiling & 20% Austerity Cap)">
        <div className="space-y-3">
          <FormSelect label="Vehicle" value={fuelVehId} onChange={(e) => setFuelVehId(e.target.value)} options={db.vehicles.map((v) => ({ value: v.id, label: `${v.regNo} — ${v.monthlyFuelUsed} used (${v.fuelType})` }))} />
          <FormInput label="Quantity to Issue (L / m³)" type="number" value={fuelQty} onChange={(e) => setFuelQty(e.target.value)} />
          <FormInput label="Over-Ceiling Approval Memo (required if exceeded)" value={fuelMemo} onChange={(e) => setFuelMemo(e.target.value)} placeholder="e.g. MEMO-TRANS-2026-88" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFuelOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const res = issueVehicleFuel({ vehicleId: fuelVehId, quantity: Number(fuelQty) || 0, approvalMemo: fuelMemo, actorName: profile.nameEn, actorRole: activeRole });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Fuel issued & logged.");
                setFuelOpen(false);
                setFuelMemo("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Issue Fuel
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Old Spare Parts Gate Modal */}
      <ViewModal open={Boolean(repTarget)} onOpenChange={(o) => !o && setRepTarget(null)} title="Close Repair Bill — Old Spare Parts Gate">
        <div className="space-y-3 text-xs">
          <label className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 font-bold cursor-pointer">
            <input type="checkbox" checked={oldPartsReturned} onChange={(e) => setOldPartsReturned(e.target.checked)} className="size-4 accent-primary" />
            <span>Confirm replaced old/unserviceable spare parts have been returned to Store.</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRepTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!repTarget) return;
                const res = closeVehicleRepair(repTarget.id, oldPartsReturned, profile.nameEn, activeRole);
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Repair bill closed.");
                setRepTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Close Repair Bill
            </button>
          </div>
        </div>
      </ViewModal>

      {/* View Vehicle Compliance Modal */}
      <ViewModal open={Boolean(viewingVeh)} onOpenChange={(o) => !o && setViewingVeh(null)} title={viewingVeh ? `${viewingVeh.regNo} — Vehicle Compliance & Fuel` : "Vehicle Profile"} size="md">
        {viewingVeh && (() => {
          const { ceiling, unit } = getEffectiveFuelCeiling(viewingVeh.vehicleClass, viewingVeh.fuelType, db.settings.austerityCutEnabled);
          const pct = ceiling > 0 ? Math.min(100, Math.round((viewingVeh.monthlyFuelUsed / ceiling) * 100)) : 0;
          const over = viewingVeh.monthlyFuelUsed > ceiling;
          return (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
                <div><span className="text-[10px] text-muted-foreground block">Reg No</span><strong className="font-mono text-primary">{viewingVeh.regNo}</strong></div>
                <div><span className="text-[10px] text-muted-foreground block">Status</span><span className="font-bold">{viewingVeh.status}</span></div>
                <div><span className="text-[10px] text-muted-foreground block">Model &amp; Class</span><strong>{viewingVeh.model} ({viewingVeh.vehicleClass})</strong></div>
                <div><span className="text-[10px] text-muted-foreground block">Assigned Driver</span><strong>{viewingVeh.assignedDriver}</strong></div>
                <div><span className="text-[10px] text-muted-foreground block">Fuel Type</span><strong>{viewingVeh.fuelType}</strong></div>
                <div><span className="text-[10px] text-muted-foreground block">Odometer</span><strong className="tabular-nums">{viewingVeh.currentOdometerKm.toLocaleString()} km</strong></div>
              </div>
              <div className="rounded-xl border border-border p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Monthly Fuel vs MoPA Ceiling</span>
                  <strong className={`tabular-nums ${over ? "text-destructive" : "text-foreground"}`}>{viewingVeh.monthlyFuelUsed} / {ceiling} {unit} ({pct}%)</strong>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${over ? "bg-destructive" : pct > 85 ? "bg-amber-500" : "bg-emerald-600"}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-border p-2.5 text-center"><span className="text-[10px] text-muted-foreground block">Fitness Expiry</span><strong className="tabular-nums">{viewingVeh.fitnessExpiry}</strong></div>
                <div className="rounded-lg border border-border p-2.5 text-center"><span className="text-[10px] text-muted-foreground block">Tax Token Expiry</span><strong className="tabular-nums">{viewingVeh.taxTokenExpiry}</strong></div>
                <div className="rounded-lg border border-border p-2.5 text-center"><span className="text-[10px] text-muted-foreground block">Insurance Expiry</span><strong className="tabular-nums">{viewingVeh.insuranceExpiry}</strong></div>
              </div>
              <div className="flex justify-end gap-2">
                {canWrite && (
                  <button type="button" onClick={() => { const t = viewingVeh; setViewingVeh(null); openEditVeh(t); }} className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                    <Pencil className="size-3" /> Edit Vehicle
                  </button>
                )}
                <button type="button" onClick={() => setViewingVeh(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
              </div>
            </div>
          );
        })()}
      </ViewModal>

      {/* View Trip, Fuel & Repair Modals */}
      <ViewModal open={Boolean(viewingTrip)} onOpenChange={(o) => !o && setViewingTrip(null)} title="Trip Log Details" size="md">
        {viewingTrip && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Vehicle</span><strong className="font-mono text-primary">{db.vehicles.find((v) => v.id === viewingTrip.vehicleId)?.regNo || viewingTrip.vehicleId}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Date</span><strong className="tabular-nums">{viewingTrip.tripDate}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Driver</span><strong>{viewingTrip.driverName}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Distance</span><strong className="tabular-nums">{viewingTrip.distanceKm} km</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Purpose</span><strong>{viewingTrip.purpose}</strong></div>
          </div>
        )}
      </ViewModal>

      <ViewModal open={Boolean(viewingFuel)} onOpenChange={(o) => !o && setViewingFuel(null)} title="Fuel Issue Voucher Details" size="md">
        {viewingFuel && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Vehicle</span><strong className="font-mono text-primary">{viewingFuel.regNo}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Issued Date</span><strong className="tabular-nums">{viewingFuel.issuedAt}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Issued / Ceiling</span><strong className="tabular-nums">{viewingFuel.quantityIssued} / {viewingFuel.monthlyCeiling}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Compliance</span><strong>{viewingFuel.overCeiling ? "Over Ceiling (Memo)" : "Compliant"}</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Approval Memo</span><strong className="font-mono">{viewingFuel.approvalMemo || "N/A"}</strong></div>
          </div>
        )}
      </ViewModal>

      <ViewModal open={Boolean(viewingRepair)} onOpenChange={(o) => !o && setViewingRepair(null)} title="Vehicle Repair Details" size="md">
        {viewingRepair && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Vehicle</span><strong className="font-mono text-primary">{viewingRepair.regNo}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Status</span><strong>{viewingRepair.status}</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Work Summary</span><strong>{viewingRepair.workSummary}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Cost</span><strong className="tabular-nums">৳{viewingRepair.costBdt.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Old Parts Returned</span><strong>{viewingRepair.oldPartsReturnedToStore ? "Yes (Verified)" : "Pending"}</strong></div>
          </div>
        )}
      </ViewModal>

      {/* Edit Vehicle Modal */}
      <ViewModal open={Boolean(editingVeh)} onOpenChange={(o) => !o && setEditingVeh(null)} title={editingVeh ? `Edit Vehicle — ${editingVeh.regNo}` : "Edit Vehicle"}>
        {editingVeh && (
          <div className="space-y-3">
            <FormInput label="Assigned Driver *" value={eDriver} onChange={(e) => setEDriver(e.target.value)} />
            <FormSelect
              label="Status"
              value={eStatus}
              onChange={(e) => setEStatus(e.target.value as VehicleRecord["status"])}
              options={[
                { value: "ACTIVE", label: "ACTIVE" },
                { value: "UNDER_REPAIR", label: "UNDER REPAIR" },
                { value: "GROUNDED", label: "GROUNDED" },
                { value: "CONDEMNED", label: "CONDEMNED" },
              ]}
            />
            <div className="grid grid-cols-3 gap-2">
              <FormInput label="Fitness Expiry" type="date" value={eFitExp} onChange={(e) => setEFitExp(e.target.value)} />
              <FormInput label="Tax Token Expiry" type="date" value={eTaxExp} onChange={(e) => setETaxExp(e.target.value)} />
              <FormInput label="Insurance Expiry" type="date" value={eInsExp} onChange={(e) => setEInsExp(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingVeh(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  updateProcDb((d) => {
                    const next = {
                      ...d,
                      vehicles: d.vehicles.map((v) =>
                        v.id === editingVeh.id
                          ? { ...v, assignedDriver: eDriver.trim() || v.assignedDriver, status: eStatus, fitnessExpiry: eFitExp, taxTokenExpiry: eTaxExp, insuranceExpiry: eInsExp }
                          : v,
                      ),
                    };
                    return appendProcAuditLog(next, {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "VEHICLE_UPDATED",
                      category: "GENERAL",
                      entityRef: editingVeh.regNo,
                      summary: `Updated vehicle ${editingVeh.regNo} (${eStatus})`,
                    });
                  });
                  toast.success(`Updated vehicle ${editingVeh.regNo}.`);
                  setEditingVeh(null);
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
