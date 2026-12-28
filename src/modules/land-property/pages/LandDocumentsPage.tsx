import { useMemo, useState } from "react";
import { ArchiveRestore, Eye, FileUp, FolderLock, Pencil } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { LAND_DOC_TYPES } from "../constants/landConstants";
import { useLandDb } from "../hooks/useLandDb";
import {
  checkoutOriginalDocument,
  returnOriginalDocument,
  uploadLandDocument,
} from "../services/landService";
import { appendLandAuditLog, updateLandDb } from "../services/mockLandDb";
import type { LandDocument } from "../types/landTypes";

export type LandDocMode =
  | "VAULT"
  | "DEEDS_KHATIAN"
  | "MAPS_PORCHA"
  | "MISSING"
  | "CERTIFIED_COPY";

const META: Record<LandDocMode, { en: string; bn: string }> = {
  VAULT: { en: "Document Vault", bn: "ডকুমেন্ট ভল্ট" },
  DEEDS_KHATIAN: { en: "Deeds & Khatian", bn: "দলিল ও খতিয়ান" },
  MAPS_PORCHA: { en: "Maps & Porcha", bn: "নকশা ও পর্চা" },
  MISSING: { en: "Missing Documents Matrix", bn: "ঘাটতি কাগজপত্রের তালিকা" },
  CERTIFIED_COPY: { en: "Certified Copy & Physical Custody", bn: "সার্টিফায়েড কপি ও হেফাজত" },
};

interface LandDocumentsPageProps {
  mode: LandDocMode;
  onNavigate: (to: string) => void;
}

