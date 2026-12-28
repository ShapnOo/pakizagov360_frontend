import { useState } from "react";
import { Building2, Pencil, Plus, RotateCcw, Save, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { LAND_CLASSES, LAND_DOC_TYPES, SURVEY_TYPES } from "../constants/landConstants";
import { useLandDb } from "../hooks/useLandDb";
import { appendLandAuditLog, resetLandDb, updateLandDb } from "../services/mockLandDb";
import type { LandAuditLog, MouzaEntry, OfficeUnit } from "../types/landTypes";

export type LandSettingsMode =
  | "OFFICES"
  | "MOUZA"
  | "APPROVAL_CHAIN"
  | "FEE_SLA"
  | "LAND_CLASS_TAX"
  | "DOCUMENT_TYPES"
  | "AUDIT_LOG";

const META: Record<LandSettingsMode, { en: string; bn: string }> = {
  OFFICES: { en: "Office Setup", bn: "দপ্তর সেটআপ" },
  MOUZA: { en: "Mouza Setup", bn: "মৌজা সেটআপ" },
  APPROVAL_CHAIN: { en: "Approval Chain Setup", bn: "অনুমোদন চেইন সেটআপ" },
  FEE_SLA: { en: "Fee & SLA Setup", bn: "ফি ও এসএলএ সেটআপ" },
  LAND_CLASS_TAX: { en: "Land Class & Tax Rates", bn: "জমির শ্রেণি ও করের হার" },
  DOCUMENT_TYPES: { en: "Document Types Setup", bn: "কাগজপত্রের ধরন সেটআপ" },
  AUDIT_LOG: { en: "Audit Log", bn: "অডিট লগ" },
};

const DEFAULT_TAX_RATES: Record<string, { rural: number; urban: number; note: string }> = {
  VITA: { rural: 20, urban: 150, note: "Homestead / Residential plot" },
  NAL: { rural: 10, urban: 40, note: "Agricultural (exempt ≤ 25 bigha per Act 2023)" },
  COMMERCIAL: { rural: 100, urban: 300, note: "Commercial / Market / Business" },
  INDUSTRIAL: { rural: 120, urban: 250, note: "Industrial / Factory" },
  PUKUR: { rural: 10, urban: 50, note: "Waterbody / Pond" },
  INSTITUTIONAL: { rural: 0, urban: 60, note: "Govt office / School (eligible for exemption)" },
  KHAS: { rural: 0, urban: 0, note: "Khas / Road (non-taxable)" },
};

interface LandSettingsPageProps {
  mode: LandSettingsMode;
  onNavigate: (to: string) => void;
}

export function LandSettingsPage({ mode, onNavigate }: LandSettingsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canAdmin = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
  const { db } = useLandDb();
  const meta = META[mode];

  // Add / Edit Office Modal
  const [officeModalOpen, setOfficeModalOpen] = useState(false);
  const [editingOffice, setEditingOffice] = useState<OfficeUnit | null>(null);
  const [officeName, setOfficeName] = useState("");
  const [officeLevel, setOfficeLevel] = useState<OfficeUnit["level"]>("DISTRICT");
  const [officeAddress, setOfficeAddress] = useState("");
  const [officeOic, setOfficeOic] = useState("");

  // Add / Edit Mouza Modal
  const [mouzaModalOpen, setMouzaModalOpen] = useState(false);
  const [editingMouza, setEditingMouza] = useState<MouzaEntry | null>(null);
  const [mouzaDiv, setMouzaDiv] = useState("Dhaka");
  const [mouzaDist, setMouzaDist] = useState("Dhaka");
  const [mouzaUpa, setMouzaUpa] = useState("");
  const [mouzaName, setMouzaName] = useState("");
  const [mouzaJl, setMouzaJl] = useState("");
  const [mouzaSurvey, setMouzaSurvey] = useState<(typeof SURVEY_TYPES)[number]>("RS");
  const [mouzaSheets, setMouzaSheets] = useState("2");

  // Fee & SLA Form state
  const [ministryEn, setMinistryEn] = useState(db.settings.ministryNameEn);
  const [ministryBn, setMinistryBn] = useState(db.settings.ministryNameBn);
  const [appFee, setAppFee] = useState(String(db.settings.mutationAppFeeBdt));
  const [dcrFee, setDcrFee] = useState(String(db.settings.mutationDcrFeeBdt));
  const [slaDays, setSlaDays] = useState(String(db.settings.mutationSlaDays));
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Tax rate editor (prototype state)
  const [taxRates, setTaxRates] = useState(DEFAULT_TAX_RATES);

  // Form #19: Add Step to Approval Chain modal
  const [stepModalChainId, setStepModalChainId] = useState<string | null>(null);
  const [newStepTitle, setNewStepTitle] = useState("");
  const [newStepRole, setNewStepRole] = useState("SO");
  const [newStepSla, setNewStepSla] = useState("5");

  const handleAddOffice = () => {
    if (!officeName.trim() || !officeOic.trim()) {
      toast.error("Office name and Officer-in-Charge are required.");
      return;
    }
    if (editingOffice) {
      updateLandDb((curr) =>
        appendLandAuditLog(
          {
            ...curr,
            offices: curr.offices.map((x) =>
              x.id === editingOffice.id
                ? { ...x, name: officeName.trim(), level: officeLevel, address: officeAddress.trim() || x.address, officerInCharge: officeOic.trim() }
                : x,
            ),
          },
          {
            actorName: profile.nameEn,
            actorRole: activeRole,
            action: "OFFICE_UPDATED",
            entityType: "SETTINGS",
            entityRef: editingOffice.id,
            summary: `Updated office ${officeName.trim()} (${officeLevel}).`,
          },
        ),
      );
      toast.success(`Office "${officeName.trim()}" updated.`);
    } else {
      const newOffice: OfficeUnit = {
        id: `off-${Date.now()}`,
        name: officeName.trim(),
        level: officeLevel,
        address: officeAddress.trim() || "Bangladesh",
        officerInCharge: officeOic.trim(),
        status: "ACTIVE",
      };
      updateLandDb((curr) =>
        appendLandAuditLog(
          { ...curr, offices: [...curr.offices, newOffice] },
          {
            actorName: profile.nameEn,
            actorRole: activeRole,
            action: "OFFICE_CREATED",
            entityType: "SETTINGS",
            entityRef: newOffice.id,
            summary: `Added office ${newOffice.name} (${newOffice.level}).`,
          },
        ),
      );
      toast.success(`Office "${newOffice.name}" added.`);
    }
    setOfficeModalOpen(false);
    setEditingOffice(null);
    setOfficeName("");
    setOfficeAddress("");
    setOfficeOic("");
  };

  const handleToggleOfficeStatus = (o: OfficeUnit) => {
    const nextStatus = o.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    updateLandDb((curr) =>
      appendLandAuditLog(
        {
          ...curr,
          offices: curr.offices.map((x) => (x.id === o.id ? { ...x, status: nextStatus } : x)),
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "OFFICE_STATUS_UPDATED",
          entityType: "SETTINGS",
          entityRef: o.id,
          summary: `Set ${o.name} to ${nextStatus}.`,
        },
      ),
    );
    toast.success(`Updated status to ${nextStatus}.`);
  };

  const handleAddMouza = () => {
    if (!mouzaName.trim() || !mouzaJl.trim() || !mouzaUpa.trim()) {
      toast.error("Upazila, Mouza name, and JL No are required.");
      return;
    }
    if (editingMouza) {
      updateLandDb((curr) =>
        appendLandAuditLog(
          {
            ...curr,
            mouzas: curr.mouzas.map((x) =>
              x.id === editingMouza.id
                ? {
                    ...x,
                    division: mouzaDiv.trim(),
                    district: mouzaDist.trim(),
                    upazila: mouzaUpa.trim(),
                    mouzaName: mouzaName.trim(),
                    jlNo: mouzaJl.trim(),
                    latestSurvey: mouzaSurvey,
                    mapSheetCount: Math.max(1, Number(mouzaSheets) || 1),
                  }
                : x,
            ),
          },
          {
            actorName: profile.nameEn,
            actorRole: activeRole,
            action: "MOUZA_UPDATED",
            entityType: "SETTINGS",
            entityRef: mouzaJl.trim(),
            summary: `Updated mouza ${mouzaName.trim()} (JL ${mouzaJl.trim()}).`,
          },
        ),
      );
      toast.success(`Mouza "${mouzaName.trim()}" updated.`);
    } else {
      const entry: MouzaEntry = {
        id: `mz-${Date.now()}`,
        division: mouzaDiv.trim(),
        district: mouzaDist.trim(),
        upazila: mouzaUpa.trim(),
        mouzaName: mouzaName.trim(),
        jlNo: mouzaJl.trim(),
        latestSurvey: mouzaSurvey,
        mapSheetCount: Math.max(1, Number(mouzaSheets) || 1),
        status: "ACTIVE",
      };
      updateLandDb((curr) =>
        appendLandAuditLog(
          { ...curr, mouzas: [...curr.mouzas, entry] },
          {
            actorName: profile.nameEn,
            actorRole: activeRole,
            action: "MOUZA_CREATED",
            entityType: "SETTINGS",
            entityRef: entry.jlNo,
            summary: `Added mouza ${entry.mouzaName} (JL ${entry.jlNo}, ${entry.upazila}).`,
          },
        ),
      );
      toast.success(`Mouza "${entry.mouzaName}" added.`);
    }
    setMouzaModalOpen(false);
    setEditingMouza(null);
    setMouzaName("");
    setMouzaJl("");
    setMouzaUpa("");
  };

  const handleSaveFeeSla = async () => {
    const ok = await confirm({ title: "Save fee & SLA settings?", confirmLabel: "Yes, Save Settings" });
    if (!ok) return;
    const parsedSla = Math.max(1, Number(slaDays) || 28);
    updateLandDb((curr) =>
      appendLandAuditLog(
        {
          ...curr,
          settings: {
            ...curr.settings,
            ministryNameEn: ministryEn.trim() || curr.settings.ministryNameEn,
            ministryNameBn: ministryBn.trim() || curr.settings.ministryNameBn,
            mutationAppFeeBdt: Math.max(0, Number(appFee) || 0),
            mutationDcrFeeBdt: Math.max(0, Number(dcrFee) || 0),
            mutationSlaDays: parsedSla,
          },
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "FEE_SLA_UPDATED",
          entityType: "SETTINGS",
          entityRef: "FEE_SLA",
          summary: `Updated mutation fees (App ৳${appFee}, DCR ৳${dcrFee}) & SLA (${parsedSla}d).`,
        },
      ),
    );
    toast.success(isBn ? "ফি ও এসএলএ সেটিংস সংরক্ষিত হয়েছে।" : "Fee & SLA settings saved.");
  };

  const handleUpdateChainSla = (chainId: string, stepOrder: number, nextDays: number) => {
    updateLandDb((curr) =>
      appendLandAuditLog(
        {
          ...curr,
          approvalChains: curr.approvalChains.map((c) =>
            c.id === chainId
              ? {
                  ...c,
                  steps: c.steps.map((s) =>
                    s.order === stepOrder ? { ...s, slaDays: Math.max(1, nextDays) } : s,
                  ),
                }
              : c,
          ),
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "CHAIN_SLA_UPDATED",
          entityType: "SETTINGS",
          entityRef: chainId,
          summary: `Updated step ${stepOrder} SLA to ${Math.max(1, nextDays)} day(s).`,
        },
      ),
    );
    toast.success("Approval step SLA updated.");
  };

  const handleAddChainStep = () => {
    if (!stepModalChainId || !newStepTitle.trim()) {
      toast.error("Step title is required.");
      return;
    }
    updateLandDb((curr) =>
      appendLandAuditLog(
        {
          ...curr,
          approvalChains: curr.approvalChains.map((c) =>
            c.id === stepModalChainId
              ? {
                  ...c,
                  steps: [
                    ...c.steps,
                    {
                      order: c.steps.length + 1,
                      title: newStepTitle.trim(),
                      roleCode: newStepRole,
                      slaDays: Math.max(1, Number(newStepSla) || 5),
                    },
                  ],
                }
              : c,
          ),
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "CHAIN_STEP_ADDED",
          entityType: "SETTINGS",
          entityRef: stepModalChainId,
          summary: `Added step "${newStepTitle.trim()}" (${newStepRole}, ${newStepSla}d).`,
        },
      ),
    );
    toast.success("Added approval step.");
    setStepModalChainId(null);
    setNewStepTitle("");
  };

  const handleRemoveChainStep = (chainId: string, stepOrder: number) => {
    updateLandDb((curr) =>
      appendLandAuditLog(
        {
          ...curr,
          approvalChains: curr.approvalChains.map((c) =>
            c.id === chainId
              ? {
                  ...c,
                  steps: c.steps
                    .filter((s) => s.order !== stepOrder)
                    .map((s, idx) => ({ ...s, order: idx + 1 })),
                }
              : c,
          ),
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "CHAIN_STEP_REMOVED",
          entityType: "SETTINGS",
          entityRef: chainId,
          summary: `Removed step #${stepOrder}.`,
        },
      ),
    );
    toast.success("Removed approval step.");
  };

  const officeCols: DataTableColumn<OfficeUnit>[] = [
    {
      key: "name",
      label: isBn ? "দপ্তরের নাম" : "Office Name",
      sortable: true,
      accessor: (o) => o.name,
      render: (o) => (
        <div>
          <div className="font-bold text-xs text-foreground">{o.name}</div>
          <div className="text-[10.5px] text-muted-foreground">{o.address}</div>
        </div>
      ),
    },
    {
      key: "level",
      label: isBn ? "স্তর" : "Level",
      sortable: true,
      accessor: (o) => o.level,
      render: (o) => <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">{o.level}</span>,
    },
    {
      key: "oic",
      label: isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা" : "Officer in Charge",
      accessor: (o) => o.officerInCharge,
      render: (o) => <span className="text-xs font-medium">{o.officerInCharge}</span>,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (o) => o.status,
      render: (o) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${o.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
          {o.status}
        </span>
      ),
    },
    {
      key: "action",
      label: isBn ? "পদক্ষেপ" : "Action",
      render: (o) =>
        canAdmin ? (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEditingOffice(o);
                setOfficeName(o.name);
                setOfficeLevel(o.level);
                setOfficeAddress(o.address);
                setOfficeOic(o.officerInCharge);
                setOfficeModalOpen(true);
              }}
              className="h-7 px-2 rounded-lg border border-border hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="size-3" /> Edit
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleToggleOfficeStatus(o);
              }}
              className="h-7 px-2.5 rounded-lg border border-border hover:bg-muted text-[10.5px] font-bold cursor-pointer"
            >
              {o.status === "ACTIVE" ? (isBn ? "নিষ্ক্রিয়" : "Deactivate") : (isBn ? "সক্রিয়" : "Activate")}
            </button>
          </div>
        ) : (
          <span className="text-[10px] text-muted-foreground">Read-only</span>
        ),
    },
  ];

  const mouzaCols: DataTableColumn<MouzaEntry>[] = [
    {
      key: "mouza",
      label: isBn ? "মৌজা ও জেএল নং" : "Mouza & JL No",
      sortable: true,
      accessor: (m) => `${m.mouzaName} ${m.jlNo}`,
      render: (m) => (
        <div>
          <div className="font-bold text-xs text-foreground">{m.mouzaName}</div>
          <div className="text-[10.5px] text-muted-foreground font-mono">JL No: {m.jlNo}</div>
        </div>
      ),
    },
    {
      key: "location",
      label: isBn ? "এলাকা" : "Division / District / Upazila",
      accessor: (m) => `${m.division} ${m.district} ${m.upazila}`,
      render: (m) => <span className="text-xs">{m.division} → {m.district} → {m.upazila}</span>,
    },
    {
      key: "survey",
      label: isBn ? "সর্বশেষ জরিপ" : "Latest Survey",
      sortable: true,
      accessor: (m) => m.latestSurvey,
      render: (m) => <span className="px-2 py-0.5 rounded-full bg-info/12 text-info text-[10px] font-bold">{m.latestSurvey}</span>,
    },
    {
      key: "sheets",
      label: isBn ? "নকশা শিট" : "Map Sheets",
      sortable: true,
      accessor: (m) => m.mapSheetCount,
      render: (m) => <span className="tabular-nums text-xs font-semibold">{m.mapSheetCount}</span>,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      sortable: true,
      accessor: (m) => m.status,
      render: (m) => (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
          {m.status}
        </span>
      ),
    },
    ...(canAdmin
      ? [
          {
            key: "action",
            label: isBn ? "পদক্ষেপ" : "Action",
            render: (m: MouzaEntry) => (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingMouza(m);
                  setMouzaDiv(m.division);
                  setMouzaDist(m.district);
                  setMouzaUpa(m.upazila);
                  setMouzaName(m.mouzaName);
                  setMouzaJl(m.jlNo);
                  setMouzaSurvey(m.latestSurvey);
                  setMouzaSheets(String(m.mapSheetCount));
                  setMouzaModalOpen(true);
                }}
                className="h-7 px-2 rounded-lg border border-border hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Pencil className="size-3" /> Edit
              </button>
            ),
          },
        ]
      : []),
  ];

  const auditCols: DataTableColumn<LandAuditLog>[] = [
    {
      key: "time",
      label: isBn ? "সময়" : "Timestamp",
      sortable: true,
      accessor: (a) => a.timestamp,
      render: (a) => <span className="tabular-nums text-[11px] text-muted-foreground">{a.timestamp.slice(0, 19).replace("T", " ")}</span>,
    },
    {
      key: "actor",
      label: isBn ? "ব্যবহারকারী" : "Actor",
      accessor: (a) => `${a.actorName} ${a.actorRole}`,
      render: (a) => (
        <div>
          <div className="font-bold text-xs text-foreground">{a.actorName}</div>
          <div className="text-[10.5px] text-muted-foreground">{a.actorRole}</div>
        </div>
      ),
    },
    {
      key: "action",
      label: isBn ? "কার্যক্রম" : "Action",
      sortable: true,
      accessor: (a) => a.action,
      render: (a) => <span className="font-mono text-[10.5px] font-bold text-primary">{a.action}</span>,
    },
    {
      key: "entity",
      label: isBn ? "এনটিটি ও রেফ" : "Entity / Ref",
      accessor: (a) => `${a.entityType} ${a.entityRef}`,
      render: (a) => <span className="text-xs font-semibold">{a.entityType} • {a.entityRef}</span>,
    },
    {
      key: "summary",
      label: isBn ? "বিবরণ" : "Summary",
      accessor: (a) => a.summary,
      render: (a) => <span className="text-xs text-muted-foreground">{a.summary}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "সেটিংস ও প্রশাসন" : "Settings & Admin" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canAdmin && mode === "OFFICES"
            ? { label: isBn ? "নতুন দপ্তর" : "Add Office", icon: Plus, onClick: () => setOfficeModalOpen(true) }
            : canAdmin && mode === "MOUZA"
              ? { label: isBn ? "নতুন মৌজা" : "Add Mouza", icon: Plus, onClick: () => setMouzaModalOpen(true) }
              : undefined
        }
      />

      {!canAdmin && mode !== "AUDIT_LOG" && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <ShieldCheck className="size-4 shrink-0" />
          <span>
            {isBn
              ? "আপনার বর্তমান রোল শুধুমাত্র দেখার অনুমতিপ্রাপ্ত। পরিবর্তনের জন্য অ্যাডমিন বা সুপার অ্যাডমিন রোল ব্যবহার করুন।"
              : "Read-only mode: configuration edits require SUPER_ADMIN or ADMIN role."}
          </span>
        </div>
      )}

      {mode === "OFFICES" && (
        <DataTable columns={officeCols} data={db.offices} exportFilename="land-offices" />
      )}

      {mode === "MOUZA" && (
        <DataTable columns={mouzaCols} data={db.mouzas} exportFilename="land-mouzas" />
      )}

      {mode === "APPROVAL_CHAIN" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {db.approvalChains.map((chain) => (
            <div key={chain.id} className="rounded-2xl bg-card border border-border/80 p-4 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-foreground">{chain.workType}</div>
                  <div className="text-[11px] text-muted-foreground">{chain.thresholdNote}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                  From {chain.effectiveFrom}
                </span>
              </div>
              <div className="space-y-2">
                {chain.steps.map((step) => (
                  <div
                    key={step.order}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="size-6 rounded-full bg-primary text-primary-foreground font-bold text-[10.5px] flex items-center justify-center">
                        {step.order}
                      </span>
                      <div>
                        <div className="font-bold text-foreground">{step.title}</div>
                        <div className="text-[10.5px] text-muted-foreground font-mono">Role: {step.roleCode}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10.5px] text-muted-foreground">SLA:</span>
                      <input
                        type="number"
                        min={1}
                        max={90}
                        disabled={!canAdmin}
                        value={step.slaDays}
                        onChange={(e) => handleUpdateChainSla(chain.id, step.order, Number(e.target.value) || 1)}
                        className="w-14 h-7 rounded-md border border-border bg-background px-2 text-xs tabular-nums text-center font-bold disabled:opacity-60"
                      />
                      <span className="text-[10.5px] text-muted-foreground">d</span>
                      {canAdmin && chain.steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveChainStep(chain.id, step.order)}
                          className="ml-1 size-6 rounded hover:bg-destructive/15 text-destructive flex items-center justify-center cursor-pointer"
                          title="Remove step"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {canAdmin && (
                <button
                  type="button"
                  onClick={() => setStepModalChainId(chain.id)}
                  className="h-8 px-3 rounded-lg border border-dashed border-primary/40 text-primary hover:bg-primary/5 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="size-3.5" /> Add Step (Form #19)
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {mode === "FEE_SLA" && (
        <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-5 max-w-3xl">
          <div className="flex items-center gap-2">
            <Building2 className="size-4 text-primary" />
            <h2 className="text-sm font-extrabold text-foreground">
              {isBn ? "মন্ত্রণালয়, ফি ও এসএলএ কনফিগারেশন" : "Ministry, Fee & SLA Configuration"}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput label="Ministry Name (English)" value={ministryEn} onChange={(e) => setMinistryEn(e.target.value)} disabled={!canAdmin} />
            <FormInput label="মন্ত্রণালয়ের নাম (বাংলা)" value={ministryBn} onChange={(e) => setMinistryBn(e.target.value)} disabled={!canAdmin} />
            <FormInput label="Mutation Application Fee (BDT)" type="number" value={appFee} onChange={(e) => setAppFee(e.target.value)} disabled={!canAdmin} />
            <FormInput label="Mutation DCR Fee (BDT)" type="number" value={dcrFee} onChange={(e) => setDcrFee(e.target.value)} disabled={!canAdmin} />
            <FormInput label="Default Mutation SLA (Working Days)" type="number" value={slaDays} onChange={(e) => setSlaDays(e.target.value)} disabled={!canAdmin} />
          </div>

          <div className="rounded-xl bg-muted/40 border border-border/70 p-3 grid grid-cols-2 sm:grid-cols-5 gap-3 text-[11px]">
            <div><span className="text-muted-foreground block">Next Property</span><strong className="font-mono">{db.settings.nextPropertySerial}</strong></div>
            <div><span className="text-muted-foreground block">Next Proposal</span><strong className="font-mono">{db.settings.nextProposalSerial}</strong></div>
            <div><span className="text-muted-foreground block">Next Lease</span><strong className="font-mono">{db.settings.nextLeaseSerial}</strong></div>
            <div><span className="text-muted-foreground block">Next Case</span><strong className="font-mono">{db.settings.nextCaseSerial}</strong></div>
            <div><span className="text-muted-foreground block">Next Smarok</span><strong className="font-mono">{db.settings.nextSmarokSerial}</strong></div>
          </div>

          {canAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                className="h-9 px-3 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                {isBn ? "ডেমো ডেটা রিসেট" : "Reset Land Demo Data"}
              </button>
              <button
                type="button"
                onClick={handleSaveFeeSla}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="size-3.5" />
                {isBn ? "সংরক্ষণ করুন" : "Save Settings"}
              </button>
            </div>
          )}
        </div>
      )}

      {mode === "LAND_CLASS_TAX" && (
        <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-foreground">
                {isBn ? "জমির শ্রেণি ও ভূমি উন্নয়ন করের হার (আইন ২০২৩)" : "Land Class & LD Tax Rate Schedule (Act 2023)"}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {isBn ? "বার্ষিক অর্থবছর: ১ জুলাই – ৩০ জুন • বিলম্ব জরিমানা: ৬.২৫%/বছর" : "Fiscal Year: 1 Jul – 30 Jun • Arrears Penalty: 6.25% per year"}
              </p>
            </div>
            {canAdmin && (
              <button
                type="button"
                onClick={() => toast.success("LD Tax rate schedule saved for this session.")}
                className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="size-3.5" /> Save Rates
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-4 py-2.5 text-left font-bold">Class Code</th>
                  <th className="px-4 py-2.5 text-left font-bold">Label (EN / BN)</th>
                  <th className="px-4 py-2.5 text-left font-bold">Rural Rate (৳/dec)</th>
                  <th className="px-4 py-2.5 text-left font-bold">Urban Rate (৳/dec)</th>
                  <th className="px-4 py-2.5 text-left font-bold">Statutory Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {LAND_CLASSES.map((c) => {
                  const r = taxRates[c.value] || { rural: 0, urban: 0, note: "" };
                  return (
                    <tr key={c.value}>
                      <td className="px-4 py-2.5 font-mono font-bold text-primary">{c.value}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-foreground">{c.labelEn}</div>
                        <div className="text-[10.5px] text-muted-foreground">{c.labelBn}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          min={0}
                          disabled={!canAdmin}
                          value={r.rural}
                          onChange={(e) =>
                            setTaxRates((prev) => ({
                              ...prev,
                              [c.value]: { ...r, rural: Number(e.target.value) || 0 },
                            }))
                          }
                          className="w-20 h-7 rounded-md border border-border bg-background px-2 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <input
                          type="number"
                          min={0}
                          disabled={!canAdmin}
                          value={r.urban}
                          onChange={(e) =>
                            setTaxRates((prev) => ({
                              ...prev,
                              [c.value]: { ...r, urban: Number(e.target.value) || 0 },
                            }))
                          }
                          className="w-20 h-7 rounded-md border border-border bg-background px-2 text-xs tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{r.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mode === "DOCUMENT_TYPES" && (
        <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="text-sm font-extrabold text-foreground">
              {isBn ? "নথি ও দলিলের ধরন তালিকা" : "Configured Land Document Types"}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-4 py-2.5 text-left font-bold">Code</th>
                  <th className="px-4 py-2.5 text-left font-bold">Document Type (EN)</th>
                  <th className="px-4 py-2.5 text-left font-bold">Document Type (BN)</th>
                  <th className="px-4 py-2.5 text-left font-bold">Default Security</th>
                  <th className="px-4 py-2.5 text-left font-bold">Vault Custody</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {LAND_DOC_TYPES.map((d) => {
                  const sensitive = d.value === "DEED" || d.value === "COURT_ORDER" || d.value === "GAZETTE";
                  return (
                    <tr key={d.value}>
                      <td className="px-4 py-2.5 font-mono font-bold text-primary">{d.value}</td>
                      <td className="px-4 py-2.5 font-semibold text-foreground">{d.labelEn}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{d.labelBn}</td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${sensitive ? "bg-rose/15 text-rose" : "bg-primary/10 text-primary"}`}>
                          {sensitive ? "CONFIDENTIAL" : "GENERAL"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">Permanent Archive</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mode === "AUDIT_LOG" && (
        <DataTable columns={auditCols} data={db.auditLogs} exportFilename="land-settings-audit-log" />
      )}

      {/* Add Office Modal */}
      <ViewModal
        open={officeModalOpen}
        onOpenChange={(open) => !open && setOfficeModalOpen(false)}
        title={isBn ? "নতুন দপ্তর যুক্ত করুন" : "Add Office Unit"}
      >
        <div className="space-y-3">
          <FormInput label="Office Name *" value={officeName} onChange={(e) => setOfficeName(e.target.value)} placeholder="e.g. Rajshahi Divisional Office" />
          <FormSelect
            label="Office Level"
            value={officeLevel}
            onChange={(e) => setOfficeLevel(e.target.value as OfficeUnit["level"])}
            options={[
              { value: "HQ", label: "HQ (Ministry)" },
              { value: "DIVISIONAL", label: "Divisional" },
              { value: "DISTRICT", label: "District" },
              { value: "FIELD", label: "Field" },
            ]}
          />
          <FormInput label="Officer in Charge *" value={officeOic} onChange={(e) => setOfficeOic(e.target.value)} placeholder="Name & designation" />
          <FormInput label="Address" value={officeAddress} onChange={(e) => setOfficeAddress(e.target.value)} placeholder="Full office address" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOfficeModalOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleAddOffice} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
              Save Office
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Add Mouza Modal */}
      <ViewModal
        open={mouzaModalOpen}
        onOpenChange={(open) => !open && setMouzaModalOpen(false)}
        title={isBn ? "নতুন মৌজা যুক্ত করুন" : "Add Mouza Entry"}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Division" value={mouzaDiv} onChange={(e) => setMouzaDiv(e.target.value)} />
            <FormInput label="District" value={mouzaDist} onChange={(e) => setMouzaDist(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Upazila *" value={mouzaUpa} onChange={(e) => setMouzaUpa(e.target.value)} placeholder="e.g. Savar" />
            <FormInput label="Mouza Name *" value={mouzaName} onChange={(e) => setMouzaName(e.target.value)} placeholder="e.g. Ashulia" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormInput label="JL No *" value={mouzaJl} onChange={(e) => setMouzaJl(e.target.value)} placeholder="e.g. 42" />
            <FormSelect
              label="Latest Survey"
              value={mouzaSurvey}
              onChange={(e) => setMouzaSurvey(e.target.value as (typeof SURVEY_TYPES)[number])}
              options={SURVEY_TYPES.map((s) => ({ value: s, label: s }))}
            />
            <FormInput label="Map Sheets" type="number" value={mouzaSheets} onChange={(e) => setMouzaSheets(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMouzaModalOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleAddMouza} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
              Save Mouza
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #19: Add Approval Chain Step Modal */}
      <ViewModal
        open={Boolean(stepModalChainId)}
        onOpenChange={(open) => !open && setStepModalChainId(null)}
        title="Add Approval Chain Step (Form #19)"
      >
        <div className="space-y-3">
          <FormInput label="Step / Post Title *" value={newStepTitle} onChange={(e) => setNewStepTitle(e.target.value)} placeholder="e.g. Deputy Secretary Review" />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="Role Code"
              value={newStepRole}
              onChange={(e) => setNewStepRole(e.target.value)}
              options={[
                { value: "RK", label: "Record Keeper (RK)" },
                { value: "SURV", label: "Surveyor (SURV)" },
                { value: "SO", label: "Section Officer (SO)" },
                { value: "LEGAL", label: "Legal Officer (LEGAL)" },
                { value: "FIN", label: "Finance Officer (FIN)" },
                { value: "AUTH", label: "Approving Authority (AUTH)" },
              ]}
            />
            <FormInput label="SLA (Days)" type="number" value={newStepSla} onChange={(e) => setNewStepSla(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setStepModalChainId(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleAddChainStep} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
              Add Step
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Reset Confirmation Modal */}
      <ViewModal
        open={resetConfirmOpen}
        onOpenChange={(open) => !open && setResetConfirmOpen(false)}
        title={isBn ? "ডেমো ডেটা রিসেট নিশ্চিত করুন" : "Reset Land Demo Data?"}
      >
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isBn
              ? "এটি ভূমি ও সম্পত্তি মডিউলের সকল স্থানীয় পরিবর্তন মুছে পুনরায় প্রাথমিক ডেমো ডেটা ফিরিয়ে আনবে।"
              : "This will clear all local changes in Land & Property (pakiza_gov360_land_v1) and restore the original seed portfolio."}
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResetConfirmOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetLandDb();
                setResetConfirmOpen(false);
                toast.success("Land & Property demo data reset to seed.");
              }}
              className="h-9 px-4 rounded-lg bg-destructive text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Reset Now
            </button>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
