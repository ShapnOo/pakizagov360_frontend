import { useState } from "react";
import { CheckCircle2, Fuel, Navigation } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useProcDb } from "../hooks/useProcDb";
import { closeVehicleRepair, issueVehicleFuel, logVehicleTrip } from "../services/procService";
import { getEffectiveFuelCeiling } from "../utils/fuelCeilingCalc";
import type { VehicleMaintenanceRecord, VehicleRecord } from "../types/vehicle.types";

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
          ]}
          data={db.trips}
          exportFilename="proc-fleet-logbook"
        />
      ) : sub === "fuel" ? (
        <DataTable
          columns={[
            { key: "reg", label: "Reg No", accessor: (f) => f.regNo, render: (f) => <span className="font-mono font-bold text-primary text-xs">{f.regNo}</span> },
            { key: "qty", label: "Issued / Ceiling", accessor: (f) => f.quantityIssued, render: (f) => <span className={`tabular-nums font-bold text-xs ${f.overCeiling ? "text-destructive" : "text-foreground"}`}>{f.quantityIssued} / {f.monthlyCeiling}</span> },
            { key: "flag", label: "MoPA Status", accessor: (f) => (f.overCeiling ? "OVER" : "OK"), render: (f) => f.overCeiling ? <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">Over Ceiling (Memo)</span> : <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Compliant</span> },
            { key: "memo", label: "Approval Memo", accessor: (f) => f.approvalMemo || "—", render: (f) => <span className="font-mono text-xs">{f.approvalMemo || "—"}</span> },
            { key: "date", label: "Date", accessor: (f) => f.issuedAt, render: (f) => <span className="tabular-nums text-xs">{f.issuedAt}</span> },
          ]}
          data={db.fuelIssues}
          exportFilename="proc-fleet-fuel"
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
              label: "Action",
              render: (r) =>
                r.status === "OPEN" && canWrite ? (
                  <button type="button" onClick={(e) => { e.stopPropagation(); setRepTarget(r); setOldPartsReturned(false); }} className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
                    <CheckCircle2 className="size-3" /> Close Bill
                  </button>
                ) : (
                  <span className="text-[10.5px] font-bold text-muted-foreground">{r.status}</span>
                ),
            },
          ]}
          data={db.vehicleRepairs}
          exportFilename="proc-fleet-repairs"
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
    </div>
  );
}
