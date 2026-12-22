import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, Printer, Save, Send, Users, X } from "lucide-react";
import { toast } from "sonner";
import { FormSectionCard } from "@/components/shared/form/FormSectionCard";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormRadioGroup } from "@/components/shared/form/FormRadioGroup";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { toBanglaDate } from "@/lib/formatters/banglaDate";
import { POTRO_TYPE_OPTIONS } from "@/modules/e-office/constants/eOfficeConstants";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { issuePotroJari } from "@/modules/e-office/services/eOfficeService";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import { getApproverChainStep, resolveApprovalChain } from "@/modules/e-office/utils/delegation";
import type { PotroItem, PotroRecipient, PotroType } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface PotroEditorPageProps {
  potroId?: string | null;
  onNavigate: (to: string) => void;
}

export function PotroEditorPage({ potroId, onNavigate }: PotroEditorPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const existing = useMemo(
    () => (potroId && potroId !== "new" ? db.potros.find((p) => p.id === potroId) : undefined),
    [db.potros, potroId],
  );

  const queryParams = useMemo(() => {
    if (typeof window === "undefined") return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const templatePreset = useMemo(() => {
    const tpl = queryParams.get("template");
    if (!tpl) return null;
    const custom = (db.letterTemplates || []).find((t) => t.id === tpl);
    if (custom) {
      return {
        potroType: custom.type,
        subject: language === "bn" ? custom.nameBn : custom.nameEn,
        body: language === "bn" ? custom.bodyBn : custom.bodyEn,
      };
    }
    if (tpl === "tpl-2") {
      return {
        potroType: "OFFICE_ORDER" as PotroType,
        subject: "Office Order — Duty / Transfer Notification",
        body: "In the interest of public service, the following officer(s) are hereby assigned/transferred with immediate effect.",
      };
    }
    if (tpl === "tpl-3") {
      return {
        potroType: "REMINDER" as PotroType,
        subject: "Reminder: Action Required on Previous Memo",
        body: "With reference to the previous memo cited above, the requested compliance report has not yet been received. Kindly expedite.",
      };
    }
    if (tpl === "tpl-1") {
      return {
        potroType: "OFFICIAL_LETTER" as PotroType,
        subject: "Official Correspondence",
        body: "With reference to the subject mentioned above, the matter is submitted herewith for kind consideration and necessary action as per rules.",
      };
    }
    return null;
  }, [queryParams]);

  const initialNothiId = existing?.nothiId || queryParams.get("nothiId") || "";
  const isReadOnlyRole = activeRole === "AUD";
  const isLockedIssued =
    isReadOnlyRole ||
    existing?.status === "ISSUED" ||
    existing?.status === "APPROVED_AWAITING_JARI";

  const [nothiId, setNothiId] = useState(initialNothiId);
  const draftStorageKey = `gov360_potro_draft_${potroId || "new"}`;
  const savedDraft = useMemo(() => {
    if (typeof window === "undefined" || isLockedIssued) return null;
    try {
      const raw = sessionStorage.getItem(draftStorageKey);
      return raw
        ? (JSON.parse(raw) as {
            subject?: string;
            referenceText?: string;
            bodyText?: string;
            signatoryPostId?: string;
            approverPostId?: string;
            potroType?: PotroType;
            docLang?: "en" | "bn";
            recipientsTo?: PotroRecipient[];
            recipientsCc?: PotroRecipient[];
          })
        : null;
    } catch {
      return null;
    }
  }, [draftStorageKey, isLockedIssued]);

  const [potroType, setPotroType] = useState<PotroType>(
    savedDraft?.potroType || existing?.potroType || templatePreset?.potroType || "OFFICIAL_LETTER",
  );
  const [docLang, setDocLang] = useState<"en" | "bn">(
    savedDraft?.docLang || existing?.language || language,
  );

  const [subject, setSubject] = useState(
    savedDraft?.subject || existing?.subject || templatePreset?.subject || "",
  );
  const [referenceText, setReferenceText] = useState(
    savedDraft?.referenceText || existing?.referenceText || "",
  );
  const [bodyText, setBodyText] = useState(
    savedDraft?.bodyText ||
      existing?.bodyHtml.replace(/<\/?p>/g, "") ||
      templatePreset?.body ||
      "",
  );

  const [signatoryPostId, setSignatoryPostId] = useState(
    savedDraft?.signatoryPostId || existing?.signatoryPostId || "",
  );
  const [approverPostId, setApproverPostId] = useState(
    savedDraft?.approverPostId || existing?.approverPostId || "",
  );
  const [expectedReplyDate, setExpectedReplyDate] = useState(existing?.expectedReplyDate || "");
  const [enclosureNames, setEnclosureNames] = useState<string[]>(existing?.enclosureNames || []);
  const [recipientsTo, setRecipientsTo] = useState<PotroRecipient[]>(
    savedDraft?.recipientsTo || existing?.recipientsTo || [],
  );
  const [recipientsCc, setRecipientsCc] = useState<PotroRecipient[]>(
    savedDraft?.recipientsCc || existing?.recipientsCc || [],
  );

  useEffect(() => {
    if (typeof window === "undefined" || isLockedIssued) return;
    if (
      subject ||
      referenceText ||
      bodyText ||
      signatoryPostId ||
      approverPostId ||
      recipientsTo.length > 0 ||
      recipientsCc.length > 0
    ) {
      sessionStorage.setItem(
        draftStorageKey,
        JSON.stringify({
          subject,
          referenceText,
          bodyText,
          signatoryPostId,
          approverPostId,
          potroType,
          docLang,
          recipientsTo,
          recipientsCc,
        }),
      );
    }
  }, [
    approverPostId,
    bodyText,
    docLang,
    draftStorageKey,
    isLockedIssued,
    potroType,
    recipientsCc,
    recipientsTo,
    referenceText,
    signatoryPostId,
    subject,
  ]);
  const [recName, setRecName] = useState("");
  const [recOrg, setRecOrg] = useState("");
  const [recType, setRecType] = useState<"TO" | "CC">("TO");
  const [confirmJariOpen, setConfirmJariOpen] = useState(false);
  const canJari =
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    activeRole === "AUTH" ||
    activeRole === "SO";

  const handleAddRecipient = () => {
    if (!recName.trim() || !recOrg.trim()) {
      toast.error(isBn ? "প্রাপকের নাম ও দপ্তর লিখুন।" : "Enter recipient name and organization.");
      return;
    }
    const entry: PotroRecipient = {
      id: `rec-${Date.now()}`,
      name: recName.trim(),
      organization: recOrg.trim(),
      type: recType,
    };
    if (recType === "TO") setRecipientsTo((prev) => [...prev, entry]);
    else setRecipientsCc((prev) => [...prev, entry]);
    setRecName("");
    setRecOrg("");
  };

  const linkedNothi = db.nothis.find((n) => n.id === nothiId);
  const matchedChain = resolveApprovalChain(db.approvalChains, "POTRO", linkedNothi?.priority);
  const chainApprover = getApproverChainStep(matchedChain?.steps);
  const signatory = findPostHolder(signatoryPostId);

  useEffect(() => {
    if (
      !existing &&
      !approverPostId &&
      chainApprover?.postId &&
      chainApprover.postId !== profile.postId
    ) {
      setApproverPostId(chainApprover.postId);
    }
  }, [approverPostId, chainApprover?.postId, existing, profile.postId]);
  const actor =
    db.postHolders.find((p) => p.postId === profile.postId) || db.postHolders[0];

  const addGroupToRecipients = (groupId: string, type: "TO" | "CC") => {
    const group = db.distributionGroups.find((g) => g.id === groupId);
    if (!group) return;
    const mapped: PotroRecipient[] = group.members.map((m, idx) => ({
      ...m,
      id: `${group.id}-${idx}-${Date.now()}`,
      type,
    }));
    if (type === "TO") setRecipientsTo((prev) => [...prev, ...mapped]);
    else setRecipientsCc((prev) => [...prev, ...mapped]);
    toast.success(`Added ${group.members.length} recipients from ${group.nameEn}.`);
  };

  const persistPotro = (nextStatus: PotroItem["status"]): PotroItem => {
    const id = existing?.id || `potro-${Date.now()}`;
    const record: PotroItem = {
      id,
      nothiId,
      nothiNo: linkedNothi?.nothiNo || "UNLINKED",
      smarokNo: existing?.smarokNo,
      potroType,
      language: docLang,
      subject: subject.trim() || "Untitled Official Letter",
      referenceText: referenceText.trim() || undefined,
      bodyHtml: `<p>${bodyText.trim().replace(/\n/g, "</p><p>")}</p>`,
      recipientsTo,
      recipientsCc,
      signatoryPostId,
      approverPostId: approverPostId || undefined,
      chainSnapshot: existing?.chainSnapshot || matchedChain?.steps.map((s) => ({ ...s })),
      attachmentIds: existing?.attachmentIds || [],
      status: nextStatus,
      version: (existing?.version || 0) + 1,
      issueDateIso: existing?.issueDateIso,
      issueDateBangla: existing?.issueDateBangla,
      expectedReplyDate: expectedReplyDate || undefined,
      enclosureNames: enclosureNames.length > 0 ? enclosureNames : undefined,
      remindersSent: existing?.remindersSent || 0,
      readByPostIds: existing?.readByPostIds || [],
      dispatchLogs: existing?.dispatchLogs || [],
      createdByPostId: existing?.createdByPostId || actor.postId,
      updatedAt: new Date().toISOString(),
    };

    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          potros: existing
            ? curr.potros.map((p) => (p.id === id ? record : p))
            : [record, ...curr.potros],
        },
        {
          actorUserId: actor.userId,
          actorPostId: actor.postId,
          actorName: actor.nameEn,
          actorDesignation: actor.designationEn,
          action: existing ? "POTRO_UPDATED" : "POTRO_CREATED",
          entityType: "POTRO",
          entityRef: record.nothiNo,
          summary: `Saved Potro (${nextStatus}) v${record.version}.`,
        },
      ),
    );
    return record;
  };

  const handleSave = (status: PotroItem["status"], redirect: string) => {
    if (!nothiId || !linkedNothi) {
      toast.error(isBn ? "সংশ্লিষ্ট নথি নির্বাচন করা আবশ্যক।" : "Please link a Nothi before saving.");
      return;
    }
    if (!subject.trim()) {
      toast.error(isBn ? "পত্রের বিষয় লিখুন।" : "Please enter a subject.");
      return;
    }
    if (status === "AWAITING_APPROVAL") {
      if (!signatoryPostId) {
        toast.error(isBn ? "স্বাক্ষরকারী কর্মকর্তা নির্বাচন করুন।" : "Please select a signatory officer.");
        return;
      }
      if (!approverPostId) {
        toast.error(isBn ? "অনুমোদনকারী কর্মকর্তা (Approver Routing) নির্বাচন করুন।" : "Please select an Approving Authority for routing.");
        return;
      }
      if (approverPostId === actor.postId) {
        toast.error(
          isBn
            ? "নিজেকে অনুমোদনকারী হিসেবে নির্বাচন করা যাবে না।"
            : "Self-routing blocked: you cannot route your own draft to yourself for approval.",
        );
        return;
      }
      if (!bodyText.trim()) {
        toast.error(isBn ? "পত্রের মূল বক্তব্য খালি রাখা যাবে না।" : "Letter body cannot be empty.");
        return;
      }
      if (recipientsTo.length === 0) {
        toast.error(
          isBn ? "কমপক্ষে একজন প্রাপক (To) যোগ করুন।" : "Add at least one primary recipient (To).",
        );
        return;
      }
    }
    persistPotro(status);
    if (typeof window !== "undefined") sessionStorage.removeItem(draftStorageKey);
    toast.success(
      isBn ? "পত্র সংরক্ষিত হয়েছে।" : `Potro saved (${status.replace(/_/g, " ")}).`,
    );
    onNavigate(redirect);
  };

  const handleIssueNow = async () => {
    if (!canJari) {
      toast.error(
        isBn
          ? "আপনার রোলের পত্রজারি করার অনুমতি নেই।"
          : "Your role is not authorized to issue (Jari) official letters.",
      );
      return;
    }
    if (!existing || existing.status !== "APPROVED_AWAITING_JARI") {
      toast.error(
        isBn
          ? "জারির আগে অবশ্যই অনুমোদন নিতে হবে।"
          : "Draft must be approved before issuing (Jari).",
      );
      return;
    }
    const issued = await issuePotroJari(existing.id, actor);
    if (issued) {
      toast.success(`Potro issued: ${issued.smarokNo}`);
      onNavigate("/e-office/potro/issued");
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div data-print-hide className="rounded-2xl bg-card border border-border/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("/e-office/potro/drafts")}
            className="size-8 rounded-lg bg-muted hover:bg-muted/80 grid place-items-center cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div>
            <h2 className="text-sm font-extrabold text-foreground">
              {existing
                ? isBn
                  ? "পত্র সম্পাদনা (A4 প্রিভিউ)"
                  : "Edit Potro & Live A4 Preview"
                : isBn
                  ? "নতুন খসড়া পত্র তৈরি"
                  : "New Draft Potro & Live A4 Preview"}
            </h2>
            <p className="text-[10.5px] text-muted-foreground">
              {isBn
                ? `ভার্সন v${(existing?.version || 0) + 1}`
                : `Draft revision v${(existing?.version || 0) + 1} • Auto-formatted government letterhead`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="size-3.5 text-primary" />
            <span>{isBn ? "প্রিন্ট A4" : "Print A4"}</span>
          </button>
          {!isLockedIssued && (
            <>
              <button
                type="button"
                onClick={() => handleSave("DRAFT", "/e-office/potro/drafts")}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="size-3.5" />
                <span>{isBn ? "খসড়া সংরক্ষণ" : "Save Draft"}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSave("AWAITING_APPROVAL", "/e-office/potro/awaiting-approval")}
                className="h-9 px-3.5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="size-3.5" />
                <span>{isBn ? "অনুমোদনের জন্য পাঠান" : "Submit for Approval"}</span>
              </button>
            </>
          )}
          {existing?.status === "APPROVED_AWAITING_JARI" && (
            <button
              type="button"
              disabled={!canJari}
              onClick={() => setConfirmJariOpen(true)}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Send className="size-3.5" />
              <span>{isBn ? "পত্রজারি করুন" : "Issue (Jari)"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Editor (7) + Live A4 Letterhead Preview (5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div data-print-hide className="xl:col-span-7 space-y-4">
          <FormSectionCard
            stepNumber={1}
            title={isBn ? "পত্রের তথ্য ও ধরন" : "Letter Metadata & Classification"}
          >
            {isLockedIssued && (
              <div className="md:col-span-2 rounded-lg border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-xs font-semibold text-foreground">
                {isReadOnlyRole
                  ? isBn
                    ? "শুধু পাঠযোগ্য মোড: Viewer / Auditor রোল পত্র সম্পাদনা বা সংরক্ষণ করতে পারবেন না।"
                    : "Read-Only Mode: Viewer / Auditor role cannot create, edit, or submit official letters."
                  : isBn
                    ? "এই পত্রটি ইতোমধ্যে জারি করা হয়েছে (অপরিবর্তনীয়)।"
                    : "This letter has already been issued (Smarok assigned) and is locked as read-only."}
              </div>
            )}
            <FormSelect
              label={isBn ? "সংশ্লিষ্ট নথি" : "Linked Nothi"}
              required
              disabled={isLockedIssued}
              value={nothiId}
              onChange={(e) => setNothiId(e.target.value)}
              options={db.nothis.map((n) => ({
                value: n.id,
                label: `${n.nothiNo} — ${n.subject.slice(0, 32)}`,
              }))}
            />
            <FormSelect
              label={isBn ? "পত্রের ধরন" : "Potro Type"}
              required
              disabled={isLockedIssued}
              value={potroType}
              onChange={(e) => setPotroType(e.target.value as PotroType)}
              options={POTRO_TYPE_OPTIONS.map((t) => ({
                value: t.value,
                label: isBn ? t.labelBn : t.labelEn,
              }))}
            />
            <FormRadioGroup
              label={isBn ? "পত্রের ভাষা" : "Letter Language"}
              name="docLang"
              value={docLang}
              onChange={(v) => !isLockedIssued && setDocLang(v as "en" | "bn")}
              colSpan={2}
              options={[
                { value: "en", label: "English" },
                { value: "bn", label: "বাংলা" },
              ]}
            />
            <FormInput
              label={isBn ? "বিষয়" : "Subject"}
              required
              disabled={isLockedIssued}
              colSpan={2}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isBn ? "পত্রের বিষয় লিখুন..." : "Enter official letter subject..."}
            />
            <FormInput
              label={isBn ? "সূত্র (ঐচ্ছিক)" : "Reference (Optional)"}
              disabled={isLockedIssued}
              colSpan={2}
              value={referenceText}
              onChange={(e) => setReferenceText(e.target.value)}
              placeholder="Prior memo reference number & date"
            />
          </FormSectionCard>

          <FormSectionCard
            stepNumber={2}
            title={isBn ? "মূল বক্তব্য ও স্বাক্ষরকারী" : "Letter Body & Signatory"}
          >
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                {isBn ? "পত্রের মূল অংশ" : "Letter Body"} <span className="text-destructive">*</span>
              </label>
              <textarea
                value={bodyText}
                disabled={isLockedIssued}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full min-h-40 p-3.5 rounded-lg bg-muted/20 border border-border/80 focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/20 outline-none text-xs font-medium leading-relaxed text-foreground resize-y disabled:opacity-65"
              />
            </div>

            <FormSelect
              label={isBn ? "স্বাক্ষরকারী কর্মকর্তা" : "Signatory"}
              required
              disabled={isLockedIssued}
              value={signatoryPostId}
              onChange={(e) => setSignatoryPostId(e.target.value)}
              options={db.postHolders
                .filter((p) => p.role !== "REG" && p.role !== "AUD")
                .map((p) => ({
                  value: p.postId,
                  label: `${p.nameEn} (${p.designationEn})`,
                }))}
            />
            <FormSelect
              label={
                chainApprover
                  ? isBn
                    ? "অনুমোদনকারী (চেইন থেকে)"
                    : "Route to Approver (Chain Suggested)"
                  : isBn
                    ? "অনুমোদনকারী (Approver Routing)"
                    : "Route to Approver"
              }
              required
              disabled={isLockedIssued}
              value={approverPostId}
              onChange={(e) => setApproverPostId(e.target.value)}
              options={db.postHolders
                .filter((p) => p.postId !== actor.postId && p.role !== "REG" && p.role !== "AUD")
                .map((p) => ({
                  value: p.postId,
                  label: `${p.nameEn} (${p.designationEn})${
                    chainApprover?.postId === p.postId
                      ? isBn ? " ★ চেইন অনুমোদনকারী" : " ★ Chain Approver"
                      : ""
                  }`,
                }))}
            />
            <FormDateField
              label={isBn ? "জবাবের শেষ তারিখ (ঐচ্ছিক)" : "Expected Reply Date (Optional)"}
              disabled={isLockedIssued}
              colSpan={2}
              value={expectedReplyDate}
              onChange={(e) => setExpectedReplyDate(e.target.value)}
            />
            {!isLockedIssued && (
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  {isBn ? "সংযুক্তি / এনক্লোজার (ঐচ্ছিক)" : "Enclosures / Attachments (Optional)"}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer">
                    <Plus className="size-3.5 text-primary" />
                    <span>{isBn ? "ফাইল যোগ করুন" : "Add Enclosure"}</span>
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const names = Array.from(e.target.files || []).map((f) => f.name);
                        if (names.length > 0) setEnclosureNames((prev) => [...prev, ...names]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {enclosureNames.map((name, i) => (
                    <span
                      key={`${name}-${i}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/10 text-primary text-[11px] font-semibold"
                    >
                      {name}
                      <button
                        type="button"
                        onClick={() => setEnclosureNames((prev) => prev.filter((_, idx) => idx !== i))}
                        className="hover:text-destructive cursor-pointer"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </FormSectionCard>

          <FormSectionCard
            stepNumber={3}
            title={isBn ? "প্রাপক ও অনুলিপি গ্রুপ" : "Recipients (To / CC) & Distribution Groups"}
          >
            {!isLockedIssued && (
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-4">
                  <input
                    value={recName}
                    onChange={(e) => setRecName(e.target.value)}
                    placeholder={isBn ? "প্রাপকের নাম / পদবি" : "Recipient name / designation"}
                    className="w-full h-9 px-3 rounded-lg bg-muted/20 border border-border/80 text-xs outline-none focus:border-primary"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    value={recOrg}
                    onChange={(e) => setRecOrg(e.target.value)}
                    placeholder={isBn ? "দপ্তর / ঠিকানা" : "Organization / office"}
                    className="w-full h-9 px-3 rounded-lg bg-muted/20 border border-border/80 text-xs outline-none focus:border-primary"
                  />
                </div>
                <div className="sm:col-span-2">
                  <select
                    value={recType}
                    onChange={(e) => setRecType(e.target.value as "TO" | "CC")}
                    className="w-full h-9 px-2 rounded-lg bg-muted/20 border border-border/80 text-xs font-bold outline-none focus:border-primary"
                  >
                    <option value="TO">To</option>
                    <option value="CC">CC</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleAddRecipient}
                    className="w-full h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    <span>{isBn ? "যোগ" : "Add"}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="md:col-span-2 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-muted-foreground inline-flex items-center gap-1">
                <Users className="size-3" />
                {isBn ? "দ্রুত গ্রুপ যোগ করুন:" : "Quick Add Group:"}
              </span>
              {db.distributionGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  disabled={isLockedIssued}
                  onClick={() => addGroupToRecipients(g.id, "CC")}
                  className="px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                >
                  + {isBn ? g.nameBn : g.nameEn} ({g.members.length})
                </button>
              ))}
            </div>

            <div className="md:col-span-2 space-y-1.5 text-[11px]">
              <strong className="text-foreground block">To ({recipientsTo.length}):</strong>
              <div className="flex flex-wrap gap-1.5">
                {recipientsTo.length === 0 ? (
                  <span className="text-muted-foreground">{isBn ? "কেউ যোগ করা হয়নি" : "None added yet"}</span>
                ) : (
                  recipientsTo.map((r) => (
                    <span key={r.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/10 text-primary font-semibold">
                      {r.name} — {r.organization}
                      {!isLockedIssued && (
                        <button type="button" onClick={() => setRecipientsTo((prev) => prev.filter((x) => x.id !== r.id))} className="hover:text-destructive cursor-pointer">
                          <X className="size-3" />
                        </button>
                      )}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="md:col-span-2 space-y-1.5 text-[11px]">
              <strong className="text-foreground block">CC ({recipientsCc.length}):</strong>
              <div className="flex flex-wrap gap-1.5">
                {recipientsCc.length === 0 ? (
                  <span className="text-muted-foreground">{isBn ? "কেউ যোগ করা হয়নি" : "None"}</span>
                ) : (
                  recipientsCc.map((r) => (
                    <span key={r.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted text-foreground font-semibold">
                      {r.name} — {r.organization}
                      {!isLockedIssued && (
                        <button type="button" onClick={() => setRecipientsCc((prev) => prev.filter((x) => x.id !== r.id))} className="hover:text-destructive cursor-pointer">
                          <X className="size-3" />
                        </button>
                      )}
                    </span>
                  ))
                )}
              </div>
            </div>
          </FormSectionCard>
        </div>

        {/* Right 5 Cols: Live A4 Government Letterhead Preview */}
        <section className="xl:col-span-5 xl:sticky xl:top-20">
          <div className="a4-printable rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-md p-6 sm:p-8 space-y-5 text-[11.5px] min-h-[600px] flex flex-col">
            {existing?.status !== "ISSUED" && (
              <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-center text-[10px] font-extrabold uppercase tracking-widest text-amber-900">
                {docLang === "bn"
                  ? "খসড়া — এখনো জারি করা হয়নি"
                  : `DRAFT • ${(existing?.status || "DRAFT").replace(/_/g, " ")} — NOT YET ISSUED`}
              </div>
            )}
            <div className="text-center space-y-1 border-b border-slate-200 pb-4">
              <img
                src="/images/bangladesh-gov-logo.png"
                alt="Bangladesh Government"
                className="size-13 mx-auto object-contain"
              />
              <div className="text-[13px] font-extrabold text-slate-900">
                {docLang === "bn"
                  ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার"
                  : "Government of the People's Republic of Bangladesh"}
              </div>
              <div className="text-[11px] font-semibold text-slate-600">
                {docLang === "bn"
                  ? `${db.letterhead?.ministryBn || "জনপ্রশাসন মন্ত্রণালয়"} • ${db.letterhead?.wingBn || "প্রশাসন-১ শাখা"}`
                  : `${db.letterhead?.ministryEn || "Ministry of Public Administration"} • ${db.letterhead?.wingEn || "Administration-1 Section"}`}
              </div>
            </div>

            <div className="flex justify-between gap-2 text-[10.5px] text-slate-700">
              <div>
                <strong>{docLang === "bn" ? "স্মারক নং:" : "Memo No:"}</strong>{" "}
                <span className="tabular-nums">
                  {existing?.smarokNo || (linkedNothi ? `${linkedNothi.nothiNo}.XXX` : "[Select Nothi]")}
                </span>
              </div>
              <div className="text-right tabular-nums">
                {existing?.issueDateIso ? (
                  <>
                    {docLang === "bn" && (
                      <div>{existing.issueDateBangla || toBanglaDate(existing.issueDateIso)}</div>
                    )}
                    <div>{existing.issueDateIso}</div>
                  </>
                ) : (
                  <div className="italic text-slate-500">
                    {docLang === "bn" ? "অজারিকৃত / খসড়া" : "Unissued / Draft"}
                  </div>
                )}
              </div>
            </div>

            {recipientsTo.length > 0 && (
              <div className="text-[10.5px] text-slate-700 space-y-0.5 pt-1">
                <div className="font-bold text-slate-900">
                  {docLang === "bn" ? "প্রাপক:" : "To:"}
                </div>
                {recipientsTo.map((r) => (
                  <div key={r.id}>
                    {r.name}
                    {r.organization ? `, ${r.organization}` : ""}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <div>
                <strong>{docLang === "bn" ? "বিষয়:" : "Subject:"}</strong>{" "}
                <span className="font-semibold">{subject || "Official Letter Subject"}</span>
              </div>
              {existing?.attachmentIds && existing.attachmentIds.length > 0 && (
                <div className="text-[10.5px] text-slate-600">
                  <strong>{docLang === "bn" ? "সংযুক্তি:" : "Enclosure:"}</strong>{" "}
                  {existing.attachmentIds.length} {docLang === "bn" ? "টি" : "file(s)"}
                </div>
              )}
              {referenceText && (
                <div>
                  <strong>{docLang === "bn" ? "সূত্র:" : "Reference:"}</strong> {referenceText}
                </div>
              )}
            </div>

            <p className="leading-relaxed whitespace-pre-wrap flex-1 text-slate-800">
              {bodyText}
            </p>

            {enclosureNames.length > 0 && (
              <div className="text-[10.5px] text-slate-700 pt-2">
                <strong className="text-slate-900">
                  {docLang === "bn" ? "সংযুক্তি:" : "Enclosures:"}
                </strong>{" "}
                {enclosureNames.join(", ")}
              </div>
            )}

            <div className="pt-8 flex justify-end">
              <div className="text-center w-52 space-y-0.5">
                <div className="border-t border-slate-400 pt-1.5 font-extrabold text-slate-900">
                  {signatory ? (docLang === "bn" ? signatory.nameBn : signatory.nameEn) : "Signatory"}
                </div>
                <div className="text-[10px] text-slate-600">
                  {signatory ? (docLang === "bn" ? signatory.designationBn : signatory.designationEn) : ""}
                </div>
              </div>
            </div>

            {recipientsCc.length > 0 && (
              <div className="pt-4 border-t border-slate-200 text-[10px] text-slate-600 space-y-1">
                <div className="font-bold text-slate-800">
                  {docLang === "bn" ? "অনুলিপি:" : "Copy for kind information:"}
                </div>
                <ol className="list-decimal list-inside space-y-0.5">
                  {recipientsCc.map((r) => (
                    <li key={r.id}>{r.name} — {r.organization}</li>
                  ))}
                </ol>
              </div>
            )}
            <PrintMetaFooter classification={existing?.status || "DRAFT"} />
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmJariOpen}
        onOpenChange={setConfirmJariOpen}
        title={isBn ? "পত্রজারি (স্মারক নম্বর বরাদ্দ) নিশ্চিত করুন" : "Confirm Issuing Letter (Jari)"}
        description={
          existing
            ? isBn
              ? `"${existing.subject}" পত্রটিতে চূড়ান্ত স্মারক নম্বর বরাদ্দ হয়ে লক হয়ে যাবে।`
              : `A sequential Smarok number will be permanently assigned to "${existing.subject}" and the letter will become immutable.`
            : undefined
        }
        confirmLabel={isBn ? "হ্যাঁ, জারি করুন" : "Yes, Issue (Jari)"}
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          setConfirmJariOpen(false);
          void handleIssueNow();
        }}
      />
    </div>
  );
}
