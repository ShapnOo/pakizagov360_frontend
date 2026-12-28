import {
  GRIEVANCE_MAIN_USER,
  GRIEVANCE_OFFICERS,
  type ComplaintPriority,
  type ComplaintStatus,
  type GrievanceRole,
  type IntakeChannel,
  type RelatedModuleCode,
} from "../constants/grievanceConstants";
import type { SensitivityLevel } from "@/components/shared/feedback/SensitivityBadge";
import { getGrievanceDb, updateGrievanceDb } from "../data/mockGrievanceDb";
import type {
  AccReferral,
  AppealRecord,
  ApprovalChainConfig,
  AuditEntry,
  CallbackRequest,
  ComplaintRecord,
  CorrespondenceItem,
  CsatFeedback,
  EvidenceItem,
  FocalPointConfig,
  GrievanceDbState,
  GrievanceTypeConfig,
  HearingRecord,
  HelpdeskTicket,
  HolidayEntry,
  InvestigationReport,
  KnowledgeArticle,
  LegalLinkedCase,
  NonMaintainableGroundConfig,
  OpinionRequest,
  ResolutionDraft,
  RtiClockType,
  RtiRequest,
  SeaShCase,
  SiteVisitRecord,
  SlaPolicyConfig,
  TemplateConfig,
  TimelineEvent,
} from "../types";
import {
  addWorkingDays,
  computeRtiDueDates,
  generateSixDigitPin,
  generateTrackingNo,
} from "./slaEngine";

export interface ServiceResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

