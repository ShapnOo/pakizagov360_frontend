import { useState } from "react";
import { Eye, FileText, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { SegmentFilter } from "@/components/shared/filter-card/SegmentFilter";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { FormMultiSelect } from "@/components/shared/form/FormMultiSelect";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { updateMockDb } from "@/modules/e-office/services/mockDb";
import type { DistributionGroup, LetterTemplateItem, PotroType } from "@/modules/e-office/types/eOfficeTypes";
import { useAppStore } from "@/stores/useAppStore";

const DEFAULT_TEMPLATES: LetterTemplateItem[] = [
  {
    id: "tpl-1",
    nameEn: "Standard Official Letter",
    nameBn: "সাধারণ সরকারি পত্র",
    type: "OFFICIAL_LETTER",
    descEn: "Formal inter-ministry or external correspondence letterhead.",
    descBn: "আন্তঃমন্ত্রণালয় বা বহিঃদপ্তরে প্রেরণের আদর্শ ফরম্যাট।",
    bodyEn: "With reference to the subject mentioned above, the matter is submitted herewith for kind consideration and necessary action as per rules.",
    bodyBn: "উপর্যুক্ত বিষয়ের প্রেক্ষিতে বিধি মোতাবেক প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য নির্দেশক্রমে অনুরোধ করা হলো।",
  },
  {
    id: "tpl-2",
    nameEn: "Office Order (Transfer / Duty)",
    nameBn: "অফিস আদেশ (বদলি / দায়িত্ব)",
    type: "OFFICE_ORDER",
    descEn: "Internal office orders with distribution (CC) list.",
    descBn: "অভ্যন্তরীণ অফিস আদেশ ও অনুলিপি তালিকা।",
    bodyEn: "In the interest of public service, the following officer(s) are hereby assigned/transferred with immediate effect.",
    bodyBn: "জনস্বার্থে নিম্নবর্ণিত কর্মকর্তা(গণ)-কে পুনরাদেশ না দেওয়া পর্যন্ত দায়িত্ব প্রদান করা হলো।",
  },
  {
    id: "tpl-3",
    nameEn: "Reminder Notice",
    nameBn: "তাগিদপত্র",
    type: "REMINDER",
    descEn: "Follow-up reminder referencing a previously issued memo.",
    descBn: "পূর্ববর্তী স্মারকের সূত্র ধরে তাগিদপত্র।",
    bodyEn: "With reference to the previous memo cited above, the requested compliance report has not yet been received. Kindly expedite.",
    bodyBn: "পূর্ববর্তী স্মারকের সূত্র ধরে অনুরোধকৃত প্রতিবেদন এখনো পাওয়া যায়নি। অনুগ্রহপূর্বক জরুরি ভিত্তিতে প্রেরণ করুন।",
  },
];

interface PotroTemplatesPageProps {
  onNavigate: (to: string) => void;
}

export function PotroTemplatesPage({ onNavigate }: PotroTemplatesPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useEOfficeDb();
  const [tab, setTab] = useState<"TEMPLATES" | "GROUPS">("TEMPLATES");
  const [viewingGroup, setViewingGroup] = useState<DistributionGroup | null>(null);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState("");
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
  const [createTplOpen, setCreateTplOpen] = useState(false);
  const [tplName, setTplName] = useState("");
  const [tplType, setTplType] = useState<PotroType>("OFFICIAL_LETTER");
  const [tplDesc, setTplDesc] = useState("");
  const [tplBody, setTplBody] = useState("");

  const customTemplates = db.letterTemplates || [];
  const allTemplates = [...DEFAULT_TEMPLATES, ...customTemplates];

  const handleCreateTemplate = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল টেমপ্লেট তৈরি করতে পারবেন না।" : "Read-only role: Auditors cannot create templates.");
      return;
    }
    if (!tplName.trim() || !tplBody.trim()) {
      toast.error(isBn ? "টেমপ্লেটের নাম ও মূল বক্তব্য আবশ্যক।" : "Template name and body are required.");
      return;
    }
    const next: LetterTemplateItem = {
      id: `tpl-c-${Date.now()}`,
      nameEn: tplName.trim(),
      nameBn: tplName.trim(),
      type: tplType,
      descEn: tplDesc.trim() || `${tplType.replace(/_/g, " ")} template`,
      descBn: tplDesc.trim() || `${tplType.replace(/_/g, " ")} টেমপ্লেট`,
      bodyEn: tplBody.trim(),
      bodyBn: tplBody.trim(),
    };
    updateMockDb((curr) => ({
      ...curr,
      letterTemplates: [next, ...(curr.letterTemplates || [])],
    }));
    toast.success(isBn ? "নতুন টেমপ্লেট সংরক্ষিত হয়েছে।" : "Custom template created.");
    setTplName("");
    setTplDesc("");
    setTplBody("");
    setCreateTplOpen(false);
  };

  const handleCreateGroup = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল গ্রুপ তৈরি করতে পারবেন না।" : "Read-only role: Auditors cannot create distribution groups.");
      return;
    }
    if (!groupName.trim()) {
      toast.error(isBn ? "গ্রুপের নাম লিখুন।" : "Please enter a group name.");
      return;
    }
    if (selectedPostIds.length === 0) {
      toast.error(
        isBn
          ? "কমপক্ষে একজন কর্মকর্তা নির্বাচন করুন।"
          : "Please select at least one member officer.",
      );
      return;
    }
    const members = selectedPostIds
      .map((postId) => db.postHolders.find((p) => p.postId === postId))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => ({
        id: `m-${Date.now()}-${p.postId}`,
        name: `${p.nameEn} (${p.designationEn})`,
        organization: p.sectionNameEn,
        email: p.email,
      }));
    if (editingGroupId) {
      updateMockDb((curr) => ({
        ...curr,
        distributionGroups: curr.distributionGroups.map((g) =>
          g.id === editingGroupId
            ? { ...g, nameEn: groupName.trim(), nameBn: groupName.trim(), members }
            : g,
        ),
      }));
      toast.success(isBn ? "প্রাপক গ্রুপ হালনাগাদ হয়েছে।" : "Distribution group updated.");
      setEditingGroupId(null);
    } else {
      const newGroup: DistributionGroup = {
        id: `dg-${Date.now()}`,
        nameEn: groupName.trim(),
        nameBn: groupName.trim(),
        members,
      };
      updateMockDb((curr) => ({
        ...curr,
        distributionGroups: [newGroup, ...curr.distributionGroups],
      }));
      toast.success(
        isBn
          ? `নতুন প্রাপক গ্রুপ তৈরি হয়েছে (${members.length} জন সদস্য)।`
          : `Distribution group created with ${members.length} member(s).`,
      );
    }
    setGroupName("");
    setSelectedPostIds([]);
    setCreateGroupOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "পত্র ও জারি" : "Potro & Dispatch" },
          { label: isBn ? "টেমপ্লেট ও প্রাপক গ্রুপ" : "Templates & Distribution Groups" },
        ]}
        primaryAction={
          activeRole !== "AUD"
            ? tab === "GROUPS"
              ? {
                  label: isBn ? "নতুন গ্রুপ" : "New Group",
                  icon: Plus,
                  onClick: () => setCreateGroupOpen(true),
                }
              : {
                  label: isBn ? "নতুন টেমপ্লেট" : "New Template",
                  icon: Plus,
                  onClick: () => setCreateTplOpen(true),
                }
            : undefined
        }
      />

      <SegmentFilter
        value={tab}
        onChange={setTab}
        options={[
          { value: "TEMPLATES", label: isBn ? "পত্র টেমপ্লেট" : "Letter Templates", count: allTemplates.length },
          { value: "GROUPS", label: isBn ? "প্রাপক গ্রুপ" : "Distribution Groups", count: db.distributionGroups.length },
        ]}
      />

      {tab === "TEMPLATES" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {allTemplates.map((tpl) => {
            const isCustom = tpl.id.startsWith("tpl-c-");
            return (
              <div
                key={tpl.id}
                className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <FileText className="size-4.5" />
                    </div>
                    {isCustom && activeRole !== "AUD" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateMockDb((curr) => ({
                            ...curr,
                            letterTemplates: (curr.letterTemplates || []).filter((x) => x.id !== tpl.id),
                          }));
                          toast.success(isBn ? "টেমপ্লেট মুছে ফেলা হয়েছে।" : "Template deleted.");
                        }}
                        className="size-7 rounded-md border border-destructive/25 text-destructive hover:bg-destructive/10 grid place-items-center cursor-pointer"
                        aria-label={`Delete ${tpl.nameEn}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="text-sm font-extrabold text-foreground">
                    {isBn ? tpl.nameBn : tpl.nameEn}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isBn ? tpl.descBn : tpl.descEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(`/e-office/potro/new?template=${tpl.id}`)}
                  className="h-8.5 px-3.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-bold transition-colors cursor-pointer self-start"
                >
                  {isBn ? "ব্যবহার করুন" : "Use Template"}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {db.distributionGroups.map((g) => (
            <div
              key={g.id}
              className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="size-9 rounded-xl bg-primary/12 text-primary flex items-center justify-center">
                  <Users className="size-4.5" />
                </div>
                <div className="text-sm font-extrabold text-foreground">
                  {isBn ? g.nameBn : g.nameEn}
                </div>
                <p className="text-xs text-muted-foreground">
                  {g.members.length} {isBn ? "জন সদস্য" : "member(s)"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingGroup(g)}
                className="h-8.5 px-3.5 rounded-lg border border-border hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
              >
                <Eye className="size-3.5 text-primary" />
                <span>{isBn ? "সদস্য দেখুন" : "View Members"}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <ViewModal
        open={Boolean(viewingGroup)}
        onOpenChange={(o) => !o && setViewingGroup(null)}
        title={viewingGroup ? (isBn ? viewingGroup.nameBn : viewingGroup.nameEn) : ""}
        subtitle={isBn ? "প্রাপক গ্রুপ সদস্য তালিকা" : "Distribution Group Members"}
        size="md"
        footer={
          <>
            {activeRole !== "AUD" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (!viewingGroup) return;
                    setEditingGroupId(viewingGroup.id);
                    setGroupName(viewingGroup.nameEn);
                    const matchedIds = db.postHolders
                      .filter((p) =>
                        viewingGroup.members.some((m) => m.name.includes(p.nameEn)),
                      )
                      .map((p) => p.postId);
                    setSelectedPostIds(matchedIds);
                    setViewingGroup(null);
                    setCreateGroupOpen(true);
                  }}
                  className="h-9 px-4 rounded-lg border border-primary/35 text-primary hover:bg-primary/10 text-xs font-bold cursor-pointer"
                >
                  {isBn ? "সম্পাদনা" : "Edit Group"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!viewingGroup) return;
                    updateMockDb((curr) => ({
                      ...curr,
                      distributionGroups: curr.distributionGroups.filter(
                        (x) => x.id !== viewingGroup.id,
                      ),
                    }));
                    toast.success(isBn ? "প্রাপক গ্রুপ মুছে ফেলা হয়েছে।" : "Distribution group deleted.");
                    setViewingGroup(null);
                  }}
                  className="h-9 px-4 rounded-lg border border-destructive/35 text-destructive hover:bg-destructive/10 text-xs font-bold cursor-pointer"
                >
                  {isBn ? "গ্রুপ মুছুন" : "Delete Group"}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setViewingGroup(null)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              {isBn ? "বন্ধ করুন" : "Close"}
            </button>
          </>
        }
      >
        <div className="space-y-2">
          {viewingGroup?.members.map((m) => (
            <div key={m.id} className="rounded-xl bg-card border border-border/80 p-3 text-xs">
              <div className="font-bold text-foreground">{m.name}</div>
              <div className="text-[11px] text-muted-foreground">{m.organization}</div>
            </div>
          ))}
        </div>
      </ViewModal>

      <ViewModal
        open={createGroupOpen}
        onOpenChange={(o) => {
          setCreateGroupOpen(o);
          if (!o) {
            setEditingGroupId(null);
            setGroupName("");
            setSelectedPostIds([]);
          }
        }}
        title={
          editingGroupId
            ? isBn ? "প্রাপক গ্রুপ সম্পাদনা" : "Edit Distribution Group"
            : isBn ? "নতুন প্রাপক গ্রুপ" : "Create Distribution Group"
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateGroupOpen(false)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleCreateGroup}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {isBn ? "সংরক্ষণ" : "Save Group"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FormInput
            label={isBn ? "গ্রুপের নাম" : "Group Name"}
            required
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder={isBn ? "যেমন: সকল শাখা প্রধান" : "e.g. All Wing Chiefs"}
          />
          <FormMultiSelect
            label={isBn ? "সদস্য কর্মকর্তা নির্বাচন করুন" : "Select Member Officers"}
            required
            values={selectedPostIds}
            onChange={setSelectedPostIds}
            options={db.postHolders.map((p) => ({
              value: p.postId,
              label: `${p.nameEn} (${p.designationEn})`,
              sublabel: p.sectionNameEn,
            }))}
          />
        </div>
      </ViewModal>

      <ViewModal
        open={createTplOpen}
        onOpenChange={setCreateTplOpen}
        title={isBn ? "নতুন পত্র টেমপ্লেট তৈরি" : "Create Letter Template"}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateTplOpen(false)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleCreateTemplate}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {isBn ? "সংরক্ষণ" : "Save Template"}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <FormInput
            label={isBn ? "টেমপ্লেটের নাম" : "Template Name"}
            required
            value={tplName}
            onChange={(e) => setTplName(e.target.value)}
            placeholder="e.g. Budget Allocation Request"
          />
          <FormSelect
            label={isBn ? "পত্রের ধরন" : "Letter Type"}
            value={tplType}
            onChange={(e) => setTplType(e.target.value as PotroType)}
            options={[
              { value: "OFFICIAL_LETTER", label: "Official Letter" },
              { value: "OFFICE_ORDER", label: "Office Order" },
              { value: "OFFICE_MEMO", label: "Office Memo" },
              { value: "CIRCULAR", label: "Circular" },
              { value: "REMINDER", label: "Reminder" },
            ]}
          />
          <FormInput
            label={isBn ? "সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)" : "Description (Optional)"}
            value={tplDesc}
            onChange={(e) => setTplDesc(e.target.value)}
            placeholder="Short guidance on when to use this template"
          />
          <FormTextarea
            label={isBn ? "মূল খসড়া বক্তব্য" : "Default Body Text"}
            required
            colSpan={1}
            rows={4}
            value={tplBody}
            onChange={(e) => setTplBody(e.target.value)}
            placeholder="Enter neutral draft letter body..."
          />
        </div>
      </ViewModal>
    </div>
  );
}
