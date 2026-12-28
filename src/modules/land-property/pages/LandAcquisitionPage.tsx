import { useMemo, useState } from "react";
import { AlertTriangle, Eye, FolderSync, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useLandDb } from "../hooks/useLandDb";
import { createAcquisitionCase } from "../services/landService";
import { appendLandAuditLog, updateLandDb } from "../services/mockLandDb";
import { calculateAcquisitionAward } from "../utils/acquisitionCalc";
import type { AcquisitionCase, HandoverRecord } from "../types/landTypes";

export type LandAcqMode =
  | "CASES"
  | "AWARD_PAYMENT"
  | "HANDOVER"
  | "OFFICE_TRANSFER"
  | "GAZETTE";

const META: Record<LandAcqMode, { en: string; bn: string }> = {
  CASES: { en: "Acquisition Cases (Act 2017)", bn: "অধিগ্রহণ মামলা" },
  AWARD_PAYMENT: { en: "Award & Compensation", bn: "ক্ষতিপূরণ ও অর্থপ্রদান" },
  HANDOVER: { en: "Handover & Takeover", bn: "হস্তান্তর ও গ্রহণ" },
  OFFICE_TRANSFER: { en: "Transfer Between Offices", bn: "দপ্তরান্তরে স্থানান্তর" },
  GAZETTE: { en: "Gazette & Record Update", bn: "গেজেট ও রেকর্ড হালনাগাদ" },
};

interface LandAcquisitionPageProps {
  mode: LandAcqMode;
  onNavigate: (to: string) => void;
}

