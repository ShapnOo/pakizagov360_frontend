import { useMemo, useState } from "react";
import { CheckCircle2, Clock, Eye, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import { isNothiMaskedForUser } from "@/modules/e-office/utils/delegation";
import type { PotroItem, PotroType } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

const TYPE_META: Partial<Record<PotroType, { en: string; bn: string }>> = {
  OFFICE_ORDER: { en: "Office Orders", bn: "অফিস আদেশ" },
  CIRCULAR: { en: "Circulars", bn: "পরিপত্র" },
  OFFICE_MEMO: { en: "Office Memorandum", bn: "অফিস স্মারক" },
  NOTIFICATION: { en: "Notifications / Gazette", bn: "প্রজ্ঞাপন" },
  DO_LETTER: { en: "DO Letters", bn: "আধা-সরকারি পত্র" },
};

interface OrdersCircularsPageProps {
  potroType: PotroType;
  onNavigate: (to: string) => void;
}

export function OrdersCircularsPage({ potroType, onNavigate }: OrdersCircularsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [viewing, setViewing] = useState<PotroItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newNothiId, setNewNothiId] = useState("");
  const [newSignatoryId, setNewSignatoryId] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleCreateOrder = async () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল নতুন আদেশ তৈরি করতে পারবেন না।" : "Read-only role: Auditors cannot create orders or circulars.");
      return;
    }
    if (!newSubject.trim() || !newBody.trim() || !newSignatoryId) {
      toast.error(
        isBn
          ? "বিষয়, মূল বক্তব্য এবং স্বাক্ষরকারী নির্বাচন করুন।"
          : "Subject, body, and signatory are required.",
      );
      return;
    }
    const ok = await confirm({
      title: isBn ? "নতুন আদেশ/প্রজ্ঞাপন তৈরি করতে নিশ্চিত?" : "Create this official order / circular?",
      confirmLabel: isBn ? "হ্যাঁ, তৈরি করুন" : "Yes, Create",
    });
    if (!ok) return;
    const linkedNothi = db.nothis.find((n) => n.id === newNothiId);
    const created: PotroItem = {
      id: `ord-${Date.now()}`,
      nothiId: newNothiId,
      nothiNo: linkedNothi?.nothiNo || "UNLINKED",
      potroType,
      language,
      subject: newSubject.trim(),
      bodyHtml: `<p>${newBody.trim()}</p>`,
      recipientsTo: [],
      recipientsCc: [],
      signatoryPostId: newSignatoryId,
      attachmentIds: [],
      status: "DRAFT",
      version: 1,
      remindersSent: 0,
      readByPostIds: [],
      dispatchLogs: [],
      createdByPostId: profile.postId,
      updatedAt: new Date().toISOString(),
    };
    updateMockDb((curr) =>
      appendAuditLog(
        { ...curr, potros: [created, ...curr.potros] },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "ORDER_DRAFT_CREATED",
          entityType: "POTRO",
          entityRef: created.nothiNo,
          summary: `Created draft ${potroType}: ${created.subject}`,
        },
      ),
    );
    toast.success(isBn ? "নতুন খসড়া আদেশ তৈরি হয়েছে।" : "Draft created successfully.");
    setNewSubject("");
    setNewBody("");
    setNewNothiId("");
    setNewSignatoryId("");
    setCreateOpen(false);
  };

  const totalOfficers = db.postHolders.length;
  const rows = useMemo(
    () => db.potros.filter((p) => p.potroType === potroType),
    [db.potros, potroType],
  );

  const filteredRows = useMemo(() => {
    return rows.filter((p) => {
      if (filters.language && p.language !== filters.language) return false;
      if (filters.status && p.status !== filters.status) return false;
      if (filters.signatoryPostId && p.signatoryPostId !== filters.signatoryPostId) return false;
      if (filters.fromDate && (p.issueDateIso || p.updatedAt).slice(0, 10) < filters.fromDate) return false;
      if (filters.toDate && (p.issueDateIso || p.updatedAt).slice(0, 10) > filters.toDate) return false;
      return true;
    });
  }, [rows, filters]);

  const handleMarkRead = (potro: PotroItem) => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল পঠিত চিহ্নিত করতে পারবেন না।" : "Read-only role: Auditors cannot modify read receipts.");
      return;
    }
    if (potro.readByPostIds.includes(profile.postId)) return;
    updateMockDb((curr) => ({
      ...curr,
      potros: curr.potros.map((p) =>
        p.id === potro.id
          ? { ...p, readByPostIds: [...p.readByPostIds, profile.postId] }
          : p,
      ),
    }));
    setViewing((prev) =>
      prev && prev.id === potro.id
        ? { ...prev, readByPostIds: [...prev.readByPostIds, profile.postId] }
        : prev,
    );
    toast.success(isBn ? "পঠিত হিসেবে চিহ্নিত হয়েছে।" : "Marked as read.");
  };

  const columns: DataTableColumn<PotroItem>[] = [
    {
      key: "ref",
      label: isBn ? "স্মারক নং" : "Memo / Smarok No",
      sortable: true,
      accessor: (p) => p.smarokNo || p.nothiNo,
      render: (p) => (
        <span className="font-semibold text-primary tabular-nums">
          {p.smarokNo || p.nothiNo}
        </span>
      ),
    },
    {
      key: "subject",
      label: isBn ? "বিষয়" : "Subject",
      sortable: true,
      accessor: (p) => {
        const linked = db.nothis.find((n) => n.id === p.nothiId);
        return isNothiMaskedForUser(linked, db.daks, activeRole, profile.postId)
          ? "Confidential Order"
          : p.subject;
      },
      render: (p) => {
        const linked = db.nothis.find((n) => n.id === p.nothiId);
        const masked = isNothiMaskedForUser(linked, db.daks, activeRole, profile.postId);
        return (
          <span className={`font-bold block max-w-[300px] truncate ${masked ? "italic text-amber-700 dark:text-warning" : "text-foreground"}`}>
            {masked
              ? isBn
                ? "গোপনীয় আদেশ / পরিপত্র"
                : "Confidential Order / Circular"
              : p.subject}
          </span>
        );
      },
    },
    {
      key: "issueDate",
      label: isBn ? "জারির তারিখ" : "Issue Date",
      accessor: (p) => p.issueDateIso || p.updatedAt.slice(0, 10),
      render: (p) => (
        <span className="tabular-nums text-muted-foreground">
          {p.issueDateIso || p.updatedAt.slice(0, 10)}
        </span>
      ),
    },
    {
      key: "readReceipts",
      label: isBn ? "পঠিত রসিদ" : "Read Receipts",
      accessor: (p) => p.readByPostIds.length,
      render: (p) => {
        const expected =
          p.recipientsTo.length + p.recipientsCc.length > 0
            ? Math.max(p.recipientsTo.length + p.recipientsCc.length, p.readByPostIds.length)
            : totalOfficers;
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-info/12 text-info text-[10px] font-extrabold tabular-nums">
            {p.readByPostIds.length} / {expected} {isBn ? "পঠিত" : "Read"}
          </span>
        );
      },
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (p) => p.status,
      render: (p) => <StatusPill status={p.status} language={language} />,
    },
  ];

  const meta = TYPE_META[potroType] || { en: "Orders & Circulars", bn: "আদেশ ও পরিপত্র" };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "আদেশ ও পরিপত্র" : "Orders & Circulars" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[{ label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" }]}
        primaryAction={
          activeRole !== "AUD"
            ? {
                label: isBn ? "নতুন তৈরি" : "Create Draft",
                icon: Plus,
                onClick: () => setCreateOpen(true),
              }
            : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Orders & Circulars"}
        allLabel={isBn ? "সকল" : "All"}
        resetLabel={isBn ? "রিসেট" : "Clear all"}
        values={filters}
        totalCount={rows.length}
        filteredCount={filteredRows.length}
        onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilters({})}
        defaultOpen={false}
        fields={[
          {
            key: "language",
            label: isBn ? "ভাষা" : "Language",
            type: "select",
            options: [
              { value: "bn", label: isBn ? "বাংলা" : "Bangla" },
              { value: "en", label: isBn ? "ইংরেজি" : "English" },
            ],
          },
          {
            key: "status",
            label: isBn ? "অবস্থা" : "Status",
            type: "select",
            options: [
              { value: "DRAFT", label: "Draft" },
              { value: "AWAITING_APPROVAL", label: "Awaiting Approval" },
              { value: "APPROVED_AWAITING_JARI", label: "Approved — Awaiting Jari" },
              { value: "ISSUED", label: "Issued" },
              { value: "RETURNED", label: "Returned" },
            ],
          },
          {
            key: "signatoryPostId",
            label: isBn ? "স্বাক্ষরকারী" : "Signatory",
            type: "select",
            options: db.postHolders.map((p) => ({
              value: p.postId,
              label: isBn ? p.nameBn : p.nameEn,
            })),
          },
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
          { key: "toDate", label: isBn ? "তারিখ পর্যন্ত" : "To Date", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename={`orders-${potroType.toLowerCase()}`}
        onRowClick={(p) => setViewing(p)}
        rowActions={(p) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "দেখুন" : "View & Receipts",
              icon: Eye,
              onClick: () => setViewing(p),
            }}
          />
        )}
      />

      <ViewModal
        open={Boolean(viewing)}
        onOpenChange={(o) => !o && setViewing(null)}
        eyebrow={isBn ? meta.bn : meta.en}
        title={viewing?.smarokNo || viewing?.nothiNo || ""}
        subtitle={viewing?.subject}
        badge={viewing ? <StatusPill status={viewing.status} language={language} /> : undefined}
        size="lg"
        footer={
          viewing && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5 text-primary" />
                <span>{isBn ? "প্রিন্ট" : "Print"}</span>
              </button>
              {!viewing.readByPostIds.includes(profile.postId) && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(viewing)}
                  className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="size-3.5" />
                  <span>{isBn ? "পঠিত হিসেবে চিহ্নিত করুন" : "Mark as Read"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </button>
            </>
          )
        }
      >
        {viewing && (() => {
          const signatory = db.postHolders.find((p) => p.postId === viewing.signatoryPostId);
          const expected =
            viewing.recipientsTo.length + viewing.recipientsCc.length > 0
              ? Math.max(viewing.recipientsTo.length + viewing.recipientsCc.length, viewing.readByPostIds.length)
              : totalOfficers;
          return (
          <div className="space-y-4 text-xs">
            <div className="a4-printable rounded-xl bg-white text-slate-900 border border-slate-200 p-6 space-y-4">
              <div className="text-center space-y-1 border-b border-slate-200 pb-3">
                <img src="/images/bangladesh-gov-logo.png" alt="BD Gov" className="size-11 mx-auto object-contain" />
                <div className="text-sm font-extrabold">
                  {viewing.language === "bn" ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার" : "Government of the People's Republic of Bangladesh"}
                </div>
                <div className="text-[11px] font-semibold text-slate-600">
                  {viewing.language === "bn"
                    ? `${db.letterhead?.ministryBn || "জনপ্রশাসন মন্ত্রণালয়"} • ${db.letterhead?.wingBn || "প্রশাসন-১ শাখা"}`
                    : `${db.letterhead?.ministryEn || "Ministry of Public Administration"} • ${db.letterhead?.wingEn || "Administration-1 Section"}`}
                </div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-[11px]">
                <span><strong>Memo No:</strong> {viewing.smarokNo || `${viewing.nothiNo}.[DRAFT]`}</span>
                <span><strong>Date:</strong> {viewing.issueDateIso || "Unissued / Draft"}</span>
              </div>
              <div className="font-bold">Subject: {viewing.subject}</div>
              <div className="leading-relaxed whitespace-pre-wrap">
                {viewing.bodyHtml
                  .replace(/<\/p>\s*<p>/gi, "\n\n")
                  .replace(/<[^>]*>/g, "")}
              </div>
              <div className="pt-4 flex justify-end">
                <div className="text-center w-52 border-t border-slate-400 pt-1.5">
                  <div className="font-extrabold">{signatory ? (viewing.language === "bn" ? signatory.nameBn : signatory.nameEn) : "Authorized Signatory"}</div>
                  <div className="text-[10px] text-slate-600">{signatory ? (viewing.language === "bn" ? signatory.designationBn : signatory.designationEn) : ""}</div>
                </div>
              </div>
              <PrintMetaFooter classification={viewing.status} />
            </div>
            <div className="rounded-xl bg-card border border-border/80 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-border/70 bg-muted/35 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                <span>{isBn ? "পঠিত রসিদ তালিকা" : "Officer Read-Receipt Tracker"}</span>
                <span className="text-primary tabular-nums">{viewing.readByPostIds.length} / {expected} {isBn ? "পঠিত" : "Read"}</span>
              </div>
              <div className="divide-y divide-border/60">
                {db.postHolders.map((holder) => {
                  const hasRead = viewing.readByPostIds.includes(holder.postId);
                  return (
                    <div key={holder.postId} className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-foreground">
                          {isBn ? holder.nameBn : holder.nameEn}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {isBn ? holder.designationBn : holder.designationEn}
                        </div>
                      </div>
                      {hasRead ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">
                          <CheckCircle2 className="size-3" />
                          {isBn ? "পঠিত" : "Read"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-bold">
                          <Clock className="size-3" />
                          {isBn ? "অপঠিত" : "Unread"}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          );
        })()}
      </ViewModal>

      <ViewModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={isBn ? `নতুন ${meta.bn} খসড়া` : `New ${meta.en} Draft`}
        subtitle={isBn ? "সরাসরি খসড়া তৈরি করে পরবর্তীতে অনুমোদন ও জারি করুন।" : "Create a draft directly here, then route for approval & Jari."}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleCreateOrder}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {isBn ? "খসড়া সংরক্ষণ" : "Save Draft"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FormInput
            label={isBn ? "বিষয়" : "Subject"}
            required
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            placeholder={isBn ? "আদেশ / পরিপত্রের বিষয়..." : "Enter order or circular subject..."}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              label={isBn ? "সংশ্লিষ্ট নথি (ঐচ্ছিক)" : "Linked Nothi (Optional)"}
              value={newNothiId}
              onChange={(e) => setNewNothiId(e.target.value)}
              options={db.nothis.map((n) => ({ value: n.id, label: `${n.nothiNo} — ${n.subject}` }))}
            />
            <FormSelect
              label={isBn ? "স্বাক্ষরকারী কর্মকর্তা" : "Signatory"}
              required
              value={newSignatoryId}
              onChange={(e) => setNewSignatoryId(e.target.value)}
              options={db.postHolders
                .filter((p) => p.role !== "REG" && p.role !== "AUD")
                .map((p) => ({ value: p.postId, label: `${p.nameEn} (${p.designationEn})` }))}
            />
          </div>
          <FormTextarea
            label={isBn ? "মূল বক্তব্য" : "Order / Circular Body"}
            required
            colSpan={1}
            rows={5}
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            placeholder={isBn ? "আদেশ বা পরিপত্রের বিস্তারিত লিখুন..." : "Write the official order or circular content..."}
          />
        </div>
      </ViewModal>
    </div>
  );
}