function nowIso(): string {
  return new Date().toISOString();
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function appendAudit(
  db: GrievanceDbState,
  entry: Omit<AuditEntry, "id" | "timestamp">,
): AuditEntry[] {
  const newEntry: AuditEntry = {
    ...entry,
    id: uid("aud"),
    timestamp: nowIso(),
  };
  return [newEntry, ...db.auditLogs];
}

function appendTimeline(
  db: GrievanceDbState,
  event: Omit<TimelineEvent, "id" | "timestamp">,
): TimelineEvent[] {
  const newEvent: TimelineEvent = {
    ...event,
    id: uid("tl"),
    timestamp: nowIso(),
  };
  return [newEvent, ...db.timelines];
}

/**
 * Check Conflict-of-Interest (COI) Hard Guard before assigning/reassigning an officer.
 */
export function checkCoiConflict(
  complaint: ComplaintRecord,
  targetOfficerId: string,
): { blocked: boolean; reason?: string; suggestedOfficer?: { id: string; name: string } } {
  const officer = GRIEVANCE_OFFICERS.find((o) => o.id === targetOfficerId);
  if (!officer) return { blocked: false };

  if (complaint.accusedOfficerId && complaint.accusedOfficerId === targetOfficerId) {
    const alt = GRIEVANCE_OFFICERS.find(
      (o) =>
        o.id !== complaint.accusedOfficerId &&
        o.unitId !== complaint.accusedUnitId &&
        (o.role === "GRO" || o.role === "LEGAL" || o.role === "INV"),
    );
    return {
      blocked: true,
      reason: `COI Hard Guard: ${officer.name} is named as the accused officer in ${complaint.trackingNo}. Assignment is strictly prohibited.`,
      suggestedOfficer: alt ? { id: alt.id, name: alt.name } : undefined,
    };
  }

  if (complaint.accusedUnitId && complaint.accusedUnitId === officer.unitId && officer.role !== "LEGAL" && officer.role !== "SUPER_ADMIN") {
    const alt = GRIEVANCE_OFFICERS.find(
      (o) =>
        o.id !== complaint.accusedOfficerId &&
        o.unitId !== complaint.accusedUnitId &&
        (o.role === "GRO" || o.role === "INV" || o.role === "CO"),
    );
    return {
      blocked: true,
      reason: `COI Hard Guard: ${officer.name} belongs to the accused unit (${complaint.accusedUnitId}). Select an officer from an independent unit.`,
      suggestedOfficer: alt ? { id: alt.id, name: alt.name } : undefined,
    };
  }

  return { blocked: false };
}

// ---------------------------------------------------------------------------
// 1. COMPLAINT INTAKE, TRIAGE, COI GUARD & DUPLICATE MERGE
// ---------------------------------------------------------------------------

export interface CreateComplaintInput {
  subject: string;
  subjectBn?: string;
  description: string;
  categoryCode: string;
  priority: ComplaintPriority;
  sensitivity: SensitivityLevel;
  channel: IntakeChannel;
  officeId: string;
  division: string;
  district?: string;
  relatedModule?: RelatedModuleCode;
  relatedRefNo?: string;
  helpline333TicketNo?: string;
  eOfficeRefNo?: string;
  isAnonymous?: boolean;
  isWhistleblowerProtected?: boolean;
  complainantName?: string;
  complainantMobile?: string;
  complainantEmail?: string;
  complainantNid?: string;
  accusedOfficerId?: string;
  accusedOfficerName?: string;
  accusedUnitId?: string;
  saveAsDraft?: boolean;
  actorName?: string;
  actorRole?: GrievanceRole | "CITIZEN";
}

export function createComplaint(input: CreateComplaintInput): ServiceResult<{ complaint: ComplaintRecord; pin?: string }> {
  const db = getGrievanceDb();
  const typeCfg = db.grievanceTypes.find((t) => t.code === input.categoryCode);
  const slaDays =
    input.priority === "LIFE_LIBERTY_24H"
      ? 1
      : typeCfg?.defaultSlaWorkingDays ?? 20;
  const submittedAt = nowIso().slice(0, 10);
  const slaDueDate = addWorkingDays(submittedAt, slaDays, db.holidays);
  const trackingNo = generateTrackingNo(db.complaints.length + 100);
  const pin = input.isAnonymous ? generateSixDigitPin() : undefined;

  const isSeaSh = input.sensitivity === "SEA_SH_CONFIDENTIAL" || input.categoryCode === "SEA_SH";
  const status: ComplaintStatus = input.saveAsDraft ? "DRAFT" : isSeaSh ? "ASSIGNED" : "SUBMITTED";
  const legalFocal = GRIEVANCE_OFFICERS.find((o) => o.role === "LEGAL");

  const complaint: ComplaintRecord = {
    id: uid("cmp"),
    trackingNo,
    pinHash: pin,
    subject: input.subject.trim(),
    subjectBn: input.subjectBn?.trim(),
    description: input.description.trim(),
    categoryCode: input.categoryCode,
    status,
    priority: input.priority,
    sensitivity: isSeaSh ? "SEA_SH_CONFIDENTIAL" : input.sensitivity,
    channel: input.isAnonymous ? "ANONYMOUS_PORTAL" : input.channel,
    officeId: input.officeId,
    division: input.division,
    district: input.district,
    relatedModule: input.relatedModule ?? "NONE",
    relatedRefNo: input.relatedRefNo?.trim() || undefined,
    helpline333TicketNo: input.helpline333TicketNo?.trim() || undefined,
    eOfficeRefNo: input.eOfficeRefNo?.trim() || undefined,
    complainant: {
      isAnonymous: Boolean(input.isAnonymous),
      isWhistleblowerProtected: Boolean(input.isWhistleblowerProtected || input.sensitivity === "WHISTLEBLOWER_2011"),
      fullName: input.isAnonymous ? undefined : input.complainantName?.trim(),
      mobile: input.isAnonymous ? undefined : input.complainantMobile?.trim(),
      email: input.isAnonymous ? undefined : input.complainantEmail?.trim(),
      nid: input.isAnonymous ? undefined : input.complainantNid?.trim(),
    },
    accusedOfficerId: input.accusedOfficerId || undefined,
    accusedOfficerName: input.accusedOfficerName || undefined,
    accusedUnitId: input.accusedUnitId || undefined,
    assignedOfficerId: isSeaSh ? legalFocal?.id : undefined,
    assignedOfficerName: isSeaSh ? legalFocal?.name : undefined,
    assignedRole: isSeaSh ? "LEGAL" : undefined,
    slaTargetWorkingDays: slaDays,
    submittedAt,
    slaDueDate,
    slaPaused: false,
    interimReplySentCount: 0,
    escalatedLevel: isSeaSh ? 1 : 0,
    remedyRequired: typeCfg?.requiresRemedyVerification ?? false,
    remedyVerified: false,
    tags: [
      ...(input.isAnonymous ? ["Anonymous"] : []),
      ...(isSeaSh ? ["SEA/SH"] : []),
      ...(input.sensitivity === "WHISTLEBLOWER_2011" ? ["Act 2011"] : []),
    ],
    reopenedCount: 0,
    updatedAt: nowIso(),
  };

  updateGrievanceDb((curr) => ({
    ...curr,
    complaints: [complaint, ...curr.complaints],
    seaShCases: isSeaSh
      ? [
          {
            id: uid("sea"),
            caseNo: `SEASH-2026-${String(curr.seaShCases.length + 1).padStart(3, "0")}`,
            complaintId: complaint.id,
            trackingNo: complaint.trackingNo,
            survivorConsentRecorded: true,
            safetyPlanActive: false,
            focalPointOfficerId: legalFocal?.id ?? "off-leg-01",
            focalPointOfficerName: legalFocal?.name ?? "Adv. Sabina Yasmin",
            incidentCategory: "HARASSMENT",
            supportReferralProvided: false,
            confidentialStatus: "INTAKE_SHIELDED",
            lastReviewedAt: submittedAt,
          },
          ...curr.seaShCases,
        ]
      : curr.seaShCases,
    timelines: appendTimeline(curr, {
      complaintId: complaint.id,
      actorName: input.actorName ?? (input.isAnonymous ? "Anonymous Citizen" : input.complainantName || GRIEVANCE_MAIN_USER.name),
      actorRole: input.actorRole ?? "SUPER_ADMIN",
      action: input.saveAsDraft ? "Saved as Draft" : "Complaint Lodged",
      details: `${complaint.trackingNo} via ${complaint.channel}${isSeaSh ? " (Auto-routed to SEA/SH Focal Point)" : ""}.`,
      type: "INTAKE",
    }),
    auditLogs: appendAudit(curr, {
      entityType: complaint.sensitivity === "WHISTLEBLOWER_2011" ? "WHISTLEBLOWER" : "COMPLAINT",
      entityId: complaint.id,
      trackingNo: complaint.trackingNo,
      actorName: input.actorName ?? GRIEVANCE_MAIN_USER.name,
      actorRole: input.actorRole ?? "SUPER_ADMIN",
      action: input.saveAsDraft ? "Created complaint draft" : "Created complaint record",
      fieldDiff: `status: ${status}, sensitivity: ${complaint.sensitivity}`,
    }),
  }));

  return { ok: true, data: { complaint, pin } };
}

export function assignComplaint(
  complaintId: string,
  targetOfficerId: string,
  actorName = GRIEVANCE_MAIN_USER.name,
  actorRole: GrievanceRole = "GRO",
): ServiceResult {
  const db = getGrievanceDb();
  const complaint = db.complaints.find((c) => c.id === complaintId);
  if (!complaint) return { ok: false, error: "Complaint not found." };

  const coi = checkCoiConflict(complaint, targetOfficerId);
  if (coi.blocked) {
    updateGrievanceDb((curr) => ({
      ...curr,
      auditLogs: appendAudit(curr, {
        entityType: "COMPLAINT",
        entityId: complaintId,
        trackingNo: complaint.trackingNo,
        actorName,
        actorRole,
        action: "COI Hard Guard blocked assignment",
        fieldDiff: `blockedOfficer: ${targetOfficerId}`,
      }),
    }));
    return {
      ok: false,
      error: coi.reason + (coi.suggestedOfficer ? ` Suggested alternate: ${coi.suggestedOfficer.name}.` : ""),
    };
  }

  const officer = GRIEVANCE_OFFICERS.find((o) => o.id === targetOfficerId);
  if (!officer) return { ok: false, error: "Target officer not found." };

  updateGrievanceDb((curr) => ({
    ...curr,
    complaints: curr.complaints.map((c) =>
      c.id === complaintId
        ? {
            ...c,
            assignedOfficerId: officer.id,
            assignedOfficerName: officer.name,
            assignedRole: officer.role,
            status: c.status === "SUBMITTED" || c.status === "TRIAGE" ? "ASSIGNED" : c.status,
            updatedAt: nowIso(),
          }
        : c,
    ),
    timelines: appendTimeline(curr, {
      complaintId,
      actorName,
      actorRole,
      action: "Assigned Officer",
      details: `Assigned to ${officer.name} (${officer.designation}).`,
      type: "ASSIGN",
    }),
    auditLogs: appendAudit(curr, {
      entityType: "COMPLAINT",
      entityId: complaintId,
      trackingNo: complaint.trackingNo,
      actorName,
      actorRole,
      action: `Assigned to ${officer.name}`,
      fieldDiff: `assignedOfficer: ${complaint.assignedOfficerName ?? "Unassigned"} → ${officer.name}`,
    }),
  }));

  return { ok: true };
}

export function transferComplaint(
  complaintId: string,
  targetOfficeId: string,
  reason: string,
  actorName = GRIEVANCE_MAIN_USER.name,
  actorRole: GrievanceRole = "GRO",
): ServiceResult {
  const db = getGrievanceDb();
  const complaint = db.complaints.find((c) => c.id === complaintId);
  if (!complaint) return { ok: false, error: "Complaint not found." };

  updateGrievanceDb((curr) => ({
    ...curr,
    complaints: curr.complaints.map((c) =>
      c.id === complaintId
        ? { ...c, officeId: targetOfficeId, status: "TRANSFERRED", updatedAt: nowIso() }
        : c,
    ),
    timelines: appendTimeline(curr, {
      complaintId,
      actorName,
      actorRole,
      action: "Inter-Office Transfer",
      details: `Transferred to ${targetOfficeId}. Reason: ${reason}`,
      type: "TRANSFER",
    }),
    auditLogs: appendAudit(curr, {
      entityType: "COMPLAINT",
      entityId: complaintId,
      trackingNo: complaint.trackingNo,
      actorName,
      actorRole,
      action: `Transferred to ${targetOfficeId}`,
      fieldDiff: `officeId: ${complaint.officeId} → ${targetOfficeId}`,
    }),
  }));
  return { ok: true };
}

export function mergeDuplicateComplaints(
  primaryId: string,
  duplicateId: string,
  actorName = GRIEVANCE_MAIN_USER.name,
  actorRole: GrievanceRole = "GRO",
): ServiceResult {
  if (primaryId === duplicateId) return { ok: false, error: "Cannot merge a complaint into itself." };
  const db = getGrievanceDb();
  const primary = db.complaints.find((c) => c.id === primaryId);
  const dup = db.complaints.find((c) => c.id === duplicateId);
  if (!primary || !dup) return { ok: false, error: "Complaint record not found." };

  updateGrievanceDb((curr) => ({
    ...curr,
    complaints: curr.complaints.map((c) => {
      if (c.id === primaryId) {
        return {
          ...c,
          mergedIds: Array.from(new Set([...(c.mergedIds ?? []), duplicateId])),
          updatedAt: nowIso(),
        };
      }
      if (c.id === duplicateId) {
        return {
          ...c,
          status: "MERGED_DUPLICATE",
          duplicateOfId: primaryId,
          updatedAt: nowIso(),
        };
      }
      return c;
    }),
    timelines: appendTimeline(curr, {
      complaintId: primaryId,
      actorName,
      actorRole,
      action: "Duplicate Merged",
      details: `Merged ${dup.trackingNo} into ${primary.trackingNo}.`,
      type: "ASSIGN",
    }),
    auditLogs: appendAudit(curr, {
      entityType: "COMPLAINT",
      entityId: duplicateId,
      trackingNo: dup.trackingNo,
      actorName,
      actorRole,
      action: `Merged duplicate into ${primary.trackingNo}`,
      fieldDiff: "status: MERGED_DUPLICATE",
    }),
  }));
  return { ok: true };
}

export function logPiiReveal(
  complaintId: string,
  trackingNo: string,
  fieldLabel: string,
  actorName = GRIEVANCE_MAIN_USER.name,
  actorRole: GrievanceRole = "GRO",
): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    auditLogs: appendAudit(curr, {
      entityType: "PII_REVEAL",
      entityId: complaintId,
      trackingNo,
      actorName,
      actorRole,
      action: `Revealed protected PII field: ${fieldLabel}`,
      fieldDiff: "act2011_access_logged: true",
    }),
  }));
}

