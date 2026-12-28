import { useMemo, useState } from "react";
import { Eye, Gavel, Pencil, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useLandDb } from "../hooks/useLandDb";
import {
  createEncroachmentCase,
  issueEvictionNotice,
  togglePlotStayOrder,
} from "../services/landService";
import { appendLandAuditLog, updateLandDb } from "../services/mockLandDb";
import type { EncroachmentCase } from "../types/landTypes";

export type LandLegalMode =
  | "CASES"
  | "BOUNDARY"
  | "COURT_CASES"
  | "STAY"
  | "EVICTION";

const META: Record<LandLegalMode, { en: string; bn: string }> = {
  CASES: { en: "Encroachment Cases", bn: "অবৈধ দখল মামলা" },
  BOUNDARY: { en: "Boundary Disputes", bn: "সীমানা বিরোধ" },
  COURT_CASES: { en: "Court Cases", bn: "আদালতের মামলা" },
  STAY: { en: "Stay & Restriction Orders", bn: "স্থগিতাদেশ ও নিষেধাজ্ঞা" },
  EVICTION: { en: "Eviction Actions (Ord. XXIV 1970)", bn: "উচ্ছেদ কার্যক্রম" },
};

interface LandLegalPageProps {
  mode: LandLegalMode;
  onNavigate: (to: string) => void;
}

