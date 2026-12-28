import { useMemo, useState, type FormEvent } from "react";
import { Copy, FolderKanban } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { FormSectionCard } from "@/components/shared/form/FormSectionCard";
import { FormRadioGroup } from "@/components/shared/form/FormRadioGroup";
import { FormSearchableSelect } from "@/components/shared/form/FormSearchableSelect";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormMultiSelect } from "@/components/shared/form/FormMultiSelect";
import { FormActionBar } from "@/components/shared/form/FormActionBar";
import type { PriorityLevel } from "@/components/shared/feedback/PriorityBadge";
import type { SecurityLevel } from "@/components/shared/feedback/SecurityBadge";
import {
  PRIORITY_OPTIONS,
  SECURITY_OPTIONS,
  SUBJECT_CODES,
} from "@/modules/e-office/constants/eOfficeConstants";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { createNothi } from "@/modules/e-office/services/eOfficeService";
import { formatNothiNumber } from "@/modules/e-office/utils/nothiNumberGenerator";
import { isDakMaskedForUser } from "@/modules/e-office/utils/delegation";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface CreateNothiPageProps {
  onNavigate: (to: string) => void;
}

export function CreateNothiPage({ onNavigate }: CreateNothiPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const initialDak = useMemo(() => {
    if (typeof window === "undefined") return undefined;
    const dakId = new URLSearchParams(window.location.search).get("dakId");
    return dakId ? db.daks.find((d) => d.id === dakId) : undefined;
  }, [db.daks]);

  const [nothiType, setNothiType] = useState<"MAIN" | "PART">("MAIN");
  const [parentNothiId, setParentNothiId] = useState("");
  const [sectionId, setSectionId] = useState(initialDak?.sectionId || "");
  const [subjectCode, setSubjectCode] = useState("");
  const [subject, setSubject] = useState(initialDak?.subject || "");
  const [priority, setPriority] = useState<PriorityLevel>(initialDak?.priority || "ORDINARY");
  const [securityLevel, setSecurityLevel] = useState<SecurityLevel>(
    initialDak?.securityLevel || "ORDINARY",
  );
  const [linkedDakIds, setLinkedDakIds] = useState<string[]>(
    initialDak ? [initialDak.id] : [],
  );
  const [guardFileIds, setGuardFileIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedSection = db.organogram.find((o) => o.id === sectionId);
  const sectionCode = selectedSection?.codeSegment || "XX";

  const livePreviewNo = useMemo(() => {
    if (nothiType === "PART" && parentNothiId) {
      const parent = db.nothis.find((n) => n.id === parentNothiId);
      if (parent) {
        const partCount = db.nothis.filter((n) => n.parentNothiId === parent.id).length;
        return `${parent.nothiNo}(Part-${partCount + 1})`;
      }
    }
    return formatNothiNumber(
      db.numbering,
      sectionCode,
      subjectCode || "XX",
      db.numbering.nextNothiSerial,
    );
  }, [nothiType, parentNothiId, db.nothis, db.numbering, sectionCode, subjectCode]);

  const actor =
    db.postHolders.find((p) => p.postId === profile.postId) || db.postHolders[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোলের নথি তৈরির অনুমতি নেই।" : "Read-only role: Auditors cannot create Nothi.");
      return;
    }
    const nextErrors: Record<string, string> = {};
    if (!sectionId) nextErrors.sectionId = isBn ? "সংশ্লিষ্ট শাখা নির্বাচন করুন।" : "Please select a Section.";
    if (!subjectCode) nextErrors.subjectCode = isBn ? "বিষয়ভিত্তিক কোড নির্বাচন করুন।" : "Please select a Subject Classification Code.";
    if (subject.trim().length < 5) nextErrors.subject = isBn ? "নথির বিষয় কমপক্ষে ৫ অক্ষরের হতে হবে।" : "Subject must be at least 5 characters.";
    if (nothiType === "PART" && !parentNothiId) nextErrors.parentNothiId = isBn ? "পার্ট ফাইলের জন্য মূল নথি নির্বাচন করুন।" : "Please select a parent Nothi for Part File.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error(Object.values(nextErrors)[0]);
      window.setTimeout(() => {
        const el = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        el?.focus();
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 30);
      return;
    }
    const ok = await confirm({
      title: isBn ? "নতুন নথি খুলতে নিশ্চিত?" : "Create this new Nothi?",
      confirmLabel: isBn ? "হ্যাঁ, তৈরি করুন" : "Yes, Create Nothi",
    });
    if (!ok) return;
    setIsSubmitting(true);
    try {
      const created = await createNothi(
        {
          nothiType,
          parentNothiId: nothiType === "PART" ? parentNothiId : undefined,
          subject: subject.trim(),
          sectionId,
          subjectCode,
          priority,
          securityLevel,
          linkedDakIds,
          guardFileIds,
        },
        sectionCode,
        actor,
      );
      toast.success(
        isBn
          ? `নতুন নথি তৈরি হয়েছে: ${created.nothiNo}`
          : `Nothi created: ${created.nothiNo}`,
      );
      onNavigate(`/e-office/nothi/${created.id}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "নথি" : "Nothi / File" },
          { label: isBn ? "নতুন নথি তৈরি" : "Create Nothi" },
        ]}
      />

      {/* Live 22-Digit Number Preview Banner */}
      {activeRole === "AUD" && (
        <div className="rounded-lg border border-warning/35 bg-warning/10 px-4 py-3 text-xs font-semibold text-foreground">
          {isBn
            ? "শুধু পাঠযোগ্য মোড: Viewer / Auditor রোল নতুন নথি তৈরি করতে পারবেন না।"
            : "Read-Only Mode: Viewer / Auditor role cannot create new Nothi records."}
        </div>
      )}
      <div className="rounded-2xl bg-card border border-primary/25 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-primary/12 text-primary flex items-center justify-center shrink-0">
            <FolderKanban className="size-5.5" />
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
              {isBn
                ? "২২-ডিজিট ডিজিটাল নথি নম্বর (লাইভ প্রিভিউ)"
                : "22-Digit Digital Nothi Number (Live Preview)"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-primary tabular-nums tracking-tight mt-0.5">
              {livePreviewNo}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(livePreviewNo);
            toast.success(isBn ? "নথি নম্বর কপি হয়েছে।" : "Nothi number copied.");
          }}
          className="h-9 px-3.5 rounded-lg border border-border bg-muted/40 hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Copy className="size-3.5" />
          <span>{isBn ? "কপি করুন" : "Copy"}</span>
        </button>
      </div>

      <FormSectionCard
        stepNumber={1}
        title={isBn ? "নথির ধরন ও শ্রেণিবিন্যাস" : "Nothi Classification & Numbering"}
      >
        <FormRadioGroup
          label={isBn ? "নথির ধরন" : "Nothi Type"}
          name="nothiType"
          required
          value={nothiType}
          onChange={(v) => setNothiType(v as "MAIN" | "PART")}
          colSpan={2}
          options={[
            { value: "MAIN", label: isBn ? "মূল নথি (Main Nothi)" : "Main Nothi" },
            { value: "PART", label: isBn ? "পার্ট ফাইল (Part File)" : "Part File" },
          ]}
        />

        {nothiType === "PART" && (
          <FormSearchableSelect
            label={isBn ? "মূল নথি নির্বাচন করুন" : "Parent Nothi"}
            required
            colSpan={2}
            value={parentNothiId}
            onChange={setParentNothiId}
            options={db.nothis
              .filter((n) => n.nothiType === "MAIN")
              .map((n) => ({ value: n.id, label: n.nothiNo, sublabel: n.subject }))}
          />
        )}

        <FormSearchableSelect
          label={isBn ? "সংশ্লিষ্ট শাখা" : "Section"}
          required
          value={sectionId}
          error={errors.sectionId}
          onChange={(val) => {
            setSectionId(val);
            if (errors.sectionId) setErrors((p) => ({ ...p, sectionId: "" }));
          }}
          options={db.organogram
            .filter((o) => o.level === "SECTION")
            .map((o) => ({
              value: o.id,
              label: isBn ? o.nameBn : o.nameEn,
              sublabel: `Code Segment: ${o.codeSegment}`,
            }))}
        />

        <FormSearchableSelect
          label={isBn ? "বিষয়ভিত্তিক কোড" : "Subject Classification Code"}
          required
          value={subjectCode}
          error={errors.subjectCode}
          onChange={(val) => {
            setSubjectCode(val);
            if (errors.subjectCode) setErrors((p) => ({ ...p, subjectCode: "" }));
          }}
          options={SUBJECT_CODES.map((c) => ({
            value: c.code,
            label: `${c.code} — ${isBn ? c.labelBn : c.labelEn}`,
          }))}
        />

        <FormInput
          label={isBn ? "নথির বিষয়" : "Nothi Subject"}
          required
          colSpan={2}
          value={subject}
          error={errors.subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (errors.subject) setErrors((p) => ({ ...p, subject: "" }));
          }}
          placeholder={isBn ? "নথির পূর্ণাঙ্গ বিষয় লিখুন..." : "Enter clear official subject for this Nothi..."}
        />

        <FormSelect
          label={isBn ? "অগ্রাধিকার" : "Priority"}
          required
          value={priority}
          onChange={(e) => setPriority(e.target.value as PriorityLevel)}
          options={PRIORITY_OPTIONS.map((p) => ({
            value: p.value,
            label: isBn ? p.labelBn : p.labelEn,
          }))}
        />

        <FormSelect
          label={isBn ? "গোপনীয়তা স্তর" : "Security Level"}
          required
          value={securityLevel}
          onChange={(e) => setSecurityLevel(e.target.value as SecurityLevel)}
          options={SECURITY_OPTIONS.map((s) => ({
            value: s.value,
            label: isBn ? s.labelBn : s.labelEn,
          }))}
        />
      </FormSectionCard>

      <FormSectionCard
        stepNumber={2}
        title={isBn ? "প্রাথমিক ডাক ও গার্ড ফাইল সংযুক্তি" : "Link Initial Dak & Guard Files"}
      >
        <FormMultiSelect
          label={isBn ? "সংশ্লিষ্ট ডাক (ঐচ্ছিক)" : "Link Initial Dak (Optional)"}
          values={linkedDakIds}
          onChange={setLinkedDakIds}
          colSpan={2}
          options={db.daks
            .filter((d) => d.status !== "CLOSED")
            .map((d) => {
              const masked = isDakMaskedForUser(d, activeRole, profile.postId);
              return {
                value: d.id,
                label: d.diaryNo,
                sublabel: masked
                  ? isBn
                    ? "সিলকৃত / গোপনীয় ডাক"
                    : "Sealed / Confidential Correspondence"
                  : d.subject,
              };
            })}
        />
        <FormMultiSelect
          label={isBn ? "গার্ড ফাইল / রেফারেন্স (ঐচ্ছিক)" : "Link Guard Files (Optional)"}
          values={guardFileIds}
          onChange={setGuardFileIds}
          colSpan={2}
          options={db.guardFiles.map((g) => ({
            value: g.id,
            label: g.title,
            sublabel: g.referenceNo,
          }))}
        />
      </FormSectionCard>

      {activeRole !== "AUD" && (
        <FormActionBar
          onCancel={() => onNavigate("/e-office/nothi/running")}
          submitLabel={isBn ? "নথি তৈরি ও খুলুন" : "Create & Open Nothi"}
          isSubmitting={isSubmitting}
        />
      )}
    </form>
  );
}