export function updateComplaintStatus(
  complaintId: string,
  status: ComplaintStatus,
  note: string,
  actorName = GRIEVANCE_MAIN_USER.name,
  actorRole: GrievanceRole = "GRO",
): ServiceResult {
  const db = getGrievanceDb();
  const c = db.complaints.find((x) => x.id === complaintId);
  if (!c) return { ok: false, error: "Complaint not found." };

  // Invariant 2: Remedy Execution Verification Gate
  if (status === "CLOSED" && c.remedyRequired && !c.remedyVerified) {
    return {
      ok: false,
      error: "Remedy Verification Gate: This complaint requires verified remedy execution before final closure.",
    };
  }

  updateGrievanceDb((curr) => ({
    ...curr,
    complaints: curr.complaints.map((item) =>
      item.id === complaintId
        ? {
            ...item,
            status,
            closedAt: status === "CLOSED" ? nowIso().slice(0, 10) : item.closedAt,
            reopenedCount: status === "REOPENED" ? item.reopenedCount + 1 : item.reopenedCount,
            updatedAt: nowIso(),
          }
        : item,
    ),
    timelines: appendTimeline(curr, {
      complaintId,
      actorName,
      actorRole,
      action: `Status → ${status}`,
      details: note,
      type: status === "CLOSED" || status === "RESOLVED_REMEDY_PENDING" ? "REMEDY" : "DECISION",
    }),
    auditLogs: appendAudit(curr, {
      entityType: "COMPLAINT",
      entityId: complaintId,
      trackingNo: c.trackingNo,
      actorName,
      actorRole,
      action: `Status updated: ${c.status} → ${status}`,
      fieldDiff: note,
    }),
  }));
  return { ok: true };
}

