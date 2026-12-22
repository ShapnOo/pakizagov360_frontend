import type { EOfficeRole } from "@/stores/useAppStore";
import type { PriorityLevel } from "@/components/shared/feedback/PriorityBadge";
import type { SecurityLevel } from "@/components/shared/feedback/SecurityBadge";

export type RetentionClass = "CLASS_A" | "CLASS_B" | "CLASS_C" | "CLASS_D";

export type PotroType =
  | "OFFICIAL_LETTER"
  | "OFFICE_MEMO"
  | "OFFICE_ORDER"
  | "CIRCULAR"
  | "NOTIFICATION"
  | "DO_LETTER"
  | "UO_NOTE"
  | "PUBLIC_NOTICE"
  | "SUMMARY"
  | "REMINDER";

export interface PostHolder {
  userId: string;
  postId: string;
  nameBn: string;
  nameEn: string;
  designationBn: string;
  designationEn: string;
  sectionId: string;
  sectionNameEn: string;
  sectionNameBn: string;
  role: EOfficeRole;
  email: string;
  employeeId?: string;
  grade?: string;
  supervisorPostId?: string;
}

export interface AttachmentFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  uploadedByPostId: string;
  uploadedAt: string;
}

export interface MovementLog {
  id: string;
  entityType: "DAK" | "NOTHI" | "POTRO" | "UO_NOTE";
  entityId: string;
  fromPostId: string;
  fromName: string;
  fromDesignation: string;
  toPostId: string;
  toName: string;
  toDesignation: string;
  action:
    | "REGISTER"
    | "FORWARD"
    | "RETURN"
    | "APPROVE"
    | "REJECT"
    | "PULL_BACK"
    | "PARK"
    | "UNPARK"
    | "CLOSE"
    | "REOPEN"
    | "JARI";
  remark?: string;
  seenAt?: string;
  stayDurationMinutes?: number;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorUserId: string;
  actorPostId: string;
  actorName: string;
  actorDesignation: string;
  action: string;
  entityType: string;
  entityRef: string;
  summary: string;
  oldValue?: string;
  newValue?: string;
  ipAddress: string;
}

export interface DakItem {
  id: string;
  diaryNo: string;
  trackingNo?: string;
  category: "OFFICIAL" | "CITIZEN";
  dakType?: "ROUTINE" | "APPLICATION" | "GRIEVANCE" | "RTI" | "APPEAL";
  receiptMode: "HAND" | "POST" | "COURIER" | "EMAIL" | "PORTAL" | "D_NOTHI";
  receivedDate: string;
  receiptTime?: string;
  addressedTo?: string;
  receivedBy?: string;
  pageCount?: number;
  senderName: string;
  senderDesignation?: string;
  senderOrg: string;
  senderContact?: string;
  senderEmail?: string;
  citizenNid?: string;
  enclosureCount?: number;
  rtiOfficer?: string;
  rtiFeeAmount?: string;
  rtiFeeReceiptNo?: string;
  rtiAppealAuthority?: string;
  originalRefNo?: string;
  originalDate?: string;
  subject: string;
  priority: PriorityLevel;
  securityLevel: SecurityLevel;
  isSealed: boolean;
  status: "UNASSIGNED" | "IN_PROGRESS" | "IN_NOTHI" | "CLOSED" | "NO_ACTION";
  sectionId?: string;
  assignedPostId?: string;
  ccPostIds: string[];
  linkedNothiId?: string;
  dueDate: string;
  remarks?: string;
  closeReason?: string;
  closedByName?: string;
  closedAt?: string;
  attachments: AttachmentFile[];
  movements: MovementLog[];
}

export interface NoteParagraph {
  id: string;
  paragraphNo: number;
  contentHtml: string;
  flagRefs: string[];
  authorPostId: string;
  authorName: string;
  authorDesignation: string;
  createdAt: string;
  status: "DRAFT" | "SIGNED";
  decision?: "APPROVED" | "REJECTED" | "RETURNED" | "FORWARDED";
  decisionReason?: string;
  attachments?: AttachmentFile[];
}

