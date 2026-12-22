import { Download, FileText, Info } from "lucide-react";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useAppStore } from "@/stores/useAppStore";

export interface PreviewableAttachment {
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  uploadedAt?: string;
}

interface AttachmentPreviewModalProps {
  file: PreviewableAttachment | null;
  onClose: () => void;
}

export function AttachmentPreviewModal({ file, onClose }: AttachmentPreviewModalProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";

  const hasRealUrl = Boolean(
    file &&
      file.url &&
      (file.url.startsWith("data:") ||
        file.url.startsWith("blob:") ||
        file.url.startsWith("http")),
  );
  const isImage = Boolean(file && file.mimeType.startsWith("image/"));
  const isPdf = Boolean(file && file.mimeType.includes("pdf"));

  return (
    <ViewModal
      open={Boolean(file)}
      onOpenChange={(o) => !o && onClose()}
      title={file?.name || ""}
      subtitle={
        file
          ? `${(file.sizeBytes / 1024).toFixed(0)} KB • ${file.mimeType}${
              file.uploadedAt ? ` • ${file.uploadedAt.slice(0, 16).replace("T", " ")}` : ""
            }`
          : undefined
      }
      size="xl"
      footer={
        file && (
          <>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "বন্ধ করুন" : "Close"}
            </button>
            {hasRealUrl && (
              <a
                href={file.url}
                download={file.name}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="size-3.5" />
                <span>{isBn ? "ডাউনলোড" : "Download"}</span>
              </a>
            )}
          </>
        )
      }
    >
      {file && (
        <div className="space-y-3">
          {hasRealUrl && isImage ? (
            <div className="rounded-lg border border-border bg-card p-3 flex items-center justify-center max-h-[65vh] overflow-auto">
              <img
                src={file.url}
                alt={file.name}
                className="max-h-[60vh] w-auto object-contain rounded"
              />
            </div>
          ) : hasRealUrl && isPdf ? (
            <iframe
              src={file.url}
              title={file.name}
              className="w-full h-[65vh] rounded-lg border border-border bg-card"
            />
          ) : (
            <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center space-y-3">
              <div className="size-12 rounded-xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
                <FileText className="size-6" />
              </div>
              <div className="space-y-1">
                <div className="text-sm font-extrabold text-foreground">{file.name}</div>
                <div className="text-xs text-muted-foreground">
                  {(file.sizeBytes / 1024).toFixed(0)} KB • {file.mimeType}
                </div>
              </div>
              <div className="max-w-md mx-auto rounded-lg bg-muted/40 border border-border/70 px-3.5 py-2.5 text-[11px] text-muted-foreground inline-flex items-start gap-2 text-left">
                <Info className="size-4 text-primary shrink-0 mt-0.5" />
                <span>
                  {isBn
                    ? "এটি একটি মক/ডেমো রেকর্ড — প্রকৃত ফাইল বাইনারি ব্যাকএন্ড স্টোরেজে সংরক্ষিত থাকে। নতুন আপলোড করা ইমেজ বা PDF এখানে সরাসরি প্রিভিউ ও ডাউনলোড করা যাবে।"
                    : "This seeded demo record stores metadata only (no binary PDF payload on disk). Newly uploaded images and PDFs support direct preview and download."}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </ViewModal>
  );
}
