import { useState } from "react";
import { Eye, FileText, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { SegmentFilter } from "@/components/shared/filter-card/SegmentFilter";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormMultiSelect } from "@/components/shared/form/FormMultiSelect";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { updateMockDb } from "@/modules/e-office/services/mockDb";
import type { DistributionGroup } from "@/modules/e-office/types/eOfficeTypes";
import { useAppStore } from "@/stores/useAppStore";

const LETTER_TEMPLATES = [
  {
    id: "tpl-1",
    nameEn: "Standard Official Letter",
    nameBn: "সাধারণ সরকারি পত্র",
    type: "OFFICIAL_LETTER",
    descEn: "Formal inter-ministry or external correspondence letterhead.",
    descBn: "আন্তঃমন্ত্রণালয় বা বহিঃদপ্তরে প্রেরণের আদর্শ ফরম্যাট।",
  },
  {
    id: "tpl-2",
    nameEn: "Office Order (Transfer / Duty)",
    nameBn: "অফিস আদেশ (বদলি / দায়িত্ব)",
    type: "OFFICE_ORDER",
    descEn: "Internal office orders with distribution (CC) list.",
    descBn: "অভ্যন্তরীণ অফিস আদেশ ও অনুলিপি তালিকা।",
  },
  {
    id: "tpl-3",
    nameEn: "Reminder Notice",
    nameBn: "তাগিদপত্র",
    type: "REMINDER",
    descEn: "Follow-up reminder referencing a previously issued memo.",
    descBn: "পূর্ববর্তী স্মারকের সূত্র ধরে তাগিদপত্র।",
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
  const [groupName, setGroupName] = useState("");
  const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);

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
          tab === "GROUPS" && activeRole !== "AUD"
            ? {
                label: isBn ? "নতুন গ্রুপ" : "New Group",
                icon: Plus,
                onClick: () => setCreateGroupOpen(true),
              }
            : undefined
        }
      />

      <SegmentFilter
        value={tab}
        onChange={setTab}
        options={[
          { value: "TEMPLATES", label: isBn ? "পত্র টেমপ্লেট" : "Letter Templates", count: LETTER_TEMPLATES.length },
          { value: "GROUPS", label: isBn ? "প্রাপক গ্রুপ" : "Distribution Groups", count: db.distributionGroups.length },
        ]}
      />

      {tab === "TEMPLATES" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {LETTER_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <FileText className="size-4.5" />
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
          ))}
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
        onOpenChange={setCreateGroupOpen}
        title={isBn ? "নতুন প্রাপক গ্রুপ" : "Create Distribution Group"}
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
    </div>
  );
}