export function LandLegalPage({ mode, onNavigate }: LandLegalPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  // Form #11: Log Encroachment
  const [addOpen, setAddOpen] = useState(false);
  const [landId, setLandId] = useState(db.lands[0]?.id || "");
  const [encroacher, setEncroacher] = useState("");
  const [area, setArea] = useState("5");
  const [dagNos, setDagNos] = useState("");
  const [encType, setEncType] = useState<EncroachmentCase["encroachmentType"]>("STRUCTURE");
  const [source, setSource] = useState<EncroachmentCase["source"]>("FIELD_OFFICE");
  const [remarks, setRemarks] = useState("");

  // Eviction Notice Modal (Ordinance XXIV of 1970)
  const [evictTarget, setEvictTarget] = useState<EncroachmentCase | null>(null);
  const [vacateDays, setVacateDays] = useState("30");
  const [pubReason, setPubReason] = useState("");

  // Stay Toggle Modal
  const [stayLandId, setStayLandId] = useState<string | null>(null);
  const [stayReason, setStayReason] = useState("");

  // View & Edit Encroachment Case modals
  const [viewingCase, setViewingCase] = useState<EncroachmentCase | null>(null);
  const [editingCase, setEditingCase] = useState<EncroachmentCase | null>(null);
  const [eCourtCaseNo, setECourtCaseNo] = useState("");
  const [eCaseStatus, setECaseStatus] = useState<EncroachmentCase["status"]>("OPEN");
  const [eCaseRemarks, setECaseRemarks] = useState("");

  const openEditCase = (c: EncroachmentCase) => {
    setEditingCase(c);
    setECourtCaseNo(c.courtCaseNo || "");
    setECaseStatus(c.status);
    setECaseRemarks(c.remarks || "");
  };

  const rows = useMemo(() => {
    if (mode === "BOUNDARY") return db.encroachments.filter((e) => e.hasBoundaryDispute);
    if (mode === "COURT_CASES") return db.encroachments.filter((e) => Boolean(e.courtCaseNo));
    if (mode === "EVICTION") return db.encroachments.filter((e) => e.status === "NOTICE_ISSUED" || e.status === "UNDER_EVICTION" || e.status === "OPEN");
    return db.encroachments;
  }, [db.encroachments, mode]);

  const cols: DataTableColumn<EncroachmentCase>[] = [
    { key: "caseNo", label: "Case No", accessor: (e) => e.caseNo, render: (e) => <span className="font-mono font-bold text-primary text-xs">{e.caseNo}</span> },
    {
      key: "encroacher",
      label: "Encroacher & Plot",
      accessor: (e) => `${e.encroacherName} ${e.landId}`,
      render: (e) => (
        <div>
          <div className="font-bold text-xs">{e.encroacherName}</div>
          <div className="text-[10.5px] text-muted-foreground">{db.lands.find((l) => l.id === e.landId)?.propertyNo || e.landId} • Dag {e.affectedDagNos}</div>
        </div>
      ),
    },
    { key: "area", label: "Area", accessor: (e) => e.encroachedAreaDecimal, render: (e) => <span className="tabular-nums font-semibold text-xs">{e.encroachedAreaDecimal} dec</span> },
    { key: "court", label: "Court / Notice", accessor: (e) => e.courtCaseNo || e.appealDeadline || "—", render: (e) => <span className="text-xs font-mono">{e.courtCaseNo || (e.appealDeadline ? `Appeal: ${e.appealDeadline}` : "—")}</span> },
    { key: "status", label: "Status", accessor: (e) => e.status, render: (e) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${e.status === "COURT_STAY" ? "bg-destructive text-white" : e.status === "NOTICE_ISSUED" ? "bg-warning/15 text-amber-800" : "bg-primary/10 text-primary"}`}>{e.status.replace(/_/g, " ")}</span> },
    {
      key: "actions",
      label: "Actions",
      accessor: (e: EncroachmentCase) => e.id,
      render: (e: EncroachmentCase) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={(ev) => { ev.stopPropagation(); setViewingCase(e); }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> View
          </button>
          {canWrite && (
            <>
              <button
                type="button"
                onClick={(ev) => { ev.stopPropagation(); openEditCase(e); }}
                className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Pencil className="size-3" /> Edit
              </button>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  setEvictTarget(e);
                  setVacateDays("30");
                  setPubReason("");
                }}
                className="h-7 px-2 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-[10.5px] font-bold cursor-pointer"
              >
                Evict
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const handleLog = async () => {
    if (!encroacher.trim() || !dagNos.trim() || Number(area) <= 0) {
      toast.error("Encroacher name, Dag No(s), and valid area (>0) are required.");
      return;
    }
    const ok = await confirm({ title: `Log encroachment case against "${encroacher.trim()}"?`, confirmLabel: "Yes, Log Case", variant: "destructive" });
    if (!ok) return;
    const res = createEncroachmentCase(
      {
        landId,
        encroacherName: encroacher.trim(),
        encroachedAreaDecimal: Number(area),
        affectedDagNos: dagNos.trim(),
        encroachmentType: encType,
        detectedDate: new Date().toISOString().slice(0, 10),
        source,
        remarks: remarks.trim() || undefined,
      },
      profile.nameEn,
      activeRole,
    );
    if (res.ok && res.data) {
      toast.success(`Logged encroachment case ${res.data.caseNo}.`);
      setAddOpen(false);
      setEncroacher("");
      setDagNos("");
      setRemarks("");
    }
  };

  const targetStayLand = stayLandId ? db.lands.find((l) => l.id === stayLandId) : null;

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "দখল ও আইন" : "Encroachment & Legal" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite && mode !== "STAY"
            ? { label: "+ Log Encroachment", icon: Gavel, onClick: () => setAddOpen(true) }
            : undefined
        }
      />

      {mode === "STAY" ? (
        <DataTable
          columns={[
            { key: "prop", label: "Property No", accessor: (l) => l.propertyNo, render: (l) => <span className="font-mono font-bold text-primary">{l.propertyNo}</span> },
            { key: "name", label: "Land Plot", accessor: (l) => l.name, render: (l) => <span className="font-bold">{l.name}</span> },
            { key: "mouza", label: "Mouza", accessor: (l) => l.geo.mouza, render: (l) => <span>{l.geo.mouza}</span> },
            {
              key: "stay",
              label: "Stay / Restriction",
              accessor: (l) => (l.hasActiveStay ? "STAY_ACTIVE" : "CLEAR"),
              render: (l) =>
                l.hasActiveStay ? (
                  <span className="px-2 py-0.5 rounded-full bg-destructive text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                    <ShieldAlert className="size-3" /> ACTIVE STAY (LOCKED)
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">CLEAR</span>
                ),
            },
            ...(canWrite
              ? [
                  {
                    key: "toggle",
                    label: "Control",
                    accessor: (l: (typeof db.lands)[number]) => l.id,
                    render: (l: (typeof db.lands)[number]) => (
                      <button
                        type="button"
                        onClick={() => {
                          setStayLandId(l.id);
                          setStayReason("");
                        }}
                        className="h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold cursor-pointer"
                      >
                        {l.hasActiveStay ? "Lift Stay" : "Activate Stay"}
                      </button>
                    ),
                  },
                ]
              : []),
          ]}
          data={db.lands}
          exportFilename="land-stay-orders"
        />
      ) : (
        <DataTable
          columns={cols}
          data={rows}
          exportFilename={`land-legal-${mode.toLowerCase()}`}
          onRowClick={(e) => onNavigate(`/land-property/land-register/${e.landId}`)}
        />
      )}

      {/* Form #11: Log Encroachment */}
      <ViewModal
        open={addOpen}
        onOpenChange={(o) => !o && setAddOpen(false)}
        title="Log Encroachment Case"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleLog} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Save Case</button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormSelect label="Land Plot" value={landId} onChange={(e) => setLandId(e.target.value)} options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name}` }))} />
          <FormInput label="Encroacher Name (or Unknown)" required value={encroacher} onChange={(e) => setEncroacher(e.target.value)} />
          <FormInput label="Encroached Area (Dec)" type="number" required value={area} onChange={(e) => setArea(e.target.value)} />
          <FormInput label="Affected Dag No(s)" required value={dagNos} onChange={(e) => setDagNos(e.target.value)} />
          <FormSelect label="Type" value={encType} onChange={(e) => setEncType(e.target.value as EncroachmentCase["encroachmentType"])} options={[{ value: "STRUCTURE", label: "Structure" }, { value: "COMMERCIAL", label: "Commercial" }, { value: "CULTIVATION", label: "Cultivation" }, { value: "OTHER", label: "Other" }]} />
          <FormSelect label="Source" value={source} onChange={(e) => setSource(e.target.value as EncroachmentCase["source"])} options={[{ value: "FIELD_OFFICE", label: "Field Office" }, { value: "INSPECTION", label: "Inspection" }, { value: "CITIZEN_COMPLAINT", label: "Citizen Complaint" }]} />
          <div className="sm:col-span-2">
            <FormTextarea label="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>
        </div>
      </ViewModal>

      {/* Eviction Notice Modal (Ordinance XXIV of 1970) */}
      <ViewModal
        open={Boolean(evictTarget)}
        onOpenChange={(o) => !o && setEvictTarget(null)}
        title="Issue Statutory Eviction Notice"
        subtitle="Ordinance XXIV of 1970 • Standard 30-day vacate (min 7d w/ justification)"
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEvictTarget(null)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!evictTarget) return;
                const res = issueEvictionNotice({
                  caseId: evictTarget.id,
                  vacateDays: Number(vacateDays) || 30,
                  publicInterestReason: pubReason,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Issued ${vacateDays}-day eviction notice (Sec 10 appeal tracked).`);
                setEvictTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-destructive text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Issue Notice
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormInput label="Vacate Period (Days: 7–30+)" type="number" value={vacateDays} onChange={(e) => setVacateDays(e.target.value)} />
          {Number(vacateDays) < 30 && (
            <FormTextarea label="Public-Interest Justification (Required < 30 days)" required value={pubReason} onChange={(e) => setPubReason(e.target.value)} />
          )}
        </div>
      </ViewModal>

      {/* Stay Order Toggle Modal */}
      <ViewModal
        open={Boolean(targetStayLand)}
        onOpenChange={(o) => !o && setStayLandId(null)}
        title={targetStayLand?.hasActiveStay ? "Lift Court Stay Order" : "Activate Court Stay Order"}
        subtitle={targetStayLand ? `${targetStayLand.propertyNo} — ${targetStayLand.name}` : undefined}
        size="md"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setStayLandId(null)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!targetStayLand) return;
                const res = togglePlotStayOrder({
                  landId: targetStayLand.id,
                  hasActiveStay: !targetStayLand.hasActiveStay,
                  reason: stayReason,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Stay order updated for ${targetStayLand.propertyNo}.`);
                setStayLandId(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Confirm
            </button>
          </div>
        }
      >
        <FormTextarea label="Order Reference / Reason (min 5 chars)" required value={stayReason} onChange={(e) => setStayReason(e.target.value)} placeholder="e.g. High Court Writ Petition #4412/2026 status quo order" />
      </ViewModal>

      {/* View Encroachment Case Modal */}
      <ViewModal open={Boolean(viewingCase)} onOpenChange={(o) => !o && setViewingCase(null)} title={viewingCase ? `${viewingCase.caseNo} — Encroachment Case Details` : "Case Details"} size="md">
        {viewingCase && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
              <div><span className="text-[10px] text-muted-foreground block">Case No</span><strong className="font-mono text-primary">{viewingCase.caseNo}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Status</span><strong>{viewingCase.status.replace(/_/g, " ")}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Encroacher</span><strong>{viewingCase.encroacherName}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Encroached Area</span><strong className="tabular-nums">{viewingCase.encroachedAreaDecimal} dec</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Plot &amp; Dag</span><strong>{db.lands.find((l) => l.id === viewingCase.landId)?.propertyNo || viewingCase.landId} • Dag {viewingCase.affectedDagNos}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Type / Source</span><strong>{viewingCase.encroachmentType} • {viewingCase.source}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Detected Date</span><span className="tabular-nums font-semibold">{viewingCase.detectedDate}</span></div>
              <div><span className="text-[10px] text-muted-foreground block">Court Case No</span><span className="font-mono font-semibold">{viewingCase.courtCaseNo || "None"}</span></div>
              {viewingCase.remarks && (
                <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Remarks</span><p className="text-foreground">{viewingCase.remarks}</p></div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              {canWrite && (
                <button type="button" onClick={() => { const t = viewingCase; setViewingCase(null); openEditCase(t); }} className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Pencil className="size-3" /> Edit Case
                </button>
              )}
              <button type="button" onClick={() => setViewingCase(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Edit Encroachment Case Modal */}
      <ViewModal open={Boolean(editingCase)} onOpenChange={(o) => !o && setEditingCase(null)} title={editingCase ? `Edit Case — ${editingCase.caseNo}` : "Edit Case"}>
        {editingCase && (
          <div className="space-y-3">
            <FormInput label="Court Case No (if filed)" value={eCourtCaseNo} onChange={(e) => setECourtCaseNo(e.target.value)} placeholder="e.g. Writ Petition #4412/2026" />
            <FormSelect
              label="Case Status"
              value={eCaseStatus}
              onChange={(e) => setECaseStatus(e.target.value as EncroachmentCase["status"])}
              options={[
                { value: "OPEN", label: "OPEN" },
                { value: "NOTICE_ISSUED", label: "NOTICE ISSUED" },
                { value: "UNDER_EVICTION", label: "UNDER EVICTION" },
                { value: "COURT_STAY", label: "COURT STAY" },
                { value: "RESOLVED", label: "RESOLVED" },
              ]}
            />
            <FormTextarea label="Remarks / Hearing Update" value={eCaseRemarks} onChange={(e) => setECaseRemarks(e.target.value)} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingCase(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  updateLandDb((curr) =>
                    appendLandAuditLog(
                      {
                        ...curr,
                        encroachments: curr.encroachments.map((x) =>
                          x.id === editingCase.id
                            ? { ...x, courtCaseNo: eCourtCaseNo.trim() || undefined, status: eCaseStatus, remarks: eCaseRemarks.trim() || undefined }
                            : x,
                        ),
                      },
                      {
                        actorName: profile.nameEn,
                        actorRole: activeRole,
                        action: "CASE_UPDATED",
                        entityType: "ENCROACHMENT",
                        entityRef: editingCase.caseNo,
                        summary: `Updated case ${editingCase.caseNo} (${eCaseStatus}${eCourtCaseNo ? `, ${eCourtCaseNo}` : ""}).`,
                      },
                    ),
                  );
                  toast.success(`Updated case ${editingCase.caseNo}.`);
                  setEditingCase(null);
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
