import { useMemo, useState } from "react";
import { Building2, Eye, Pencil, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { LandAreaInput } from "@/components/shared/area-input/LandAreaInput";
import { CsvImportModal } from "@/components/shared/csv-import/CsvImportModal";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import {
  ACQUISITION_MODES,
  LAND_CLASSES,
  MUTATION_STATUS_META,
  POSSESSION_STATUS_META,
  SURVEY_TYPES,
  TAX_STATUS_META,
} from "../constants/landConstants";
import { useLandDb } from "../hooks/useLandDb";
import { createBuildingRecord, createLandRecord } from "../services/landService";
import { appendLandAuditLog, updateLandDb } from "../services/mockLandDb";
import type { BuildingRecord, LandRecord } from "../types/landTypes";

export type LandRegisterMode =
  | "ALL"
  | "BUILDINGS"
  | "MOUZA_WISE"
  | "MUTATION_PENDING"
  | "VACANT";

const META: Record<LandRegisterMode, { en: string; bn: string }> = {
  ALL: { en: "All Land & Plots", bn: "সকল জমি ও প্লট" },
  BUILDINGS: { en: "Buildings & Property", bn: "ভবন ও স্থাপনা" },
  MOUZA_WISE: { en: "Mouza Wise List", bn: "মৌজাভিত্তিক তালিকা" },
  MUTATION_PENDING: { en: "Mutation Pending Land", bn: "নামজারি বাকি জমি" },
  VACANT: { en: "Vacant & Unused Land", bn: "খালি ও অব্যবহৃত জমি" },
};

interface LandRegisterPageProps {
  mode: LandRegisterMode;
  onNavigate: (to: string) => void;
}

export function LandRegisterPage({ mode, onNavigate }: LandRegisterPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  // Add Land Modal (Form #1)
  const [addLandOpen, setAddLandOpen] = useState(false);
  const [landName, setLandName] = useState("");
  const [officeId, setOfficeId] = useState("off-dhk");
  const [mouzaId, setMouzaId] = useState("mz-1");
  const [surveyType, setSurveyType] = useState<LandRecord["surveyType"]>("RS");
  const [khatianNo, setKhatianNo] = useState("");
  const [dagNo, setDagNo] = useState("");
  const [areaDecimal, setAreaDecimal] = useState(0);
  const [share, setShare] = useState("1");
  const [landClass, setLandClass] = useState("INSTITUTIONAL");
  const [acqMode, setAcqMode] = useState<LandRecord["acquisitionMode"]>("PURCHASE");
  const [acqDate, setAcqDate] = useState(new Date().toISOString().slice(0, 10));
  const [deedNo, setDeedNo] = useState("");
  const [mutStatus, setMutStatus] = useState<LandRecord["mutationStatus"]>("PENDING");
  const [mutKhatian, setMutKhatian] = useState("");
  const [possStatus, setPossStatus] = useState<LandRecord["possessionStatus"]>("OWN");
  const [currentUse, setCurrentUse] = useState("");
  const [landErr, setLandErr] = useState("");

  // Add Building Modal (Form #2)
  const [addBldOpen, setAddBldOpen] = useState(false);
  const [bldName, setBldName] = useState("");
  const [bldLandId, setBldLandId] = useState(db.lands[0]?.id || "");
  const [bldType, setBldType] = useState<BuildingRecord["buildingType"]>("OFFICE");
  const [bldFloors, setBldFloors] = useState("2");
  const [bldSqft, setBldSqft] = useState("5000");
  const [bldHolding, setBldHolding] = useState("");
  const [bldUsage, setBldUsage] = useState("");
  const [bldCond, setBldCond] = useState<BuildingRecord["condition"]>("GOOD");
  const [editingBld, setEditingBld] = useState<BuildingRecord | null>(null);
  const [eBldName, setEBldName] = useState("");
  const [eBldFloors, setEBldFloors] = useState("2");
  const [eBldSqft, setEBldSqft] = useState("5000");
  const [eBldHolding, setEBldHolding] = useState("");
  const [eBldCond, setEBldCond] = useState<BuildingRecord["condition"]>("GOOD");

  const openEditBld = (b: BuildingRecord) => {
    setEditingBld(b);
    setEBldName(b.buildingName);
    setEBldFloors(String(b.floors));
    setEBldSqft(String(b.floorAreaSqft));
    setEBldHolding(b.holdingNo || "");
    setEBldCond(b.condition);
  };

  // CSV Import Modal
  const [csvOpen, setCsvOpen] = useState(false);

  // Edit Land Plot Modal
  const [editingLand, setEditingLand] = useState<LandRecord | null>(null);
  const [eLandName, setELandName] = useState("");
  const [eKhatianNo, setEKhatianNo] = useState("");
  const [eLandClass, setELandClass] = useState("INSTITUTIONAL");
  const [eMutStatus, setEMutStatus] = useState<LandRecord["mutationStatus"]>("PENDING");
  const [eMutKhatian, setEMutKhatian] = useState("");
  const [ePossStatus, setEPossStatus] = useState<LandRecord["possessionStatus"]>("OWN");
  const [eCurrentUse, setECurrentUse] = useState("");

  const openEditLand = (l: LandRecord) => {
    setEditingLand(l);
    setELandName(l.name);
    setEKhatianNo(l.khatianNo);
    setELandClass(l.landClass);
    setEMutStatus(l.mutationStatus);
    setEMutKhatian(l.mutatedKhatianNo || "");
    setEPossStatus(l.possessionStatus);
    setECurrentUse(l.currentUse);
  };

  const lands = useMemo(() => {
    if (mode === "MUTATION_PENDING") return db.lands.filter((l) => l.mutationStatus !== "COMPLETED");
    if (mode === "VACANT") return db.lands.filter((l) => l.possessionStatus === "VACANT");
    return db.lands;
  }, [db.lands, mode]);

  const mouzaSummary = useMemo(() => {
    const map = new Map<string, { id: string; mouza: string; jlNo: string; district: string; count: number; totalDec: number; pendingMut: number }>();
    for (const l of db.lands) {
      const k = `${l.geo.mouza}-${l.geo.jlNo}`;
      const existing = map.get(k) || {
        id: k,
        mouza: l.geo.mouza,
        jlNo: l.geo.jlNo,
        district: l.geo.district,
        count: 0,
        totalDec: 0,
        pendingMut: 0,
      };
      existing.count += 1;
      existing.totalDec += l.totalAreaDecimal;
      if (l.mutationStatus !== "COMPLETED") existing.pendingMut += 1;
      map.set(k, existing);
    }
    return Array.from(map.values());
  }, [db.lands]);

  const landCols: DataTableColumn<LandRecord>[] = [
    {
      key: "propertyNo",
      label: "Property / Parcel ID",
      accessor: (l) => `${l.propertyNo} ${l.parcelId}`,
      render: (l) => (
        <div>
          <div className="font-mono font-bold text-primary text-xs">{l.propertyNo}</div>
          <div className="text-[10px] font-mono text-muted-foreground">{l.parcelId}</div>
        </div>
      ),
    },
    {
      key: "name",
      label: isBn ? "জমি / মৌজা" : "Plot Name & Mouza",
      accessor: (l) => `${l.name} ${l.geo.mouza} ${l.khatianNo}`,
      render: (l) => (
        <div>
          <div className="font-bold text-foreground text-xs">{l.name}</div>
          <div className="text-[10.5px] text-muted-foreground">
            {l.geo.mouza} (JL {l.geo.jlNo}) • {l.surveyType} KH {l.khatianNo}
          </div>
        </div>
      ),
    },
    {
      key: "area",
      label: isBn ? "পরিমাণ" : "Area (Dec)",
      accessor: (l) => l.totalAreaDecimal,
      render: (l) => (
        <div className="text-xs tabular-nums">
          <div className="font-bold">{l.totalAreaDecimal} dec</div>
          <div className="text-[10px] text-muted-foreground">{(l.totalAreaDecimal / 100).toFixed(2)} ac</div>
        </div>
      ),
    },
    {
      key: "statuses",
      label: "Mutation / Possession / Tax",
      accessor: (l) => `${l.mutationStatus} ${l.possessionStatus} ${l.taxStatus}`,
      render: (l) => (
        <div className="flex flex-wrap items-center gap-1">
          <span className={`px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold ${MUTATION_STATUS_META[l.mutationStatus].className}`}>
            {MUTATION_STATUS_META[l.mutationStatus].labelEn}
          </span>
          <span className={`px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold ${POSSESSION_STATUS_META[l.possessionStatus].className}`}>
            {POSSESSION_STATUS_META[l.possessionStatus].labelEn}
          </span>
          <span className={`px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold ${TAX_STATUS_META[l.taxStatus].className}`}>
            {TAX_STATUS_META[l.taxStatus].labelEn}
          </span>
          {l.hasActiveStay && (
            <span className="px-1.5 py-0.5 rounded-full bg-destructive text-white text-[9px] font-extrabold">
              STAY
            </span>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Action",
      accessor: (l) => l.id,
      render: (l) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(`/land-property/land-register/${l.id}`);
            }}
            className="h-7 px-2.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Eye className="size-3" />
            360°
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openEditLand(l);
              }}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="size-3" />
              Edit
            </button>
          )}
        </div>
      ),
    },
  ];

  const handleSaveLand = async () => {
    const mz = db.mouzas.find((m) => m.id === mouzaId) || db.mouzas[0];
    const parsedShare = Number(share);
    if (!landName.trim() || !khatianNo.trim() || !dagNo.trim() || areaDecimal <= 0) {
      setLandErr("Name, Khatian No, Dag No, and Area (> 0) are required.");
      return;
    }
    if (!Number.isFinite(parsedShare) || parsedShare <= 0 || parsedShare > 1) {
      setLandErr("Share must be between 0.01 and 1.0000.");
      return;
    }
    const ok = await confirm({ title: `Save land plot "${landName.trim()}"?`, confirmLabel: "Yes, Save Plot" });
    if (!ok) return;
    setLandErr("");
    const res = createLandRecord({
      name: landName,
      officeId,
      geo: {
        division: mz.division,
        district: mz.district,
        upazila: mz.upazila,
        unionWard: "Ward 01",
        mouza: mz.mouzaName,
        jlNo: mz.jlNo,
      },
      surveyType,
      khatianNo,
      dags: [{ dagNo: dagNo.trim(), areaDecimal, share: parsedShare }],
      landClass,
      acquisitionMode: acqMode,
      acquisitionDate: acqDate,
      deedOrOrderNo: deedNo || "PENDING",
      mutationStatus: mutStatus,
      mutatedKhatianNo: mutKhatian,
      possessionStatus: possStatus,
      currentUse: currentUse || "Government Use",
      actorName: profile.nameEn,
      actorRole: activeRole,
    });
    if (!res.ok || !res.data) {
      setLandErr(res.error || "Could not save land record.");
      return;
    }
    toast.success(`Registered ${res.data.propertyNo} (${res.data.parcelId}).`);
    setAddLandOpen(false);
    setLandName("");
    setKhatianNo("");
    setDagNo("");
    setAreaDecimal(0);
    setDeedNo("");
    setMutKhatian("");
    setCurrentUse("");
  };

  const handleSaveBuilding = async () => {
    const ok = await confirm({ title: `Save building record "${bldName.trim()}"?`, confirmLabel: "Yes, Save Building" });
    if (!ok) return;
    const land = db.lands.find((l) => l.id === bldLandId);
    const res = createBuildingRecord(
      {
        buildingName: bldName.trim(),
        address: land ? `${land.geo.mouza}, ${land.geo.district}` : "Dhaka",
        landId: bldLandId,
        buildingType: bldType,
        floors: Number(bldFloors) || 1,
        floorAreaSqft: Number(bldSqft) || 0,
        holdingNo: bldHolding || undefined,
        usageAndWing: bldUsage || "Office Use",
        condition: bldCond,
      },
      profile.nameEn,
      activeRole,
    );
    if (!res.ok || !res.data) {
      toast.error(res.error || "Could not save building.");
      return;
    }
    toast.success(`Added building ${res.data.buildingNo}.`);
    setAddBldOpen(false);
    setBldName("");
    setBldHolding("");
    setBldUsage("");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "ভূমি রেজিস্টার" : "Land Register" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite
            ? mode === "BUILDINGS"
              ? { label: "+ Add Building", icon: Building2, onClick: () => setAddBldOpen(true) }
              : { label: "+ Add Land", icon: Plus, onClick: () => setAddLandOpen(true) }
            : undefined
        }
      />

      {canWrite && mode !== "BUILDINGS" && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setCsvOpen(true)}
            className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="size-3.5 text-primary" />
            Import CSV
          </button>
        </div>
      )}

      {mode === "BUILDINGS" ? (
        <DataTable
          columns={[
            { key: "no", label: "Building No", accessor: (b) => b.buildingNo, render: (b) => <span className="font-mono font-bold text-primary">{b.buildingNo}</span> },
            { key: "name", label: "Building Name", accessor: (b) => b.buildingName, render: (b) => <span className="font-bold">{b.buildingName}</span> },
            { key: "type", label: "Type", accessor: (b) => b.buildingType, render: (b) => <span className="text-xs font-semibold">{b.buildingType}</span> },
            { key: "floors", label: "Floors", accessor: (b) => b.floors, render: (b) => <span className="tabular-nums">{b.floors}</span> },
            { key: "area", label: "Floor Area (sq ft)", accessor: (b) => b.floorAreaSqft, render: (b) => <span className="tabular-nums font-semibold">{b.floorAreaSqft.toLocaleString()}</span> },
            { key: "holding", label: "Holding No", accessor: (b) => b.holdingNo || "—", render: (b) => <span className="text-xs">{b.holdingNo || "—"}</span> },
            { key: "cond", label: "Condition", accessor: (b) => b.condition, render: (b) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${b.condition === "GOOD" ? "bg-success/15 text-success" : b.condition === "RISKY" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-amber-700"}`}>{b.condition}</span> },
            ...(canWrite
              ? [
                  {
                    key: "actions",
                    label: "Actions",
                    render: (b: BuildingRecord) => (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditBld(b);
                        }}
                        className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="size-3" /> Edit
                      </button>
                    ),
                  },
                ]
              : []),
          ]}
          data={db.buildings}
          exportFilename="land-buildings"
          onRowClick={(b) => onNavigate(`/land-property/land-register/${b.landId}`)}
        />
      ) : mode === "MOUZA_WISE" ? (
        <DataTable
          columns={[
            { key: "mouza", label: "Mouza", accessor: (m) => m.mouza, render: (m) => <span className="font-bold text-primary">{m.mouza}</span> },
            { key: "jl", label: "JL No", accessor: (m) => m.jlNo, render: (m) => <span className="font-mono">{m.jlNo}</span> },
            { key: "dist", label: "District", accessor: (m) => m.district, render: (m) => <span>{m.district}</span> },
            { key: "count", label: "Total Plots", accessor: (m) => m.count, render: (m) => <span className="font-bold tabular-nums">{m.count}</span> },
            { key: "dec", label: "Total Area (Dec)", accessor: (m) => m.totalDec, render: (m) => <span className="tabular-nums font-semibold">{m.totalDec.toFixed(2)} dec</span> },
            { key: "pending", label: "Mutation Pending", accessor: (m) => m.pendingMut, render: (m) => <span className="px-2 py-0.5 rounded-full bg-warning/15 text-amber-700 text-[10px] font-bold">{m.pendingMut}</span> },
          ]}
          data={mouzaSummary}
          exportFilename="land-mouza-summary"
          onRowClick={() => onNavigate("/land-property/land-register/all")}
        />
      ) : (
        <DataTable
          columns={landCols}
          data={lands}
          exportFilename={`land-register-${mode.toLowerCase()}`}
          onRowClick={(l) => onNavigate(`/land-property/land-register/${l.id}`)}
        />
      )}

      {/* Form #1: Register Land Plot Modal */}
      <ViewModal
        open={addLandOpen}
        onOpenChange={(o) => !o && setAddLandOpen(false)}
        title={isBn ? "নতুন জমি / প্লট নিবন্ধন" : "Register Land / Plot"}
        subtitle="Auto-assigns Property No (LP-YYYY-NNNN) & Permanent Parcel ID"
        size="xl"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setAddLandOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleSaveLand} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
              Save Land Record
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {landErr && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive">
              {landErr}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Land / Plot Name" required value={landName} onChange={(e) => setLandName(e.target.value)} placeholder="e.g. Regional Office Annex Plot" />
            <FormSelect label="Owning Office" value={officeId} onChange={(e) => setOfficeId(e.target.value)} options={db.offices.map((o) => ({ value: o.id, label: o.name }))} />
            <FormSelect label="Mouza & JL No" value={mouzaId} onChange={(e) => setMouzaId(e.target.value)} options={db.mouzas.map((m) => ({ value: m.id, label: `${m.mouzaName} (JL ${m.jlNo} — ${m.district})` }))} />
            <FormSelect label="Survey Type" value={surveyType} onChange={(e) => setSurveyType(e.target.value as LandRecord["surveyType"])} options={SURVEY_TYPES.map((s) => ({ value: s, label: s }))} />
            <FormInput label="Khatian No" required value={khatianNo} onChange={(e) => setKhatianNo(e.target.value)} />
            <FormInput label="Primary Dag No" required value={dagNo} onChange={(e) => setDagNo(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-8">
              <LandAreaInput label="Dag Area" required valueDecimal={areaDecimal} onChangeDecimal={setAreaDecimal} language={language} />
            </div>
            <div className="sm:col-span-4">
              <FormInput label="Share (0–1.0000)" type="number" step="0.01" value={share} onChange={(e) => setShare(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormSelect label="Land Class" value={landClass} onChange={(e) => setLandClass(e.target.value)} options={LAND_CLASSES.map((c) => ({ value: c.value, label: c.labelEn }))} />
            <FormSelect label="Acquisition Mode" value={acqMode} onChange={(e) => setAcqMode(e.target.value as LandRecord["acquisitionMode"])} options={ACQUISITION_MODES.map((m) => ({ value: m.value, label: m.labelEn }))} />
            <FormInput label="Acquisition Date" type="date" value={acqDate} onChange={(e) => setAcqDate(e.target.value)} />
            <FormInput label="Deed / Order No" value={deedNo} onChange={(e) => setDeedNo(e.target.value)} />
            <FormSelect label="Mutation Status" value={mutStatus} onChange={(e) => setMutStatus(e.target.value as LandRecord["mutationStatus"])} options={[{ value: "PENDING", label: "Pending" }, { value: "IN_PROGRESS", label: "In Progress" }, { value: "COMPLETED", label: "Completed" }]} />
            {mutStatus === "COMPLETED" && (
              <FormInput label="Mutated Khatian No" required value={mutKhatian} onChange={(e) => setMutKhatian(e.target.value)} />
            )}
            <FormSelect label="Possession Status" value={possStatus} onChange={(e) => setPossStatus(e.target.value as LandRecord["possessionStatus"])} options={[{ value: "OWN", label: "Own Use" }, { value: "VACANT", label: "Vacant" }, { value: "LEASED", label: "Leased" }, { value: "OTHER_OFFICE", label: "Other Office" }, { value: "ENCROACHED", label: "Encroached" }]} />
            <FormInput label="Current Use" value={currentUse} onChange={(e) => setCurrentUse(e.target.value)} />
          </div>
        </div>
      </ViewModal>

      {/* Form #2: Add Building Modal */}
      <ViewModal
        open={addBldOpen}
        onOpenChange={(o) => !o && setAddBldOpen(false)}
        title="Add Building / Property"
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setAddBldOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSaveBuilding} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Save Building</button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormInput label="Building Name" required value={bldName} onChange={(e) => setBldName(e.target.value)} />
          <FormSelect label="Linked Land Plot" value={bldLandId} onChange={(e) => setBldLandId(e.target.value)} options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name}` }))} />
          <FormSelect label="Building Type" value={bldType} onChange={(e) => setBldType(e.target.value as BuildingRecord["buildingType"])} options={[{ value: "OFFICE", label: "Office" }, { value: "RESIDENTIAL", label: "Residential" }, { value: "WAREHOUSE", label: "Warehouse" }, { value: "SHOP", label: "Shop / Commercial" }, { value: "OTHER", label: "Other" }]} />
          <FormInput label="Floors" type="number" value={bldFloors} onChange={(e) => setBldFloors(e.target.value)} />
          <FormInput label="Floor Area (sq ft)" type="number" value={bldSqft} onChange={(e) => setBldSqft(e.target.value)} />
          <FormInput label="Holding No (Urban)" value={bldHolding} onChange={(e) => setBldHolding(e.target.value)} />
          <FormInput label="Usage / Wing" value={bldUsage} onChange={(e) => setBldUsage(e.target.value)} />
          <FormSelect label="Condition" value={bldCond} onChange={(e) => setBldCond(e.target.value as BuildingRecord["condition"])} options={[{ value: "GOOD", label: "Good" }, { value: "NEEDS_REPAIR", label: "Needs Repair" }, { value: "RISKY", label: "Risky" }]} />
        </div>
      </ViewModal>

      {/* CSV Bulk Import Wizard */}
      <CsvImportModal
        open={csvOpen}
        onOpenChange={setCsvOpen}
        title="Bulk Import Land Plots (CSV)"
        headers={["name", "mouza", "jlNo", "khatianNo", "dagNo", "areaDecimal"]}
        sampleRow={{ name: "Demo Plot", mouza: "Segunbagicha", jlNo: "042", khatianNo: "905", dagNo: "881", areaDecimal: "55" }}
        validateRow={(row, seen) => {
          const errs: string[] = [];
          if (!row.name) errs.push("Missing name");
          if (!row.mouza || !row.jlNo) errs.push("Missing mouza/jlNo");
          if (!row.khatianNo || !row.dagNo) errs.push("Missing khatian/dag");
          if (!Number(row.areaDecimal) || Number(row.areaDecimal) <= 0) errs.push("Invalid areaDecimal");
          const key = `${row.mouza}-${row.jlNo}-${row.khatianNo}-${row.dagNo}`.toLowerCase();
          if (seen.some((s) => `${s.mouza}-${s.jlNo}-${s.khatianNo}-${s.dagNo}`.toLowerCase() === key)) {
            errs.push("Duplicate in CSV");
          }
          if (db.lands.some((l) => `${l.geo.mouza}-${l.geo.jlNo}-${l.khatianNo}-${l.dags[0]?.dagNo}`.toLowerCase() === key)) {
            errs.push("Already exists in register");
          }
          return errs;
        }}
        onImport={(validRows) => {
          validRows.forEach((row) => {
            createLandRecord({
              name: row.name,
              officeId: "off-dhk",
              geo: { division: "Dhaka", district: "Dhaka", upazila: "Ramna", unionWard: "Ward 01", mouza: row.mouza, jlNo: row.jlNo },
              surveyType: "RS",
              khatianNo: row.khatianNo,
              dags: [{ dagNo: row.dagNo, areaDecimal: Number(row.areaDecimal), share: 1 }],
              landClass: "INSTITUTIONAL",
              acquisitionMode: "PURCHASE",
              acquisitionDate: new Date().toISOString().slice(0, 10),
              deedOrOrderNo: "CSV-IMPORT",
              mutationStatus: "PENDING",
              possessionStatus: "OWN",
              currentUse: "Imported Plot",
              actorName: profile.nameEn,
              actorRole: activeRole,
            });
          });
        }}
      />

      {/* Edit Building Modal */}
      <ViewModal
        open={Boolean(editingBld)}
        onOpenChange={(o) => !o && setEditingBld(null)}
        title={editingBld ? `Edit Building — ${editingBld.buildingNo}` : "Edit Building"}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setEditingBld(null)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!editingBld) return;
                updateLandDb((curr) =>
                  appendLandAuditLog(
                    {
                      ...curr,
                      buildings: curr.buildings.map((x) =>
                        x.id === editingBld.id
                          ? {
                              ...x,
                              buildingName: eBldName.trim() || x.buildingName,
                              floors: Math.max(1, Number(eBldFloors) || 1),
                              floorAreaSqft: Math.max(0, Number(eBldSqft) || 0),
                              holdingNo: eBldHolding.trim() || undefined,
                              condition: eBldCond,
                            }
                          : x,
                      ),
                    },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "BUILDING_UPDATED",
                      entityType: "BUILDING",
                      entityRef: editingBld.buildingNo,
                      summary: `Updated building ${editingBld.buildingNo} (${eBldCond}).`,
                    },
                  ),
                );
                toast.success(`Updated building ${editingBld.buildingNo}.`);
                setEditingBld(null);
              }}
              className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        }
      >
        {editingBld && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Building Name *" value={eBldName} onChange={(e) => setEBldName(e.target.value)} />
            <FormInput label="Holding No" value={eBldHolding} onChange={(e) => setEBldHolding(e.target.value)} />
            <FormInput label="Floors" type="number" value={eBldFloors} onChange={(e) => setEBldFloors(e.target.value)} />
            <FormInput label="Floor Area (sq ft)" type="number" value={eBldSqft} onChange={(e) => setEBldSqft(e.target.value)} />
            <FormSelect label="Condition" value={eBldCond} onChange={(e) => setEBldCond(e.target.value as BuildingRecord["condition"])} options={[{ value: "GOOD", label: "Good" }, { value: "NEEDS_REPAIR", label: "Needs Repair" }, { value: "RISKY", label: "Risky" }]} />
          </div>
        )}
      </ViewModal>

      {/* Edit Land Plot Modal */}
      <ViewModal
        open={Boolean(editingLand)}
        onOpenChange={(o) => !o && setEditingLand(null)}
        title={editingLand ? `Edit Land Plot — ${editingLand.propertyNo}` : "Edit Land Plot"}
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setEditingLand(null)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!editingLand) return;
                updateLandDb((curr) =>
                  appendLandAuditLog(
                    {
                      ...curr,
                      lands: curr.lands.map((x) =>
                        x.id === editingLand.id
                          ? {
                              ...x,
                              name: eLandName.trim() || x.name,
                              khatianNo: eKhatianNo.trim() || x.khatianNo,
                              landClass: eLandClass,
                              mutationStatus: eMutStatus,
                              mutatedKhatianNo: eMutStatus === "COMPLETED" ? eMutKhatian.trim() || x.mutatedKhatianNo : x.mutatedKhatianNo,
                              possessionStatus: ePossStatus,
                              currentUse: eCurrentUse.trim() || x.currentUse,
                            }
                          : x,
                      ),
                    },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "LAND_UPDATED",
                      entityType: "LAND",
                      entityRef: editingLand.propertyNo,
                      summary: `Updated plot ${editingLand.propertyNo} (${eMutStatus}, ${ePossStatus}).`,
                    },
                  ),
                );
                toast.success(`Updated ${editingLand.propertyNo}.`);
                setEditingLand(null);
              }}
              className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        }
      >
        {editingLand && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Land / Plot Name *" value={eLandName} onChange={(e) => setELandName(e.target.value)} />
            <FormInput label="Khatian No *" value={eKhatianNo} onChange={(e) => setEKhatianNo(e.target.value)} />
            <FormSelect label="Land Class" value={eLandClass} onChange={(e) => setELandClass(e.target.value)} options={LAND_CLASSES.map((c) => ({ value: c.value, label: c.labelEn }))} />
            <FormSelect label="Mutation Status" value={eMutStatus} onChange={(e) => setEMutStatus(e.target.value as LandRecord["mutationStatus"])} options={[{ value: "PENDING", label: "Pending" }, { value: "IN_PROGRESS", label: "In Progress" }, { value: "COMPLETED", label: "Completed" }]} />
            {eMutStatus === "COMPLETED" && (
              <FormInput label="Mutated Khatian No" value={eMutKhatian} onChange={(e) => setEMutKhatian(e.target.value)} />
            )}
            <FormSelect label="Possession Status" value={ePossStatus} onChange={(e) => setEPossStatus(e.target.value as LandRecord["possessionStatus"])} options={[{ value: "OWN", label: "Own Use" }, { value: "VACANT", label: "Vacant" }, { value: "LEASED", label: "Leased" }, { value: "OTHER_OFFICE", label: "Other Office" }, { value: "ENCROACHED", label: "Encroached" }]} />
            <FormInput label="Current Use" value={eCurrentUse} onChange={(e) => setECurrentUse(e.target.value)} />
          </div>
        )}
      </ViewModal>
    </div>
  );
}
