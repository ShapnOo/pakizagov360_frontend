import { useMemo, useState } from "react";
import { Archive, CheckCircle2, Eye, Flame, Printer } from "lucide-react";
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
import { ConfirmDialog } from "@/components/shared/feedback/ConfirmDialog";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { RETENTION_META } from "@/modules/e-office/constants/eOfficeConstants";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import type {
  ArchiveItem,
  DestructionProposal,
  NothiItem,
  RetentionClass,
} from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type ArchiveMode =
  | "RETENTION"
  | "REVIEW_DISPOSAL"
  | "REGISTER"
  | "DESTRUCTION"
  | "PHYSICAL";

const MODE_META: Record<ArchiveMode, { en: string; bn: string }> = {
  RETENTION: { en: "Retention Categories", bn: "ক/খ/গ/ঘ শ্রেণিবিন্যাস" },
  REVIEW_DISPOSAL: { en: "Due for Review / Disposal", bn: "মেয়াদোত্তীর্ণ পর্যালোচনা" },
  REGISTER: { en: "Archive Register", bn: "আর্কাইভ রেজিস্টার" },
  DESTRUCTION: { en: "Destruction / Weeding (Appendix-12)", bn: "বিনষ্টকরণ (ক্রোড়পত্র-১২)" },
  PHYSICAL: { en: "Physical Records & Peon Book", bn: "ভৌত নথি ও পিয়ন বুক" },
};

interface ArchivePageProps {
  mode: ArchiveMode;
  onNavigate: (to: string) => void;
}

