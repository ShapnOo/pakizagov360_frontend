import { useMemo, useState, type FormEvent } from "react";
import { CalendarDays, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { FormSectionCard } from "@/components/shared/form/FormSectionCard";
import { FormRadioGroup } from "@/components/shared/form/FormRadioGroup";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { FormSearchableSelect } from "@/components/shared/form/FormSearchableSelect";
import { FormMultiSelect } from "@/components/shared/form/FormMultiSelect";
import { FormFileUpload } from "@/components/shared/form/FormFileUpload";
import { FormActionBar } from "@/components/shared/form/FormActionBar";
import {
  PriorityBadge,
  type PriorityLevel,
} from "@/components/shared/feedback/PriorityBadge";
import {
  SecurityBadge,
  type SecurityLevel,
} from "@/components/shared/feedback/SecurityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { Printer } from "lucide-react";
import type { DakItem } from "@/modules/e-office/types/eOfficeTypes";
import { toBanglaDate } from "@/lib/formatters/banglaDate";
import {
  PRIORITY_OPTIONS,
  SECURITY_OPTIONS,
} from "@/modules/e-office/constants/eOfficeConstants";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { registerDak } from "@/modules/e-office/services/eOfficeService";
import {
  formatDiaryNumber,
  formatTrackingNumber,
} from "@/modules/e-office/utils/nothiNumberGenerator";
import { calculateDueDateIso } from "@/modules/e-office/utils/slaCalculator";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface RegisterDakPageProps {
  onNavigate: (to: string) => void;
}

export function RegisterDakPage({ onNavigate }: RegisterDakPageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const today = new Date().toISOString().slice(0, 10);

  const [category, setCategory] = useState<"OFFICIAL" | "CITIZEN">("OFFICIAL");
  const [dakType, setDakType] = useState<"ROUTINE" | "APPLICATION" | "GRIEVANCE" | "RTI" | "APPEAL">("ROUTINE");
  const [receiptMode, setReceiptMode] = useState<
    "HAND" | "POST" | "COURIER" | "EMAIL" | "PORTAL" | "D_NOTHI"
  >("POST");
  const [receivedDate, setReceivedDate] = useState(today);
  const [receiptTime, setReceiptTime] = useState(() =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date()),
  );
  const [addressedTo, setAddressedTo] = useState("");
  const [pageCount, setPageCount] = useState("");
  const [rtiOfficer, setRtiOfficer] = useState("");
  const [rtiFeeAmount, setRtiFeeAmount] = useState("");
  const [rtiFeeReceiptNo, setRtiFeeReceiptNo] = useState("");
  const [rtiAppealAuthority, setRtiAppealAuthority] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderDesignation, setSenderDesignation] = useState("");
  const [senderOrg, setSenderOrg] = useState("");
  const [senderContact, setSenderContact] = useState("");
  const [citizenNid, setCitizenNid] = useState("");
  const [enclosureCount, setEnclosureCount] = useState("");
  const [originalRefNo, setOriginalRefNo] = useState("");
  const [originalDate, setOriginalDate] = useState("");
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState<PriorityLevel>("ORDINARY");
  const [securityLevel, setSecurityLevel] = useState<SecurityLevel>("ORDINARY");
  const [isSealed, setIsSealed] = useState(false);
  const [targetSectionId, setTargetSectionId] = useState("");
  const [assignedPostId, setAssignedPostId] = useState("");
  const [ccPostIds, setCcPostIds] = useState<string[]>([]);
  const [primaryFiles, setPrimaryFiles] = useState<File[]>([]);
  const [enclosures, setEnclosures] = useState<File[]>([]);
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedAckDak, setSavedAckDak] = useState<{ dak: DakItem; redirect: string } | null>(null);
  const [dupConfirmForward, setDupConfirmForward] = useState<boolean | null>(null);

  const duplicateRefDak = useMemo(() => {
    const ref = originalRefNo.trim().toLowerCase();
    if (!ref) return undefined;
    return db.daks.find((d) => d.originalRefNo?.toLowerCase() === ref);
  }, [db.daks, originalRefNo]);

  const dueDate = useMemo(() => {
    if (dakType === "RTI") {
      const dt = new Date(`${receivedDate}T00:00:00Z`);
      dt.setUTCDate(dt.getUTCDate() + 28); // ~20 working days under RTI Act 2009
      return dt.toISOString().slice(0, 10);
    }
    return calculateDueDateIso(receivedDate, priority);
  }, [dakType, receivedDate, priority]);
  const banglaDate = useMemo(() => toBanglaDate(receivedDate), [receivedDate]);
  const previewDiaryNo = useMemo(
    () => formatDiaryNumber(new Date().getFullYear(), db.numbering.nextDakSerial),
    [db.numbering.nextDakSerial],
  );
  const previewTrackingNo = useMemo(
    () => formatTrackingNumber(new Date().getFullYear(), db.numbering.nextDakSerial),
    [db.numbering.nextDakSerial],
  );

  const sectionOptions = useMemo(
    () =>
      db.organogram
        .filter((o) => o.level === "SECTION")
        .map((o) => ({
          value: o.id,
          label: isBn ? o.nameBn : o.nameEn,
          sublabel: `Code: ${o.codeSegment}`,
        })),
    [db.organogram, isBn],
  );

  const postOptions = useMemo(
    () =>
      db.postHolders.map((p) => ({
        value: p.postId,
        label: isBn ? `${p.nameBn} (${p.designationBn})` : `${p.nameEn} (${p.designationEn})`,
        sublabel: isBn ? p.sectionNameBn : p.sectionNameEn,
      })),
    [db.postHolders, isBn],
  );

  const actor = useMemo(
    () =>
      db.postHolders.find((p) => p.postId === profile.postId) || db.postHolders[0],
    [db.postHolders, profile.postId],
  );

  const submitForm = async (forwardImmediately: boolean, skipDupCheck = false) => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোলের ডাক নিবন্ধনের অনুমতি নেই।" : "Read-only role: Auditors cannot register Dak.");
      return;
    }
    const nextErrors: Record<string, string> = {};
    if (receivedDate > today) {
      nextErrors.receivedDate = isBn
        ? "প্রাপ্তির তারিখ ভবিষ্যতের হতে পারবে না।"
        : "Received date cannot be in the future.";
    }
    if (!senderName.trim()) {
      nextErrors.senderName = isBn ? "প্রেরকের নাম আবশ্যক।" : "Sender name is required.";
    }
    if (!senderOrg.trim()) {
      nextErrors.senderOrg = isBn ? "প্রেরক অফিস/ঠিকানা আবশ্যক।" : "Sender organization is required.";
    }
    if (subject.trim().length < 5) {
      nextErrors.subject = isBn ? "বিষয় কমপক্ষে ৫ অক্ষরের হতে হবে।" : "Subject must be at least 5 characters.";
    }
    const nidClean = citizenNid.replace(/[\s-]/g, "");
    if (nidClean && !/^\d{10}$|^\d{13}$|^\d{17}$/.test(nidClean)) {
      nextErrors.citizenNid = isBn
        ? "NID অবশ্যই ১০, ১৩ অথবা ১৭ সংখ্যার হতে হবে।"
        : "NID must be exactly 10, 13, or 17 digits.";
    }
    const contact = senderContact.trim();
    if (category === "CITIZEN" && !contact) {
      nextErrors.senderContact = isBn
        ? "নাগরিক ডাকের জন্য মোবাইল বা ইমেইল আবশ্যক।"
        : "Mobile or email is required for Citizen Dak.";
    } else if (contact) {
      const normalized = contact.replace(/[-\s]/g, "");
      const isPhone = /^(\+?88)?01[3-9]\d{8}$/.test(normalized);
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
      if (!isPhone && !isEmail) {
        nextErrors.senderContact = isBn
          ? "সঠিক বাংলাদেশি মোবাইল নম্বর (01XXXXXXXXX) অথবা ইমেইল লিখুন।"
          : "Enter a valid BD mobile number (01XXXXXXXXX) or email address.";
      }
    }
    if (forwardImmediately && !assignedPostId) {
      nextErrors.assignedPostId = isBn
        ? "সরাসরি প্রেরণের জন্য প্রাপক কর্মকর্তা নির্বাচন করুন।"
        : "Select a recipient officer to forward immediately.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error(Object.values(nextErrors)[0]);
      window.setTimeout(() => {
        const el = document.querySelector<HTMLElement>('[aria-invalid="true"], input[aria-invalid="true"]');
        el?.focus();
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 30);
      return;
    }
    if (!skipDupCheck && duplicateRefDak) {
      setDupConfirmForward(forwardImmediately);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await registerDak(
        {
          category,
          dakType,
          receiptMode,
          receivedDate,
          receiptTime: receiptTime || undefined,
          addressedTo: addressedTo.trim() || undefined,
          receivedBy: actor.nameEn,
          pageCount: pageCount ? Number(pageCount) : undefined,
          senderName: senderName.trim(),
          senderDesignation: senderDesignation.trim() || undefined,
          senderOrg: senderOrg.trim(),
          senderContact: senderContact.trim() || undefined,
          citizenNid: citizenNid.trim() || undefined,
          enclosureCount: enclosureCount ? Number(enclosureCount) : enclosures.length,
          rtiOfficer: dakType === "RTI" ? rtiOfficer.trim() || undefined : undefined,
          rtiFeeAmount: dakType === "RTI" ? rtiFeeAmount.trim() || undefined : undefined,
          rtiFeeReceiptNo: dakType === "RTI" ? rtiFeeReceiptNo.trim() || undefined : undefined,
          rtiAppealAuthority: dakType === "RTI" ? rtiAppealAuthority.trim() || undefined : undefined,
          originalRefNo: originalRefNo.trim() || undefined,
          originalDate: originalDate || undefined,
          subject: subject.trim(),
          priority,
          securityLevel,
          isSealed,
          status: forwardImmediately ? "IN_PROGRESS" : "UNASSIGNED",
          sectionId: targetSectionId || undefined,
          assignedPostId: forwardImmediately ? assignedPostId : undefined,
          ccPostIds,
          dueDate,
          remarks: remarks.trim() || undefined,
          attachments: [...primaryFiles, ...enclosures].map((f, i) => ({
            id: `att-${Date.now()}-${i}`,
            name: f.name,
            mimeType: f.type || "application/pdf",
            sizeBytes: f.size,
            url: typeof URL !== "undefined" ? URL.createObjectURL(f) : "#mock-pdf",
            uploadedByPostId: actor.postId,
            uploadedAt: new Date().toISOString(),
          })),
        },
        actor,
      );

      toast.success(
        created.trackingNo
          ? isBn
            ? `ডাক নিবন্ধিত: ${created.diaryNo} • ট্র্যাকিং আইডি: ${created.trackingNo}`
            : `Dak registered: ${created.diaryNo} • Tracking ID: ${created.trackingNo}`
          : isBn
            ? `ডাক নিবন্ধিত হয়েছে: ${created.diaryNo}`
            : `Dak registered successfully: ${created.diaryNo}`,
      );
      setSavedAckDak({
        dak: created,
        redirect: forwardImmediately ? "/e-office/my-desk/inbox" : "/e-office/dak/unassigned",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitForm(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "ডাক ব্যবস্থাপনা" : "Dak Management" },
          { label: isBn ? "ডাক নিবন্ধন" : "Register Dak" },
        ]}
        statPills={[
          { label: isBn ? "ডায়েরি নং" : "Next Diary", value: previewDiaryNo, tone: "primary" },
        ]}
      />

      {activeRole === "AUD" && (
        <div className="rounded-lg border border-warning/35 bg-warning/10 px-4 py-3 text-xs font-semibold text-foreground">
          {isBn
            ? "শুধু পাঠযোগ্য মোড: Viewer / Auditor রোল নতুন ডাক নিবন্ধন করতে পারবেন না।"
            : "Read-Only Mode: Viewer / Auditor role cannot register new Dak."}
        </div>
      )}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols: 3-Step Form */}
        <div className="xl:col-span-8 space-y-5">
          <FormSectionCard
            stepNumber={1}
            title={isBn ? "ডাকের উৎস ও তথ্য" : "Dak Source & Metadata"}
            description={
              isBn
                ? "প্রেরক, প্রাপ্তির মাধ্যম এবং মূল পত্রের বিবরণ লিখুন"
                : "Capture sender details, receipt mode, and original reference"
            }
          >
            <FormRadioGroup
              label={isBn ? "ডাকের ধরন" : "Dak Category"}
              name="category"
              required
              value={category}
              onChange={(v) => setCategory(v as "OFFICIAL" | "CITIZEN")}
              colSpan={2}
              options={[
                { value: "OFFICIAL", label: isBn ? "দাপ্তরিক ডাক (Official)" : "Official Dak" },
                { value: "CITIZEN", label: isBn ? "নাগরিক ডাক (Citizen)" : "Citizen Dak" },
              ]}
            />
            <FormSelect
              label={isBn ? "প্রাপ্তির মাধ্যম" : "Receipt Medium"}
              required
              value={receiptMode}
              onChange={(e) => setReceiptMode(e.target.value as typeof receiptMode)}
              options={[
                { value: "HAND", label: isBn ? "হাতে প্রাপ্ত" : "By Hand" },
                { value: "POST", label: isBn ? "ডাকযোগে" : "Post" },
                { value: "COURIER", label: isBn ? "কুরিয়ার" : "Courier" },
                { value: "EMAIL", label: isBn ? "ই-মেইল" : "Email" },
                { value: "PORTAL", label: isBn ? "নাগরিক পোর্টাল" : "Citizen Portal" },
                { value: "D_NOTHI", label: isBn ? "ডি-নথি" : "D-Nothi" },
              ]}
            />
            <FormDateField
              label={isBn ? "প্রাপ্তির তারিখ" : "Receipt Date"}
              required
              max={today}
              value={receivedDate}
              error={errors.receivedDate}
              banglaDatePreview={isBn ? `বঙ্গাব্দ: ${banglaDate}` : undefined}
              onChange={(e) => {
                setReceivedDate(e.target.value);
                if (errors.receivedDate) setErrors((p) => ({ ...p, receivedDate: "" }));
              }}
            />
            <FormInput
              label={isBn ? "প্রাপ্তির সময় (ঢাকা)" : "Receipt Time (BST)"}
              type="time"
              value={receiptTime}
              onChange={(e) => setReceiptTime(e.target.value)}
            />
            <FormInput
              label={isBn ? "যার বরাবরে প্রেরিত (Addressed To)" : "Addressed To (By-Name / Post)"}
              value={addressedTo}
              onChange={(e) => setAddressedTo(e.target.value)}
              placeholder={isBn ? "যেমন: সচিব / যুগ্মসচিব (প্রশাসন)" : "e.g. Secretary / Joint Secretary (Admin)"}
            />
            <FormInput
              label={isBn ? "পৃষ্ঠা সংখ্যা" : "Total Page Count"}
              type="number"
              min={1}
              value={pageCount}
              onChange={(e) => setPageCount(e.target.value)}
              placeholder="1"
            />
            <FormInput
              label={isBn ? "প্রেরকের নাম" : "Sender Name"}
              required
              value={senderName}
              error={errors.senderName}
              onChange={(e) => {
                setSenderName(e.target.value);
                if (errors.senderName) setErrors((p) => ({ ...p, senderName: "" }));
              }}
              placeholder={isBn ? "যেমন: মোঃ আনোয়ারুল হক" : "e.g. Md. Anwarul Haque"}
            />
            <FormInput
              label={isBn ? "প্রেরক অফিস / ঠিকানা" : "Sender Organization / Address"}
              required
              value={senderOrg}
              error={errors.senderOrg}
              onChange={(e) => {
                setSenderOrg(e.target.value);
                if (errors.senderOrg) setErrors((p) => ({ ...p, senderOrg: "" }));
              }}
              placeholder={isBn ? "যেমন: অর্থ মন্ত্রণালয়" : "e.g. Ministry of Finance"}
            />
            <FormInput
              label={isBn ? "মোবাইল / ই-মেইল" : "Sender Mobile / Email"}
              required={category === "CITIZEN"}
              value={senderContact}
              error={errors.senderContact}
              onChange={(e) => {
                setSenderContact(e.target.value);
                if (errors.senderContact) setErrors((p) => ({ ...p, senderContact: "" }));
              }}
              placeholder="01711-XXXXXX / email@gov.bd"
            />
            <FormInput
              label={isBn ? "মূল পত্রের স্মারক নং" : "Original Letter Ref No"}
              value={originalRefNo}
              onChange={(e) => setOriginalRefNo(e.target.value)}
              placeholder="07.00.0000.104.20..."
              error={
                duplicateRefDak
                  ? isBn
                    ? `সতর্কতা: এই স্মারক ইতোমধ্যে ${duplicateRefDak.diaryNo}-এ নিবন্ধিত আছে।`
                    : `Warning: ref already registered under ${duplicateRefDak.diaryNo}.`
                  : undefined
              }
            />
            <FormDateField
              label={isBn ? "মূল পত্রের তারিখ" : "Original Letter Date"}
              value={originalDate}
              onChange={(e) => setOriginalDate(e.target.value)}
            />
            <FormSelect
              label={isBn ? "ডাকের ধরন (RTI সহ)" : "Dak Type (incl. RTI)"}
              value={dakType}
              onChange={(e) =>
                setDakType(
                  e.target.value as "ROUTINE" | "APPLICATION" | "GRIEVANCE" | "RTI" | "APPEAL",
                )
              }
              options={[
                { value: "ROUTINE", label: isBn ? "সাধারণ / রুটিন" : "Routine Correspondence" },
                { value: "APPLICATION", label: isBn ? "আবেদন" : "Application" },
                { value: "GRIEVANCE", label: isBn ? "অভিযোগ" : "Grievance" },
                { value: "RTI", label: isBn ? "তথ্য অধিকার (RTI — ২০ কার্যদিবস)" : "RTI Request (20 working days SLA)" },
                { value: "APPEAL", label: isBn ? "আপিল" : "Appeal" },
              ]}
            />
            <FormInput
              label={isBn ? "প্রেরকের পদবি (ঐচ্ছিক)" : "Sender Designation (Optional)"}
              value={senderDesignation}
              onChange={(e) => setSenderDesignation(e.target.value)}
              placeholder={isBn ? "যেমন: উপসচিব" : "e.g. Deputy Secretary"}
            />
            <FormInput
              label={isBn ? "নাগরিক NID (ঐচ্ছিক)" : "Citizen NID (Optional)"}
              value={citizenNid}
              error={errors.citizenNid}
              onChange={(e) => {
                setCitizenNid(e.target.value);
                if (errors.citizenNid) setErrors((p) => ({ ...p, citizenNid: "" }));
              }}
              placeholder="10 / 13 / 17 digits"
            />
            <FormInput
              label={isBn ? "সংযুক্তির সংখ্যা" : "Enclosure Count"}
              type="number"
              min={0}
              value={enclosureCount}
              error={
                enclosureCount !== "" && Number(enclosureCount) !== enclosures.length
                  ? isBn
                    ? `উল্লিখিত সংযুক্তি (${enclosureCount}) ও আপলোডকৃত ফাইল (${enclosures.length}) মেলেনি।`
                    : `Mismatch: declared ${enclosureCount} enclosure(s), uploaded ${enclosures.length}.`
                  : undefined
              }
              onChange={(e) => setEnclosureCount(e.target.value)}
              placeholder="0"
            />
            {dakType === "RTI" && (
              <>
                <FormInput
                  label={isBn ? "তথ্য অধিকার দায়িত্বপ্রাপ্ত কর্মকর্তা (RTI Officer)" : "RTI Designated Officer"}
                  value={rtiOfficer}
                  onChange={(e) => setRtiOfficer(e.target.value)}
                  placeholder={isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তার নাম/পদবি" : "Designated Information Officer"}
                />
                <FormInput
                  label={isBn ? "আপিল কর্তৃপক্ষ (RTI)" : "RTI Appellate Authority"}
                  value={rtiAppealAuthority}
                  onChange={(e) => setRtiAppealAuthority(e.target.value)}
                  placeholder={isBn ? "আপিল কর্তৃপক্ষের পদবি" : "Appellate Authority"}
                />
                <FormInput
                  label={isBn ? "RTI ফি (টাকা)" : "RTI Fee Amount (BDT)"}
                  value={rtiFeeAmount}
                  onChange={(e) => setRtiFeeAmount(e.target.value)}
                  placeholder="e.g. 20"
                />
                <FormInput
                  label={isBn ? "ফি চালান / রসিদ নং" : "Fee Challan / Receipt No"}
                  value={rtiFeeReceiptNo}
                  onChange={(e) => setRtiFeeReceiptNo(e.target.value)}
                  placeholder="e.g. TR-2026-441"
                />
              </>
            )}
          </FormSectionCard>

          <FormSectionCard
            stepNumber={2}
            title={isBn ? "বিষয়, শ্রেণিবিন্যাস ও প্রাপক" : "Subject, Classification & Routing"}
            description={
              isBn
                ? "অগ্রাধিকার, গোপনীয়তা ও সংশ্লিষ্ট শাখা নির্বাচন করুন"
                : "Set SLA priority, security clearance, and desk assignment"
            }
          >
            <FormTextarea
              label={isBn ? "বিষয়" : "Subject"}
              required
              colSpan={2}
              value={subject}
              error={errors.subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors((p) => ({ ...p, subject: "" }));
              }}
              placeholder={isBn ? "পত্রের সংক্ষিপ্ত বিষয় লিখুন..." : "Enter concise subject of the Dak..."}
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
            <label className="md:col-span-2 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-muted/30 border border-border/75 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Lock className="size-4 text-warning shrink-0" />
                <div>
                  <div className="text-xs font-bold text-foreground">
                    {isBn ? "বন্ধ খাম / গোপনীয় (Sealed Dak)" : "Sealed / By-Name Envelope"}
                  </div>
                  <div className="text-[10.5px] text-muted-foreground">
                    {isBn
                      ? "সক্রিয় করলে রেজিস্ট্রি ডেস্ক সংযুক্তির প্রিভিউ দেখতে পারবে না।"
                      : "Masks attachment preview from Registry until opened by the recipient officer."}
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isSealed}
                onChange={(e) => setIsSealed(e.target.checked)}
                className="size-4 accent-primary cursor-pointer"
              />
            </label>
            <FormSearchableSelect
              label={isBn ? "সংশ্লিষ্ট শাখা" : "Target Section"}
              value={targetSectionId}
              onChange={setTargetSectionId}
              options={sectionOptions}
            />
            <FormSearchableSelect
              label={isBn ? "প্রাপক কর্মকর্তা (ঐচ্ছিক)" : "Assign To Officer (Optional)"}
              value={assignedPostId}
              error={errors.assignedPostId}
              onChange={(val) => {
                setAssignedPostId(val);
                if (errors.assignedPostId) setErrors((p) => ({ ...p, assignedPostId: "" }));
              }}
              options={postOptions}
            />
            <FormMultiSelect
              label={isBn ? "অনুলিপি (CC)" : "Copy To (CC)"}
              values={ccPostIds}
              onChange={setCcPostIds}
              options={postOptions}
              colSpan={2}
            />
          </FormSectionCard>

          <FormSectionCard
            stepNumber={3}
            title={isBn ? "স্ক্যান কপি ও সংযুক্তি" : "Scanned Document & Attachments"}
          >
            <FormFileUpload
              label={isBn ? "মূল পত্রের স্ক্যান কপি" : "Primary Scanned Copy"}
              files={primaryFiles}
              onChange={setPrimaryFiles}
              colSpan={2}
            />
            {primaryFiles.length === 0 && (
              <div className="md:col-span-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                {isBn
                  ? "সতর্কতা: মূল পত্রের স্ক্যান কপি এখনো সংযুক্ত করা হয়নি।"
                  : "Heads up: No primary scanned copy attached yet."}
              </div>
            )}
            <FormFileUpload
              label={isBn ? "অতিরিক্ত সংযুক্তি" : "Supporting Enclosures"}
              files={enclosures}
              onChange={setEnclosures}
              multiple
              colSpan={2}
            />
            <FormTextarea
              label={isBn ? "রেজিস্ট্রি মন্তব্য" : "Registry Remarks"}
              colSpan={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={isBn ? "প্রাপক ডেস্কের জন্য সংক্ষিপ্ত নির্দেশনা..." : "Short note for receiving desk..."}
            />
          </FormSectionCard>

          {activeRole !== "AUD" && (
            <FormActionBar
              onCancel={() => onNavigate("/e-office/dak/unassigned")}
              submitLabel={isBn ? "অবন্টিত তালিকায় সংরক্ষণ" : "Save to Unassigned"}
              secondarySubmitLabel={isBn ? "সংরক্ষণ ও সরাসরি প্রেরণ" : "Save & Forward Immediately"}
              onSecondarySubmit={() => void submitForm(true)}
              isSubmitting={isSubmitting}
            />
          )}
        </div>

        {/* Right 4 Cols: Live Diary & Ack Slip Preview */}
        <aside className="xl:col-span-4 xl:sticky xl:top-20 space-y-4">
          <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
            <div
              className="h-[3px]"
              style={{ background: "var(--gradient-primary)" }}
            />
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-border/70">
                <img
                  src="/images/bangladesh-gov-logo.png"
                  alt="Bangladesh Government"
                  className="size-10 object-contain shrink-0"
                />
                <div className="min-w-0 leading-tight">
                  <div className="text-[11px] font-extrabold text-foreground truncate">
                    {isBn ? "ডাক প্রাপ্তিস্বীকার স্লিপ (প্রিভিউ)" : "Dak Acknowledgement Slip"}
                  </div>
                  <div className="text-[9.5px] text-muted-foreground font-semibold">
                    {isBn ? "জনপ্রশাসন মন্ত্রণালয় • কেন্দ্রীয় রেজিস্ট্রি" : "Central Registry • Live Preview"}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-semibold">Diary No</span>
                  <span className="font-extrabold text-primary tabular-nums">{previewDiaryNo}</span>
                </div>
                {category === "CITIZEN" && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground font-semibold">Citizen Tracking</span>
                    <span className="font-extrabold text-success tabular-nums">{previewTrackingNo}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-semibold">
                    {isBn ? "তারিখ (খ্রিস্টাব্দ)" : "Date (Gregorian)"}
                  </span>
                  <span className="font-bold text-foreground tabular-nums">{receivedDate}</span>
                </div>
                {isBn && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground font-semibold">তারিখ (বঙ্গাব্দ)</span>
                    <span className="font-bold text-foreground">{banglaDate}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-border/60">
                  <span className="text-muted-foreground font-semibold inline-flex items-center gap-1">
                    <CalendarDays className="size-3 text-primary" />
                    SLA Deadline
                  </span>
                  <span className="font-extrabold text-destructive tabular-nums">{dueDate}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <PriorityBadge priority={priority} language={language} />
                <SecurityBadge level={securityLevel} language={language} />
                {isSealed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 text-amber-700 dark:text-warning px-2 py-0.5 text-[10px] font-bold">
                    <Lock className="size-2.5" />
                    Sealed
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-muted/35 border border-border/60 p-3 text-[11px] space-y-1">
                <div className="font-bold text-foreground truncate">
                  {isSealed && activeRole !== "ADMIN" && activeRole !== "SUPER_ADMIN"
                    ? isBn
                      ? "সিলকৃত / গোপনীয় ডাক"
                      : "Sealed / Confidential Correspondence"
                    : subject.trim() || (isBn ? "ডাকের বিষয় এখানে দেখা যাবে..." : "Subject preview will appear here...")}
                </div>
                <div className="text-muted-foreground truncate">
                  {isSealed && activeRole !== "ADMIN" && activeRole !== "SUPER_ADMIN"
                    ? isBn
                      ? "সীমিত প্রবেশাধিকার"
                      : "Restricted Sender"
                    : `${senderName.trim() || "Sender"} • ${senderOrg.trim() || "Organization"}`}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] text-success font-semibold">
                <ShieldCheck className="size-3.5 shrink-0" />
                <span>
                  {isBn
                    ? "নিবন্ধনের সাথে সাথে অডিট লগ তৈরি হবে।"
                    : "Immutable audit entry generated on save."}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={dupConfirmForward !== null}
        onOpenChange={(o) => !o && setDupConfirmForward(null)}
        title={isBn ? "সম্ভাব্য ডুপ্লিকেট স্মারক পাওয়া গেছে" : "Possible Duplicate Reference Detected"}
        description={
          duplicateRefDak
            ? isBn
              ? `স্মারক নং "${originalRefNo}" ইতোমধ্যে ${duplicateRefDak.diaryNo}-এ নিবন্ধিত আছে। তবুও কি নতুন ডাক নিবন্ধন করবেন?`
              : `Reference "${originalRefNo}" is already registered under ${duplicateRefDak.diaryNo}. Do you still want to proceed?`
            : undefined
        }
        confirmLabel={isBn ? "হ্যাঁ, নিবন্ধন করুন" : "Proceed & Register"}
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          const fwd = Boolean(dupConfirmForward);
          setDupConfirmForward(null);
          void submitForm(fwd, true);
        }}
      />

      <ViewModal
        open={Boolean(savedAckDak)}
        onOpenChange={(o) => {
          if (!o && savedAckDak) {
            const dest = savedAckDak.redirect;
            setSavedAckDak(null);
            onNavigate(dest);
          }
        }}
        title={isBn ? "প্রাপ্তিস্বীকার স্লিপ প্রস্তুত" : "Dak Registered — Acknowledgement Slip"}
        subtitle={savedAckDak ? `${savedAckDak.dak.diaryNo}${savedAckDak.dak.trackingNo ? ` • ${savedAckDak.dak.trackingNo}` : ""}` : undefined}
        size="lg"
        footer={
          savedAckDak && (
            <>
              <button
                type="button"
                onClick={() => {
                  const dest = savedAckDak.redirect;
                  setSavedAckDak(null);
                  onNavigate(dest);
                }}
                className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "তালিকায় যান" : "Go to Queue"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5" />
                <span>{isBn ? "স্লিপ প্রিন্ট করুন" : "Print Slip"}</span>
              </button>
            </>
          )
        }
      >
        {savedAckDak && (() => {
          const d = savedAckDak.dak;
          const masked = d.isSealed && activeRole !== "ADMIN" && activeRole !== "SUPER_ADMIN";
          return (
            <div className="ack-slip-printable rounded-lg border border-border p-6 space-y-5 bg-white text-slate-900">
              <div className="text-center space-y-1.5 border-b border-slate-200 pb-4">
                <img src="/images/bangladesh-gov-logo.png" alt="BD Gov" className="size-14 mx-auto object-contain" />
                <div className="text-sm font-extrabold">
                  {isBn ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার" : "Government of the People's Republic of Bangladesh"}
                </div>
                <div className="text-[11px] font-semibold text-slate-600">
                  {isBn
                    ? `${db.letterhead?.ministryBn || "জনপ্রশাসন মন্ত্রণালয়"} • ${db.letterhead?.wingBn || "কেন্দ্রীয় রেজিস্ট্রি"}`
                    : `${db.letterhead?.ministryEn || "Ministry of Public Administration"} • ${db.letterhead?.wingEn || "Central Registry"}`}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-md bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[9.5px] uppercase font-bold text-slate-500 block">{isBn ? "ডায়েরি নং" : "Diary No"}</span>
                  <strong className="text-blue-700 tabular-nums text-sm">{d.diaryNo}</strong>
                </div>
                <div className="rounded-md bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[9.5px] uppercase font-bold text-slate-500 block">{isBn ? "ট্র্যাকিং আইডি" : "Citizen Tracking ID"}</span>
                  <strong className="text-emerald-700 tabular-nums text-sm">{d.trackingNo || "—"}</strong>
                </div>
                <div><span className="text-slate-500">Received:</span> <strong>{d.receivedDate}</strong></div>
                <div><span className="text-slate-500">SLA Deadline:</span> <strong className="text-red-700">{d.dueDate}</strong></div>
                <div><span className="text-slate-500">Type:</span> <strong>{d.dakType || d.category} • {d.receiptMode.replace(/_/g, " ")}</strong></div>
                <div><span className="text-slate-500">Enclosures:</span> <strong>{typeof d.enclosureCount === "number" ? d.enclosureCount : d.attachments.length}</strong></div>
                <div><span className="text-slate-500">Sender:</span> <strong>{masked ? "Restricted Sender" : d.senderName}</strong></div>
                <div><span className="text-slate-500">Original Ref:</span> <strong>{masked ? "—" : d.originalRefNo || "—"}</strong></div>
                <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                  <span className="text-slate-500 block mb-0.5">Subject:</span>
                  <strong className="text-slate-900">{masked ? "Sealed / Confidential Correspondence" : d.subject}</strong>
                </div>
              </div>
            </div>
          );
        })()}
      </ViewModal>
    </form>
  );
}