export function markNonMaintainable(
  complaintId: string,
  groundCode: string,
  justification: string,
  actorName = GRIEVANCE_MAIN_USER.name,
  actorRole: GrievanceRole = "GRO",
): ServiceResult {
  if (!groundCode || !justification.trim()) {
    return { ok: false, error: "Statutory non-maintainable ground and written justification are mandatory." };
  }
  const db = getGrievanceDb();
  const c = db.complaints.find((x) => x.id === complaintId);
  if (!c) return { ok: false, error: "Complaint not found." };

  updateGrievanceDb((curr) => ({
    ...curr,
    complaints: curr.complaints.map((item) =>
      item.id === complaintId
        ? {
            ...item,
            status: "REJECTED_NON_MAINTAINABLE",
            nonMaintainableGroundCode: groundCode,
            closedAt: nowIso().slice(0, 10),
            updatedAt: nowIso(),
          }
        : item,
    ),
    timelines: appendTimeline(curr, {
      complaintId,
      actorName,
      actorRole,
      action: "Marked Non-Maintainable",
      details: `Ground: ${groundCode}. ${justification}`,
      type: "DECISION",
    }),
    auditLogs: appendAudit(curr, {
      entityType: "COMPLAINT",
      entityId: complaintId,
      trackingNo: c.trackingNo,
      actorName,
      actorRole,
      action: `Closed as Non-Maintainable (${groundCode})`,
      fieldDiff: justification,
    }),
  }));
  return { ok: true };
}