export function LandAcquisitionPage({ mode, onNavigate }: LandAcquisitionPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  const [open, setOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [reqOffice, setReqOffice] = useState("off-dhk");
  const [entityType, setEntityType] = useState<AcquisitionCase["acquiringEntityType"]>("GOVT_200_PREMIUM");
  const [mouza, setMouza] = useState("Joydebpur");
  const [summary, setSummary] = useState("");
  const [area, setArea] = useState("50");
  const [dcOffice, setDcOffice] = useState("DC Dhaka");
  const [baseVal, setBaseVal] = useState("10000000");
  const [structVal, setStructVal] = useState("0");
  const [cropVal, setCropVal] = useState("0");
  const [sevVal, setSevVal] = useState("0");
  const [viewingAcq, setViewingAcq] = useState<AcquisitionCase | null>(null);
  const [viewingHo, setViewingHo] = useState<HandoverRecord | null>(null);

  // Form #13 & #16: Handover / Takeover / Disposal modal
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [hoLandId, setHoLandId] = useState(db.lands[0]?.id || "");
  const [hoDirection, setHoDirection] = useState<HandoverRecord["direction"]>("HANDOVER");
  const [hoCounterparty, setHoCounterparty] = useState("");
  const [hoOrderNo, setHoOrderNo] = useState("");
  const [hoOrderDate, setHoOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [hoPartyA, setHoPartyA] = useState(profile.nameEn);
  const [hoPartyB, setHoPartyB] = useState("");
  const [isDisposal, setIsDisposal] = useState(false);
  const hoLand = db.lands.find((l) => l.id === hoLandId);
  const hoLatestVal = db.valuations.find((v) => v.landId === hoLandId);
  const hoValExpired = hoLatestVal ? hoLatestVal.validUntil < new Date().toISOString().slice(0, 10) : true;
  const hoBlockedReason = isDisposal
    ? hoLand?.hasActiveStay
      ? "Blocked: Active Court Stay / Injunction order prevents disposal."
      : hoValExpired
        ? "Blocked: Valid (non-expired) Valuation (Form #15) is required before disposal."
        : ""
    : "";

  const liveCalc = useMemo(
    () =>
      calculateAcquisitionAward({
        acquiringEntityType: entityType,
        baseMarketValueBdt: Number(baseVal) || 0,
        structuresValueBdt: Number(structVal) || 0,
        treesCropsValueBdt: Number(cropVal) || 0,
        severanceDamagesBdt: Number(sevVal) || 0,
        awardDateIso: new Date().toISOString().slice(0, 10),
      }),
    [entityType, baseVal, structVal, cropVal, sevVal],
  );

  const acqRows = useMemo(() => {
    if (mode === "AWARD_PAYMENT") return db.acquisitions.filter((a) => a.stage === "AWARD" || a.stage === "GAZETTE");
    if (mode === "GAZETTE") return db.acquisitions.filter((a) => a.stage === "GAZETTE" || a.stage === "ADDED_TO_REGISTER");
    return db.acquisitions;
  }, [db.acquisitions, mode]);

  const handoverRows = useMemo(() => {
    if (mode === "OFFICE_TRANSFER") return db.handovers.filter((h) => h.direction === "INTER_OFFICE");
    return db.handovers;
  }, [db.handovers, mode]);

  const acqCols: DataTableColumn<AcquisitionCase>[] = [
    { key: "caseNo", label: "Case No", accessor: (a) => a.caseNo, render: (a) => <span className="font-mono font-bold text-primary text-xs">{a.caseNo}</span> },
    {
      key: "project",
      label: "Project & Mouza",
      accessor: (a) => `${a.projectName} ${a.mouza}`,
      render: (a) => (
        <div>
          <div className="font-bold text-xs">{a.projectName}</div>
          <div className="text-[10.5px] text-muted-foreground">{a.mouza} • {a.khatianDagSummary} • {a.areaDecimal} dec</div>
        </div>
      ),
    },
    { key: "stage", label: "Stage", accessor: (a) => a.stage, render: (a) => <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">{a.stage.replace(/_/g, " ")}</span> },
    { key: "award", label: "Total Award (Sec 9)", accessor: (a) => a.totalAwardBdt, render: (a) => <span className="font-bold tabular-nums text-xs">৳{a.totalAwardBdt.toLocaleString()}</span> },
    { key: "sec28", label: "Sec 28 Deadline", accessor: (a) => a.sec28ArbitratorDeadline || "—", render: (a) => <span className="text-xs tabular-nums text-muted-foreground">{a.sec28ArbitratorDeadline || "—"}</span> },
    {
      key: "actions",
      label: "Action",
      render: (a) => (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setViewingAcq(a); }}
          className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Eye className="size-3" /> View
        </button>
      ),
    },
  ];

  const handleSave = async () => {
    if (!projectName.trim() || !summary.trim()) {
      toast.error("Project name and Khatian/Dag summary are required.");
      return;
    }
    const ok = await confirm({ title: `Save acquisition case "${projectName.trim()}"?`, confirmLabel: "Yes, Save" });
    if (!ok) return;
    const res = createAcquisitionCase({
      projectName,
      requestingOffice: reqOffice,
      acquiringEntityType: entityType,
      mouza,
      khatianDagSummary: summary,
      areaDecimal: Number(area) || 1,
      dcOffice,
      baseMarketValueBdt: Number(baseVal) || 0,
      structuresValueBdt: Number(structVal) || 0,
      treesCropsValueBdt: Number(cropVal) || 0,
      severanceDamagesBdt: Number(sevVal) || 0,
      actorName: profile.nameEn,
      actorRole: activeRole,
    });
    if (res.ok && res.data) {
      toast.success(`Created ${res.data.caseNo} (Award ৳${res.data.totalAwardBdt.toLocaleString()}).`);
      setOpen(false);
      setProjectName("");
      setSummary("");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "অধিগ্রহণ ও হস্তান্তর" : "Acquisition & Handover" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite && (mode === "HANDOVER" || mode === "OFFICE_TRANSFER")
            ? {
                label: mode === "OFFICE_TRANSFER" ? "+ Disposal / Transfer (Form #16)" : "+ Handover / Takeover (Form #13)",
                icon: Plus,
                onClick: () => {
                  setIsDisposal(mode === "OFFICE_TRANSFER");
                  setHoDirection(mode === "OFFICE_TRANSFER" ? "INTER_OFFICE" : "HANDOVER");
                  setHandoverOpen(true);
                },
              }
            : canWrite
              ? { label: "+ New Acquisition Case", icon: FolderSync, onClick: () => setOpen(true) }
              : undefined
        }
      />

      {mode === "HANDOVER" || mode === "OFFICE_TRANSFER" ? (
        <DataTable
          columns={[
            { key: "orderNo", label: "Order No", accessor: (h) => h.orderNo, render: (h) => <span className="font-mono font-bold text-primary">{h.orderNo}</span> },
            { key: "dir", label: "Direction", accessor: (h) => h.direction, render: (h) => <span className="text-xs font-semibold">{h.direction}</span> },
            { key: "cp", label: "Counterparty Office", accessor: (h) => h.counterpartyOffice, render: (h) => <span className="font-bold text-xs">{h.counterpartyOffice}</span> },
            { key: "date", label: "Joint Inspection", accessor: (h) => h.jointInspectionDate, render: (h) => <span className="text-xs tabular-nums">{h.jointInspectionDate}</span> },
            { key: "status", label: "Status", accessor: (h) => h.status, render: (h) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${h.status === "COMPLETED" ? "bg-success/15 text-success" : "bg-warning/15 text-amber-800"}`}>{h.status}</span> },
            {
              key: "view",
              label: "View",
              render: (h) => (
                <button type="button" onClick={(e) => { e.stopPropagation(); setViewingHo(h); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Eye className="size-3" /> View
                </button>
              ),
            },
          ]}
          data={handoverRows}
          exportFilename={`land-${mode.toLowerCase()}`}
          onRowClick={(h) => setViewingHo(h)}
        />
      ) : (
        <DataTable columns={acqCols} data={acqRows} exportFilename={`land-acq-${mode.toLowerCase()}`} />
      )}

      {/* Form #13 & #16: Handover / Takeover / Disposal Modal */}
      <ViewModal
        open={handoverOpen}
        onOpenChange={(o) => !o && setHandoverOpen(false)}
        title={isDisposal ? "Disposal / Inter-Office Transfer (Form #16)" : "Handover / Takeover Record (Form #13)"}
        subtitle={isDisposal ? "Requires no active Stay Order and a non-expired Valuation (Form #15)" : "Joint inspection and dual-signatory transfer certificate"}
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHandoverOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              disabled={Boolean(hoBlockedReason)}
              onClick={() => {
                if (!hoCounterparty.trim() || !hoOrderNo.trim() || !hoPartyB.trim()) {
                  toast.error("Counterparty office, Order No, and Party B signatory are required.");
                  return;
                }
                const rec: HandoverRecord = {
                  id: `ho-${Date.now()}`,
                  orderNo: hoOrderNo.trim(),
                  landId: hoLandId,
                  direction: hoDirection,
                  counterpartyOffice: hoCounterparty.trim(),
                  orderDate: hoOrderDate,
                  jointInspectionDate: hoOrderDate,
                  partyASignatory: hoPartyA.trim() || profile.nameEn,
                  partyBSignatory: hoPartyB.trim(),
                  status: "COMPLETED",
                };
                updateLandDb((curr) =>
                  appendLandAuditLog(
                    {
                      ...curr,
                      handovers: [rec, ...curr.handovers],
                      lands:
                        isDisposal && hoDirection === "HANDOVER"
                          ? curr.lands.map((l) => (l.id === hoLandId ? { ...l, possessionStatus: "OTHER_OFFICE" } : l))
                          : curr.lands,
                    },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: isDisposal ? "DISPOSAL_TRANSFER_RECORDED" : "HANDOVER_RECORDED",
                      entityType: "HANDOVER",
                      entityRef: rec.orderNo,
                      summary: `${rec.direction} with ${rec.counterpartyOffice} (${hoLand?.propertyNo || hoLandId}).`,
                    },
                  ),
                );
                toast.success(`Recorded ${rec.orderNo}.`);
                setHandoverOpen(false);
                setHoOrderNo("");
                setHoCounterparty("");
                setHoPartyB("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer disabled:opacity-45"
            >
              Save Record
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          {hoBlockedReason && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive font-bold flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              <span>{hoBlockedReason}</span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Land Plot"
              value={hoLandId}
              onChange={(e) => setHoLandId(e.target.value)}
              options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name}` }))}
            />
            <FormSelect
              label="Transfer Direction"
              value={hoDirection}
              onChange={(e) => setHoDirection(e.target.value as HandoverRecord["direction"])}
              options={[
                { value: "TAKEOVER", label: "Takeover (Incoming)" },
                { value: "HANDOVER", label: "Handover (Outgoing)" },
                { value: "INTER_OFFICE", label: "Inter-Office Transfer" },
              ]}
            />
            <FormInput label="Counterparty Office / Buyer" required value={hoCounterparty} onChange={(e) => setHoCounterparty(e.target.value)} />
            <FormInput label="Govt Order / Memo No" required value={hoOrderNo} onChange={(e) => setHoOrderNo(e.target.value)} placeholder="e.g. HO-2026-091" />
            <FormInput label="Order & Inspection Date" type="date" value={hoOrderDate} onChange={(e) => setHoOrderDate(e.target.value)} />
            <FormInput label="Party A Signatory" value={hoPartyA} onChange={(e) => setHoPartyA(e.target.value)} />
            <FormInput label="Party B Signatory" required value={hoPartyB} onChange={(e) => setHoPartyB(e.target.value)} />
          </div>
          {isDisposal && hoLatestVal && (
            <div className="rounded-xl bg-muted/40 border border-border px-3 py-2 text-xs">
              Latest Valuation: <strong>৳{hoLatestVal.totalValueBdt.toLocaleString()}</strong> (Valid until <strong className={hoValExpired ? "text-destructive" : "text-success"}>{hoLatestVal.validUntil}</strong>)
            </div>
          )}
        </div>
      </ViewModal>

      {/* Form #12: Acquisition Case w/ Live Sec 9 Compensation Calculator */}
      <ViewModal
        open={open}
        onOpenChange={(o) => !o && setOpen(false)}
        title="New Acquisition Case — Act 2017 Sec 9 Calculator"
        subtitle="Govt projects: +200% premium (300% total) • Private public-benefit: +300% (400% total)"
        size="xl"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSave} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Create Case</button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Project Name" required value={projectName} onChange={(e) => setProjectName(e.target.value)} />
            <FormSelect label="Acquiring Entity (Sec 9)" value={entityType} onChange={(e) => setEntityType(e.target.value as AcquisitionCase["acquiringEntityType"])} options={[{ value: "GOVT_200_PREMIUM", label: "Government Project (+200% Premium)" }, { value: "PRIVATE_300_PREMIUM", label: "Private Public-Benefit (+300% Premium)" }]} />
            <FormSelect label="Requesting Office" value={reqOffice} onChange={(e) => setReqOffice(e.target.value)} options={db.offices.map((o) => ({ value: o.id, label: o.name }))} />
            <FormInput label="DC Office" value={dcOffice} onChange={(e) => setDcOffice(e.target.value)} />
            <FormInput label="Mouza" value={mouza} onChange={(e) => setMouza(e.target.value)} />
            <FormInput label="Khatian / Dag Summary" required value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="e.g. KH-881 / Dag 305" />
            <FormInput label="Area (Decimal)" type="number" value={area} onChange={(e) => setArea(e.target.value)} />
            <FormInput label="12-Mo Avg Market Value (BDT)" type="number" value={baseVal} onChange={(e) => setBaseVal(e.target.value)} />
            <FormInput label="Structures Value (BDT)" type="number" value={structVal} onChange={(e) => setStructVal(e.target.value)} />
            <FormInput label="Trees / Crops Value (BDT)" type="number" value={cropVal} onChange={(e) => setCropVal(e.target.value)} />
            <FormInput label="Severance / Displacement (BDT)" type="number" value={sevVal} onChange={(e) => setSevVal(e.target.value)} />
          </div>

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div><span className="text-muted-foreground block text-[10px]">Premium ({liveCalc.premiumRatePct}%)</span><strong className="tabular-nums">৳{liveCalc.premiumBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">Non-Land Subtotal</span><strong className="tabular-nums">৳{liveCalc.nonLandSubtotalBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">Total Award</span><strong className="text-sm text-primary tabular-nums">৳{liveCalc.totalAwardBdt.toLocaleString()}</strong></div>
            <div><span className="text-muted-foreground block text-[10px]">Sec 28 Deadline (+45d)</span><strong className="tabular-nums">{liveCalc.sec28ArbitratorDeadline}</strong></div>
          </div>
        </div>
      </ViewModal>

      {/* View Handover / Transfer Details Modal */}
      <ViewModal open={Boolean(viewingHo)} onOpenChange={(o) => !o && setViewingHo(null)} title={viewingHo ? `${viewingHo.orderNo} — Handover / Transfer Record` : "Handover Details"} size="md">
        {viewingHo && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Order No</span><strong className="font-mono text-primary">{viewingHo.orderNo}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Direction</span><strong>{viewingHo.direction}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Linked Plot</span><strong>{db.lands.find((l) => l.id === viewingHo.landId)?.propertyNo || viewingHo.landId}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Status</span><strong>{viewingHo.status}</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Counterparty Office</span><strong>{viewingHo.counterpartyOffice}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Order Date</span><strong className="tabular-nums">{viewingHo.orderDate}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Joint Inspection</span><strong className="tabular-nums">{viewingHo.jointInspectionDate}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Party A Signatory</span><strong>{viewingHo.partyASignatory}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Party B Signatory</span><strong>{viewingHo.partyBSignatory}</strong></div>
          </div>
        )}
      </ViewModal>

      {/* View Acquisition Case Breakdown Modal */}
      <ViewModal open={Boolean(viewingAcq)} onOpenChange={(o) => !o && setViewingAcq(null)} title={viewingAcq ? `${viewingAcq.caseNo} — Acquisition Case (Sec 9 Breakdown)` : "Acquisition Case"} size="md">
        {viewingAcq && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
              <div><span className="text-[10px] text-muted-foreground block">Case No</span><strong className="font-mono text-primary">{viewingAcq.caseNo}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Stage</span><strong>{viewingAcq.stage.replace(/_/g, " ")}</strong></div>
              <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Project Name</span><strong>{viewingAcq.projectName}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Mouza / Area</span><strong>{viewingAcq.mouza} • {viewingAcq.areaDecimal} dec</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">DC Office</span><strong>{viewingAcq.dcOffice}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Khatian / Dag</span><strong className="font-mono">{viewingAcq.khatianDagSummary}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Entity Rate</span><strong>{viewingAcq.acquiringEntityType === "GOVT_200_PREMIUM" ? "Govt (+200%)" : "Private (+300%)"}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Base Market Value</span><strong className="tabular-nums">৳{viewingAcq.baseMarketValueBdt.toLocaleString()}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Premium Amount</span><strong className="tabular-nums">৳{viewingAcq.premiumBdt.toLocaleString()}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Total Award (Sec 9)</span><strong className="tabular-nums text-primary">৳{viewingAcq.totalAwardBdt.toLocaleString()}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Sec 28 Deadline</span><strong className="tabular-nums">{viewingAcq.sec28ArbitratorDeadline || "—"}</strong></div>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setViewingAcq(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        )}
      </ViewModal>
    </div>
  );
}
