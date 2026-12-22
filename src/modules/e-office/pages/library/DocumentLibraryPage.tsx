import { useState } from "react";
import { Eye, FileText, Pin, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormFileUpload } from "@/components/shared/form/FormFileUpload";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { updateMockDb } from "@/modules/e-office/services/mockDb";
import type { GuardFile } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type LibrarySectionMode =
  | "ACTS_RULES"
  | "CIRCULARS"
  | "FORMS"
  | "SHARED"
  | "MY_DOCUMENTS";

const LIB_META: Record<LibrarySectionMode, { en: string; bn: string }> = {
  ACTS_RULES: { en: "Acts, Rules & Policies", bn: "আইন, বিধি ও নীতিমালা" },
  CIRCULARS: { en: "Circulars & Guidelines", bn: "পরিপত্র ও নির্দেশিকা" },
  FORMS: { en: "Forms & Formats", bn: "ফরম ও নমুনা" },
  SHARED: { en: "Shared Folders", bn: "শাখা শেয়ার্ড ফোল্ডার" },
  MY_DOCUMENTS: { en: "My Documents", bn: "আমার ডকুমেন্ট" },
};

interface DocumentLibraryPageProps {
  mode: LibrarySectionMode;
  onNavigate: (to: string) => void;
}

export function DocumentLibraryPage({ mode, onNavigate }: DocumentLibraryPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [viewing, setViewing] = useState<GuardFile | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const [title, setTitle] = useState("");
  const [refNo, setRefNo] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [issuingAuthority, setIssuingAuthority] = useState("");
  const [category, setCategory] = useState<GuardFile["category"]>(
    mode === "ACTS_RULES" ? "ACT" : mode === "CIRCULARS" ? "CIRCULAR" : "POLICY",
  );
  const [files, setFiles] = useState<File[]>([]);

  const handleTogglePin = (g: GuardFile) => {
    const isPinned = g.tags.includes("PINNED");
    const nextTags = isPinned
      ? g.tags.filter((t) => t !== "PINNED")
      : [...g.tags, "PINNED"];
    updateMockDb((curr) => ({
      ...curr,
      guardFiles: curr.guardFiles.map((item) =>
        item.id === g.id ? { ...item, tags: nextTags } : item,
      ),
    }));
    setViewing((prev) => (prev && prev.id === g.id ? { ...prev, tags: nextTags } : prev));
    toast.success(
      isPinned
        ? isBn
          ? "পিন সরানো হয়েছে।"
          : `Unpinned "${g.title}".`
        : isBn
          ? "গার্ড ফাইলে পিন করা হয়েছে।"
          : `Pinned "${g.title}" to Guard Files.`,
    );
  };

  const baseRows = db.guardFiles.filter((g) => {
    if (mode === "ACTS_RULES") return g.category === "ACT" || g.category === "RULE" || g.category === "POLICY";
    if (mode === "CIRCULARS") return g.category === "CIRCULAR" || g.category === "STANDING_ORDER" || g.tags.includes("CIRCULARS");
    if (mode === "FORMS") return g.tags.includes("FORMS");
    if (mode === "SHARED") return g.tags.includes("SHARED");
    return g.file?.uploadedByPostId === profile.postId || g.tags.includes("MY_DOCUMENTS");
  });

  const authorities = Array.from(new Set(baseRows.map((g) => g.issuingAuthority)));
  const filteredRows = baseRows.filter((g) => {
    if (filters.category && g.category !== filters.category) return false;
    if (filters.authority && g.issuingAuthority !== filters.authority) return false;
    if (filters.hasFile === "YES" && !g.file) return false;
    if (filters.hasFile === "NO" && g.file) return false;
    if (filters.fromDate && g.issueDate < filters.fromDate) return false;
    return true;
  });

  const handleUpload = () => {
    if (!title.trim() || !refNo.trim() || !issueDate || !issuingAuthority.trim()) {
      toast.error(
        isBn
          ? "শিরোনাম, রেফারেন্স নং, জারির তারিখ ও জারিকারী কর্তৃপক্ষ আবশ্যক।"
          : "Title, Reference No, Issue Date, and Issuing Authority are required.",
      );
      return;
    }
    const item: GuardFile = {
      id: `lib-${Date.now()}`,
      title: title.trim(),
      category,
      referenceNo: refNo.trim(),
      issueDate,
      issuingAuthority: issuingAuthority.trim(),
      tags: [mode],
      file: files[0]
        ? {
            id: `lib-att-${Date.now()}`,
            name: files[0].name,
            mimeType: files[0].type || "application/octet-stream",
            sizeBytes: files[0].size,
            url: typeof URL !== "undefined" ? URL.createObjectURL(files[0]) : "#mock-pdf",
            uploadedByPostId: profile.postId,
            uploadedAt: new Date().toISOString(),
          }
        : undefined,
    };
    updateMockDb((curr) => ({ ...curr, guardFiles: [item, ...curr.guardFiles] }));
    toast.success(isBn ? "ডকুমেন্ট লাইব্রেরিতে সংরক্ষিত হয়েছে।" : "Document added to Library.");
    setTitle("");
    setRefNo("");
    setIssueDate("");
    setIssuingAuthority("");
    setFiles([]);
    setUploadOpen(false);
  };

  const columns: DataTableColumn<GuardFile>[] = [
    {
      key: "title",
      label: isBn ? "শিরোনাম" : "Title",
      sortable: true,
      accessor: (g) => g.title,
      render: (g) => (
        <div className="flex items-center gap-2 max-w-[300px]">
          <FileText className="size-3.5 text-primary shrink-0" />
          <span className="font-bold text-foreground truncate">{g.title}</span>
        </div>
      ),
    },
    {
      key: "category",
      label: isBn ? "শ্রেণি" : "Category",
      accessor: (g) => g.category,
      render: (g) => (
        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
          {g.category.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "refNo",
      label: isBn ? "রেফারেন্স নং" : "Reference No",
      accessor: (g) => g.referenceNo,
      render: (g) => <span className="tabular-nums font-medium">{g.referenceNo}</span>,
    },
    {
      key: "issueDate",
      label: isBn ? "তারিখ" : "Issue Date",
      sortable: true,
      accessor: (g) => g.issueDate,
      render: (g) => <span className="tabular-nums text-muted-foreground">{g.issueDate}</span>,
    },
  ];

  const meta = LIB_META[mode];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "ডকুমেন্ট লাইব্রেরি" : "Document Library" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[{ label: isBn ? "মোট" : "Total", value: filteredRows.length, tone: "primary" }]}
        primaryAction={
          activeRole !== "AUD"
            ? {
                label: isBn ? "আপলোড" : "Upload Document",
                icon: Plus,
                onClick: () => setUploadOpen(true),
              }
            : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Library"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={baseRows.length}
        filteredCount={filteredRows.length}
        onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilters({})}
        defaultOpen={false}
        fields={[
          {
            key: "category",
            label: isBn ? "শ্রেণি" : "Category",
            type: "select",
            options: [
              { value: "ACT", label: "Act" },
              { value: "RULE", label: "Rule" },
              { value: "POLICY", label: "Policy" },
              { value: "CIRCULAR", label: "Circular" },
              { value: "STANDING_ORDER", label: "Standing Order" },
            ],
          },
          {
            key: "authority",
            label: isBn ? "জারিকারী কর্তৃপক্ষ" : "Issuing Authority",
            type: "select",
            options: authorities.map((a) => ({ value: a, label: a })),
          },
          {
            key: "hasFile",
            label: isBn ? "ফাইল সংযুক্তি" : "Attachment",
            type: "select",
            options: [
              { value: "YES", label: isBn ? "ফাইলসহ" : "With File" },
              { value: "NO", label: isBn ? "ফাইল ছাড়া" : "Metadata Only" },
            ],
          },
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "Issued From", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename={`library-${mode.toLowerCase()}`}
        onRowClick={(g) => setViewing(g)}
        rowActions={(g) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "প্রিভিউ" : "Preview",
              icon: Eye,
              onClick: () => setViewing(g),
            }}
            secondary={{
              label: g.tags.includes("PINNED")
                ? isBn
                  ? "আনপিন"
                  : "Unpin"
                : isBn
                  ? "গার্ড ফাইলে পিন"
                  : "Pin to Guard File",
              icon: Pin,
              onClick: () => handleTogglePin(g),
            }}
          />
        )}
      />

      <ViewModal
        open={Boolean(viewing)}
        onOpenChange={(o) => !o && setViewing(null)}
        eyebrow={isBn ? meta.bn : meta.en}
        title={viewing?.title || ""}
        subtitle={viewing?.referenceNo}
        size="xl"
        footer={
          viewing && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "প্রিন্ট" : "Print"}
              </button>
              <button
                type="button"
                onClick={() => handleTogglePin(viewing)}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
              >
                {viewing.tags.includes("PINNED")
                  ? isBn
                    ? "গার্ড ফাইল থেকে আনপিন"
                    : "Unpin from Guard File"
                  : isBn
                    ? "গার্ড ফাইলে পিন"
                    : "Pin to Guard File"}
              </button>
            </>
          )
        }
      >
        {viewing && (() => {
          const citingNothis = db.nothis.filter((n) => n.guardFileIds.includes(viewing.id));
          return (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg bg-muted/30 border border-border/75 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Category</span><strong className="text-primary">{viewing.category.replace(/_/g, " ")}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Issue Date</span><strong className="tabular-nums">{viewing.issueDate}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Reference No</span><strong className="tabular-nums">{viewing.referenceNo}</strong></div>
                <div className="col-span-2"><span className="text-[10px] uppercase font-bold text-muted-foreground block">Issuing Authority</span><strong>{viewing.issuingAuthority}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Cited By Nothis</span><strong className="tabular-nums">{citingNothis.length}</strong></div>
                {viewing.tags.length > 0 && (
                  <div className="col-span-full flex flex-wrap gap-1.5 pt-1">
                    {viewing.tags.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">{t}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="rounded-lg bg-card border border-border/75 p-6 text-center space-y-2">
                <FileText className="size-9 mx-auto text-primary/70" />
                {viewing.file ? (
                  <>
                    <div className="font-bold text-foreground">{viewing.file.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {(viewing.file.sizeBytes / 1024).toFixed(0)} KB • {viewing.file.mimeType} • Uploaded {viewing.file.uploadedAt.slice(0, 10)}
                    </div>
                    {viewing.file.url && viewing.file.url !== "#mock-pdf" ? (
                      viewing.file.mimeType.startsWith("image/") ? (
                        <img
                          src={viewing.file.url}
                          alt={viewing.file.name}
                          className="max-h-80 mx-auto rounded-md border border-border object-contain mt-3"
                        />
                      ) : (
                        <iframe
                          src={viewing.file.url}
                          title={viewing.file.name}
                          className="w-full h-80 rounded-md border border-border mt-3 bg-white"
                        />
                      )
                    ) : (
                      <div className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[10.5px] font-medium text-amber-800 dark:text-amber-300">
                        {isBn
                          ? "ডেমো সিড রেকর্ড: প্রকৃত পিডিএফ বাইনারি ব্যাকএন্ড ছাড়া সংরক্ষিত নেই। নতুন ফাইল আপলোড করলে এখানে সরাসরি প্রিভিউ দেখাবে।"
                          : "Seeded demo record: binary PDF not stored in local mock DB. Newly uploaded files render inline here."}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="font-bold text-muted-foreground">{isBn ? "কোনো ফাইল সংযুক্ত নেই" : "No file attached"}</div>
                    <div className="text-[11px] text-muted-foreground">{isBn ? "শুধুমাত্র রেফারেন্স মেটাডেটা সংরক্ষিত আছে।" : "Metadata-only record (no file uploaded)."}</div>
                  </>
                )}
              </div>
              {citingNothis.length > 0 && (
                <div className="rounded-lg bg-card border border-border/75 p-4 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Referenced in Nothis ({citingNothis.length})</span>
                  {citingNothis.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setViewing(null);
                        onNavigate(`/e-office/nothi/${n.id}`);
                      }}
                      className="w-full text-left flex items-center justify-between gap-2 py-1.5 border-b border-border/50 last:border-0 hover:text-primary cursor-pointer"
                    >
                      <span className="font-semibold truncate">{n.subject}</span>
                      <span className="text-[10.5px] font-bold text-primary tabular-nums shrink-0">{n.nothiNo}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </ViewModal>

      <ViewModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        title={isBn ? "লাইব্রেরিতে ডকুমেন্ট আপলোড" : "Upload to Document Library"}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setUploadOpen(false)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button type="button" onClick={handleUpload} className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer">
              {isBn ? "আপলোড করুন" : "Save Document"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FormInput label={isBn ? "শিরোনাম" : "Title"} required value={title} onChange={(e) => setTitle(e.target.value)} />
          <FormInput label={isBn ? "রেফারেন্স নং" : "Reference No"} required value={refNo} onChange={(e) => setRefNo(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormDateField
              label={isBn ? "জারির তারিখ" : "Issue Date"}
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
            <FormInput
              label={isBn ? "জারিকারী কর্তৃপক্ষ" : "Issuing Authority"}
              required
              value={issuingAuthority}
              onChange={(e) => setIssuingAuthority(e.target.value)}
              placeholder={isBn ? "যেমন: মন্ত্রিপরিষদ বিভাগ" : "e.g. Cabinet Division"}
            />
          </div>
          <FormSelect
            label={isBn ? "শ্রেণি" : "Category"}
            value={category}
            onChange={(e) => setCategory(e.target.value as GuardFile["category"])}
            options={[
              { value: "ACT", label: "Act" },
              { value: "RULE", label: "Rule" },
              { value: "POLICY", label: "Policy" },
              { value: "CIRCULAR", label: "Circular" },
              { value: "STANDING_ORDER", label: "Standing Order" },
            ]}
          />
          <FormFileUpload
            label={isBn ? "ফাইল সংযুক্ত করুন" : "Attach Document (optional)"}
            files={files}
            onChange={setFiles}
            colSpan={1}
          />
        </div>
      </ViewModal>
    </div>
  );
}