export function verifyRemedyAndClose(
  complaintId: string,
  proofNote: string,
  actorName = GRIEVANCE_MAIN_USER.name,
  actorRole: GrievanceRole = "GRO",
): ServiceResult {
  if (!proofNote.trim()) return { ok: false, error: "Verification proof note is required." };
  const db = getGrievanceDb();
  const c = db.complaints.find((x) => x.id === complaintId);
  if (!c) return { ok: false, error: "Complaint not found." };
  const today = nowIso().slice(0, 10);

  updateGrievanceDb((curr) => ({
    ...curr,
    complaints: curr.complaints.map((item) =>
      item.id === complaintId
        ? {
            ...item,
            remedyVerified: true,
            remedyVerifiedBy: actorName,
            remedyVerifiedAt: today,
            status: "CLOSED",
            closedAt: today,
            updatedAt: nowIso(),
          }
        : item,
    ),
    resolutions: curr.resolutions.map((r) =>
      r.complaintId === complaintId
        ? {
            ...r,
            remedyVerified: true,
            remedyVerifiedBy: actorName,
            remedyVerifiedAt: today,
            remedyProofNote: proofNote,
            status: "CLOSED",
          }
        : r,
    ),
    timelines: appendTimeline(curr, {
      complaintId,
      actorName,
      actorRole,
      action: "Remedy Verified & Closed",
      details: proofNote,
      type: "REMEDY",
    }),
    auditLogs: appendAudit(curr, {
      entityType: "RESOLUTION",
      entityId: complaintId,
      trackingNo: c.trackingNo,
      actorName,
      actorRole,
      action: "Remedy verified and complaint closed",
      fieldDiff: proofNote,
    }),
  }));
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 2. INVESTIGATION, EVIDENCE, HEARINGS, CORRESPONDENCE & OPINIONS
// ---------------------------------------------------------------------------

export function addEvidence(item: Omit<EvidenceItem, "id" | "uploadedAt">): ServiceResult<EvidenceItem> {
  const newEv: EvidenceItem = {
    ...item,
    id: uid("ev"),
    uploadedAt: nowIso(),
    disclosableInRti: item.documentType === "INTERNAL_NOTE_SHEET" ? false : item.disclosableInRti,
  };
  updateGrievanceDb((curr) => ({
    ...curr,
    evidence: [newEv, ...curr.evidence],
    auditLogs: appendAudit(curr, {
      entityType: "EVIDENCE",
      entityId: newEv.id,
      actorName: item.uploadedBy,
      actorRole: item.uploadedByRole,
      action: `Uploaded evidence: ${item.fileName}`,
      fieldDiff: `type: ${item.documentType}, disclosableInRti: ${newEv.disclosableInRti}`,
    }),
  }));
  return { ok: true, data: newEv };
}

export function addSiteVisit(visit: Omit<SiteVisitRecord, "id" | "createdAt">): ServiceResult<SiteVisitRecord> {
  const rec: SiteVisitRecord = { ...visit, id: uid("sv"), createdAt: nowIso() };
  updateGrievanceDb((curr) => ({
    ...curr,
    siteVisits: [rec, ...curr.siteVisits],
    timelines: appendTimeline(curr, {
      complaintId: visit.complaintId,
      actorName: visit.officerName,
      actorRole: "INV",
      action: `Site Visit (${visit.status})`,
      details: `${visit.location} — ${visit.purpose}`,
      type: "INVESTIGATION",
    }),
  }));
  return { ok: true, data: rec };
}

export function addHearing(hearing: Omit<HearingRecord, "id" | "createdAt">): ServiceResult<HearingRecord> {
  const rec: HearingRecord = { ...hearing, id: uid("hr"), createdAt: nowIso() };
  updateGrievanceDb((curr) => ({
    ...curr,
    hearings: [rec, ...curr.hearings],
    complaints: curr.complaints.map((c) =>
      c.id === hearing.complaintId ? { ...c, status: "HEARING_SCHEDULED", updatedAt: nowIso() } : c,
    ),
    timelines: appendTimeline(curr, {
      complaintId: hearing.complaintId,
      actorName: hearing.presidingOfficerName,
      actorRole: "GRO",
      action: "Hearing Scheduled",
      details: `${hearing.hearingDate} ${hearing.hearingTime} at ${hearing.venue}`,
      type: "HEARING",
    }),
  }));
  return { ok: true, data: rec };
}

export function updateHearingMinutes(
  hearingId: string,
  minutesSummary: string,
  outcome: string,
  status: HearingRecord["status"] = "HELD",
): ServiceResult {
  updateGrievanceDb((curr) => ({
    ...curr,
    hearings: curr.hearings.map((h) =>
      h.id === hearingId ? { ...h, minutesSummary, outcome, status } : h,
    ),
  }));
  return { ok: true };
}

export function addInvestigationReport(
  report: Omit<InvestigationReport, "id" | "submittedAt">,
): ServiceResult<InvestigationReport> {
  const rec: InvestigationReport = { ...report, id: uid("ir"), submittedAt: nowIso() };
  updateGrievanceDb((curr) => ({
    ...curr,
    investigationReports: [rec, ...curr.investigationReports],
    timelines: appendTimeline(curr, {
      complaintId: report.complaintId,
      actorName: report.investigatorName,
      actorRole: "INV",
      action: "Investigation Report Submitted",
      details: `Finding: ${report.allegationSubstantiated}. ${report.summary}`,
      type: "INVESTIGATION",
    }),
  }));
  return { ok: true, data: rec };
}

export function addCorrespondence(
  item: Omit<CorrespondenceItem, "id" | "sentAt">,
): ServiceResult<CorrespondenceItem> {
  const rec: CorrespondenceItem = { ...item, id: uid("corr"), sentAt: nowIso() };
  updateGrievanceDb((curr) => ({
    ...curr,
    correspondence: [rec, ...curr.correspondence],
    complaints: curr.complaints.map((c) => {
      if (c.id !== item.complaintId) return c;
      if (item.type === "INTERIM_REPLY") {
        return {
          ...c,
          status: "INTERIM_REPLIED",
          interimReplySentCount: c.interimReplySentCount + 1,
          lastInterimReplyAt: nowIso().slice(0, 10),
          updatedAt: nowIso(),
        };
      }
      if (item.type === "QUERY_TO_CITIZEN") {
        return {
          ...c,
          status: "QUERY_SENT",
          slaPaused: true,
          slaPauseReason: item.subject,
          updatedAt: nowIso(),
        };
      }
      return c;
    }),
    timelines: appendTimeline(curr, {
      complaintId: item.complaintId,
      actorName: item.sentBy,
      actorRole: "GRO",
      action: `Correspondence: ${item.type}`,
      details: item.subject,
      type: "CORRESPONDENCE",
    }),
  }));
  return { ok: true, data: rec };
}

export function addOpinionRequest(req: Omit<OpinionRequest, "id">): ServiceResult {
  const rec: OpinionRequest = { ...req, id: uid("op") };
  updateGrievanceDb((curr) => ({ ...curr, opinionRequests: [rec, ...curr.opinionRequests] }));
  return { ok: true };
}

export function respondOpinionRequest(opinionId: string, opinionText: string): ServiceResult {
  updateGrievanceDb((curr) => ({
    ...curr,
    opinionRequests: curr.opinionRequests.map((o) =>
      o.id === opinionId ? { ...o, opinionText, respondedAt: nowIso().slice(0, 10), status: "RECEIVED" } : o,
    ),
  }));
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 3. RESOLUTIONS, APPROVAL CHAIN & APPEALS
// ---------------------------------------------------------------------------

export function saveResolutionDraft(
  input: Omit<ResolutionDraft, "id" | "draftedAt" | "approvalSteps" | "status">,
): ServiceResult<ResolutionDraft> {
  const db = getGrievanceDb();
  const c = db.complaints.find((x) => x.id === input.complaintId);
  if (!c) return { ok: false, error: "Complaint not found." };

  const draft: ResolutionDraft = {
    ...input,
    id: uid("res"),
    draftedAt: nowIso(),
    status: "IN_APPROVAL",
    approvalSteps: [
      {
        stepNo: 1,
        role: "GRO",
        officerId: "off-gro-01",
        officerName: "Farhana Rahman",
        status: "PENDING",
      },
      {
        stepNo: 2,
        role: "AUTH",
        officerId: "off-auth-01",
        officerName: "Nazmul Karim",
        status: "WAITING",
      },
    ],
  };

  updateGrievanceDb((curr) => ({
    ...curr,
    resolutions: [draft, ...curr.resolutions],
    complaints: curr.complaints.map((item) =>
      item.id === input.complaintId
        ? { ...item, status: "APPROVAL_PENDING", remedyRequired: input.remedyRequired, updatedAt: nowIso() }
        : item,
    ),
    auditLogs: appendAudit(curr, {
      entityType: "RESOLUTION",
      entityId: draft.id,
      trackingNo: draft.trackingNo,
      actorName: input.draftedBy,
      actorRole: "CO",
      action: "Submitted resolution draft for approval chain",
      fieldDiff: `outcome: ${draft.outcomeType}`,
    }),
  }));
  return { ok: true, data: draft };
}

export function actOnResolutionApproval(
  resolutionId: string,
  action: "APPROVE" | "RETURN",
  remarks: string,
  actorName = GRIEVANCE_MAIN_USER.name,
  actorRole: GrievanceRole = "AUTH",
): ServiceResult {
  const db = getGrievanceDb();
  const res = db.resolutions.find((r) => r.id === resolutionId);
  if (!res) return { ok: false, error: "Resolution not found." };

  let nextStatus: ResolutionDraft["status"] = res.status;
  const steps = res.approvalSteps.map((s) => ({ ...s }));
  const pendingIdx = steps.findIndex((s) => s.status === "PENDING");

  if (action === "RETURN") {
    if (pendingIdx >= 0) {
      steps[pendingIdx].status = "RETURNED";
      steps[pendingIdx].remarks = remarks;
      steps[pendingIdx].actedAt = nowIso();
    }
    nextStatus = "RETURNED";
  } else {
    if (pendingIdx >= 0) {
      steps[pendingIdx].status = "APPROVED";
      steps[pendingIdx].remarks = remarks;
      steps[pendingIdx].actedAt = nowIso();
      if (steps[pendingIdx + 1]) {
        steps[pendingIdx + 1].status = "PENDING";
        nextStatus = "IN_APPROVAL";
      } else {
        nextStatus = "APPROVED";
      }
    }
  }

  updateGrievanceDb((curr) => ({
    ...curr,
    resolutions: curr.resolutions.map((r) =>
      r.id === resolutionId ? { ...r, approvalSteps: steps, status: nextStatus } : r,
    ),
    complaints: curr.complaints.map((c) => {
      if (c.id !== res.complaintId) return c;
      if (nextStatus === "RETURNED") return { ...c, status: "RETURNED", updatedAt: nowIso() };
      if (nextStatus === "APPROVED") {
        return {
          ...c,
          status: c.remedyRequired ? "RESOLVED_REMEDY_PENDING" : "CLOSED",
          closedAt: c.remedyRequired ? undefined : nowIso().slice(0, 10),
          updatedAt: nowIso(),
        };
      }
      return c;
    }),
    auditLogs: appendAudit(curr, {
      entityType: "RESOLUTION",
      entityId: resolutionId,
      trackingNo: res.trackingNo,
      actorName,
      actorRole,
      action: `Resolution ${action}`,
      fieldDiff: remarks,
    }),
  }));
  return { ok: true };
}

export function fileAppeal(
  complaintId: string,
  reason: string,
  requestedRelief: string,
  appellantName: string,
  isAnonymous = false,
): ServiceResult<AppealRecord> {
  const db = getGrievanceDb();
  const c = db.complaints.find((x) => x.id === complaintId);
  if (!c) return { ok: false, error: "Complaint not found." };

  const appeal: AppealRecord = {
    id: uid("app"),
    appealNo: `APL-2026-${String(db.appeals.length + 1).padStart(3, "0")}`,
    complaintId,
    trackingNo: c.trackingNo,
    appellantName: isAnonymous ? "Anonymous Appellant" : appellantName,
    isAnonymous,
    filedAt: nowIso().slice(0, 10),
    reason,
    requestedRelief,
    assignedAppellateId: "off-app-01",
    assignedAppellateName: "Dr. Ashraful Haque",
    slaDueDate: addWorkingDays(nowIso().slice(0, 10), 15, db.holidays),
    escalatedToCabinet: false,
    status: "FILED",
  };

  updateGrievanceDb((curr) => ({
    ...curr,
    appeals: [appeal, ...curr.appeals],
    complaints: curr.complaints.map((item) =>
      item.id === complaintId ? { ...item, status: "APPEALED", escalatedLevel: 2, updatedAt: nowIso() } : item,
    ),
    timelines: appendTimeline(curr, {
      complaintId,
      actorName: appeal.appellantName,
      actorRole: "CITIZEN",
      action: "Appeal Filed",
      details: `${appeal.appealNo}: ${reason}`,
      type: "APPEAL",
    }),
    auditLogs: appendAudit(curr, {
      entityType: "APPEAL",
      entityId: appeal.id,
      trackingNo: c.trackingNo,
      actorName: appeal.appellantName,
      actorRole: "CITIZEN",
      action: `Filed appeal ${appeal.appealNo}`,
      fieldDiff: reason,
    }),
  }));
  return { ok: true, data: appeal };
}

export function decideAppeal(
  appealId: string,
  decision: NonNullable<AppealRecord["decision"]>,
  decisionOrder: string,
  escalateCabinet = false,
): ServiceResult {
  updateGrievanceDb((curr) => ({
    ...curr,
    appeals: curr.appeals.map((a) =>
      a.id === appealId
        ? {
            ...a,
            decision,
            decisionOrder,
            decidedAt: nowIso().slice(0, 10),
            escalatedToCabinet: escalateCabinet || a.escalatedToCabinet,
            status: escalateCabinet ? "ESCALATED_CABINET" : "DECIDED",
          }
        : a,
    ),
  }));
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 4. SENSITIVE: RTI ACT 2009 (NOTE-SHEET EXCLUSION), ACC, SEA/SH, LEGAL
// ---------------------------------------------------------------------------

export function createRtiRequest(input: {
  applicantName: string;
  mobile: string;
  email?: string;
  officeId: string;
  informationRequested: string;
  clockType: RtiClockType;
  feePaidBdt: number;
}): ServiceResult<RtiRequest> {
  const db = getGrievanceDb();
  const submittedAt = input.clockType === "LIFE_LIBERTY_24H" ? nowIso() : nowIso().slice(0, 10);
  const { dueDate, refusalDueDate } = computeRtiDueDates(submittedAt, input.clockType, db.holidays);
  const rti: RtiRequest = {
    id: uid("rti"),
    rtiNo: `RTI-2026-${String(db.rtiRequests.length + 1).padStart(3, "0")}`,
    applicantName: input.applicantName,
    mobile: input.mobile,
    email: input.email,
    officeId: input.officeId,
    informationRequested: input.informationRequested,
    clockType: input.clockType,
    submittedAt,
    dueDate,
    refusalDueDate,
    feePaidBdt: input.feePaidBdt,
    assignedOfficerId: "off-gro-01",
    assignedOfficerName: "Farhana Rahman",
    status: "RECEIVED",
    attachedDocIds: [],
  };
  updateGrievanceDb((curr) => ({
    ...curr,
    rtiRequests: [rti, ...curr.rtiRequests],
    auditLogs: appendAudit(curr, {
      entityType: "RTI",
      entityId: rti.id,
      trackingNo: rti.rtiNo,
      actorName: input.applicantName,
      actorRole: "CITIZEN",
      action: `RTI Request filed (${input.clockType})`,
    }),
  }));
  return { ok: true, data: rti };
}

/**
 * Invariant 4: RTI Act 2009 Section 2 Note-Sheet Exclusion Guard.
 */
export function attachDocToRti(rtiId: string, evidenceId: string): ServiceResult {
  const db = getGrievanceDb();
  const ev = db.evidence.find((e) => e.id === evidenceId);
  if (!ev) return { ok: false, error: "Evidence document not found." };
  if (ev.documentType === "INTERNAL_NOTE_SHEET" || !ev.disclosableInRti) {
    return {
      ok: false,
      error: "RTI Act 2009 Sec 2 Exclusion: Internal Note-Sheets and non-disclosable documents CANNOT be attached to citizen RTI replies.",
    };
  }
  updateGrievanceDb((curr) => ({
    ...curr,
    rtiRequests: curr.rtiRequests.map((r) =>
      r.id === rtiId ? { ...r, attachedDocIds: Array.from(new Set([...r.attachedDocIds, evidenceId])) } : r,
    ),
  }));
  return { ok: true };
}

export function addAccReferral(ref: Omit<AccReferral, "id" | "referralNo" | "referredAt">): ServiceResult {
  const db = getGrievanceDb();
  const rec: AccReferral = {
    ...ref,
    id: uid("acc"),
    referralNo: `REF-2026-${String(db.accReferrals.length + 1).padStart(3, "0")}`,
    referredAt: nowIso().slice(0, 10),
  };
  updateGrievanceDb((curr) => ({
    ...curr,
    accReferrals: [rec, ...curr.accReferrals],
    auditLogs: appendAudit(curr, {
      entityType: "COMPLAINT",
      entityId: ref.complaintId,
      trackingNo: ref.trackingNo,
      actorName: ref.referredBy,
      actorRole: "LEGAL",
      action: `Created ${ref.referralType} referral (${rec.referralNo})`,
    }),
  }));
  return { ok: true };
}

export function updateSeaShCase(id: string, patch: Partial<SeaShCase>): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    seaShCases: curr.seaShCases.map((s) => (s.id === id ? { ...s, ...patch, lastReviewedAt: nowIso().slice(0, 10) } : s)),
  }));
}

