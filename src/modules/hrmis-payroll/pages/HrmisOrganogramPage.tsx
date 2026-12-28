import { useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GradeBadge } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { OrganogramTreeView } from "../components/OrganogramTreeView";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { saveSanctionedPost } from "../services/hrmisService";
import type { OfficeUnit, PostChangeOrder, SanctionedPost } from "../types";

export type OrganogramSection = "tree" | "posts" | "post-changes" | "offices";

const META: Record<OrganogramSection, { en: string; bn: string }> = {
  tree: { en: "Organogram Tree", bn: "অর্গানোগ্রাম ট্রি" },
  posts: { en: "Posts & Vacancy Register (Form #1)", bn: "পদ ও শূন্যপদের তালিকা" },
  "post-changes": { en: "Post Creation & Abolition", bn: "পদ সৃজন ও বিলোপ" },
  offices: { en: "Office Directory", bn: "দপ্তর তালিকা" },
};

export function HrmisOrganogramPage({ section }: { section: OrganogramSection }) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [postFilter, setPostFilter] = useState<"ALL" | "FILLED" | "VACANT" | "CHARGE">("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [postCode, setPostCode] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [grade, setGrade] = useState("9");
  const [sanctionedCount, setSanctionedCount] = useState("2");
  const [officeId, setOfficeId] = useState(db.offices[0]?.id ?? "OFF-HQ-01");
  const [memoNo, setMemoNo] = useState("");

  const filteredPosts = useMemo(() => {
    return db.posts.filter((p) => {
      const vacant = p.sanctionedCount - p.filledCount;
      if (postFilter === "VACANT" && vacant <= 0) return false;
      if (postFilter === "FILLED" && p.filledCount <= 0) return false;
      if (postFilter === "CHARGE" && p.additionalChargeCount <= 0) return false;
      return true;
    });
  }, [db.posts, postFilter]);

  const handleSavePost = async () => {
    if (!postCode.trim() || !titleEn.trim()) {
      toast.error("Post code and title are required.");
      return;
    }
    const ok = await confirm({ title: `${editingId ? "Update" : "Create"} sanctioned post "${titleEn}"?`, confirmLabel: "Yes, Save Post" });
    if (!ok) return;
    saveSanctionedPost({
      id: editingId,
      postCode: postCode.toUpperCase(),
      officeId,
      wingOrBranch: "Administration",
      titleEn,
      titleBn: titleEn,
      grade: Number(grade) || 9,
      sanctionedCount: Math.max(1, Number(sanctionedCount) || 1),
      filledCount: editingId ? db.posts.find((p) => p.id === editingId)?.filledCount ?? 0 : 0,
      additionalChargeCount: 0,
      budgetType: "REVENUE",
      recruitmentMode: "BCS_CADRE",
      effectiveDate: "2026-12-28",
      memoNo: memoNo || "EST-ORG-2026",
      status: "ACTIVE",
    });
    toast.success("Sanctioned post saved.");
    setModalOpen(false);
    setEditingId(undefined);
  };

  const postCols: DataTableColumn<SanctionedPost>[] = [
    { key: "postCode", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.postCode}</span> },
    { key: "titleEn", label: "Post Title", render: (r) => <div><p className="text-xs font-bold">{isBn ? r.titleBn : r.titleEn}</p><p className="text-[10.5px] text-muted-foreground">{r.officeId} • {r.wingOrBranch}</p></div> },
    { key: "grade", label: "Grade", render: (r) => <GradeBadge grade={r.grade} showClass compact /> },
    { key: "sanctionedCount", label: "Sanctioned / Filled / Vacant", render: (r) => {
      const v = Math.max(0, r.sanctionedCount - r.filledCount);
      return <span className="text-xs font-bold">{r.sanctionedCount} / {r.filledCount} / <span className={v > 0 ? "text-amber-700" : "text-muted-foreground"}>{v}</span></span>;
    } },
    { key: "actions", label: "Edit", render: (r) => (
      <button type="button" onClick={() => { setEditingId(r.id); setPostCode(r.postCode); setTitleEn(r.titleEn); setGrade(String(r.grade)); setSanctionedCount(String(r.sanctionedCount)); setOfficeId(r.officeId); setMemoNo(r.memoNo); setModalOpen(true); }} className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 cursor-pointer"><Pencil className="size-3.5" /></button>
    ) },
  ];

  const changeCols: DataTableColumn<PostChangeOrder>[] = [
    { key: "orderNo", label: "Order No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.orderNo}</span> },
    { key: "postTitle", label: "Post & Type", render: (r) => <div><p className="text-xs font-bold">{r.postTitle}</p><p className="text-[10.5px] text-muted-foreground">{r.changeType} • Delta: {r.countDelta > 0 ? `+${r.countDelta}` : r.countDelta}</p></div> },
    { key: "grade", label: "Grade", render: (r) => <GradeBadge grade={r.grade} compact /> },
    { key: "status", label: "Status", render: (r) => <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{r.status}</span> },
  ];

  const officeCols: DataTableColumn<OfficeUnit>[] = [
    { key: "code", label: "Code", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.code}</span> },
    { key: "nameEn", label: "Office Name", render: (r) => <div><p className="text-xs font-bold">{isBn ? r.nameBn : r.nameEn}</p><p className="text-[10.5px] text-muted-foreground">{r.division} • {r.houseRentTier}</p></div> },
    { key: "headOfficerName", label: "Head of Office", render: (r) => <span className="text-xs">{r.headOfficerName}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "অর্গানোগ্রাম ও পদ" : "Organogram & Posts" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        primaryAction={
          section === "posts"
            ? { label: "Add Sanctioned Post", icon: Plus, onClick: () => { setEditingId(undefined); setPostCode(""); setTitleEn(""); setModalOpen(true); } }
            : undefined
        }
      />

      {section === "tree" && <OrganogramTreeView offices={db.offices} posts={db.posts} />}

      {section === "posts" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "FILLED", "VACANT", "CHARGE"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setPostFilter(k)}
                className={`h-8 rounded-lg px-3 text-xs font-bold cursor-pointer ${postFilter === k ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
              >
                {k === "ALL" ? "All Posts" : k === "FILLED" ? "Filled" : k === "VACANT" ? "Vacant" : "Additional Charge"}
              </button>
            ))}
          </div>
          <DataTable data={filteredPosts} columns={postCols} exportFilename="hrmis-posts" />
        </div>
      )}

      {section === "post-changes" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable data={db.postChangeOrders} columns={changeCols} exportFilename="hrmis-post-changes" />
        </div>
      )}

      {section === "offices" && (
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <DataTable data={db.offices} columns={officeCols} exportFilename="hrmis-offices" />
        </div>
      )}

      <ViewModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={`${editingId ? "Edit" : "Add"} Sanctioned Post (Form #1)`}
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={handleSavePost} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Save Post</button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect label="Office" value={officeId} onChange={(e) => setOfficeId(e.target.value)} options={db.offices.map((o) => ({ value: o.id, label: o.nameEn }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Post Code *" value={postCode} onChange={(e) => setPostCode(e.target.value)} placeholder="PST-IT-09" />
            <FormSelect label="Grade (1–20)" value={grade} onChange={(e) => setGrade(e.target.value)} options={Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1}` }))} />
          </div>
          <FormInput label="Post Title *" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Sanctioned Count" type="number" value={sanctionedCount} onChange={(e) => setSanctionedCount(e.target.value)} />
            <FormInput label="Memo No" value={memoNo} onChange={(e) => setMemoNo(e.target.value)} />
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
