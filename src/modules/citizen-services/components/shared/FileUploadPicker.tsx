import { useRef, useState } from "react";
import { Eye, FileText, FolderCheck, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormSelect } from "@/components/shared/form/FormSelect";
import type { UploadedDocItem, VaultDocument } from "../../types/cspTypes";

interface FileUploadPickerProps {
  checklistItemId: string;
  documentName: string;
  required?: boolean;
  allowedTypes?: string;
  maxSizeMb?: number;
  currentFile?: UploadedDocItem;
  vaultDocuments?: VaultDocument[];
  onUpload: (doc: UploadedDocItem) => void;
  onRemove?: () => void;
}

export function FileUploadPicker({
  checklistItemId,
  documentName,
  required = false,
  allowedTypes = "PDF/JPG/PNG",
  maxSizeMb = 2,
  currentFile,
  vaultDocuments = [],
  onUpload,
  onRemove,
}: FileUploadPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleFileChange = (file?: File) => {
    if (!file) return;
    const okMime =
      file.type === "application/pdf" ||
      file.type === "image/jpeg" ||
      file.type === "image/png" ||
      file.type === "image/webp";
    if (!okMime) {
      toast.error("Only PDF, JPG, PNG, or WebP files are allowed.");
      return;
    }
    if (file.size > maxSizeMb * 1024 * 1024) {
      toast.error(`File exceeds maximum size of ${maxSizeMb} MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onUpload({
        checklistItemId,
        documentName,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        url: typeof reader.result === "string" ? reader.result : "",
        uploadedAt: new Date().toISOString(),
        verificationStatus: "PENDING",
      });
      toast.success(`Uploaded "${file.name}".`);
    };
    reader.onerror = () => toast.error("Failed to read file.");
    reader.readAsDataURL(file);
  };

  const handlePickVault = (vaultId: string) => {
    const v = vaultDocuments.find((d) => d.id === vaultId);
    if (!v) return;
    onUpload({
      checklistItemId,
      documentName,
      fileName: v.fileName,
      mimeType: v.mimeType,
      sizeBytes: v.sizeBytes,
      url: v.url,
      uploadedAt: new Date().toISOString(),
      verificationStatus: "PENDING",
    });
    toast.success(`Attached "${v.label}" from Document Vault.`);
  };

  const handleUseDemoSample = () => {
    onUpload({
      checklistItemId,
      documentName,
      fileName: `${documentName.replace(/[^a-zA-Z0-9]+/g, "_")}_sample.pdf`,
      mimeType: "application/pdf",
      sizeBytes: 184320,
      url: "#demo-sample",
      uploadedAt: new Date().toISOString(),
      verificationStatus: "PENDING",
    });
    toast.info(`Attached demo sample for "${documentName}".`);
  };

  const canInlinePreview =
    currentFile &&
    currentFile.url &&
    (currentFile.url.startsWith("data:image/") ||
      currentFile.url.startsWith("data:application/pdf"));

  return (
    <div className="rounded-lg border border-border/80 bg-background p-3 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="font-bold text-foreground">
            {documentName}
            {required && <span className="text-destructive ml-1">*</span>}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {allowedTypes} • Max {maxSizeMb} MB
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => {
              handleFileChange(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Upload className="size-3.5" />
            {currentFile ? "Replace" : "Upload File"}
          </button>
          {!currentFile && (
            <button
              type="button"
              onClick={handleUseDemoSample}
              className="h-8 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-semibold cursor-pointer"
            >
              Demo Sample
            </button>
          )}
        </div>
      </div>

      {vaultDocuments.length > 0 && !currentFile && (
        <div className="flex items-center gap-2 pt-1">
          <FolderCheck className="size-3.5 text-primary shrink-0" />
          <div className="flex-1 max-w-xs">
            <FormSelect
              label=""
              value=""
              placeholder="Pick from Document Vault..."
              onChange={(e) => handlePickVault(e.target.value)}
              options={vaultDocuments.map((d) => ({
                value: d.id,
                label: `${d.label} (${d.fileName})`,
              }))}
            />
          </div>
        </div>
      )}

      {currentFile && (
        <div className="rounded-md bg-success/10 border border-success/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="size-3.5 text-success shrink-0" />
            <span className="font-semibold text-foreground truncate">
              {currentFile.fileName}
            </span>
            <span className="text-[10.5px] text-muted-foreground tabular-nums">
              ({Math.round(currentFile.sizeBytes / 1024)} KB)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {canInlinePreview && (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="h-7 px-2 rounded-md border border-border bg-card hover:bg-muted text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Eye className="size-3" />
                Preview
              </button>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="h-7 px-2 rounded-md border border-destructive/30 text-destructive hover:bg-destructive/10 text-[11px] font-bold inline-flex items-center cursor-pointer"
                aria-label="Remove file"
              >
                <Trash2 className="size-3" />
              </button>
            )}
          </div>
        </div>
      )}

      <ViewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        title={documentName}
        subtitle={currentFile?.fileName}
        size="lg"
      >
        {currentFile?.mimeType.startsWith("image/") ? (
          <img
            src={currentFile.url}
            alt={currentFile.fileName}
            className="max-h-[65vh] mx-auto rounded-lg border border-border"
          />
        ) : (
          <iframe
            src={currentFile?.url}
            title={currentFile?.fileName || "Document preview"}
            className="w-full h-[65vh] rounded-lg border border-border bg-white"
          />
        )}
      </ViewModal>
    </div>
  );
}