export function addLegalCase(item: Omit<LegalLinkedCase, "id" | "legalRefNo" | "updatedAt">): void {
  const db = getGrievanceDb();
  const rec: LegalLinkedCase = {
    ...item,
    id: uid("leg"),
    legalRefNo: `LEG-2026-${String(db.legalCases.length + 1).padStart(3, "0")}`,
    updatedAt: nowIso().slice(0, 10),
  };
  updateGrievanceDb((curr) => ({ ...curr, legalCases: [rec, ...curr.legalCases] }));
}

// ---------------------------------------------------------------------------
// 5. SUPPORT, HELPDESK, KB & CSAT
// ---------------------------------------------------------------------------

export function addHelpdeskTicket(
  input: Omit<HelpdeskTicket, "id" | "ticketNo" | "createdAt" | "status">,
): HelpdeskTicket {
  const db = getGrievanceDb();
  const tk: HelpdeskTicket = {
    ...input,
    id: uid("tk"),
    ticketNo: `HD-2026-${String(db.helpdeskTickets.length + 1001)}`,
    status: "OPEN",
    createdAt: nowIso(),
  };
  updateGrievanceDb((curr) => ({ ...curr, helpdeskTickets: [tk, ...curr.helpdeskTickets] }));
  return tk;
}

export function convertTicketToComplaint(ticketId: string): ServiceResult<ComplaintRecord> {
  const db = getGrievanceDb();
  const tk = db.helpdeskTickets.find((t) => t.id === ticketId);
  if (!tk) return { ok: false, error: "Ticket not found." };
  const res = createComplaint({
    subject: tk.topic,
    description: tk.summary,
    categoryCode: "SERVICE_DELAY",
    priority: tk.priority === "HIGH" ? "HIGH" : "NORMAL",
    sensitivity: "NORMAL",
    channel: tk.channel === "HELPLINE_333" ? "HELPLINE_333" : "CITIZEN_PORTAL",
    officeId: tk.officeId,
    division: "Dhaka",
    complainantName: tk.citizenName,
    complainantMobile: tk.mobile,
    complainantEmail: tk.email,
  });
  if (!res.ok || !res.data) return { ok: false, error: res.error };

  const complaint = res.data.complaint;
  updateGrievanceDb((curr) => ({
    ...curr,
    helpdeskTickets: curr.helpdeskTickets.map((t) =>
      t.id === ticketId
        ? {
            ...t,
            status: "CONVERTED_COMPLAINT",
            convertedComplaintId: complaint.id,
            convertedTrackingNo: complaint.trackingNo,
          }
        : t,
    ),
  }));
  return { ok: true, data: complaint };
}

