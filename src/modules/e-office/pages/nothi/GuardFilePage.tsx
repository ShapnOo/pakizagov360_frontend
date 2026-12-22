import { useState } from "react";
import { Copy, Eye, FileText, Plus } from "lucide-react";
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
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { FormFileUpload } from "@/components/shared/form/FormFileUpload";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import type { GuardFile } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface GuardFilePageProps {
  onNavigate: (to: string) => void;
}

export function GuardFilePage({ onNavigate }: GuardFilePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const [filters, setFilters] = useState<Record<string, string>>({});
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<GuardFile | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<GuardFile["category"]>("RULE");
  const [referenceNo, setReferenceNo] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [issuingAuthority, setIssuingAuthority] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  const authorities = Array.from(new Set(db.guardFiles.map((g) => g.issuingAuthority)));
  const rows = db.guardFiles.filter((g) => {
    if (filters.category && g.category !== filters.category) return false;
    if (filters.authority && g.issuingAuthority !== filters.authority) return false;
    if (filters.hasFile === "YES" && !g.file) return false;
    if (filters.hasFile === "NO" && g.file) return false;
    if (filters.fromDate && g.issueDate < filters.fromDate) return false;
    return true;
  });

  const handleSave = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল গার্ড ফাইল আপলোড করতে পারবেন না।" : "Read-only role: Auditors cannot upload Guard Files.");
      return;
    }
    if (!title.trim() || !referenceNo.trim() || !issueDate || !issuingAuthority.trim()) {
      toast.error(
        isBn
          ? "শিরোনাম, স্মারক নং, জারির তারিখ ও জারিকারী কর্তৃপক্ষ আবশ্যক।"
          : "Title, Reference No, Issue Date, and Issuing Authority are required.",
      );
      return;
    }
    const newItem: GuardFile = {
      id: `gf-${Date.now()}`,
      title: title.trim(),
      category,
      referenceNo: referenceNo.trim(),
      issueDate,
      issuingAuthority: issuingAuthority.trim(),
      tags: [category],
      file: files[0]
        ? {
            id: `gf-att-${Date.now()}`,
            name: files[0].name,
            mimeType: files[0].type || "application/octet-stream",
            sizeBytes: files[0].size,
            url: typeof URL !== "undefined" ? URL.createObjectURL(files[0]) : "#mock-pdf",
            uploadedByPostId: profile.postId,
            uploadedAt: new Date().toISOString(),
          }
        : undefined,
    };
    updateMockDb((curr) =>
      appendAuditLog(
        { ...curr, guardFiles: [newItem, ...curr.guardFiles] },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "GUARD_FILE_UPLOADED",
          entityType: "GUARD_FILE",
          entityRef: newItem.referenceNo,
          summary: `Uploaded Guard File: ${newItem.title}`,
        },
      ),
    );
    toast.success(isBn ? "গার্ড ফাইল সংরক্ষিত হয়েছে।" : "Guard File uploaded.");
    setUploadOpen(false);
    setTitle("");
    setReferenceNo("");
    setIssueDate("");
    setIssuingAuthority("");
    setCategory("RULE");
    setFiles([]);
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
      sortable: true,
      accessor: (g) => g.category,
      render: (g) => (
        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
          {g.category.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "referenceNo",
      label: isBn ? "স্মারক / রেফারেন্স" : "Reference No",
      accessor: (g) => g.referenceNo,
      render: (g) => <span className="font-semibold text-foreground tabular-nums">{g.referenceNo}</span>,
    },
    {
      key: "issuingAuthority",
      label: isBn ? "জারিকারী কর্তৃপক্ষ" : "Issuing Authority",
      accessor: (g) => g.issuingAuthority,
      render: (g) => <span className="text-muted-foreground">{g.issuingAuthority}</span>,
    },
    {
      key: "issueDate",
      label: isBn ? "তারিখ" : "Issue Date",
      sortable: true,
      accessor: (g) => g.issueDate,
      render: (g) => <span className="tabular-nums text-muted-foreground">{g.issueDate}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "নথি" : "Nothi / File" },
          { label: isBn ? "গার্ড ফাইল" : "Guard File" },
        ]}
        statPills={[{ label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" }]}
        primaryAction={
          activeRole !== "AUD"
            ? {
                label: isBn ? "গার্ড ফাইল আপলোড" : "Upload Guard File",
                icon: Plus,
                onClick: () => setUploadOpen(true),
              }
            : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Guard Files"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={db.guardFiles.length}
        filteredCount={rows.length}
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
        data={rows}
        exportFilename="guard-files"
        onRowClick={(g) => setPreviewItem(g)}
        rowActions={(g) => (
          <DataTableRowActions
            primary={{
              label: "Preview",
              icon: Eye,
              onClick: () => setPreviewItem(g),
            }}
            secondary={{
              label: "Copy Reference",
              icon: Copy,
              onClick: () => {
                void navigator.clipboard?.writeText(g.referenceNo);
                toast.success(`Copied: ${g.referenceNo}`);
              },
            }}
          />
        )}
      />

      <ViewModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        title={isBn ? "নতুন গার্ড ফাইল ও রেফারেন্স আপলোড" : "Upload Guard File / Reference Document"}
        subtitle={
          isBn
            ? "আইন, বিধিমালা, নীতিমালা, পরিপত্র বা স্থায়ী আদেশ সংরক্ষণ করুন যাতে যেকোনো নথিতে সংযুক্ত করা যায়।"
            : "Store Acts, Rules, Policies, Circulars, or Standing Orders for linking inside any Nothi."
        }
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {isBn ? "গার্ড ফাইল সংরক্ষণ করুন" : "Save Guard File"}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-lg bg-primary/[0.04] border border-primary/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-primary/12 text-primary font-extrabold">{category}</span>
              <span className="font-bold text-foreground tabular-nums">{referenceNo || "Ref No pending"}</span>
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground tabular-nums">{issueDate}</span>
            </div>
            <span className="font-semibold text-muted-foreground">
              {files[0] ? `${files[0].name} (${(files[0].size / 1024).toFixed(0)} KB)` : isBn ? "কোনো ফাইল সংযুক্ত নয়" : "No file attached yet"}
            </span>
          </div>

          <div className="rounded-lg bg-card border border-border/80 p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <FormInput
              label={isBn ? "শিরোনাম" : "Title"}
              required
              colSpan={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isBn ? "যেমন: সচিবালয় নির্দেশমালা ২০২৪..." : "e.g., Secretariat Instructions 2024 — Revised Retention Chapter"}
            />
            <FormSelect
              label={isBn ? "শ্রেণি (Category)" : "Category"}
              required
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
            <FormInput
              label={isBn ? "স্মারক / রেফারেন্স নং" : "Reference No"}
              required
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="05.00.0000.130.08.001.24"
            />
            <FormDateField
              label={isBn ? "জারির তারিখ" : "Issue Date"}
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
            <FormInput
              label={isBn ? "ইস্যুকারী কর্তৃপক্ষ" : "Issuing Authority"}
              required
              value={issuingAuthority}
              onChange={(e) => setIssuingAuthority(e.target.value)}
            />
            <div className="md:col-span-2">
              <FormFileUpload
                label={isBn ? "দাপ্তরিক নথি / PDF আপলোড" : "Document File (PDF / Image)"}
                files={files}
                onChange={setFiles}
                colSpan={1}
              />
            </div>
          </div>
        </div>
      </ViewModal>

      <ViewModal
        open={Boolean(previewItem)}
        onOpenChange={(o) => !o && setPreviewItem(null)}
        title={previewItem?.title || ""}
        subtitle={previewItem?.referenceNo}
        size="lg"
        footer={
          <button
            type="button"
            onClick={() => setPreviewItem(null)}
            className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        }
      >
        {previewItem && (() => {
          const citingNothis = db.nothis.filter((n) => n.guardFileIds.includes(previewItem.id));
          return (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg bg-muted/30 border border-border/75 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Category</span><strong className="text-primary">{previewItem.category.replace(/_/g, " ")}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Issue Date</span><strong className="tabular-nums">{previewItem.issueDate}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Cited By Nothis</span><strong className="tabular-nums">{citingNothis.length}</strong></div>
                <div className="col-span-2"><span className="text-[10px] uppercase font-bold text-muted-foreground block">Issuing Authority</span><strong>{previewItem.issuingAuthority}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Reference No</span><strong className="tabular-nums">{previewItem.referenceNo}</strong></div>
                {previewItem.tags.length > 0 && (
                  <div className="col-span-full flex flex-wrap gap-1.5 pt-1">
                    {previewItem.tags.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">{t}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="rounded-lg border border-border/75 bg-card p-7 text-center space-y-2">
                <FileText className="size-10 mx-auto text-primary/70" />
                {previewItem.file ? (
                  <>
                    <div className="font-bold text-foreground">{previewItem.file.name}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {(previewItem.file.sizeBytes / 1024).toFixed(0)} KB • {previewItem.file.mimeType} • Uploaded {previewItem.file.uploadedAt.slice(0, 10)}
                    </div>
                    {previewItem.file.url && previewItem.file.url !== "#mock-pdf" ? (
                      previewItem.file.mimeType.startsWith("image/") ? (
                        <img
                          src={previewItem.file.url}
                          alt={previewItem.file.name}
                          className="max-h-80 mx-auto rounded-md border border-border object-contain mt-3"
                        />
                      ) : (
                        <iframe
                          src={previewItem.file.url}
                          title={previewItem.file.name}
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
                    <div className="font-bold text-muted-foreground">
                      {isBn ? "কোনো ফাইল সংযুক্ত নেই" : "No file attached"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {isBn ? "শুধুমাত্র রেফারেন্স মেটাডেটা সংরক্ষিত আছে।" : "Metadata-only record (no file uploaded)."}
                    </div>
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
                        setPreviewItem(null);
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
    </div>
  );
}