export function LandDocumentsPage({ mode, onNavigate }: LandDocumentsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useLandDb();
  const meta = META[mode];

  // Upload Document Modal (Form #3)
  const [uploadOpen, setUploadOpen] = useState(false);
  const [entityId, setEntityId] = useState(db.lands[0]?.id || "");
  const [docType, setDocType] = useState<LandDocument["docType"]>("KHATIAN");
  const [docNo, setDocNo] = useState("");
  const [docDate, setDocDate] = useState(new Date().toISOString().slice(0, 10));
  const [authority, setAuthority] = useState("AC Land Office");
  const [fileName, setFileName] = useState("");
  const [fileSizeKb, setFileSizeKb] = useState(420);
  const [almirahNo, setAlmirahNo] = useState("ALM-1");
  const [physicalFileNo, setPhysicalFileNo] = useState("PF-201");
  const [secLevel, setSecLevel] = useState<LandDocument["securityLevel"]>("SENSITIVE");

  // Physical Custody Checkout Modal
  const [checkoutTarget, setCheckoutTarget] = useState<LandDocument | null>(null);
  const [borrower, setBorrower] = useState("");
  const [dueReturn, setDueReturn] = useState("");
  const [purpose, setPurpose] = useState("");

  // View & Edit Document modals
  const [viewingDoc, setViewingDoc] = useState<LandDocument | null>(null);
  const [editingDoc, setEditingDoc] = useState<LandDocument | null>(null);
  const [eAlmirah, setEAlmirah] = useState("");
  const [eFileNo, setEFileNo] = useState("");
  const [eSecLevel, setESecLevel] = useState<LandDocument["securityLevel"]>("SENSITIVE");

  const openEditDoc = (d: LandDocument) => {
    setEditingDoc(d);
    setEAlmirah(d.almirahNo);
    setEFileNo(d.physicalFileNo);
    setESecLevel(d.securityLevel);
  };

  const docs = useMemo(() => {
    if (mode === "DEEDS_KHATIAN") return db.documents.filter((d) => d.docType === "DEED" || d.docType === "KHATIAN");
    if (mode === "MAPS_PORCHA") return db.documents.filter((d) => d.docType === "MOUZA_MAP" || d.docType === "PORCHA");
    return db.documents;
  }, [db.documents, mode]);

  const missingRows = useMemo(() => {
    return db.lands.map((l) => {
      const lDocs = db.documents.filter((d) => d.entityId === l.id);
      const hasDeed = lDocs.some((d) => d.docType === "DEED" || d.docType === "ALLOTMENT_ORDER");
      const hasKhatian = lDocs.some((d) => d.docType === "KHATIAN");
      const hasMap = lDocs.some((d) => d.docType === "MOUZA_MAP");
      const missing: string[] = [];
      if (!hasDeed) missing.push("Deed/Order");
      if (!hasKhatian) missing.push("Khatian");
      if (!hasMap) missing.push("Mouza Map");
      return {
        id: l.id,
        propertyNo: l.propertyNo,
        name: l.name,
        hasDeed,
        hasKhatian,
        hasMap,
        missingCount: missing.length,
        missingLabel: missing.length === 0 ? "Complete" : missing.join(", "),
      };
    });
  }, [db.lands, db.documents]);

  const docCols: DataTableColumn<LandDocument>[] = [
    { key: "docNo", label: "Doc No", accessor: (d) => d.docNo, render: (d) => <span className="font-mono font-bold text-primary text-xs">{d.docNo}</span> },
    { key: "type", label: "Type", accessor: (d) => d.docType, render: (d) => <span className="text-xs font-semibold">{d.docType.replace(/_/g, " ")}</span> },
    { key: "land", label: "Linked Plot", accessor: (d) => d.entityId, render: (d) => <span className="text-xs">{db.lands.find((l) => l.id === d.entityId)?.propertyNo || d.entityId}</span> },
    { key: "custody", label: "Physical Location", accessor: (d) => `${d.almirahNo} ${d.physicalFileNo}`, render: (d) => <span className="text-xs text-muted-foreground">{d.custodyOffice} • {d.almirahNo}/{d.physicalFileNo}</span> },
    {
      key: "status",
      label: "Custody Status",
      accessor: (d) => ((d.checkoutLog || []).some((c) => !c.returnedAt) ? "CHECKED_OUT" : "IN_VAULT"),
      render: (d) => {
        const activeOut = (d.checkoutLog || []).find((c) => !c.returnedAt);
        return activeOut ? (
          <span className="px-2 py-0.5 rounded-full bg-warning/15 text-amber-800 dark:text-warning text-[10px] font-bold">
            OUT: {activeOut.checkedOutBy.split(" ")[0]} (due {activeOut.dueReturnDate})
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">
            IN VAULT
          </span>
        );
      },
    },
    {
      key: "actions",
      label: "Actions",
      accessor: (d: LandDocument) => d.id,
      render: (d: LandDocument) => {
        const activeOut = (d.checkoutLog || []).find((c) => !c.returnedAt);
        return (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setViewingDoc(d); }}
              className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="size-3" /> View
            </button>
            {canWrite && (
              <>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); openEditDoc(d); }}
                  className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="size-3" /> Edit
                </button>
                {activeOut ? (
                  <button
                    type="button"
                    onClick={() => {
                      returnOriginalDocument({
                        documentId: d.id,
                        checkoutId: activeOut.id,
                        actorName: profile.nameEn,
                        actorRole: activeRole,
                      });
                      toast.success(`Returned ${d.docNo} to vault.`);
                    }}
                    className="h-7 px-2 rounded-lg border border-success/40 text-success hover:bg-success/10 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArchiveRestore className="size-3" /> Return
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutTarget(d);
                      setBorrower("");
                      setDueReturn("");
                      setPurpose("");
                    }}
                    className="h-7 px-2 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FolderLock className="size-3" /> Checkout
                  </button>
                )}
              </>
            )}
          </div>
        );
      },
    },
  ];

  const handleUpload = async () => {
    const ok = await confirm({ title: `Upload document "${docNo}" to vault?`, confirmLabel: "Yes, Upload" });
    if (!ok) return;
    const res = uploadLandDocument(
      {
        entityType: "LAND",
        entityId,
        docType,
        docNo,
        docDate,
        issuingAuthority: authority,
        fileName: fileName || `${docNo.toLowerCase().replace(/\s+/g, "-")}.pdf`,
        fileSizeKb,
        custodyOffice: "HQ Record Room",
        almirahNo,
        physicalFileNo,
        securityLevel: secLevel,
      },
      profile.nameEn,
      activeRole,
    );
    if (!res.ok) {
      toast.error(res.error || "Upload failed.");
      return;
    }
    toast.success(`Uploaded ${docNo} to Document Vault.`);
    setUploadOpen(false);
    setDocNo("");
    setFileName("");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ভূমি ও সম্পত্তি" : "Land & Property", onClick: () => onNavigate("/land-property/dashboard") },
          { label: isBn ? "দলিল ও কাগজপত্র" : "Documents" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          canWrite && mode !== "MISSING"
            ? { label: "+ Upload Document", icon: FileUp, onClick: () => setUploadOpen(true) }
            : undefined
        }
      />

      {mode === "MISSING" ? (
        <DataTable
          columns={[
            { key: "prop", label: "Property No", accessor: (r) => r.propertyNo, render: (r) => <span className="font-mono font-bold text-primary">{r.propertyNo}</span> },
            { key: "name", label: "Land Plot", accessor: (r) => r.name, render: (r) => <span className="font-bold">{r.name}</span> },
            { key: "deed", label: "Deed / Order", accessor: (r) => (r.hasDeed ? "Yes" : "Missing"), render: (r) => <span className={r.hasDeed ? "text-success font-bold" : "text-destructive font-bold"}>{r.hasDeed ? "✓ Present" : "✗ Missing"}</span> },
            { key: "khatian", label: "Khatian", accessor: (r) => (r.hasKhatian ? "Yes" : "Missing"), render: (r) => <span className={r.hasKhatian ? "text-success font-bold" : "text-destructive font-bold"}>{r.hasKhatian ? "✓ Present" : "✗ Missing"}</span> },
            { key: "map", label: "Mouza Map", accessor: (r) => (r.hasMap ? "Yes" : "Missing"), render: (r) => <span className={r.hasMap ? "text-success font-bold" : "text-destructive font-bold"}>{r.hasMap ? "✓ Present" : "✗ Missing"}</span> },
            { key: "gap", label: "Gap Summary", accessor: (r) => r.missingLabel, render: (r) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.missingCount === 0 ? "bg-success/15 text-success" : "bg-destructive/12 text-destructive"}`}>{r.missingLabel}</span> },
          ]}
          data={missingRows}
          exportFilename="land-missing-docs"
          onRowClick={(r) => onNavigate(`/land-property/land-register/${r.id}`)}
        />
      ) : (
        <DataTable
          columns={docCols}
          data={docs}
          exportFilename={`land-docs-${mode.toLowerCase()}`}
        />
      )}

      {/* Form #3: Document Upload Modal */}
      <ViewModal
        open={uploadOpen}
        onOpenChange={(o) => !o && setUploadOpen(false)}
        title="Upload Document & Custody Location"
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleUpload} className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">Save Document</button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormSelect label="Linked Land Plot" value={entityId} onChange={(e) => setEntityId(e.target.value)} options={db.lands.map((l) => ({ value: l.id, label: `${l.propertyNo} — ${l.name}` }))} />
          <FormSelect label="Document Type" value={docType} onChange={(e) => setDocType(e.target.value as LandDocument["docType"])} options={LAND_DOC_TYPES.map((t) => ({ value: t.value, label: t.labelEn }))} />
          <FormInput label="Document No" required value={docNo} onChange={(e) => setDocNo(e.target.value)} />
          <FormInput label="Document Date" type="date" value={docDate} onChange={(e) => setDocDate(e.target.value)} />
          <FormInput label="Issuing Authority" value={authority} onChange={(e) => setAuthority(e.target.value)} />
          <FormSelect label="Security Level" value={secLevel} onChange={(e) => setSecLevel(e.target.value as LandDocument["securityLevel"])} options={[{ value: "GENERAL", label: "General" }, { value: "SENSITIVE", label: "Sensitive" }, { value: "CONFIDENTIAL", label: "Confidential" }]} />
          <FormInput label="Almirah No" value={almirahNo} onChange={(e) => setAlmirahNo(e.target.value)} />
          <FormInput label="Physical File No" value={physicalFileNo} onChange={(e) => setPhysicalFileNo(e.target.value)} />
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold uppercase tracking-wide block mb-1">Attach File (PDF / JPG)</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setFileName(f.name);
                  setFileSizeKb(Math.max(1, Math.round(f.size / 1024)));
                }
              }}
              className="text-xs"
            />
          </div>
        </div>
      </ViewModal>

      {/* Physical Custody Checkout Modal */}
      <ViewModal
        open={Boolean(checkoutTarget)}
        onOpenChange={(o) => !o && setCheckoutTarget(null)}
        title="Checkout Original Document"
        subtitle={checkoutTarget ? `${checkoutTarget.docNo} (${checkoutTarget.almirahNo}/${checkoutTarget.physicalFileNo})` : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setCheckoutTarget(null)} className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!checkoutTarget) return;
                const res = checkoutOriginalDocument({
                  documentId: checkoutTarget.id,
                  checkedOutBy: borrower,
                  dueReturnDate: dueReturn,
                  purpose,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Checked out ${checkoutTarget.docNo}.`);
                setCheckoutTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Checkout
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormInput label="Checked Out By (Officer / Name)" required value={borrower} onChange={(e) => setBorrower(e.target.value)} />
          <FormInput label="Due Return Date" type="date" required value={dueReturn} onChange={(e) => setDueReturn(e.target.value)} />
          <FormInput label="Purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Court hearing exhibit" />
        </div>
      </ViewModal>

      {/* View Document & Custody Log Modal */}
      <ViewModal open={Boolean(viewingDoc)} onOpenChange={(o) => !o && setViewingDoc(null)} title={viewingDoc ? `${viewingDoc.docNo} — Document Metadata & Custody Log` : "Document Details"} size="lg">
        {viewingDoc && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl border border-border bg-muted/20 p-3.5">
              <div><span className="text-[10px] text-muted-foreground block">Document No</span><strong className="font-mono text-primary">{viewingDoc.docNo}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Type</span><strong>{viewingDoc.docType.replace(/_/g, " ")}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Security Level</span><strong>{viewingDoc.securityLevel}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Document Date</span><span className="tabular-nums font-semibold">{viewingDoc.docDate}</span></div>
              <div><span className="text-[10px] text-muted-foreground block">Issuing Authority</span><strong>{viewingDoc.issuingAuthority}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Linked Plot</span><strong>{db.lands.find((l) => l.id === viewingDoc.entityId)?.propertyNo || viewingDoc.entityId}</strong></div>
              <div><span className="text-[10px] text-muted-foreground block">Physical Location</span><strong>{viewingDoc.custodyOffice} • {viewingDoc.almirahNo}/{viewingDoc.physicalFileNo}</strong></div>
              <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">File</span><strong className="font-mono">{viewingDoc.fileName} ({viewingDoc.fileSizeKb} KB)</strong></div>
            </div>
            <div className="space-y-2">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">Physical Custody Checkout History ({(viewingDoc.checkoutLog || []).length})</div>
              {(viewingDoc.checkoutLog || []).length === 0 ? (
                <div className="rounded-lg border border-border p-3 text-muted-foreground">No checkout history — always held in vault.</div>
              ) : (
                <div className="space-y-1.5">
                  {(viewingDoc.checkoutLog || []).map((log) => (
                    <div key={log.id} className="rounded-lg border border-border p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold">{log.checkedOutBy}</span>
                        <span className="text-muted-foreground"> • {log.purpose || "Official use"}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${log.returnedAt ? "bg-success/15 text-success" : "bg-warning/15 text-amber-800"}`}>
                        {log.returnedAt ? `Returned ${log.returnedAt.slice(0, 10)}` : `Due ${log.dueReturnDate}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              {canWrite && (
                <button type="button" onClick={() => { const t = viewingDoc; setViewingDoc(null); openEditDoc(t); }} className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Pencil className="size-3" /> Edit Custody Location
                </button>
              )}
              <button type="button" onClick={() => setViewingDoc(null)} className="h-8 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Close</button>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Edit Document Location Modal */}
      <ViewModal open={Boolean(editingDoc)} onOpenChange={(o) => !o && setEditingDoc(null)} title={editingDoc ? `Edit Custody — ${editingDoc.docNo}` : "Edit Document"}>
        {editingDoc && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FormInput label="Almirah No *" value={eAlmirah} onChange={(e) => setEAlmirah(e.target.value)} />
              <FormInput label="Physical File No *" value={eFileNo} onChange={(e) => setEFileNo(e.target.value)} />
            </div>
            <FormSelect label="Security Level" value={eSecLevel} onChange={(e) => setESecLevel(e.target.value as LandDocument["securityLevel"])} options={[{ value: "GENERAL", label: "General" }, { value: "SENSITIVE", label: "Sensitive" }, { value: "CONFIDENTIAL", label: "Confidential" }]} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingDoc(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  updateLandDb((curr) =>
                    appendLandAuditLog(
                      {
                        ...curr,
                        documents: curr.documents.map((x) =>
                          x.id === editingDoc.id ? { ...x, almirahNo: eAlmirah.trim() || x.almirahNo, physicalFileNo: eFileNo.trim() || x.physicalFileNo, securityLevel: eSecLevel } : x,
                        ),
                      },
                      {
                        actorName: profile.nameEn,
                        actorRole: activeRole,
                        action: "DOCUMENT_UPDATED",
                        entityType: "DOCUMENT",
                        entityRef: editingDoc.docNo,
                        summary: `Updated custody location to ${eAlmirah}/${eFileNo} (${eSecLevel}).`,
                      },
                    ),
                  );
                  toast.success(`Updated custody for ${editingDoc.docNo}.`);
                  setEditingDoc(null);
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