export function addCallbackRequest(input: {
  citizenName: string;
  mobile: string;
  preferredSlot: string;
  topic: string;
  language?: "bn" | "en";
}): void {
  const db = getGrievanceDb();
  const cb: CallbackRequest = {
    id: uid("cb"),
    requestNo: `CB-2026-${String(db.callbacks.length + 1).padStart(3, "0")}`,
    citizenName: input.citizenName,
    mobile: input.mobile,
    preferredSlot: input.preferredSlot,
    topic: input.topic,
    language: input.language ?? "en",
    assignedAgentName: "Rima Sultana",
    status: "PENDING",
    createdAt: nowIso(),
  };
  updateGrievanceDb((curr) => ({ ...curr, callbacks: [cb, ...curr.callbacks] }));
}

export function updateCallbackStatus(id: string, status: CallbackRequest["status"], outcomeNote?: string): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    callbacks: curr.callbacks.map((c) => (c.id === id ? { ...c, status, outcomeNote: outcomeNote ?? c.outcomeNote } : c)),
  }));
}

export function saveKnowledgeArticle(article: Omit<KnowledgeArticle, "id" | "updatedAt" | "helpfulCount" | "viewsCount"> & { id?: string }): void {
  updateGrievanceDb((curr) => {
    if (article.id) {
      return {
        ...curr,
        knowledgeArticles: curr.knowledgeArticles.map((k) =>
          k.id === article.id ? { ...k, ...article, updatedAt: nowIso().slice(0, 10) } : k,
        ),
      };
    }
    return {
      ...curr,
      knowledgeArticles: [
        {
          ...article,
          id: uid("kb"),
          helpfulCount: 0,
          viewsCount: 1,
          updatedAt: nowIso().slice(0, 10),
        },
        ...curr.knowledgeArticles,
      ],
    };
  });
}

