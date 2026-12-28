import { useEffect, useMemo, useState } from "react";
import { Building2, CalendarDays, Eye, FileText, Layers, Plus, Printer, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { StatusPill, type GenericStatus } from "@/components/shared/feedback/StatusPill";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import {
  AttachmentPreviewModal,
  type PreviewableAttachment,
} from "@/components/shared/feedback/AttachmentPreviewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormDateField } from "@/components/shared/form/FormDateField";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormMultiSelect } from "@/components/shared/form/FormMultiSelect";
import { FormFileUpload } from "@/components/shared/form/FormFileUpload";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { findPostHolder } from "@/modules/e-office/data/mockOrganogram";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import type { MeetingItem, PotroItem } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export type MeetingsMode = "UPCOMING" | "NOTICES" | "DRAFT_MINUTES" | "APPROVED_MINUTES";

const MODE_META: Record<MeetingsMode, { en: string; bn: string }> = {
  UPCOMING: { en: "Upcoming Meetings", bn: "আসন্ন সভা" },
  NOTICES: { en: "Meeting Notice & Agenda", bn: "নোটিশ ও আলোচ্যসূচি" },
  DRAFT_MINUTES: { en: "Draft Minutes", bn: "খসড়া কার্যবিবরণী" },
  APPROVED_MINUTES: { en: "Approved Minutes", bn: "অনুমোদিত কার্যবিবরণী" },
};

const MTG_STATUS_MAP: Record<MeetingItem["status"], GenericStatus> = {
  UPCOMING: "PENDING",
  NOTICE_ISSUED: "ISSUED",
  DRAFT_MINUTES: "DRAFT",
  APPROVED_MINUTES: "APPROVED",
};

interface MeetingsListPageProps {
  mode: MeetingsMode;
  onNavigate: (to: string) => void;
}

export function MeetingsListPage({ mode, onNavigate }: MeetingsListPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const [viewing, setViewing] = useState<MeetingItem | null>(null);
  const [previewFile, setPreviewFile] = useState<PreviewableAttachment | null>(null);
  const [detailTab, setDetailTab] = useState<"AGENDA" | "PAPERS" | "MINUTES" | "ACTIONS">("AGENDA");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const openId = new URLSearchParams(window.location.search).get("openId");
    if (!openId) return;
    const found = db.meetings.find((m) => m.id === openId);
    if (found) {
      setViewing(found);
      setMinutesDraft(found.minutesHtml || "");
    }
  }, [db.meetings]);
  const [minutesDraft, setMinutesDraft] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const [title, setTitle] = useState("");
  const [meetingFormat, setMeetingFormat] = useState<"IN_PERSON" | "ONLINE" | "HYBRID">("IN_PERSON");
  const [meetingDate, setMeetingDate] = useState("");
  const [startTime, setStartTime] = useState("10:30");
  const [endTime, setEndTime] = useState("12:00");
  const [venueOrLink, setVenueOrLink] = useState("");
  const [noticeSmarokNo, setNoticeSmarokNo] = useState("");
  const [linkedNothiId, setLinkedNothiId] = useState("");
  const [chairPostId, setChairPostId] = useState("");
  const [attendeePostIds, setAttendeePostIds] = useState<string[]>([]);
  const [agendaItems, setAgendaItems] = useState<string[]>([]);
  const [agendaDraft, setAgendaDraft] = useState("");
  const [workingPapers, setWorkingPapers] = useState<File[]>([]);
  const [issueNoticeNow, setIssueNoticeNow] = useState(false);
  const [newActionText, setNewActionText] = useState("");
  const [newActionOwner, setNewActionOwner] = useState("");
  const [newActionDeadline, setNewActionDeadline] = useState("");

  const rows = useMemo(() => {
    return db.meetings.filter((m) => {
      if (mode === "UPCOMING") return m.status === "UPCOMING" || m.status === "NOTICE_ISSUED";
      if (mode === "NOTICES") return m.status === "NOTICE_ISSUED";
      if (mode === "DRAFT_MINUTES") return m.status === "DRAFT_MINUTES";
      return m.status === "APPROVED_MINUTES";
    });
  }, [db.meetings, mode]);

  const filteredRows = useMemo(() => {
    return rows.filter((m) => {
      if (filters.chairPostId && m.chairPostId !== filters.chairPostId) return false;
      if (filters.status && m.status !== filters.status) return false;
      if (filters.fromDate && m.meetingDate < filters.fromDate) return false;
      if (filters.toDate && m.meetingDate > filters.toDate) return false;
      return true;
    });
  }, [rows, filters]);

  const handleAddAgendaItem = () => {
    const trimmed = agendaDraft.trim();
    if (!trimmed) return;
    setAgendaItems((prev) => [...prev, trimmed]);
    setAgendaDraft("");
  };

  const handleSchedule = () => {
    if (activeRole === "AUD") {
      toast.error(isBn ? "Viewer / Auditor রোল সভা নির্ধারণ করতে পারবেন না।" : "Read-only role: Auditors cannot schedule meetings.");
      return;
    }
    if (!title.trim()) {
      toast.error(isBn ? "সভার শিরোনাম লিখুন।" : "Please enter meeting title.");
      return;
    }
    if (!meetingDate) {
      toast.error(isBn ? "সভার তারিখ নির্বাচন করুন।" : "Please select a meeting date.");
      return;
    }
    if (meetingDate < new Date().toISOString().slice(0, 10)) {
      toast.error(
        isBn
          ? "অতীতের তারিখে নতুন সভা নির্ধারণ করা যাবে না।"
          : "Cannot schedule a meeting on a past date.",
      );
      return;
    }
    if (!chairPostId) {
      toast.error(isBn ? "সভাপতি নির্বাচন করুন।" : "Please select a presiding chair.");
      return;
    }
    if (!venueOrLink.trim()) {
      toast.error(isBn ? "সভার স্থান বা অনলাইন লিংক লিখুন।" : "Please enter venue or meeting link.");
      return;
    }
    if (issueNoticeNow && !noticeSmarokNo.trim()) {
      toast.error(
        isBn
          ? "নোটিশ জারি করতে হলে স্মারক নম্বর লিখুন (অথবা নোটিশ অপশনটি আনচেক করুন)।"
          : "Enter a Notice Smarok No. to issue notice immediately (or uncheck Issue Notice).",
      );
      return;
    }
    if (endTime <= startTime) {
      toast.error(isBn ? "শেষের সময় শুরুর সময়ের পরে হতে হবে।" : "End time must be after start time.");
      return;
    }
    if (attendeePostIds.length === 0) {
      toast.error(isBn ? "কমপক্ষে একজন অংশগ্রহণকারী নির্বাচন করুন।" : "Please select at least one attendee.");
      return;
    }
    const finalAgenda = agendaDraft.trim() ? [...agendaItems, agendaDraft.trim()] : agendaItems;
    const formatPrefix =
      meetingFormat === "ONLINE" ? "[Online] " : meetingFormat === "HYBRID" ? "[Hybrid] " : "";
    const newMtg: MeetingItem = {
      id: `mtg-${Date.now()}`,
      title: title.trim(),
      meetingDate,
      startTime,
      endTime,
      venueOrLink: `${formatPrefix}${venueOrLink.trim()}`,
      chairPostId,
      linkedNothiId: linkedNothiId || undefined,
      noticeSmarokNo: noticeSmarokNo.trim() || undefined,
      status: issueNoticeNow ? "NOTICE_ISSUED" : "UPCOMING",
      attendeePostIds,
      presentPostIds: [],
      agendaItems: finalAgenda.map((item, i) => ({
        id: `ag-${Date.now()}-${i}`,
        order: i + 1,
        title: item,
        linkedNothiId: linkedNothiId || undefined,
      })),
      workingPapers: workingPapers.map((f, i) => ({
        id: `wp-${Date.now()}-${i}`,
        name: f.name,
        mimeType: f.type || "application/octet-stream",
        sizeBytes: f.size,
        url: typeof URL !== "undefined" ? URL.createObjectURL(f) : "",
        uploadedByPostId: profile.postId,
        uploadedAt: new Date().toISOString(),
      })),
      actionPointIds: [],
    };
    updateMockDb((curr) =>
      appendAuditLog(
        { ...curr, meetings: [newMtg, ...curr.meetings] },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "MEETING_SCHEDULED",
          entityType: "MEETING",
          entityRef: newMtg.noticeSmarokNo || newMtg.id,
          summary: `Scheduled meeting (${newMtg.status}): ${newMtg.title} (${workingPapers.length} paper(s))`,
        },
      ),
    );
    toast.success(
      issueNoticeNow
        ? isBn ? "সভা নির্ধারিত ও নোটিশ জারি হয়েছে।" : "Meeting scheduled & notice issued."
        : isBn ? "সভা খসড়া হিসেবে সংরক্ষিত হয়েছে।" : "Meeting saved as Upcoming.",
    );
    setTitle("");
    setMeetingDate("");
    setChairPostId("");
    setAttendeePostIds([]);
    setIssueNoticeNow(false);
    setVenueOrLink("");
    setNoticeSmarokNo("");
    setLinkedNothiId("");
    setAgendaItems([]);
    setAgendaDraft("");
    setWorkingPapers([]);
    setScheduleOpen(false);
  };

  const handleSaveMinutes = async (status: "DRAFT_MINUTES" | "APPROVED_MINUTES") => {
    if (!viewing) return;
    if (
      status === "APPROVED_MINUTES" &&
      activeRole !== "SUPER_ADMIN" &&
      activeRole !== "ADMIN" &&
      viewing.chairPostId !== profile.postId
    ) {
      const chair = findPostHolder(viewing.chairPostId);
      toast.error(
        isBn
          ? `কার্যবিবরণী অনুমোদনের ক্ষমতা শুধুমাত্র সভাপতি (${chair?.nameBn || "নির্ধারিত কর্মকর্তা"})-এর।`
          : `Only the Meeting Chair (${chair?.nameEn || viewing.chairPostId}) or Admin can approve minutes.`,
      );
      return;
    }
    if (status === "APPROVED_MINUTES") {
      const ok = await confirm({
        title: isBn ? "সভার কার্যবিবরণী অনুমোদন করতে নিশ্চিত?" : "Approve meeting minutes?",
        confirmLabel: isBn ? "হ্যাঁ, অনুমোদন করুন" : "Yes, Approve Minutes",
      });
      if (!ok) return;
    }
    if (!minutesDraft.trim()) {
      toast.error(isBn ? "কার্যবিবরণী লিখুন।" : "Please write meeting minutes.");
      return;
    }
    const updated: MeetingItem = {
      ...viewing,
      minutesHtml: minutesDraft.trim(),
      status,
      ...(status === "APPROVED_MINUTES"
        ? {
            minutesApprovedByName: profile.nameEn,
            minutesApprovedAt: new Date().toISOString(),
          }
        : {}),
    };
    updateMockDb((curr) => ({
      ...curr,
      meetings: curr.meetings.map((m) => (m.id === viewing.id ? updated : m)),
    }));
    setViewing(updated);
    toast.success(status === "APPROVED_MINUTES" ? "Minutes approved." : "Draft minutes saved.");
  };

  const columns: DataTableColumn<MeetingItem>[] = [
    {
      key: "title",
      label: isBn ? "সভার শিরোনাম" : "Meeting Title",
      sortable: true,
      accessor: (m) => m.title,
      render: (m) => <span className="font-bold text-foreground block max-w-[280px] truncate">{m.title}</span>,
    },
    {
      key: "date",
      label: isBn ? "তারিখ ও সময়" : "Date & Time",
      sortable: true,
      accessor: (m) => m.meetingDate,
      render: (m) => (
        <span className="inline-flex items-center gap-1.5 text-[11px] tabular-nums text-muted-foreground">
          <CalendarDays className="size-3 text-primary" />
          {m.meetingDate} • {m.startTime}
        </span>
      ),
    },
    {
      key: "chair",
      label: isBn ? "সভাপতি" : "Chair",
      accessor: (m) => findPostHolder(m.chairPostId)?.nameEn || "",
      render: (m) => {
        const chair = findPostHolder(m.chairPostId);
        return <span className="font-semibold">{chair ? (isBn ? chair.nameBn : chair.nameEn) : "—"}</span>;
      },
    },
    {
      key: "venue",
      label: isBn ? "স্থান / লিংক" : "Venue / Link",
      accessor: (m) => m.venueOrLink,
      render: (m) => <span className="text-muted-foreground">{m.venueOrLink}</span>,
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (m) => m.status,
      render: (m) => <StatusPill status={MTG_STATUS_MAP[m.status]} language={language} />,
    },
  ];

  const handleCreateNoticePotro = (mtg: MeetingItem) => {
    if (mtg.agendaItems.length === 0) {
      toast.error(
        isBn
          ? "আলোচ্যসূচি ছাড়া সভার নোটিশ তৈরি করা যাবে না।"
          : "Cannot create a meeting notice with an empty agenda.",
      );
      return;
    }
    const existingNotice = db.potros.find(
      (p) =>
        p.potroType === "OFFICE_MEMO" &&
        (p.subject === `Meeting Notice: ${mtg.title}` ||
          p.subject === `সভার নোটিশ: ${mtg.title}`),
    );
    if (existingNotice) {
      toast.info(
        isBn
          ? "এই সভার নোটিশ খসড়া ইতোমধ্যে রয়েছে — এডিটরে খোলা হচ্ছে।"
          : "A notice draft already exists for this meeting — opening it.",
      );
      onNavigate(`/e-office/potro/${existingNotice.id}`);
      return;
    }
    const linkedNothi = mtg.linkedNothiId
      ? db.nothis.find((n) => n.id === mtg.linkedNothiId)
      : undefined;
    const newId = `potro-mtg-${Date.now()}`;
    const agendaText = mtg.agendaItems
      .map((a) => `${a.order}. ${a.title}`)
      .join("\n");
    const potro: PotroItem = {
      id: newId,
      nothiId: mtg.linkedNothiId || "",
      nothiNo: linkedNothi?.nothiNo || "UNLINKED",
      potroType: "OFFICE_MEMO",
      language,
      subject:
        language === "bn"
          ? `সভার নোটিশ: ${mtg.title}`
          : `Meeting Notice: ${mtg.title}`,
      bodyHtml: `<p>Notice is hereby given that a meeting on "${mtg.title}" will be held on ${mtg.meetingDate} (${mtg.startTime}–${mtg.endTime}) at ${mtg.venueOrLink}.</p>${
        agendaText ? `<p>Agenda:\n${agendaText}</p>` : ""
      }`,
      recipientsTo: mtg.attendeePostIds.map((pid, idx) => {
        const ph = findPostHolder(pid);
        return {
          id: `mtg-to-${Date.now()}-${idx}`,
          name: ph?.nameEn || pid,
          designation: ph?.designationEn,
          organization: ph?.sectionNameEn || "Ministry",
          type: "TO",
        };
      }),
      recipientsCc: [],
      signatoryPostId: mtg.chairPostId,
      approverPostId: mtg.chairPostId,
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
        { ...curr, potros: [potro, ...curr.potros] },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "MEETING_NOTICE_DRAFT_CREATED",
          entityType: "POTRO",
          entityRef: mtg.title,
          summary: `Created real Potro notice draft for meeting "${mtg.title}".`,
        },
      ),
    );
    toast.success(
      isBn
        ? "সভার নোটিশের খসড়া পত্র তৈরি হয়েছে — এডিটর খোলা হচ্ছে।"
        : "Meeting notice Potro draft created — opening editor.",
    );
    setViewing(null);
    onNavigate(`/e-office/potro/${newId}`);
  };

  const meta = MODE_META[mode];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "সভা" : "Meetings" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        statPills={[{ label: isBn ? "মোট" : "Total", value: rows.length, tone: "primary" }]}
        primaryAction={
          activeRole !== "AUD"
            ? {
                label: isBn ? "নতুন সভা" : "Schedule Meeting",
                icon: Plus,
                onClick: () => setScheduleOpen(true),
              }
            : undefined
        }
      />

      <AdvancedFilterCard
        title={isBn ? "ফিল্টার" : "Filter Meetings"}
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
            key: "chairPostId",
            label: isBn ? "সভাপতি" : "Chair",
            type: "select",
            options: db.postHolders.map((p) => ({
              value: p.postId,
              label: isBn ? p.nameBn : p.nameEn,
            })),
          },
          ...(mode === "UPCOMING"
            ? [
                {
                  key: "status",
                  label: isBn ? "অবস্থা" : "Status",
                  type: "select" as const,
                  options: [
                    { value: "UPCOMING", label: "Upcoming" },
                    { value: "NOTICE_ISSUED", label: "Notice Issued" },
                  ],
                },
              ]
            : []),
          { key: "fromDate", label: isBn ? "তারিখ থেকে" : "From Date", type: "date" },
          { key: "toDate", label: isBn ? "তারিখ পর্যন্ত" : "To Date", type: "date" },
        ]}
      />

      <DataTable
        columns={columns}
        data={filteredRows}
        exportFilename={`meetings-${mode.toLowerCase()}`}
        onRowClick={(m) => {
          setViewing(m);
          setMinutesDraft(m.minutesHtml || "");
          setDetailTab("AGENDA");
        }}
        rowActions={(m) => (
          <DataTableRowActions
            primary={{
              label: isBn ? "বিস্তারিত" : "View Meeting",
              icon: Eye,
              onClick: () => {
                setViewing(m);
                setMinutesDraft(m.minutesHtml || "");
                setDetailTab("AGENDA");
              },
            }}
          />
        )}
      />

      {/* Meeting Detail ViewModal (4 Tabs) */}
      <ViewModal
        open={Boolean(viewing)}
        onOpenChange={(o) => !o && setViewing(null)}
        title={viewing?.title || ""}
        subtitle={viewing ? `${viewing.meetingDate} • ${viewing.startTime} • ${viewing.venueOrLink}` : undefined}
        badge={viewing ? <StatusPill status={MTG_STATUS_MAP[viewing.status]} language={language} /> : undefined}
        size="xl"
        fixedHeight
        footer={
          viewing && (
            <>
              <button
                type="button"
                onClick={() => handleCreateNoticePotro(viewing)}
                className="h-9 px-3.5 rounded-lg border border-primary/30 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="size-3.5" />
                <span>{isBn ? "নোটিশ খসড়া (পত্র)" : "Create Notice Draft"}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5" />
                <span>{isBn ? "প্রিন্ট" : "Print Notice"}</span>
              </button>
            </>
          )
        }
      >
        {viewing && (
          <div className="a4-printable space-y-4 text-xs">
            <div data-print-hide role="tablist" aria-label="Meeting details" className="inline-flex rounded-xl bg-card border border-border/70 p-1 gap-0.5">
              {(
                [
                  { key: "AGENDA", en: "Agenda", bn: "আলোচ্যসূচি" },
                  { key: "PAPERS", en: "Papers", bn: "কার্যপত্র" },
                  { key: "MINUTES", en: "Minutes", bn: "কার্যবিবরণী" },
                  { key: "ACTIONS", en: "Action Points", bn: "সিদ্ধান্ত বাস্তবায়ন" },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={detailTab === t.key}
                  onClick={() => setDetailTab(t.key)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    detailTab === t.key ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isBn ? t.bn : t.en}
                </button>
              ))}
            </div>

            {detailTab === "AGENDA" && (
              <div className="space-y-3">
                <div className="rounded-lg bg-muted/30 border border-border/75 p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
                  <div>
                    <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">{isBn ? "সভাপতি" : "Chair"}</span>
                    <strong>{findPostHolder(viewing.chairPostId)?.[isBn ? "nameBn" : "nameEn"] || "—"}</strong>
                  </div>
                  <div>
                    <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">{isBn ? "নোটিশ স্মারক" : "Notice Memo"}</span>
                    <strong className="tabular-nums text-primary">{viewing.noticeSmarokNo || "Pending"}</strong>
                  </div>
                  <div>
                    <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">{isBn ? "অংশগ্রহণকারী" : "Attendees"}</span>
                    <strong className="tabular-nums">{viewing.attendeePostIds.length}</strong>
                  </div>
                  <div>
                    <span className="text-[9.5px] uppercase font-bold text-muted-foreground block">{isBn ? "সংযুক্ত নথি" : "Linked Nothi"}</span>
                    {viewing.linkedNothiId ? (
                      <button
                        type="button"
                        onClick={() => {
                          const nId = viewing.linkedNothiId!;
                          setViewing(null);
                          onNavigate(`/e-office/nothi/${nId}`);
                        }}
                        className="font-bold text-primary hover:underline cursor-pointer tabular-nums"
                      >
                        {db.nothis.find((n) => n.id === viewing.linkedNothiId)?.nothiNo || viewing.linkedNothiId}
                      </button>
                    ) : (
                      <strong className="text-muted-foreground">—</strong>
                    )}
                  </div>
                </div>

                <div className="rounded-lg bg-card border border-border/80 divide-y divide-border/60">
                  {viewing.agendaItems.length === 0 ? (
                    <div className="p-6 text-center text-muted-foreground">No agenda items added.</div>
                  ) : (
                    viewing.agendaItems.map((ag) => (
                      <div key={ag.id} className="p-3.5 flex items-center gap-3">
                        <span className="size-6 rounded-md bg-primary/10 text-primary font-extrabold text-[11px] flex items-center justify-center shrink-0">
                          {ag.order}
                        </span>
                        <span className="font-semibold text-foreground">{ag.title}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {detailTab === "PAPERS" && (
              <div className="space-y-2">
                {!viewing.workingPapers || viewing.workingPapers.length === 0 ? (
                  <div className="rounded-xl bg-card border border-dashed border-border p-8 text-center text-muted-foreground">
                    {isBn
                      ? "কোনো অতিরিক্ত কার্যপত্র সংযুক্ত নেই।"
                      : "No working papers attached to this meeting."}
                  </div>
                ) : (
                  viewing.workingPapers.map((wp) => (
                    <div
                      key={wp.id}
                      className="rounded-lg border border-border/80 bg-card px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-foreground truncate">{wp.name}</div>
                        <div className="text-[10.5px] text-muted-foreground">
                          {(wp.sizeBytes / 1024).toFixed(0)} KB • {wp.mimeType} •{" "}
                          {wp.uploadedAt.slice(0, 16).replace("T", " ")}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewFile(wp)}
                        className="h-8 px-3 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                      >
                        <Eye className="size-3.5" />
                        <span>{isBn ? "প্রিভিউ" : "Preview"}</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {detailTab === "MINUTES" && (
              <div className="rounded-xl bg-card border border-border/80 p-4 space-y-3">
                <textarea
                  value={minutesDraft}
                  onChange={(e) => setMinutesDraft(e.target.value)}
                  disabled={viewing.status === "APPROVED_MINUTES"}
                  placeholder={isBn ? "সভার কার্যবিবরণী এখানে লিখুন..." : "Draft official meeting minutes here..."}
                  className="w-full min-h-32 p-3 rounded-lg bg-muted/25 border border-border/80 text-xs leading-relaxed outline-none focus:border-primary disabled:opacity-70"
                />
                {viewing.status === "APPROVED_MINUTES" && viewing.minutesApprovedByName && (
                  <div className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-[11px] text-success font-semibold">
                    {isBn ? "সভাপতি কর্তৃক অনুমোদিত:" : "Approved by Chair:"}{" "}
                    <strong>{viewing.minutesApprovedByName}</strong>
                    {viewing.minutesApprovedAt
                      ? ` • ${viewing.minutesApprovedAt.slice(0, 16).replace("T", " ")}`
                      : ""}
                  </div>
                )}
                {/* Attendance & Quorum Tracker */}
                <div className="rounded-lg bg-muted/20 border border-border/75 p-3 space-y-2">
                  <div className="flex items-center justify-between text-[10.5px] font-bold">
                    <span className="uppercase tracking-wider text-muted-foreground">
                      {isBn ? "উপস্থিতি ও কোরাম" : "Attendance & Quorum"}
                    </span>
                    <span className="text-primary tabular-nums">
                      {viewing.presentPostIds.length} / {viewing.attendeePostIds.length}{" "}
                      {isBn ? "জন উপস্থিত" : "present"}
                      {viewing.attendeePostIds.length > 0 &&
                        viewing.presentPostIds.length * 2 >= viewing.attendeePostIds.length && (
                          <span className="ml-1.5 text-success">• {isBn ? "কোরাম পূর্ণ" : "Quorum Met"}</span>
                        )}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {viewing.attendeePostIds.map((pid) => {
                      const holder = findPostHolder(pid);
                      const present = viewing.presentPostIds.includes(pid);
                      return (
                        <button
                          key={pid}
                          type="button"
                          disabled={viewing.status === "APPROVED_MINUTES" || activeRole === "AUD"}
                          onClick={() => {
                            const nextPresent = present
                              ? viewing.presentPostIds.filter((x) => x !== pid)
                              : [...viewing.presentPostIds, pid];
                            const nextMtg = { ...viewing, presentPostIds: nextPresent };
                            updateMockDb((curr) => ({
                              ...curr,
                              meetings: curr.meetings.map((m) => (m.id === viewing.id ? nextMtg : m)),
                            }));
                            setViewing(nextMtg);
                          }}
                          className={`px-2.5 py-1 rounded-full border text-[10.5px] font-semibold cursor-pointer transition-colors disabled:opacity-60 ${
                            present
                              ? "bg-success/15 border-success/35 text-success"
                              : "bg-card border-border text-muted-foreground"
                          }`}
                        >
                          {present ? "✓ " : "○ "}
                          {holder ? (isBn ? holder.nameBn : holder.nameEn) : pid}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {viewing.status !== "APPROVED_MINUTES" && (
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveMinutes("DRAFT_MINUTES")}
                      className="h-8.5 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
                    >
                      {isBn ? "খসড়া সংরক্ষণ" : "Save Draft Minutes"}
                    </button>
                    <button
                      type="button"
                      disabled={
                        activeRole !== "SUPER_ADMIN" &&
                        activeRole !== "ADMIN" &&
                        viewing.chairPostId !== profile.postId
                      }
                      title={
                        activeRole !== "SUPER_ADMIN" &&
                        activeRole !== "ADMIN" &&
                        viewing.chairPostId !== profile.postId
                          ? "Only the Meeting Chair or Admin can approve minutes"
                          : undefined
                      }
                      onClick={() => handleSaveMinutes("APPROVED_MINUTES")}
                      className="h-8.5 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {isBn ? "অনুমোদন করুন" : "Approve Minutes"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {detailTab === "ACTIONS" && (
              <div className="space-y-3">
                <div className="rounded-lg bg-card border border-border/80 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-5">
                    <input
                      value={newActionText}
                      onChange={(e) => setNewActionText(e.target.value)}
                      placeholder={isBn ? "নতুন সিদ্ধান্ত লিখুন..." : "Add new action point decision..."}
                      className="w-full h-9 px-3 rounded-lg bg-muted/20 border border-border/80 text-xs outline-none focus:border-primary"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <select
                      value={newActionOwner}
                      onChange={(e) => setNewActionOwner(e.target.value)}
                      aria-label={isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা" : "Action owner"}
                      className="w-full h-9 px-2 rounded-lg bg-muted/20 border border-border/80 text-xs font-semibold outline-none focus:border-primary"
                    >
                      <option value="">{isBn ? "দায়িত্বপ্রাপ্ত নির্বাচন..." : "Select owner..."}</option>
                      {db.postHolders.map((p) => (
                        <option key={p.postId} value={p.postId}>
                          {isBn ? p.nameBn : p.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="date"
                      value={newActionDeadline}
                      onChange={(e) => setNewActionDeadline(e.target.value)}
                      aria-label={isBn ? "শেষ তারিখ" : "Deadline"}
                      className="w-full h-9 px-2 rounded-lg bg-muted/20 border border-border/80 text-xs outline-none focus:border-primary"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!newActionText.trim()) {
                          toast.error(isBn ? "সিদ্ধান্তের বিবরণ লিখুন।" : "Please enter an action decision.");
                          return;
                        }
                        if (!newActionOwner) {
                          toast.error(isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা নির্বাচন করুন।" : "Please select a responsible officer.");
                          return;
                        }
                        if (!newActionDeadline) {
                          toast.error(isBn ? "শেষ তারিখ নির্বাচন করুন।" : "Please select a deadline.");
                          return;
                        }
                        const ap = {
                          id: `ap-${Date.now()}`,
                          meetingId: viewing.id,
                          meetingTitle: viewing.title,
                          decisionText: newActionText.trim(),
                          responsiblePostId: newActionOwner,
                          deadline: newActionDeadline,
                          priority: "ORDINARY" as const,
                          status: "PENDING" as const,
                        };
                        updateMockDb((curr) => ({
                          ...curr,
                          actionPoints: [ap, ...curr.actionPoints],
                        }));
                        setNewActionText("");
                        setNewActionOwner("");
                        setNewActionDeadline("");
                        toast.success(isBn ? "সিদ্ধান্ত যোগ হয়েছে।" : "Action point added.");
                      }}
                      className="w-full h-9 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                    >
                      + {isBn ? "যোগ" : "Add"}
                    </button>
                  </div>
                </div>
                {db.actionPoints
                  .filter((a) => a.meetingId === viewing.id)
                  .map((ap) => (
                    <div key={ap.id} className="rounded-lg bg-card border border-border/80 p-3.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-foreground">{ap.decisionText}</div>
                        <div className="text-[10.5px] text-muted-foreground">
                          {findPostHolder(ap.responsiblePostId)?.nameEn} • Deadline: {ap.deadline}
                        </div>
                      </div>
                      <StatusPill status={ap.status} language={language} />
                    </div>
                  ))}
              </div>
            )}
            <PrintMetaFooter classification="MEETING NOTICE" />
          </div>
        )}
      </ViewModal>

      {/* Schedule Meeting Modal — Executive Grade */}
      <ViewModal
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        eyebrow={
          isBn
            ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার • সভা নির্ধারণ ও নোটিশ"
            : "Government of Bangladesh • Meeting & Notice"
        }
        title={isBn ? "নতুন সভা নির্ধারণ" : "Schedule New Meeting"}
        subtitle={
          isBn
            ? "তারিখ, আলোচ্যসূচি, অংশগ্রহণকারী এবং কার্যপত্র যুক্ত করে সভার নোটিশ প্রস্তুত করুন।"
            : "Configure schedule, attendees, structured agenda items, and working papers."
        }
        size="2xl"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={issueNoticeNow}
                onChange={(e) => setIssueNoticeNow(e.target.checked)}
                className="size-4 rounded border-border accent-primary cursor-pointer"
              />
              <span>
                {isBn
                  ? "তাৎক্ষণিকভাবে সভার নোটিশ জারি করুন"
                  : "Issue official notice immediately"}
              </span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "বাতিল" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSchedule}
                className="h-9 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CalendarDays className="size-3.5" />
                <span>
                  {issueNoticeNow
                    ? isBn ? "নির্ধারণ ও নোটিশ জারি" : "Schedule & Issue Notice"
                    : isBn ? "আসন্ন হিসেবে সংরক্ষণ" : "Save as Upcoming"}
                </span>
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-5 text-xs">
          {/* Live Summary Strip */}
          <div className="rounded-lg bg-primary/[0.04] border border-primary/15 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-3 font-semibold text-foreground">
              <span className="inline-flex items-center gap-1 text-primary font-bold">
                <CalendarDays className="size-3.5" />
                {meetingDate} ({startTime}–{endTime})
              </span>
              <span>•</span>
              <span>{attendeePostIds.length} {isBn ? "অংশগ্রহণকারী" : "Attendees"}</span>
              <span>•</span>
              <span>{agendaItems.length + (agendaDraft.trim() ? 1 : 0)} {isBn ? "আলোচ্যসূচি" : "Agenda Items"}</span>
              {workingPapers.length > 0 && (
                <>
                  <span>•</span>
                  <span>{workingPapers.length} {isBn ? "কার্যপত্র" : "Working Papers"}</span>
                </>
              )}
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${issueNoticeNow ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`}>
              {issueNoticeNow ? (isBn ? "নোটিশ জারি হবে" : "Will Issue Notice") : (isBn ? "খসড়া / আসন্ন" : "Draft Upcoming")}
            </span>
          </div>

          {/* Section 1: Meeting Details & Format */}
          <div className="rounded-lg bg-card border border-border/80 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/60">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <FileText className="size-3.5 text-primary" />
                <span>{isBn ? "সভার তথ্য ও সময়সূচি" : "1. Meeting Details & Schedule"}</span>
              </div>
              <div className="inline-flex rounded-lg bg-muted/70 p-0.5 border border-border/60">
                {(
                  [
                    { key: "IN_PERSON", labelEn: "In-Person", labelBn: "সরাসরি", icon: Building2 },
                    { key: "ONLINE", labelEn: "Online", labelBn: "অনলাইন", icon: Video },
                    { key: "HYBRID", labelEn: "Hybrid", labelBn: "হাইব্রিড", icon: Layers },
                  ] as const
                ).map((fmt) => {
                  const Icon = fmt.icon;
                  const active = meetingFormat === fmt.key;
                  return (
                    <button
                      key={fmt.key}
                      type="button"
                      onClick={() => setMeetingFormat(fmt.key)}
                      className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer ${
                        active ? "bg-card text-primary shadow-2xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Icon className="size-3" />
                      <span>{isBn ? fmt.labelBn : fmt.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <FormInput
              label={isBn ? "সভার শিরোনাম" : "Meeting Title"}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isBn
                  ? "যেমন: মাসিক ই-অফিস নিষ্পত্তি ও অগ্রগতি পর্যালোচনা সভা"
                  : "e.g., Monthly e-Office Disposal & Pendency Review Meeting"
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormDateField
                label={isBn ? "তারিখ" : "Date"}
                required
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
              />
              <FormInput
                label={isBn ? "শুরুর সময়" : "Start Time"}
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
              <FormInput
                label={isBn ? "শেষের সময়" : "End Time"}
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormInput
                label={
                  meetingFormat === "ONLINE"
                    ? isBn ? "অনলাইন মিটিং লিংক" : "Video Meeting Link"
                    : meetingFormat === "HYBRID"
                      ? isBn ? "কক্ষ ও অনলাইন লিংক" : "Room & Online Link"
                      : isBn ? "সভার স্থান / সম্মেলন কক্ষ" : "Venue / Conference Room"
                }
                required
                value={venueOrLink}
                onChange={(e) => setVenueOrLink(e.target.value)}
                placeholder={
                  meetingFormat === "ONLINE"
                    ? "https://meet.gov.bd/..."
                    : isBn
                      ? "যেমন: সম্মেলন কক্ষ ৩০২, ভবন-১"
                      : "e.g., Conference Room 302, Building-1"
                }
              />
              <FormInput
                label={isBn ? "নোটিশ স্মারক নং (ঐচ্ছিক)" : "Notice Smarok / Memo No (Optional)"}
                value={noticeSmarokNo}
                onChange={(e) => setNoticeSmarokNo(e.target.value)}
                placeholder={isBn ? "নোটিশ জারির জন্য স্মারক নং লিখুন" : "Required if issuing notice now"}
              />
            </div>

            <FormSelect
              label={isBn ? "সংযুক্ত নথি (ঐচ্ছিক)" : "Linked Nothi (Optional)"}
              value={linkedNothiId}
              onChange={(e) => setLinkedNothiId(e.target.value)}
              options={[
                { value: "", label: isBn ? "কোনো নথি সংযুক্ত নয়" : "— None —" },
                ...db.nothis
                  .filter((n) => n.status !== "ARCHIVED")
                  .slice(0, 20)
                  .map((n) => ({
                    value: n.id,
                    label: `${n.nothiNo} — ${n.subject.slice(0, 48)}`,
                  })),
              ]}
            />
          </div>

          {/* Section 2: Chair & Attendees */}
          <div className="rounded-lg bg-card border border-border/80 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/60">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-foreground">
                {isBn ? "২. সভাপতি ও অংশগ্রহণকারী" : "2. Chair & Attendees"}
              </div>
              <div className="flex items-center gap-2 text-[10.5px] font-bold">
                <button
                  type="button"
                  onClick={() => setAttendeePostIds(db.postHolders.map((p) => p.postId))}
                  className="text-primary hover:underline cursor-pointer"
                >
                  {isBn ? "সকল নির্বাচন" : "Select All"}
                </button>
                <span className="text-border">|</span>
                <button
                  type="button"
                  onClick={() => setAttendeePostIds([])}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {isBn ? "মুছুন" : "Clear"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormSelect
                label={isBn ? "সভাপতি (Chair)" : "Presiding Chair"}
                required
                value={chairPostId}
                onChange={(e) => setChairPostId(e.target.value)}
                options={db.postHolders.map((p) => ({
                  value: p.postId,
                  label: isBn ? `${p.nameBn} (${p.designationBn})` : `${p.nameEn} (${p.designationEn})`,
                }))}
              />
              <FormMultiSelect
                label={isBn ? "অংশগ্রহণকারী কর্মকর্তাবৃন্দ" : "Invited Attendees"}
                values={attendeePostIds}
                onChange={setAttendeePostIds}
                options={db.postHolders.map((p) => ({
                  value: p.postId,
                  label: isBn ? `${p.nameBn} (${p.designationBn})` : `${p.nameEn} (${p.designationEn})`,
                }))}
              />
            </div>
          </div>

          {/* Section 3: Interactive Agenda Builder & Working Papers */}
          <div className="rounded-lg bg-card border border-border/80 p-4 space-y-4">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-foreground pb-2 border-b border-border/60">
              {isBn ? "৩. আলোচ্যসূচি ও কার্যপত্র" : "3. Structured Agenda & Working Papers"}
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  value={agendaDraft}
                  onChange={(e) => setAgendaDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddAgendaItem();
                    }
                  }}
                  placeholder={
                    isBn
                      ? "আলোচ্যসূচির বিষয় লিখুন এবং যোগ করুন..."
                      : "Type an agenda item and press Enter or click Add..."
                  }
                  className="flex-1 h-9 px-3 rounded-lg bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/15 outline-none text-xs text-foreground"
                />
                <button
                  type="button"
                  onClick={handleAddAgendaItem}
                  className="h-9 px-3.5 rounded-lg bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="size-3.5" />
                  <span>{isBn ? "যোগ করুন" : "Add"}</span>
                </button>
              </div>

              {agendaItems.length > 0 && (
                <div className="rounded-lg border border-border/75 divide-y divide-border/60 bg-muted/15">
                  {agendaItems.map((item, idx) => (
                    <div key={`${item}-${idx}`} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="size-5 rounded bg-primary/12 text-primary text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-foreground truncate">{item}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAgendaItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="size-6 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center cursor-pointer shrink-0"
                        aria-label="Remove agenda item"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <FormFileUpload
              label={isBn ? "কার্যপত্র / সংযুক্তি (ঐচ্ছিক)" : "Working Papers / Attachments (Optional)"}
              files={workingPapers}
              onChange={setWorkingPapers}
              multiple
              colSpan={1}
            />
          </div>
        </div>
      </ViewModal>
      <AttachmentPreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
    </div>
  );
}