export interface NothiFlag {
  label: string;
  targetType: "DAK" | "POTRO" | "ATTACHMENT" | "GUARD";
  targetId: string;
}

export interface NothiItem {
  id: string;
  nothiNo: string;
  nothiType: "MAIN" | "PART";
  parentNothiId?: string;
  linkedNothiIds: string[];
  subject: string;
  sectionId: string;
  subjectCode: string;
  priority: PriorityLevel;
  securityLevel: SecurityLevel;
  status: "RUNNING" | "AWAITING_APPROVAL" | "RETURNED" | "PARKED" | "CLOSED" | "ARCHIVED";
  currentHolderPostId: string;
  previousSenderPostId?: string;
  createdByPostId: string;
  createdAt: string;
  lastMovedAt: string;
  callUpDate?: string;
  retentionClass?: RetentionClass;
  closeReason?: string;
  closedByName?: string;
  closedAt?: string;
  notes: NoteParagraph[];
  linkedDakIds: string[];
  potroIds: string[];
  guardFileIds: string[];
  flags: NothiFlag[];
  movements: MovementLog[];
  chainSnapshot?: ApprovalChainStep[];
}

export interface UoNoteItem {
  id: string;
  refNo: string;
  subject: string;
  fromSectionId: string;
  fromPostId: string;
  toSectionId: string;
  toPostId: string;
  linkedNothiId?: string;
  priority: PriorityLevel;
  securityLevel?: SecurityLevel;
  dueDate?: string;
  ccPostIds?: string[];
  queryText: string;
  replyText?: string;
  attachments?: AttachmentFile[];
  thread?: {
    id: string;
    authorPostId: string;
    authorName: string;
    text: string;
    status: "PENDING" | "RETURNED" | "COMPLETED";
    createdAt: string;
  }[];
  status: "PENDING" | "RETURNED" | "COMPLETED";
  createdAt: string;
}

export interface PotroRecipient {
  id: string;
  name: string;
  designation?: string;
  organization: string;
  address?: string;
  email?: string;
  type: "TO" | "CC";
}

export interface DispatchLog {
  id: string;
  potroId: string;
  recipientId: string;
  recipientName: string;
  channel: "POST" | "COURIER" | "PEON_BOOK" | "EMAIL" | "D_NOTHI";
  dispatchDate: string;
  trackingOrPeonNo?: string;
  status: "PENDING" | "DISPATCHED" | "DELIVERED" | "FAILED";
  receiverName?: string;
  deliveredDate?: string;
  remarks?: string;
}

export interface PotroItem {
  id: string;
  nothiId: string;
  nothiNo: string;
  smarokNo?: string;
  potroType: PotroType;
  language: "bn" | "en";
  subject: string;
  referenceText?: string;
  bodyHtml: string;
  recipientsTo: PotroRecipient[];
  recipientsCc: PotroRecipient[];
  signatoryPostId: string;
  approverPostId?: string;
  chainSnapshot?: ApprovalChainStep[];
  attachmentIds: string[];
  status:
    | "DRAFT"
    | "AWAITING_APPROVAL"
    | "RETURNED"
    | "REJECTED"
    | "APPROVED_AWAITING_JARI"
    | "ISSUED";
  version: number;
  returnReason?: string;
  approvalCondition?: string;
  enclosureNames?: string[];
  issueDateIso?: string;
  issueDateBangla?: string;
  expectedReplyDate?: string;
  remindersSent: number;
  reminderSourcePotroId?: string;
  readByPostIds: string[];
  dispatchLogs: DispatchLog[];
  createdByPostId: string;
  updatedAt: string;
}

export interface DistributionGroup {
  id: string;
  nameBn: string;
  nameEn: string;
  members: Omit<PotroRecipient, "type">[];
}

export interface GuardFile {
  id: string;
  title: string;
  category: "ACT" | "RULE" | "POLICY" | "CIRCULAR" | "STANDING_ORDER";
  referenceNo: string;
  issueDate: string;
  issuingAuthority: string;
  sectionId?: string;
  tags: string[];
  file?: AttachmentFile;
}