export function submitCsatFeedback(input: Omit<CsatFeedback, "id" | "submittedAt">): void {
  const fb: CsatFeedback = { ...input, id: uid("cs"), submittedAt: nowIso().slice(0, 10) };
  updateGrievanceDb((curr) => ({
    ...curr,
    csatFeedbacks: [fb, ...curr.csatFeedbacks],
    complaints: input.trackingNo
      ? curr.complaints.map((c) => (c.trackingNo === input.trackingNo ? { ...c, csatScore: input.rating } : c))
      : curr.complaints,
  }));
}

// ---------------------------------------------------------------------------
// 6. SETTINGS CRUD (FORMS #1, #19, #20, #21, #22)
// ---------------------------------------------------------------------------

export function saveGrievanceType(item: Omit<GrievanceTypeConfig, "id"> & { id?: string }): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    grievanceTypes: item.id
      ? curr.grievanceTypes.map((x) => (x.id === item.id ? { ...x, ...item } : x))
      : [{ ...item, id: uid("gt") }, ...curr.grievanceTypes],
  }));
}

export function saveSlaPolicy(item: SlaPolicyConfig): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    slaPolicies: curr.slaPolicies.some((x) => x.id === item.id)
      ? curr.slaPolicies.map((x) => (x.id === item.id ? item : x))
      : [item, ...curr.slaPolicies],
  }));
}

export function saveFocalPoint(item: Omit<FocalPointConfig, "id"> & { id?: string }): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    focalPoints: item.id
      ? curr.focalPoints.map((x) => (x.id === item.id ? { ...x, ...item } : x))
      : [{ ...item, id: uid("fp") }, ...curr.focalPoints],
  }));
}

export function saveApprovalChain(item: Omit<ApprovalChainConfig, "id"> & { id?: string }): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    approvalChains: item.id
      ? curr.approvalChains.map((x) => (x.id === item.id ? { ...x, ...item } : x))
      : [{ ...item, id: uid("ac") }, ...curr.approvalChains],
  }));
}

export function saveTemplate(item: Omit<TemplateConfig, "id"> & { id?: string }): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    templates: item.id
      ? curr.templates.map((x) => (x.id === item.id ? { ...x, ...item } : x))
      : [{ ...item, id: uid("tpl") }, ...curr.templates],
  }));
}

export function saveNonMaintainableGround(item: Omit<NonMaintainableGroundConfig, "id"> & { id?: string }): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    nonMaintainableGrounds: item.id
      ? curr.nonMaintainableGrounds.map((x) => (x.id === item.id ? { ...x, ...item } : x))
      : [{ ...item, id: uid("nmg") }, ...curr.nonMaintainableGrounds],
  }));
}

export function addHoliday(item: Omit<HolidayEntry, "id">): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    holidays: [{ ...item, id: uid("hol") }, ...curr.holidays].sort((a, b) => a.date.localeCompare(b.date)),
  }));
}

export function deleteHoliday(id: string): void {
  updateGrievanceDb((curr) => ({
    ...curr,
    holidays: curr.holidays.filter((h) => h.id !== id),
  }));
}