export function ArchivePage({ mode, onNavigate }: ArchivePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const [classifying, setClassifying] = useState<NothiItem | null>(null);
  const [retentionClass, setRetentionClass] = useState<RetentionClass | "">("");
  const [recordRoom, setRecordRoom] = useState("");
  const [almirahNo, setAlmirahNo] = useState("");
  const [shelfNo, setShelfNo] = useState("");
  const [bundleNo, setBundleNo] = useState("");
  const [closingRemarks, setClosingRemarks] = useState("");
  const [legalHold, setLegalHold] = useState(false);
  const [classificationBasis, setClassificationBasis] = useState("");

  const [viewingArchive, setViewingArchive] = useState<ArchiveItem | null>(null);
  const [proposing, setProposing] = useState<ArchiveItem | null>(null);
  const [proposalReason, setProposalReason] = useState("");
  const [proposalMethod, setProposalMethod] = useState<"SHREDDING" | "PULPING" | "INCINERATION" | "DIGITAL_WIPE">("SHREDDING");
  const [proposalWitness, setProposalWitness] = useState("");
  const [approver1PostId, setApprover1PostId] = useState("");
  const [approver2PostId, setApprover2PostId] = useState("");
  const [viewingCert, setViewingCert] = useState<DestructionProposal | null>(null);
  const [confirmingCert, setConfirmingCert] = useState<DestructionProposal | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [issuingFile, setIssuingFile] = useState<ArchiveItem | null>(null);
  const [loanOfficerPostId, setLoanOfficerPostId] = useState("");
  const [loanDueDate, setLoanDueDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const [loanPurpose, setLoanPurpose] = useState("");
  const [returningFile, setReturningFile] = useState<ArchiveItem | null>(null);
  const [returnDate, setReturnDate] = useState(new Date().toISOString().slice(0, 10));
  const [returnReceivedBy, setReturnReceivedBy] = useState(profile.nameEn);
  const [returnCondition, setReturnCondition] = useState<"GOOD" | "FAIR" | "DAMAGED" | "MISSING_PAGES">("GOOD");
  const [returnRemarks, setReturnRemarks] = useState("");

  const closedNothis = useMemo(
    () => db.nothis.filter((n) => n.status === "CLOSED"),
    [db.nothis],
  );

  const filteredClosedNothis = useMemo(
    () =>
      closedNothis.filter((n) => {
        if (filters.sectionId && n.sectionId !== filters.sectionId) return false;
        if (filters.priority && n.priority !== filters.priority) return false;
        if (filters.securityLevel && n.securityLevel !== filters.securityLevel) return false;
        return true;
      }),
    [closedNothis, filters],
  );

  const getRetYears = (cls: RetentionClass): number | null => {
    if (cls === "CLASS_A") return null;
    if (db.retentionYears) return db.retentionYears[cls];
    return RETENTION_META[cls].years;
  };

  const archiveBaseRows = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return mode === "REVIEW_DISPOSAL"
      ? db.archives.filter(
          (a) =>
            a.status === "DUE_FOR_REVIEW" ||
            (a.status === "ARCHIVED" &&
              Boolean(a.disposalReviewDate && a.disposalReviewDate <= todayIso)),
        )
      : db.archives;
  }, [db.archives, mode]);

  const filteredArchives = useMemo(
    () =>
      archiveBaseRows.filter((a) => {
        if (filters.retentionClass && a.retentionClass !== filters.retentionClass) return false;
        if (filters.sectionId && a.sectionId !== filters.sectionId) return false;
        if (filters.recordRoom && a.recordRoom !== filters.recordRoom) return false;
        if (filters.status && a.status !== filters.status) return false;
        return true;
      }),
    [archiveBaseRows, filters],
  );

  const filteredDestructions = useMemo(
    () =>
      db.destructions.filter((d) => {
        if (filters.status && d.status !== filters.status) return false;
        if (filters.proposedBy && d.proposedByPostId !== filters.proposedBy) return false;
        if (filters.fromDate && d.proposedDate < filters.fromDate) return false;
        return true;
      }),
    [db.destructions, filters],
  );

  const recordRooms = useMemo(
    () => Array.from(new Set(db.archives.map((a) => a.recordRoom))),
    [db.archives],
  );

  const handleClassify = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল আর্কাইভ পরিবর্তন করতে পারবেন না।" : "Read-only role: Auditors cannot classify or archive files.");
      return;
    }
    if (!classifying) return;
    if (!retentionClass) {
      toast.error(isBn ? "সংরক্ষণ শ্রেণি নির্বাচন করুন।" : "Please select a Retention Class.");
      return;
    }
    if (!recordRoom.trim() || !almirahNo.trim() || !shelfNo.trim() || !bundleNo.trim()) {
      toast.error(
        isBn
          ? "রেকর্ড রুম, আলমারি, তাক এবং বান্ডেল নম্বর আবশ্যক।"
          : "Record Room, Almirah, Shelf, and Bundle numbers are required.",
      );
      return;
    }
    const configured = db.retentionYears;
    const years =
      retentionClass === "CLASS_A"
        ? null
        : configured
          ? configured[retentionClass]
          : RETENTION_META[retentionClass].years;
    const reviewDate = years
      ? `${new Date().getFullYear() + years}-${new Date().toISOString().slice(5, 10)}`
      : null;

    const entry: ArchiveItem = {
      id: `arc-${Date.now()}`,
      nothiId: classifying.id,
      nothiNo: classifying.nothiNo,
      subject: classifying.subject,
      sectionId: classifying.sectionId,
      closedDate: new Date().toISOString().slice(0, 10),
      retentionClass,
      disposalReviewDate: reviewDate,
      recordRoom,
      almirahNo,
      shelfNo,
      bundleNo,
      status: "ARCHIVED",
      closingRemarks: closingRemarks.trim() || "Classified and archived.",
      legalHold: legalHold || undefined,
      classificationBasis: classificationBasis.trim() || undefined,
    };

    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          archives: [entry, ...curr.archives],
          nothis: curr.nothis.map((n) =>
            n.id === classifying.id ? { ...n, status: "ARCHIVED", retentionClass } : n,
          ),
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "NOTHI_ARCHIVED",
          entityType: "ARCHIVE",
          entityRef: entry.nothiNo,
          summary: `Classified as ${retentionClass} (${recordRoom} / ${almirahNo}).`,
        },
      ),
    );
    toast.success(isBn ? "নথি আর্কাইভে সংরক্ষিত হয়েছে।" : "Nothi classified and archived.");
    setClassifying(null);
    setClosingRemarks("");
    setLegalHold(false);
    setClassificationBasis("");
  };

  const handleProposeDestruction = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল বিনষ্টকরণ প্রস্তাব তৈরি করতে পারবেন না।" : "Read-only role: Auditors cannot propose destruction.");
      return;
    }
    if (!proposing) return;
    if (proposing.legalHold) {
      toast.error(
        isBn
          ? "আইনি স্থগিতাদেশ (Legal Hold) থাকা নথি বিনষ্টের প্রস্তাব করা যাবে না।"
          : "Cannot propose destruction: this file is under active Legal Hold.",
      );
      return;
    }
    if (proposalReason.trim().length < 5) {
      toast.error(
        isBn
          ? "বিনষ্টকরণের কারণ কমপক্ষে ৫ অক্ষর লিখুন।"
          : "Please enter at least 5 characters for the destruction reason.",
      );
      return;
    }
    if (!approver1PostId || !approver2PostId) {
      toast.error(
        isBn
          ? "দুইজন অনুমোদনকারী কর্মকর্তা নির্বাচন করুন।"
          : "Please select both Approver 1 and Approver 2.",
      );
      return;
    }
    if (approver1PostId === approver2PostId) {
      toast.error(
        isBn
          ? "দুইজন অনুমোদনকারী ভিন্ন কর্মকর্তা হতে হবে।"
          : "Approver 1 and Approver 2 must be different officers.",
      );
      return;
    }
    if (approver1PostId === profile.postId || approver2PostId === profile.postId) {
      toast.error(
        isBn
          ? "প্রস্তাবকারী নিজে অনুমোদনকারী হতে পারবেন না।"
          : "Segregation of duties: proposer cannot be selected as an approver.",
      );
      return;
    }
    const prop: DestructionProposal = {
      id: `dest-${Date.now()}`,
      certificateNo: `DEST-${new Date().getFullYear()}-${String(db.destructions.length + 1).padStart(3, "0")}`,
      archivedNothiIds: [proposing.nothiNo],
      proposalReason: proposalReason.trim(),
      batchNo: `B-${new Date().getFullYear()}-${String(db.destructions.length + 1).padStart(2, "0")}`,
      method: proposalMethod,
      witnessName: proposalWitness.trim() || undefined,
      proposedByPostId: profile.postId,
      proposedDate: new Date().toISOString().slice(0, 10),
      approver1PostId,
      approver1Status: "PENDING",
      approver2PostId,
      approver2Status: "PENDING",
      status: "PENDING",
    };

    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          destructions: [prop, ...curr.destructions],
          archives: curr.archives.map((a) =>
            a.id === proposing.id ? { ...a, status: "PROPOSED_DESTRUCTION" } : a,
          ),
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "DESTRUCTION_PROPOSED",
          entityType: "DESTRUCTION",
          entityRef: prop.certificateNo,
          summary: `Proposed destruction for ${proposing.nothiNo}.`,
        },
      ),
    );
    toast.success(isBn ? "বিনষ্টকরণ প্রস্তাব তৈরি হয়েছে।" : `Destruction proposal ${prop.certificateNo} created.`);
    setProposing(null);
    setProposalReason("");
  };

  const handleApproveCert = (cert: DestructionProposal) => {
    if (cert.status === "COMPLETED") return;
    const isSuper = activeRole === "SUPER_ADMIN";

    // Two-step sequential dual approval with strict separate-officer identity checks
    if (cert.approver1Status === "PENDING") {
      if (!isSuper && profile.postId !== cert.approver1PostId) {
        const expected = findPostHolder(cert.approver1PostId);
        toast.error(
          isBn
            ? `১ম অনুমোদনের ক্ষমতা শুধুমাত্র ${expected?.nameBn || "নির্ধারিত কর্মকর্তা"}-এর।`
            : `Only Approver 1 (${expected?.nameEn || cert.approver1PostId}) can sign Step 1.`,
        );
        return;
      }
      updateMockDb((curr) =>
        appendAuditLog(
          {
            ...curr,
            destructions: curr.destructions.map((d) =>
              d.id === cert.id
                ? { ...d, approver1Status: "APPROVED", approver1SignedByPostId: profile.postId }
                : d,
            ),
          },
          {
            actorUserId: profile.userId,
            actorPostId: profile.postId,
            actorName: profile.nameEn,
            actorDesignation: profile.designationEn,
            action: "DESTRUCTION_APPROVER1_OK",
            entityType: "DESTRUCTION",
            entityRef: cert.certificateNo,
            summary: `Step 1 approval recorded for ${cert.certificateNo}.`,
          },
        ),
      );
      toast.success(
        isBn
          ? "১ম অনুমোদন সম্পন্ন — এখন ভিন্ন ২য় অনুমোদনকারীর অপেক্ষায়।"
          : "Approver 1 signed — awaiting distinct Approver 2.",
      );
      return;
    }

    if (cert.approver2Status === "PENDING") {
      if (cert.approver1SignedByPostId && cert.approver1SignedByPostId === profile.postId) {
        toast.error(
          isBn
            ? "একই কর্মকর্তা ১ম ও ২য় উভয় অনুমোদন দিতে পারবেন না (রোল পরিবর্তন করে সাইন করুন)।"
            : "Dual-control violation: the same officer cannot sign both Step 1 and Step 2. Switch role to a distinct Approver 2.",
        );
        return;
      }
      if (!isSuper && profile.postId !== cert.approver2PostId) {
        const expected = findPostHolder(cert.approver2PostId);
        toast.error(
          isBn
            ? `২য় অনুমোদনের ক্ষমতা শুধুমাত্র ${expected?.nameBn || "নির্ধারিত কর্মকর্তা"}-এর।`
            : `Only Approver 2 (${expected?.nameEn || cert.approver2PostId}) can sign Step 2.`,
        );
        return;
      }
      updateMockDb((curr) =>
        appendAuditLog(
          {
            ...curr,
            destructions: curr.destructions.map((d) =>
              d.id === cert.id
                ? {
                    ...d,
                    approver2Status: "APPROVED",
                    approver2SignedByPostId: profile.postId,
                    status: "APPROVED",
                  }
                : d,
            ),
          },
          {
            actorUserId: profile.userId,
            actorPostId: profile.postId,
            actorName: profile.nameEn,
            actorDesignation: profile.designationEn,
            action: "DESTRUCTION_APPROVED",
            entityType: "DESTRUCTION",
            entityRef: cert.certificateNo,
            summary: `Dual approval completed for ${cert.certificateNo}.`,
          },
        ),
      );
      toast.success(
        isBn
          ? "দ্বৈত অনুমোদন সম্পন্ন — এখন বিনষ্ট কার্যকর করা যাবে।"
          : "Dual approval completed — ready to Mark Destroyed.",
      );
      return;
    }

    if (!isSuper && activeRole !== "ADMIN" && activeRole !== "AUTH") {
      toast.error(
        isBn
          ? "চূড়ান্ত বিনষ্টকরণের ক্ষমতা শুধুমাত্র অ্যাডমিন বা অনুমোদনকারী কর্তৃপক্ষের।"
          : "Only Super Admin, Admin, or Approving Authority can execute final destruction.",
      );
      return;
    }
    // Final execution: transition certificate to COMPLETED and linked archives to DESTROYED
    updateMockDb((curr) =>
      appendAuditLog(
        {
          ...curr,
          destructions: curr.destructions.map((d) =>
            d.id === cert.id ? { ...d, status: "COMPLETED" } : d,
          ),
          archives: curr.archives.map((a) =>
            cert.archivedNothiIds.includes(a.id) || cert.archivedNothiIds.includes(a.nothiNo)
              ? { ...a, status: "DESTROYED" }
              : a,
          ),
        },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "DESTRUCTION_COMPLETED",
          entityType: "DESTRUCTION",
          entityRef: cert.certificateNo,
          summary: `Executed record destruction and marked archive items DESTROYED.`,
        },
      ),
    );
    toast.success(
      isBn
        ? "রেকর্ড বিনষ্টকরণ সম্পন্ন (DESTROYED)।"
        : "Records marked DESTROYED & certificate completed.",
    );
  };

  const meta = MODE_META[mode];

  const retentionCols: DataTableColumn<NothiItem>[] = [
    { key: "nothiNo", label: isBn ? "নথি নম্বর" : "Nothi No", accessor: (n) => n.nothiNo, render: (n) => <span className="font-semibold text-primary tabular-nums">{n.nothiNo}</span> },
    { key: "subject", label: isBn ? "বিষয়" : "Subject", accessor: (n) => n.subject, render: (n) => <span className="font-bold text-foreground">{n.subject}</span> },
    { key: "status", label: isBn ? "অবস্থা" : "Status", accessor: (n) => n.status, render: (n) => <StatusPill status={n.status} language={language} /> },
  ];

  const archiveCols: DataTableColumn<ArchiveItem>[] = [
    { key: "nothiNo", label: isBn ? "নথি নম্বর" : "Nothi No", sortable: true, accessor: (a) => a.nothiNo, render: (a) => <span className="font-semibold text-primary tabular-nums">{a.nothiNo}</span> },
    { key: "subject", label: isBn ? "বিষয়" : "Subject", accessor: (a) => a.subject, render: (a) => <span className="font-bold text-foreground block max-w-[260px] truncate">{a.subject}</span> },
    {
      key: "retention",
      label: isBn ? "সংরক্ষণ শ্রেণি" : "Retention Class",
      accessor: (a) => a.retentionClass,
      render: (a) => (
        <span className="px-2 py-0.5 rounded-full bg-info/12 text-info text-[10px] font-bold">
          {isBn ? RETENTION_META[a.retentionClass].labelBn : RETENTION_META[a.retentionClass].labelEn}
        </span>
      ),
    },
    {
      key: "location",
      label: isBn ? "ভৌত অবস্থান" : "Record Room Location",
      accessor: (a) => `${a.recordRoom} ${a.almirahNo}`,
      render: (a) => (
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {a.recordRoom} › {a.almirahNo} › {a.shelfNo} › {a.bundleNo}
        </span>
      ),
    },
    {
      key: "reviewDate",
      label: isBn ? "পর্যালোচনার তারিখ" : "Review Date",
      accessor: (a) => a.disposalReviewDate || "Permanent",
      render: (a) => <span className="tabular-nums font-medium">{a.disposalReviewDate || (isBn ? "চিরস্থায়ী" : "Permanent")}</span>,
    },
    { key: "status", label: isBn ? "অবস্থা" : "Status", accessor: (a) => a.status, render: (a) => <StatusPill status={a.status} language={language} /> },
  ];

  const certCols: DataTableColumn<DestructionProposal>[] = [
    { key: "cert", label: isBn ? "সনদ নং" : "Certificate No", accessor: (d) => d.certificateNo, render: (d) => <span className="font-semibold text-primary tabular-nums">{d.certificateNo}</span> },
    { key: "files", label: isBn ? "নথিসমূহ" : "Nothi Numbers", accessor: (d) => d.archivedNothiIds.join(", "), render: (d) => <span className="font-bold">{d.archivedNothiIds.join(", ")}</span> },
    { key: "date", label: isBn ? "প্রস্তাবের তারিখ" : "Proposed Date", accessor: (d) => d.proposedDate, render: (d) => <span className="tabular-nums text-muted-foreground">{d.proposedDate}</span> },
    {
      key: "approvers",
      label: isBn ? "দ্বৈত অনুমোদন" : "Dual Approval",
      accessor: (d) => d.status,
      render: (d) => (
        <span className="text-[10.5px] font-semibold">
          {d.approver1Status} / {d.approver2Status}
        </span>
      ),
    },
    { key: "status", label: isBn ? "অবস্থা" : "Status", accessor: (d) => d.status, render: (d) => <StatusPill status={d.status} language={language} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "রেকর্ড ও আর্কাইভ" : "Records & Archive" },
          { label: isBn ? meta.bn : meta.en },
        ]}
      />

      {mode === "RETENTION" && (
        <>
          <AdvancedFilterCard
            title={isBn ? "ফিল্টার" : "Filter Closed Files"}
            allLabel={isBn ? "সকল" : "All"}
            resetLabel={isBn ? "রিসেট" : "Clear all"}
            values={filters}
            totalCount={closedNothis.length}
            filteredCount={filteredClosedNothis.length}
            onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => setFilters({})}
            defaultOpen={false}
            fields={[
              {
                key: "sectionId",
                label: isBn ? "শাখা" : "Section",
                type: "select",
                options: db.organogram
                  .filter((o) => o.level === "SECTION")
                  .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn })),
              },
              {
                key: "priority",
                label: isBn ? "অগ্রাধিকার" : "Priority",
                type: "select",
                options: [
                  { value: "TOP_PRIORITY", label: "Top Priority" },
                  { value: "IMMEDIATE", label: "Immediate" },
                  { value: "URGENT", label: "Urgent" },
                  { value: "ORDINARY", label: "Ordinary" },
                ],
              },
              {
                key: "securityLevel",
                label: isBn ? "গোপনীয়তা" : "Security",
                type: "select",
                options: [
                  { value: "ORDINARY", label: "Ordinary" },
                  { value: "RESTRICTED", label: "Restricted" },
                  { value: "CONFIDENTIAL", label: "Confidential" },
                ],
              },
            ]}
          />
          <DataTable
            columns={retentionCols}
            data={filteredClosedNothis}
            exportFilename="archive-retention-queue"
            rowActions={(n) => (
              <DataTableRowActions
                primary={{
                  label: isBn ? "শ্রেণিবিন্যাস করুন" : "Classify & Archive",
                  icon: Archive,
                  onClick: () => {
                    setClassifying(n);
                    setRetentionClass(n.retentionClass || "");
                    setRecordRoom("");
                    setAlmirahNo("");
                    setShelfNo("");
                    setBundleNo("");
                    setClosingRemarks("");
                  },
                }}
              />
            )}
          />
        </>
      )}

      {(mode === "REGISTER" || mode === "REVIEW_DISPOSAL") && (
        <>
          <AdvancedFilterCard
            title={isBn ? "ফিল্টার" : "Filter Archive Records"}
            allLabel={isBn ? "সকল" : "All"}
            resetLabel={isBn ? "রিসেট" : "Clear all"}
            values={filters}
            totalCount={archiveBaseRows.length}
            filteredCount={filteredArchives.length}
            onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => setFilters({})}
            defaultOpen={false}
            fields={[
              {
                key: "retentionClass",
                label: isBn ? "সংরক্ষণ শ্রেণি" : "Retention Class",
                type: "select",
                options: [
                  { value: "CLASS_A", label: "Class A (Permanent)" },
                  { value: "CLASS_B", label: `Class B (${getRetYears("CLASS_B") ?? 12}y)` },
                  { value: "CLASS_C", label: `Class C (${getRetYears("CLASS_C") ?? 5}y)` },
                  { value: "CLASS_D", label: `Class D (${getRetYears("CLASS_D") ?? 3}y)` },
                ],
              },
              {
                key: "sectionId",
                label: isBn ? "শাখা" : "Section",
                type: "select",
                options: db.organogram
                  .filter((o) => o.level === "SECTION")
                  .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn })),
              },
              {
                key: "recordRoom",
                label: isBn ? "রেকর্ড রুম" : "Record Room",
                type: "select",
                options: recordRooms.map((r) => ({ value: r, label: r })),
              },
              {
                key: "status",
                label: isBn ? "অবস্থা" : "Status",
                type: "select",
                options: [
                  { value: "ARCHIVED", label: "Archived" },
                  { value: "DUE_FOR_REVIEW", label: "Due for Review" },
                  { value: "PROPOSED_DESTRUCTION", label: "Proposed Destruction" },
                  { value: "DESTROYED", label: "Destroyed" },
                ],
              },
            ]}
          />
          <DataTable
            columns={archiveCols}
            data={filteredArchives}
            exportFilename={`archive-${mode.toLowerCase()}`}
            onRowClick={(a) => setViewingArchive(a)}
            rowActions={(a) => (
              <DataTableRowActions
                primary={{ label: isBn ? "দেখুন" : "View", icon: Eye, onClick: () => setViewingArchive(a) }}
                secondary={
                  mode === "REVIEW_DISPOSAL"
                    ? {
                        label: isBn ? "বিনষ্টের প্রস্তাব" : "Propose Destruction",
                        icon: Flame,
                        onClick: () => {
                          setProposing(a);
                          setProposalReason("");
                          setApprover1PostId("");
                          setApprover2PostId("");
                        },
                      }
                    : undefined
                }
              />
            )}
          />
        </>
      )}

      {mode === "PHYSICAL" && (
        <>
          <AdvancedFilterCard
            title={isBn ? "ফিল্টার" : "Filter Physical Records"}
            allLabel={isBn ? "সকল" : "All"}
            resetLabel={isBn ? "রিসেট" : "Clear all"}
            values={filters}
            totalCount={archiveBaseRows.length}
            filteredCount={filteredArchives.length}
            onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => setFilters({})}
            defaultOpen={false}
            fields={[
              {
                key: "recordRoom",
                label: isBn ? "রেকর্ড রুম" : "Record Room",
                type: "select",
                options: recordRooms.map((r) => ({ value: r, label: r })),
              },
              {
                key: "sectionId",
                label: isBn ? "শাখা" : "Section",
                type: "select",
                options: db.organogram
                  .filter((o) => o.level === "SECTION")
                  .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn })),
              },
              {
                key: "retentionClass",
                label: isBn ? "সংরক্ষণ শ্রেণি" : "Retention Class",
                type: "select",
                options: [
                  { value: "CLASS_A", label: "Class A" },
                  { value: "CLASS_B", label: "Class B" },
                  { value: "CLASS_C", label: "Class C" },
                  { value: "CLASS_D", label: "Class D" },
                ],
              },
            ]}
          />
          <DataTable
            columns={[
              { key: "nothiNo", label: isBn ? "ভৌত নথি নং" : "Physical File No", sortable: true, accessor: (a) => a.nothiNo, render: (a) => <span className="font-semibold text-primary tabular-nums">{a.nothiNo}</span> },
              { key: "room", label: isBn ? "রেকর্ড রুম" : "Room", accessor: (a) => a.recordRoom, render: (a) => <span className="font-bold text-foreground">{a.recordRoom}</span> },
              { key: "almirah", label: isBn ? "আলমারি / শেলফ" : "Almirah / Shelf", accessor: (a) => `${a.almirahNo} ${a.shelfNo}`, render: (a) => <span className="tabular-nums">{a.almirahNo} › {a.shelfNo}</span> },
              { key: "bundle", label: isBn ? "বান্ডিল নং" : "Bundle", accessor: (a) => a.bundleNo, render: (a) => <span className="px-2 py-0.5 rounded bg-muted text-[10.5px] font-bold tabular-nums">{a.bundleNo}</span> },
              {
                key: "peonBook",
                label: isBn ? "পিয়ন বুক অবস্থা" : "Peon Book Status",
                accessor: (a) => (a.peonLoan ? `ISSUED ${findPostHolder(a.peonLoan.issuedToPostId)?.nameEn || ""}` : "IN_ROOM"),
                render: (a) => {
                  if (!a.peonLoan) {
                    return a.status === "DESTROYED" ? (
                      <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">
                        {isBn ? "বিনষ্ট (DESTROYED)" : "Destroyed"}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">
                        {isBn ? "রেকর্ড রুমে সংরক্ষিত" : "In Record Room"}
                      </span>
                    );
                  }
                  const overdue = a.peonLoan.expectedReturnDate < new Date().toISOString().slice(0, 10);
                  return (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${overdue ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-amber-700 dark:text-warning"}`}>
                      {overdue ? (isBn ? "মেয়াদোত্তীর্ণ: " : "Overdue: ") : (isBn ? "ইস্যুকৃত: " : "Issued: ")}
                      {findPostHolder(a.peonLoan.issuedToPostId)?.nameEn || "—"} ({a.peonLoan.expectedReturnDate})
                    </span>
                  );
                },
              },
            ]}
            data={filteredArchives}
            exportFilename="physical-records-peon-book"
            onRowClick={(a) => setViewingArchive(a)}
            rowActions={(a) => (
              <DataTableRowActions
                primary={{ label: isBn ? "অবস্থান দেখুন" : "View Location", icon: Eye, onClick: () => setViewingArchive(a) }}
                secondary={
                  a.peonLoan
                    ? {
                        label: isBn ? "ফেরত গ্রহণ" : "Mark Returned",
                        icon: CheckCircle2,
                        disabled: activeRole === "AUD",
                        onClick: () => {
                          if (activeRole === "AUD") {
                            toast.error(isBn ? "Viewer / Auditor রোল ফেরত গ্রহণ করতে পারবেন না।" : "Read-only role: Auditors cannot record file returns.");
                            return;
                          }
                          setReturningFile(a);
                          setReturnDate(new Date().toISOString().slice(0, 10));
                          setReturnReceivedBy(profile.nameEn);
                          setReturnCondition("GOOD");
                          setReturnRemarks("");
                        },
                      }
                    : {
                        label: isBn ? "ইস্যু করুন" : "Issue File",
                        icon: Archive,
                        disabled:
                          activeRole === "AUD" ||
                          a.status === "DESTROYED" ||
                          a.status === "PROPOSED_DESTRUCTION",
                        onClick: () => {
                          if (activeRole === "AUD") {
                            toast.error(isBn ? "Viewer / Auditor রোল নথি ইস্যু করতে পারবেন না।" : "Read-only role: Auditors cannot issue physical files.");
                            return;
                          }
                          if (a.status === "DESTROYED" || a.status === "PROPOSED_DESTRUCTION") {
                            toast.error(isBn ? "বিনষ্ট বা প্রস্তাবিত নথি ইস্যু করা যাবে না।" : "Cannot issue a destroyed or weeding-proposed file.");
                            return;
                          }
                          setIssuingFile(a);
                          setLoanOfficerPostId("");
                          setLoanPurpose("");
                        },
                      }
                }
              />
            )}
          />
        </>
      )}

      {mode === "DESTRUCTION" && (
        <>
          <AdvancedFilterCard
            title={isBn ? "ফিল্টার" : "Filter Destruction Proposals"}
            allLabel={isBn ? "সকল" : "All"}
            resetLabel={isBn ? "রিসেট" : "Clear all"}
            values={filters}
            totalCount={db.destructions.length}
            filteredCount={filteredDestructions.length}
            onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => setFilters({})}
            defaultOpen={false}
            fields={[
              {
                key: "status",
                label: isBn ? "অবস্থা" : "Status",
                type: "select",
                options: [
                  { value: "PENDING", label: "Pending" },
                  { value: "APPROVED", label: "Approved" },
                  { value: "COMPLETED", label: "Completed" },
                ],
              },
              {
                key: "proposedBy",
                label: isBn ? "প্রস্তাবকারী" : "Proposed By",
                type: "select",
                options: db.postHolders.map((p) => ({
                  value: p.postId,
                  label: isBn ? p.nameBn : p.nameEn,
                })),
              },
              { key: "fromDate", label: isBn ? "প্রস্তাবের তারিখ থেকে" : "From Date", type: "date" },
            ]}
          />
          <DataTable
            columns={certCols}
            data={filteredDestructions}
          exportFilename="appendix-12-destruction"
          emptyTitle={isBn ? "কোনো বিনষ্টকরণ প্রস্তাব নেই" : "No destruction proposals yet"}
          emptyDescription={
            isBn
              ? "মেয়াদোত্তীর্ণ পর্যালোচনা তালিকা থেকে প্রস্তাব তৈরি করুন।"
              : "Open Due for Review / Disposal to propose expired files for destruction."
          }
          onRowClick={(d) => setViewingCert(d)}
          rowActions={(d) => (
            <DataTableRowActions
              primary={{ label: "View Certificate", icon: Eye, onClick: () => setViewingCert(d) }}
              secondary={{
                label:
                  d.approver1Status === "PENDING"
                    ? isBn ? "১ম অনুমোদন" : "Approve Step 1"
                    : d.approver2Status === "PENDING"
                      ? isBn ? "২য় অনুমোদন" : "Approve Step 2"
                      : isBn ? "বিনষ্ট কার্যকর" : "Mark Destroyed",
                icon: CheckCircle2,
                disabled: d.status === "COMPLETED",
                onClick: () => setConfirmingCert(d),
              }}
            />
          )}
        />
        </>
      )}

      {/* Classify Modal */}
      <ViewModal
        open={Boolean(classifying)}
        onOpenChange={(o) => !o && setClassifying(null)}
        title={classifying?.nothiNo || ""}
        subtitle={classifying?.subject}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setClassifying(null)} className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer">
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button type="button" onClick={handleClassify} className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer">
              {isBn ? "আর্কাইভ করুন" : "Classify & Archive"}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <FormSelect
            label={isBn ? "সংরক্ষণ শ্রেণি" : "Retention Class"}
            required
            value={retentionClass}
            onChange={(e) => setRetentionClass(e.target.value as RetentionClass)}
            options={Object.entries(RETENTION_META).map(([k, v]) => {
              const yrs = getRetYears(k as RetentionClass);
              return {
                value: k,
                label:
                  k === "CLASS_A"
                    ? isBn ? v.labelBn : v.labelEn
                    : isBn
                      ? `${v.labelBn.split("(")[0].trim()} (${yrs} বছর)`
                      : `${v.labelEn.split("(")[0].trim()} (${yrs} Years)`,
              };
            })}
          />
          {retentionClass && (
            <div className="rounded-lg border border-primary/25 bg-primary/8 px-3 py-2 text-[11px] font-semibold text-foreground">
              {(() => {
                const yrs = getRetYears(retentionClass);
                if (!yrs) {
                  return isBn
                    ? "পর্যালোচনা / বিনষ্ট তারিখ: স্থায়ী সংরক্ষণ (কখনো বিনষ্ট হবে না)।"
                    : "Review / Disposal Date: Permanent retention (never weeded).";
                }
                const target = new Date();
                target.setFullYear(target.getFullYear() + yrs);
                const iso = target.toISOString().slice(0, 10);
                return isBn
                  ? `আনুমানিক পর্যালোচনা তারিখ: ${iso} (${yrs} বছর সংরক্ষণ)`
                  : `Projected Review / Disposal Date: ${iso} (${yrs}-year retention)`;
              })()}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <FormInput label={isBn ? "রেকর্ড রুম" : "Record Room"} value={recordRoom} onChange={(e) => setRecordRoom(e.target.value)} />
            <FormInput label={isBn ? "আলমারি নং" : "Almirah No"} value={almirahNo} onChange={(e) => setAlmirahNo(e.target.value)} />
            <FormInput label={isBn ? "শেলফ নং" : "Shelf No"} value={shelfNo} onChange={(e) => setShelfNo(e.target.value)} />
            <FormInput label={isBn ? "বান্ডিল নং" : "Bundle No"} value={bundleNo} onChange={(e) => setBundleNo(e.target.value)} />
          </div>
          <FormTextarea label={isBn ? "মন্তব্য" : "Closing Remarks"} colSpan={1} value={closingRemarks} onChange={(e) => setClosingRemarks(e.target.value)} />
          <FormInput
            label={isBn ? "শ্রেণিবিন্যাসের ভিত্তি (ঐচ্ছিক)" : "Classification Basis (Optional)"}
            value={classificationBasis}
            onChange={(e) => setClassificationBasis(e.target.value)}
            placeholder="e.g. Secretariat Instructions 2024, Schedule-B"
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={legalHold}
              onChange={(e) => setLegalHold(e.target.checked)}
              className="size-4 accent-destructive"
            />
            <span>{isBn ? "আইনি স্থগিতাদেশ (Legal Hold — বিনষ্ট করা নিষিদ্ধ)" : "Legal Hold (blocks destruction proposals)"}</span>
          </label>
        </div>
      </ViewModal>

      {/* Archive View Modal */}
      <ViewModal
        open={Boolean(viewingArchive)}
        onOpenChange={(o) => !o && setViewingArchive(null)}
        eyebrow={isBn ? "আর্কাইভ রেকর্ড • সংরক্ষণ বিবরণী" : "Archive Record • Retention & Location"}
        title={viewingArchive?.nothiNo || ""}
        subtitle={viewingArchive?.subject}
        badge={viewingArchive ? <StatusPill status={viewingArchive.status} language={language} /> : undefined}
        size="lg"
        footer={
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="size-3.5 text-primary" />
            <span>{isBn ? "প্রিন্ট" : "Print Record"}</span>
          </button>
        }
      >
        {viewingArchive && (() => {
          const sec = db.organogram.find((o) => o.id === viewingArchive.sectionId);
          const retMeta = RETENTION_META[viewingArchive.retentionClass];
          const certs = db.destructions.filter(
            (d) =>
              d.archivedNothiIds.includes(viewingArchive.id) ||
              d.archivedNothiIds.includes(viewingArchive.nothiNo),
          );
          return (
            <div className="a4-printable space-y-4 text-xs">
              <div className="rounded-lg bg-muted/30 border border-border/75 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Section</span><strong>{sec ? (isBn ? sec.nameBn : sec.nameEn) : "—"}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Retention Class</span><strong className="text-primary">{isBn ? retMeta.labelBn : retMeta.labelEn}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">{isBn ? "সংরক্ষণ মেয়াদ" : "Retention Years"}</span><strong>{(() => { const y = getRetYears(viewingArchive.retentionClass); return y ? (isBn ? `${y} বছর` : `${y} years`) : (isBn ? "স্থায়ী" : "Permanent"); })()}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Closed Date</span><strong className="tabular-nums">{viewingArchive.closedDate}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Review / Disposal Date</span><strong className="tabular-nums text-destructive">{viewingArchive.disposalReviewDate || "Permanent"}</strong></div>
                <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Status</span><strong>{viewingArchive.status.replace(/_/g, " ")}</strong></div>
              </div>
              <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Physical Storage Location</span>
                <div className="grid grid-cols-4 gap-2 text-center pt-1">
                  <div className="rounded-md bg-muted/45 p-2"><div className="text-[9.5px] uppercase font-bold text-muted-foreground">Room</div><div className="font-extrabold">{viewingArchive.recordRoom}</div></div>
                  <div className="rounded-md bg-muted/45 p-2"><div className="text-[9.5px] uppercase font-bold text-muted-foreground">Almirah</div><div className="font-extrabold tabular-nums">{viewingArchive.almirahNo}</div></div>
                  <div className="rounded-md bg-muted/45 p-2"><div className="text-[9.5px] uppercase font-bold text-muted-foreground">Shelf</div><div className="font-extrabold tabular-nums">{viewingArchive.shelfNo}</div></div>
                  <div className="rounded-md bg-muted/45 p-2"><div className="text-[9.5px] uppercase font-bold text-muted-foreground">Bundle</div><div className="font-extrabold tabular-nums">{viewingArchive.bundleNo}</div></div>
                </div>
              </div>
              <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Closing Remarks</span>
                <span className="text-foreground">{viewingArchive.closingRemarks}</span>
                {viewingArchive.classificationBasis && (
                  <div className="text-[11px] text-muted-foreground pt-1">
                    <strong>Basis:</strong> {viewingArchive.classificationBasis}
                  </div>
                )}
                {viewingArchive.legalHold && (
                  <div className="mt-1 inline-flex px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">
                    ACTIVE LEGAL HOLD — DESTRUCTION BLOCKED
                  </div>
                )}
              </div>
              {(viewingArchive.peonLoan || (viewingArchive.peonLoanHistory && viewingArchive.peonLoanHistory.length > 0)) && (
                <div className="rounded-lg bg-card border border-border/75 p-4 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Peon Book Loan Tracking
                  </span>
                  {viewingArchive.peonLoan && (
                    <div className="rounded-md bg-warning/10 border border-warning/30 px-3 py-2 text-[11px]">
                      <strong>Currently Issued To:</strong>{" "}
                      {findPostHolder(viewingArchive.peonLoan.issuedToPostId)?.nameEn || "—"} • Issued{" "}
                      {viewingArchive.peonLoan.issuedDate} • Due {viewingArchive.peonLoan.expectedReturnDate}
                    </div>
                  )}
                  {viewingArchive.peonLoanHistory && viewingArchive.peonLoanHistory.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">
                        Loan History ({viewingArchive.peonLoanHistory.length})
                      </span>
                      {viewingArchive.peonLoanHistory.map((h) => (
                        <div key={h.id} className="flex flex-wrap justify-between gap-2 py-1 border-b border-border/50 last:border-0 text-[11px]">
                          <span>
                            <strong>{findPostHolder(h.issuedToPostId)?.nameEn || "—"}</strong> ({h.issuedDate} → {h.returnedDate})
                          </span>
                          <span className="text-muted-foreground">
                            {h.condition} • Received by {h.receivedBy}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {certs.length > 0 && (
                <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Related Destruction Certificates ({certs.length})</span>
                  {certs.map((c) => (
                    <div key={c.id} className="flex justify-between gap-2 py-1 border-b border-border/50 last:border-0">
                      <span className="font-bold text-primary tabular-nums">{c.certificateNo}</span>
                      <span className="text-muted-foreground">{c.proposedDate} • <strong>{c.status}</strong></span>
                    </div>
                  ))}
                </div>
              )}
              <PrintMetaFooter classification={`ARCHIVE • ${viewingArchive.retentionClass}`} />
            </div>
          );
        })()}
      </ViewModal>

      {/* Propose Destruction Modal */}
      <ViewModal
        open={Boolean(proposing)}
        onOpenChange={(o) => !o && setProposing(null)}
        title={isBn ? "বিনষ্টকরণের প্রস্তাব (ক্রোড়পত্র-১২)" : "Propose Destruction (Appendix-12)"}
        subtitle={proposing?.nothiNo}
        size="md"
        footer={
          <button type="button" onClick={handleProposeDestruction} className="h-9 px-4 rounded-lg bg-destructive text-destructive-foreground text-xs font-bold cursor-pointer">
            Submit Proposal
          </button>
        }
      >
        <div className="space-y-3.5">
          <FormSelect
            label="Committee Approver 1"
            value={approver1PostId}
            onChange={(e) => setApprover1PostId(e.target.value)}
            options={db.postHolders.map((p) => ({ value: p.postId, label: `${p.nameEn} (${p.designationEn})` }))}
          />
          <FormSelect
            label="Committee Approver 2 (Must differ)"
            value={approver2PostId}
            onChange={(e) => setApprover2PostId(e.target.value)}
            options={db.postHolders.map((p) => ({ value: p.postId, label: `${p.nameEn} (${p.designationEn})` }))}
          />
          <FormTextarea label="Proposal Reason (min 5 chars)" required colSpan={1} value={proposalReason} onChange={(e) => setProposalReason(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect
              label="Destruction Method"
              value={proposalMethod}
              onChange={(e) => setProposalMethod(e.target.value as typeof proposalMethod)}
              options={[
                { value: "SHREDDING", label: "Shredding" },
                { value: "PULPING", label: "Pulping" },
                { value: "INCINERATION", label: "Incineration" },
                { value: "DIGITAL_WIPE", label: "Digital Wipe" },
              ]}
            />
            <FormInput
              label="Witness Name (Optional)"
              value={proposalWitness}
              onChange={(e) => setProposalWitness(e.target.value)}
              placeholder="Committee witness name"
            />
          </div>
        </div>
      </ViewModal>

      {/* Printable Appendix-12 Destruction Certificate */}
      <ViewModal
        open={Boolean(viewingCert)}
        onOpenChange={(o) => !o && setViewingCert(null)}
        title={viewingCert?.certificateNo || ""}
        subtitle="Statutory Destruction Certificate (Appendix-12)"
        size="lg"
        footer={
          viewingCert && (() => {
            const bothApproved =
              viewingCert.approver1Status === "APPROVED" &&
              viewingCert.approver2Status === "APPROVED";
            return (
              <div className="flex items-center gap-3">
                {!bothApproved && (
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-warning">
                    {isBn
                      ? "উভয় অনুমোদনকারীর স্বাক্ষর ছাড়া প্রিন্ট করা যাবে না।"
                      : "Printing blocked until both committee approvers sign."}
                  </span>
                )}
                <button
                  type="button"
                  disabled={!bothApproved}
                  onClick={() => window.print()}
                  className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Printer className="size-3.5" />
                  Print Certificate
                </button>
              </div>
            );
          })()
        }
      >
        {viewingCert && (
          <div className="a4-printable rounded-xl bg-white text-slate-900 border border-slate-200 p-6 space-y-5 text-xs">
            <div className="text-center space-y-1 border-b border-slate-200 pb-4">
              <img src="/images/bangladesh-gov-logo.png" alt="BD Gov" className="size-12 mx-auto object-contain" />
              <div className="text-sm font-extrabold">Destruction Certificate (Appendix-12)</div>
              <div className="text-[11px] text-slate-600">Certificate No: {viewingCert.certificateNo} • Date: {viewingCert.proposedDate}</div>
            </div>
            {(viewingCert.approver1Status !== "APPROVED" ||
              viewingCert.approver2Status !== "APPROVED") && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
                PENDING SIGNATURES — This draft certificate cannot be printed or treated as official until both Approver 1 and Approver 2 have approved.
              </div>
            )}
            <div><strong>Files Approved for Weeding:</strong> {viewingCert.archivedNothiIds.join(", ")}</div>
            <div><strong>Reason:</strong> {viewingCert.proposalReason}</div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-slate-700">
              {viewingCert.batchNo && <span><strong>Batch:</strong> {viewingCert.batchNo}</span>}
              {viewingCert.method && <span><strong>Method:</strong> {viewingCert.method}</span>}
              {viewingCert.witnessName && <span><strong>Witness:</strong> {viewingCert.witnessName}</span>}
            </div>
            <div className="grid grid-cols-2 gap-6 pt-8 text-center">
              <div className="border-t border-slate-400 pt-2">
                <div className="font-bold">
                  {findPostHolder(viewingCert.approver1SignedByPostId || viewingCert.approver1PostId)?.nameEn}
                </div>
                <div className="text-[10px] text-slate-600">Approver 1 ({viewingCert.approver1Status})</div>
              </div>
              <div className="border-t border-slate-400 pt-2">
                <div className="font-bold">
                  {findPostHolder(viewingCert.approver2SignedByPostId || viewingCert.approver2PostId)?.nameEn}
                </div>
                <div className="text-[10px] text-slate-600">Approver 2 ({viewingCert.approver2Status})</div>
              </div>
            </div>
            <PrintMetaFooter classification="APPENDIX-12 DESTRUCTION CERTIFICATE" />
          </div>
        )}
      </ViewModal>

      {/* Peon-Book Issue File Modal */}
      <ConfirmDialog
        open={Boolean(confirmingCert)}
        onOpenChange={(o) => !o && setConfirmingCert(null)}
        variant={
          confirmingCert && confirmingCert.approver1Status === "APPROVED" && confirmingCert.approver2Status === "APPROVED"
            ? "destructive"
            : "default"
        }
        title={
          confirmingCert?.approver1Status === "PENDING"
            ? isBn ? "১ম অনুমোদন নিশ্চিত করুন" : "Confirm Step 1 Approval"
            : confirmingCert?.approver2Status === "PENDING"
              ? isBn ? "২য় অনুমোদন নিশ্চিত করুন" : "Confirm Step 2 Approval"
              : isBn ? "বিনষ্টকরণ কার্যকর নিশ্চিত করুন" : "Confirm Permanent Destruction"
        }
        description={
          confirmingCert
            ? `${confirmingCert.certificateNo} (${confirmingCert.archivedNothiIds.join(", ")}) — ${
                confirmingCert.approver1Status === "APPROVED" && confirmingCert.approver2Status === "APPROVED"
                  ? isBn
                    ? "এই নথিসমূহ স্থায়ীভাবে DESTROYED হিসেবে চিহ্নিত হবে।"
                    : "These records will be permanently marked DESTROYED in the archive and audit log."
                  : isBn
                    ? "আপনার অনুমোদন অডিট লগে স্থায়ীভাবে লিপিবদ্ধ হবে।"
                    : "Your sign-off will be permanently recorded on Appendix-12 and the audit log."
              }`
            : undefined
        }
        confirmLabel={
          confirmingCert?.approver1Status === "APPROVED" && confirmingCert?.approver2Status === "APPROVED"
            ? isBn ? "হ্যাঁ, বিনষ্ট করুন" : "Yes, Mark Destroyed"
            : isBn ? "হ্যাঁ, স্বাক্ষর করুন" : "Yes, Approve"
        }
        cancelLabel={isBn ? "বাতিল" : "Cancel"}
        onConfirm={() => {
          if (!confirmingCert) return;
          const cert = confirmingCert;
          setConfirmingCert(null);
          handleApproveCert(cert);
        }}
      />
      <ViewModal
        open={Boolean(issuingFile)}
        onOpenChange={(o) => !o && setIssuingFile(null)}
        title={isBn ? "ভৌত নথি ইস্যু (পিয়ন বুক)" : "Issue Physical File (Peon Book)"}
        subtitle={issuingFile ? `${issuingFile.nothiNo} • ${issuingFile.recordRoom} › ${issuingFile.almirahNo}` : undefined}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIssuingFile(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!issuingFile) return;
                if (!loanOfficerPostId) {
                  toast.error(isBn ? "গ্রহণকারী কর্মকর্তা নির্বাচন করুন।" : "Please select a borrower officer.");
                  return;
                }
                const borrower = findPostHolder(loanOfficerPostId);
                const today = new Date().toISOString().slice(0, 10);
                updateMockDb((curr) =>
                  appendAuditLog(
                    {
                      ...curr,
                      archives: curr.archives.map((item) =>
                        item.id === issuingFile.id
                          ? {
                              ...item,
                              peonLoan: {
                                issuedToPostId: loanOfficerPostId,
                                issuedDate: today,
                                expectedReturnDate: loanDueDate,
                                purpose: loanPurpose.trim() || undefined,
                              },
                            }
                          : item,
                      ),
                    },
                    {
                      actorUserId: profile.userId,
                      actorPostId: profile.postId,
                      actorName: profile.nameEn,
                      actorDesignation: profile.designationEn,
                      action: "FILE_ISSUED_PEONBOOK",
                      entityType: "ARCHIVE",
                      entityRef: issuingFile.nothiNo,
                      summary: `Issued physical file to ${borrower?.nameEn || loanOfficerPostId} (due ${loanDueDate}).`,
                    },
                  ),
                );
                toast.success(
                  isBn
                    ? `নথি ${borrower?.nameBn || ""}-এর নিকট ইস্যু হয়েছে।`
                    : `Physical file issued to ${borrower?.nameEn || "officer"}.`,
                );
                setIssuingFile(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {isBn ? "ইস্যু নিশ্চিত করুন" : "Confirm Issue"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FormSelect
            label={isBn ? "গ্রহণকারী কর্মকর্তা (Borrower)" : "Borrower Officer"}
            required
            value={loanOfficerPostId}
            onChange={(e) => setLoanOfficerPostId(e.target.value)}
            options={[
              { value: "", label: isBn ? "নির্বাচন করুন..." : "Select officer..." },
              ...db.postHolders.map((p) => ({
                value: p.postId,
                label: isBn ? `${p.nameBn} (${p.designationBn})` : `${p.nameEn} (${p.designationEn})`,
              })),
            ]}
          />
          <FormInput
            label={isBn ? "ফেরতের সম্ভাব্য তারিখ" : "Expected Return Date"}
            type="date"
            required
            value={loanDueDate}
            onChange={(e) => setLoanDueDate(e.target.value)}
          />
          <FormTextarea
            label={isBn ? "উদ্দেশ্য / মন্তব্য" : "Purpose / Note"}
            colSpan={1}
            value={loanPurpose}
            onChange={(e) => setLoanPurpose(e.target.value)}
            placeholder={isBn ? "যেমন: নিরীক্ষা যাচাই বা আদালতের নির্দেশ..." : "e.g., Audit verification or court compliance review"}
          />
        </div>
      </ViewModal>

      {/* Peon-Book Return Form Modal */}
      <ViewModal
        open={Boolean(returningFile)}
        onOpenChange={(o) => !o && setReturningFile(null)}
        title={isBn ? "ভৌত নথি ফেরত গ্রহণ (পিয়ন বুক)" : "Record Physical File Return (Peon Book)"}
        subtitle={returningFile ? `${returningFile.nothiNo} • ${findPostHolder(returningFile.peonLoan?.issuedToPostId)?.nameEn || ""}` : undefined}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReturningFile(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!returningFile || !returningFile.peonLoan) return;
                if (!returnReceivedBy.trim()) {
                  toast.error(isBn ? "গ্রহণকারীর নাম আবশ্যক।" : "Received By name is required.");
                  return;
                }
                const loan = returningFile.peonLoan;
                const borrower = findPostHolder(loan.issuedToPostId)?.nameEn || "Officer";
                const historyEntry = {
                  id: `pl-${Date.now()}`,
                  issuedToPostId: loan.issuedToPostId,
                  issuedDate: loan.issuedDate,
                  expectedReturnDate: loan.expectedReturnDate,
                  returnedDate: returnDate,
                  receivedBy: returnReceivedBy.trim(),
                  condition: returnCondition,
                  remarks: returnRemarks.trim() || undefined,
                  purpose: loan.purpose,
                };
                updateMockDb((curr) =>
                  appendAuditLog(
                    {
                      ...curr,
                      archives: curr.archives.map((item) =>
                        item.id === returningFile.id
                          ? {
                              ...item,
                              peonLoan: undefined,
                              peonLoanHistory: [historyEntry, ...(item.peonLoanHistory || [])],
                            }
                          : item,
                      ),
                    },
                    {
                      actorUserId: profile.userId,
                      actorPostId: profile.postId,
                      actorName: profile.nameEn,
                      actorDesignation: profile.designationEn,
                      action: "FILE_RETURNED_PEONBOOK",
                      entityType: "ARCHIVE",
                      entityRef: returningFile.nothiNo,
                      summary: `Returned from ${borrower} (${returnCondition}), received by ${returnReceivedBy.trim()}.`,
                    },
                  ),
                );
                toast.success(
                  isBn
                    ? `নথি ফেরত গ্রহণ ও ইতিহাস সংরক্ষিত হয়েছে (${returnCondition})।`
                    : `Return logged (${returnCondition}) & loan history saved.`,
                );
                setReturningFile(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {isBn ? "ফেরত নিশ্চিত করুন" : "Confirm Return"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              label={isBn ? "ফেরতের তারিখ" : "Return Date"}
              type="date"
              required
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
            />
            <FormInput
              label={isBn ? "গ্রহণকারীর নাম" : "Received By"}
              required
              value={returnReceivedBy}
              onChange={(e) => setReturnReceivedBy(e.target.value)}
            />
          </div>
          <FormSelect
            label={isBn ? "নথির অবস্থা" : "Physical Condition"}
            value={returnCondition}
            onChange={(e) => setReturnCondition(e.target.value as typeof returnCondition)}
            options={[
              { value: "GOOD", label: isBn ? "ভালো (Good)" : "Good / Intact" },
              { value: "FAIR", label: isBn ? "মোটামুটি (Fair)" : "Fair / Minor Wear" },
              { value: "DAMAGED", label: isBn ? "ক্ষতিগ্রস্ত (Damaged)" : "Damaged" },
              { value: "MISSING_PAGES", label: isBn ? "পৃষ্ঠা নিখোঁজ" : "Missing Pages" },
            ]}
          />
          <FormTextarea
            label={isBn ? "মন্তব্য (ঐচ্ছিক)" : "Remarks (Optional)"}
            colSpan={1}
            value={returnRemarks}
            onChange={(e) => setReturnRemarks(e.target.value)}
            placeholder={isBn ? "ফেরত সংক্রান্ত কোনো নোট..." : "Condition notes or missing page details..."}
          />
        </div>
      </ViewModal>
    </div>
  );
}
