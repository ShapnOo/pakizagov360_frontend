import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { StatusPill } from "@/components/shared/feedback/StatusPill";
import { PriorityBadge } from "@/components/shared/feedback/PriorityBadge";
import { FormSearchableSelect } from "@/components/shared/form/FormSearchableSelect";
import { FormMultiSelect } from "@/components/shared/form/FormMultiSelect";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { forwardDak } from "@/modules/e-office/services/eOfficeService";
import type { DakItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface DakForwardModalProps {
  dak: DakItem | null;
  onClose: () => void;
  onForwarded?: () => void;
}

export function DakForwardModal({
  dak,
  onClose,
  onForwarded,
}: DakForwardModalProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const actor =
    db.postHolders.find((p) => p.postId === profile.postId) || db.postHolders[0];
  const recipientOptions = db.postHolders.filter((p) => p.postId !== actor.postId);

  const [toPostId, setToPostId] = useState("");
  const [markingType, setMarkingType] = useState<"ACTION" | "INFO" | "OPINION" | "RECORD">("ACTION");
  const [dueDate, setDueDate] = useState("");
  const [ccPostIds, setCcPostIds] = useState<string[]>([]);
  const [instruction, setInstruction] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (dak) {
      setToPostId("");
      setMarkingType("ACTION");
      setDueDate("");
      setCcPostIds([]);
      setInstruction("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dak?.id, activeRole]);

  const quickInstructions = isBn
    ? [
        "বিধি মোতাবেক ব্যবস্থা নিন।",
        "নথিতে উপস্থাপন করুন।",
        "মতামত দিন।",
      ]
    : [
        "Take necessary action as per rules.",
        "Put up in Nothi.",
        "Please provide your opinion.",
      ];

  const handleSubmit = async () => {
    if (!dak) return;
    if (dak.status === "CLOSED" || dak.status === "NO_ACTION") {
      toast.error(isBn ? "বন্ধ ডাক প্রেরণ করা যাবে না।" : "Cannot forward a closed Dak.");
      return;
    }
    if (dak.status === "IN_NOTHI") {
      toast.error(
        isBn
          ? "এই ডাকটি নথিতে যুক্ত আছে — সংশ্লিষ্ট নথি থেকে প্রেরণ করুন।"
          : "This Dak is already in a Nothi — forward via its linked Nothi.",
      );
      return;
    }
    if (!toPostId) {
      toast.error(isBn ? "প্রাপক কর্মকর্তা নির্বাচন করুন।" : "Please select a recipient officer.");
      return;
    }
    if (toPostId === actor.postId) {
      toast.error(isBn ? "নিজেকে ডাক প্রেরণ করা যাবে না।" : "Cannot forward a Dak to yourself.");
      return;
    }
    if (!instruction.trim()) {
      toast.error(isBn ? "প্রেরণের নির্দেশনা লিখুন।" : "Please enter an action instruction.");
      return;
    }

    const target = findPostHolder(toPostId);
    if (!target) return;

    setSubmitting(true);
    try {
      const metaTags = [
        `[${markingType}]`,
        dueDate ? `Due: ${dueDate}` : "",
        ccPostIds.length > 0 ? `CC: ${ccPostIds.length}` : "",
      ].filter(Boolean).join(" ");
      const res = await forwardDak(
        dak.id,
        target,
        actor,
        `${metaTags} ${instruction.trim()}`.trim(),
      );
      if (!res.ok) {
        toast.error(res.error || (isBn ? "ডাক প্রেরণ করা যায়নি।" : "Cannot forward Dak."));
        return;
      }
      toast.success(
        isBn
          ? `ডাক প্রেরিত হয়েছে: ${target.nameBn}`
          : `Dak forwarded to ${target.nameEn}`,
      );
      onForwarded?.();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ViewModal
      open={Boolean(dak)}
      onOpenChange={(open) => !open && onClose()}
      eyebrow={
        isBn
          ? "ডাক প্রেরণ ও বণ্টন • কেন্দ্রীয় রেজিস্ট্রি"
          : "Forward / Assign Dak • Official Routing"
      }
      title={dak?.diaryNo || ""}
      subtitle={dak?.subject}
      badge={dak ? <StatusPill status={dak.status} language={language} /> : undefined}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
          >
            {isBn ? "বাতিল" : "Cancel"}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="h-9 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Send className="size-3.5" />
            <span>
              {submitting
                ? isBn
                  ? "প্রেরণ হচ্ছে..."
                  : "Forwarding..."
                : isBn
                  ? "প্রেরণ করুন"
                  : "Forward Dak"}
            </span>
          </button>
        </>
      }
    >
      {dak && (
        <div className="space-y-4">
          <div className="rounded-lg bg-card border border-border/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-muted-foreground">
              {isBn ? "প্রেরক:" : "Sender:"}{" "}
              <strong className="text-foreground">{dak.senderName}</strong> ({dak.senderOrg})
            </div>
            <PriorityBadge priority={dak.priority} language={language} />
          </div>

          <FormSearchableSelect
            label={isBn ? "প্রাপক কর্মকর্তা / পদবি" : "Forward To (Officer / Post)"}
            required
            value={toPostId}
            onChange={setToPostId}
            options={recipientOptions.map((p) => ({
              value: p.postId,
              label: isBn
                ? `${p.nameBn} (${p.designationBn})`
                : `${p.nameEn} (${p.designationEn})`,
              sublabel: isBn ? p.sectionNameBn : p.sectionNameEn,
            }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label={isBn ? "মার্কিং ধরন" : "Marking Type"}
              value={markingType}
              onChange={(e) => setMarkingType(e.target.value as typeof markingType)}
              options={[
                { value: "ACTION", label: isBn ? "ব্যবস্থা গ্রহণের জন্য" : "For Action" },
                { value: "INFO", label: isBn ? "অবগতির জন্য" : "For Information" },
                { value: "OPINION", label: isBn ? "মতামতের জন্য" : "For Opinion" },
                { value: "RECORD", label: isBn ? "নথিজাতের জন্য" : "For Record" },
              ]}
            />
            <FormDateField
              label={isBn ? "নির্ধারিত সময়সীমা (ঐচ্ছিক)" : "Target Due Date (Optional)"}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <FormMultiSelect
            label={isBn ? "অনুলিপি (CC — ঐচ্ছিক)" : "Copy To (CC — Optional)"}
            values={ccPostIds}
            onChange={setCcPostIds}
            options={recipientOptions.map((p) => ({
              value: p.postId,
              label: isBn ? `${p.nameBn} (${p.designationBn})` : `${p.nameEn} (${p.designationEn})`,
              sublabel: isBn ? p.sectionNameBn : p.sectionNameEn,
            }))}
          />

          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              {isBn ? "দ্রুত নির্দেশনা" : "Quick Instructions"}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quickInstructions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() =>
                    setInstruction((prev) => (prev.trim() ? `${prev.trim()} ${q}` : q))
                  }
                  className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10.5px] font-semibold hover:bg-primary/20 cursor-pointer transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <FormTextarea
            label={isBn ? "প্রেরণের নির্দেশনা" : "Action Instruction"}
            required
            colSpan={1}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder={
              isBn
                ? "প্রাপক কর্মকর্তার জন্য নির্দেশনা লিখুন..."
                : "Write routing remark for the receiving officer..."
            }
          />
        </div>
      )}
    </ViewModal>
  );
}
