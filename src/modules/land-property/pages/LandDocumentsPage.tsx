import { useMemo, useState } from "react";
import { ArchiveRestore, FileUp, FolderLock } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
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
    ...(canWrite
      ? [
          {
            key: "actions",
            label: "Custody",
            accessor: (d: LandDocument) => d.id,
            render: (d: LandDocument) => {
              const activeOut = (d.checkoutLog || []).find((c) => !c.returnedAt);
              return activeOut ? (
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
                  className="h-7 px-2.5 rounded-lg border border-success/40 text-success hover:bg-success/10 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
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
                  className="h-7 px-2.5 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <FolderLock className="size-3" /> Checkout
                </button>
              );
            },
          },
        ]
      : []),
  ];

  const handleUpload = () => {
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
    </div>
  );
}