export interface MeetingItem {
  id: string;
  title: string;
  meetingDate: string;
  startTime: string;
  endTime: string;
  venueOrLink: string;
  chairPostId: string;
  linkedNothiId?: string;
  noticeSmarokNo?: string;
  status: "UPCOMING" | "NOTICE_ISSUED" | "DRAFT_MINUTES" | "APPROVED_MINUTES";
  memberSecretaryPostId?: string;
  externalAttendees?: string;
  attendeePostIds: string[];
  presentPostIds: string[];
  agendaItems: { id: string; order: number; title: string; linkedNothiId?: string }[];
  agendaDecisions?: Record<string, string>;
  workingPapers?: AttachmentFile[];
  minutesHtml?: string;
  minutesApprovedByName?: string;
  minutesApprovedAt?: string;
  actionPointIds: string[];
}

export interface ActionPoint {
  id: string;
  meetingId: string;
  meetingTitle: string;
  decisionText: string;
  responsiblePostId: string;
  deadline: string;
  priority: PriorityLevel;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";
  remarks?: string;
}

export interface ArchiveItem {
  id: string;
  nothiId: string;
  nothiNo: string;
  subject: string;
  sectionId: string;
  closedDate: string;
  retentionClass: RetentionClass;
  disposalReviewDate: string | null;
  recordRoom: string;
  almirahNo: string;
  shelfNo: string;
  bundleNo: string;
  status: "ARCHIVED" | "DUE_FOR_REVIEW" | "PROPOSED_DESTRUCTION" | "DESTROYED";
  closingRemarks: string;
  legalHold?: boolean;
  classificationBasis?: string;
  peonLoan?: {
    issuedToPostId: string;
    issuedDate: string;
    expectedReturnDate: string;
    purpose?: string;
  };
  peonLoanHistory?: {
    id: string;
    issuedToPostId: string;
    issuedDate: string;
    expectedReturnDate: string;
    returnedDate: string;
    receivedBy: string;
    condition: "GOOD" | "FAIR" | "DAMAGED" | "MISSING_PAGES";
    remarks?: string;
    purpose?: string;
  }[];
}

export interface DestructionProposal {
  id: string;
  certificateNo: string;
  archivedNothiIds: string[];
  proposalReason: string;
  batchNo?: string;
  method?: "SHREDDING" | "PULPING" | "INCINERATION" | "DIGITAL_WIPE";
  witnessName?: string;
  proposedByPostId: string;
  proposedDate: string;
  approver1PostId: string;
  approver1Status: "PENDING" | "APPROVED";
  approver1SignedByPostId?: string;
  approver2PostId: string;
  approver2Status: "PENDING" | "APPROVED";
  approver2SignedByPostId?: string;
  status: "PENDING" | "APPROVED" | "COMPLETED";
}

export interface DelegationRecord {
  id: string;
  type: "DELEGATION" | "ADDITIONAL_CHARGE";
  fromPostId: string;
  toUserId: string;
  startDate: string;
  endDate: string;
  scope: "FULL" | "VIEW_AND_NOTE" | "APPROVAL_EXCLUDED";
  orderRefNo?: string;
  reason: string;
  active: boolean;
}

export interface OrganogramNode {
  id: string;
  parentId?: string;
  level: "MINISTRY" | "DIRECTORATE" | "WING" | "SECTION";
  codeSegment: string;
  nameBn: string;
  nameEn: string;
}

export interface NumberingConfig {
  ministryCode: string;
  directorateCode: string;
  geoCode: string;
  subOfficeCode: string;
  year: string;
  serialPadding: number;
  nextNothiSerial: number;
  nextSmarokSerial: number;
  nextDakSerial: number;
}

export interface ApprovalChainStep {
  order: number;
  postId: string;
  roleLabel: string;
  canApprove: boolean;
}

export interface ApprovalChainConfig {
  id: string;
  nameEn: string;
  nameBn: string;
  appliesTo?: "ALL" | "NOTHI" | "POTRO" | "URGENT";
  isDefault: boolean;
  steps: ApprovalChainStep[];
}

export interface LetterTemplateItem {
  id: string;
  nameEn: string;
  nameBn: string;
  type: PotroType;
  descEn: string;
  descBn: string;
  bodyEn: string;
  bodyBn: string;
}
