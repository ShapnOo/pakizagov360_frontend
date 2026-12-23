import type { EOfficeRole } from "@/stores/useAppStore";

export type CspOfficerRole = EOfficeRole;

export type RecipientType = "G2C" | "G2B" | "G2G";

export type ApplicationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "PAYMENT_PENDING"
  | "UNDER_VERIFICATION"
  | "QUERY_SENT"
  | "INSPECTION_PENDING"
  | "INSPECTION_DONE"
  | "DEMAND_NOTE_ISSUED"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "CERTIFICATE_ISSUED"
  | "REJECTED"
  | "WITHDRAWN"
  | "CLOSED";

export type PaymentMethod =
  | "EKPAY"
  | "A_CHALLAN"
  | "MFS"
  | "CARD"
  | "BANK"
  | "COUNTER";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "REFUND_PENDING";

export interface DynamicFieldDef {
  id: string;
  key: string;
  labelEn: string;
  labelBn: string;
  type:
    | "text"
    | "number"
    | "date"
    | "select"
    | "textarea"
    | "checkbox"
    | "digit_boxes"
    | "table"
    | "section_heading"
    | "note_block"
    | "page_break"
    | "calculated";
  required: boolean;
  placeholderEn?: string;
  placeholderBn?: string;
  options?: { value: string; labelEn: string; labelBn: string }[];
  section?: string;
  colSpan?: 3 | 4 | 6 | 12;
  /** Render individual BD Govt character/digit boxes (e.g. NID 17, Date 8) */
  inputStyle?: "dotted" | "boxes";
  boxCount?: number;
  /** Repeating table config when type === "table" */
  tableColumns?: Array<{
    id: string;
    labelEn: string;
    labelBn: string;
    type?: "text" | "number" | "date";
    showSum?: boolean;
  }>;
  tableRows?: number;
  /** Conditional visibility rule */
  conditionalOn?: {
    fieldKey: string;
    operator?: "equals" | "not_equals" | "contains" | "not_empty";
    value?: string;
  };
  /** Validation rules for citizen input */
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    customError?: string;
  };
  /** Simple arithmetic formula using {fieldKey} when type === "calculated" */
  formula?: string;
}

export interface FormPaperLayout {
  govTitleEn: string;
  govTitleBn: string;
  officeNameEn: string;
  officeNameBn: string;
  formTitleEn?: string;
  formTitleBn?: string;
  showLogo: boolean;
  showPhotoBox: boolean;
  showApplicantSection: boolean;
  showDocumentsSection: boolean;
  showDeclaration: boolean;
  declarationEn: string;
  declarationBn: string;
  leftSignLabelEn: string;
  leftSignLabelBn: string;
  rightSignLabelEn: string;
  rightSignLabelBn: string;
  // Deep dynamic controls
  photoBoxPosition?: "LEFT" | "RIGHT";
  photoBoxLabelEn?: string;
  photoBoxLabelBn?: string;
  accentColor?: "slate" | "green" | "navy" | "blue";
  borderStyle?: "bold" | "thin" | "soft";
  fontDensity?: "compact" | "standard" | "spacious";
  sec1TitleEn?: string;
  sec1TitleBn?: string;
  sec2TitleEn?: string;
  sec2TitleBn?: string;
  sec3TitleEn?: string;
  sec3TitleBn?: string;
  applicantFields?: Array<{ id: string; labelEn: string; labelBn: string }>;
  footerNoteEn?: string;
  footerNoteBn?: string;
  watermarkText?: string;
  // Official BD Govt Letter/NOC additions
  websiteUrl?: string;
  numberFormat?: "en" | "bn";
  showMemoBar?: boolean;
  memoLabelEn?: string;
  memoLabelBn?: string;
  memoDefaultValue?: string;
  showSubjectLine?: boolean;
  subjectTextEn?: string;
  subjectTextBn?: string;
  showIntroParagraph?: boolean;
  introParagraphEn?: string;
  introParagraphBn?: string;
  clauses?: Array<{ id: string; textEn: string; textBn: string }>;
  showSealBox?: boolean;
  sealLabelEn?: string;
  sealLabelBn?: string;
  showOfficerSignBlock?: boolean;
  officerSignFields?: Array<{ id: string; labelEn: string; labelBn: string }>;
  showRecipientBlock?: boolean;
  recipientTitleEn?: string;
  recipientTitleBn?: string;
  recipientTextEn?: string;
  recipientTextBn?: string;
  // Phase 2 deep dynamic additions
  customLogoUrl?: string;
  showFieldNumbers?: boolean;
  showQrBlock?: boolean;
  qrLabelEn?: string;
  qrLabelBn?: string;
  showCcBlock?: boolean;
  ccTitleEn?: string;
  ccTitleBn?: string;
  ccItems?: Array<{ id: string; textEn: string; textBn: string }>;
}

export interface DocChecklistItem {
  id: string;
  nameEn: string;
  nameBn: string;
  required: boolean;
  allowedTypes: string; // e.g. "PDF/JPG ≤ 2MB"
  maxSizeMb: number;
  whereToGetEn?: string;
  whereToGetBn?: string;
}

export interface CitizenCharterEntry {
  serviceId: string;
  deliveryMethodEn: string;
  deliveryMethodBn: string;
  requiredDocsAndSourceEn: string;
  requiredDocsAndSourceBn: string;
  feeAndPaymentMethodEn: string;
  feeAndPaymentMethodBn: string;
  timeLimitTextEn: string;
  timeLimitTextBn: string;
  responsibleOfficerName: string;
  designationEn: string;
  designationBn: string;
  phone: string;
  email: string;
  grievanceContact: string;
}

export interface ServiceCategory {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
}

export interface ServiceDefinition {
  id: string;
  code: string;
  nameBn: string;
  nameEn: string;
  categoryId: string;
  recipientTypes: RecipientType[];
  lifeEvent?: string;
  descriptionBn: string;
  descriptionEn: string;
  eligibilityRulesEn: string[];
  eligibilityRulesBn: string[];
  feeType: "FREE" | "FIXED" | "FORMULA" | "DEMAND_NOTE";
  baseFee: number;
  vatPercent: number;
  signboardTaxPerSqft?: number;
  paymentTiming: "AT_APPLICATION" | "POST_VERIFICATION" | "POST_APPROVAL";
  slaWorkingDays: number;
  pauseSlaOnQuery: boolean;
  inspectionRequired: boolean;
  validityMonths?: number;
  customFields: DynamicFieldDef[];
  formLayout?: FormPaperLayout;
  documentChecklist: DocChecklistItem[];
  charter: CitizenCharterEntry;
  status: "DRAFT" | "ACTIVE" | "INACTIVE";
  effectiveFrom: string;
}

export interface VaultDocument {
  id: string;
  label: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  uploadedAt: string;
  documentNo?: string;
  expiryDate?: string;
}

export interface CitizenProfile {
  id: string;
  mobile: string;
  fullNameBn: string;
  fullNameEn: string;
  nidNumber: string;
  birthRegNo?: string;
  dob: string;
  email?: string;
  fatherName?: string;
  motherName?: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  division: string;
  district: string;
  upazila: string;
  ward: string;
  address: string;
  occupation?: string;
  tinNumber?: string;
  nidVerified: boolean;
  preferredLang: "bn" | "en";
  vaultDocuments: VaultDocument[];
}

export interface UploadedDocItem {
  checklistItemId: string;
  documentName: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  uploadedAt: string;
  verificationStatus: "PENDING" | "VERIFIED" | "DEFICIENT" | "WRONG";
  remark?: string;
}

export interface ApplicationQuery {
  id: string;
  sentByPostId: string;
  sentByName: string;
  sentAt: string;
  deadlineDate: string;
  queryText: string;
  replyText?: string;
  repliedAt?: string;
  status: "OPEN" | "REPLIED";
}

export interface InspectionReport {
  id: string;
  inspectorPostId: string;
  inspectorName: string;
  inspectionDateTime: string;
  visitedAddress: string;
  findings: string;
  measurements?: string;
  sitePhotos: string[];
  recommendation: "RECOMMENDED" | "CONDITIONAL" | "NOT_RECOMMENDED";
  submittedAt: string;
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  demandNoteNo?: string;
  applicationId: string;
  trackingNo: string;
  serviceNameEn: string;
  serviceNameBn: string;
  stage: "APPLICATION_FEE" | "DEMAND_NOTE";
  baseAmount: number;
  vatAmount: number;
  otherTaxAmount: number;
  totalAmount: number;
  method?: PaymentMethod;
  transactionRef?: string;
  challanNo?: string;
  payerMobile?: string;
  status: PaymentStatus;
  paidAt?: string;
  feeHead?: string;
  dueDate?: string;
  refundReason?: string;
  reconciled?: boolean;
}

export interface CspMovementLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  fromStatus?: ApplicationStatus;
  toStatus?: ApplicationStatus;
  remark?: string;
}

export interface CitizenFeedback {
  overallRating: number;
  timeSatisfaction?: number;
  officerBehaviour?: number;
  comment?: string;
  escalatedToGrievance?: boolean;
  submittedAt: string;
}

export interface ServiceApplication {
  id: string;
  trackingNo: string;
  linkedDakNo?: string;
  serviceId: string;
  channel: "ONLINE" | "COUNTER" | "REPRESENTATIVE";
  citizenId: string;
  applicantName: string;
  applicantMobile: string;
  applicantNid: string;
  serviceArea: {
    division: string;
    district: string;
    zone: string;
    ward: string;
  };
  purpose: string;
  deliveryMethod: "ONLINE" | "COUNTER" | "POST";
  formValues: Record<string, string | number | boolean>;
  documents: UploadedDocItem[];
  status: ApplicationStatus;
  assignedOfficerPostId?: string;
  inspectorPostId?: string;
  submittedAt: string;
  slaDueDate: string;
  slaPaused: boolean;
  slaPausedAt?: string;
  queries: ApplicationQuery[];
  inspectionReport?: InspectionReport;
  certificateId?: string;
  rejectionReasonCode?: string;
  rejectionReasonText?: string;
  approvalConditions?: string;
  approvalDecisionType?: "STANDARD" | "CONDITIONAL";
  approvalValidityFrom?: string;
  approvalValidityTo?: string;
  approvedByPostId?: string;
  feedback?: CitizenFeedback;
  isParked?: boolean;
  parkReason?: string;
  parkFollowUpDate?: string;
  history: CspMovementLog[];
}

export interface IssuedCertificate {
  id: string;
  certificateNo: string;
  applicationId: string;
  trackingNo: string;
  serviceId: string;
  serviceNameEn: string;
  serviceNameBn: string;
  holderName: string;
  holderNid: string;
  issueDateIso: string;
  issueDateBangla: string;
  expiryDateIso?: string;
  signatoryPostId: string;
  signatoryName: string;
  signatoryDesignation: string;
  deliveryMethod: "ONLINE" | "COUNTER" | "POST";
  deliveryStatus?: "READY" | "HANDOVER" | "DISPATCHED" | "DELIVERED";
  deliveryReceiverName?: string;
  deliveryTrackingRef?: string;
  deliveredAt?: string;
  status: "VALID" | "REVOKED" | "EXPIRED" | "SUPERSEDED";
  revokeReason?: string;
  replacedByCertNo?: string;
}

export interface NoticeItem {
  id: string;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  publishedAt: string;
  active: boolean;
}

export interface FaqItem {
  id: string;
  questionEn: string;
  questionBn: string;
  answerEn: string;
  answerBn: string;
  category: string;
}

export interface NotificationTemplateItem {
  id: string;
  name: string;
  event:
    | "SUBMITTED"
    | "QUERY"
    | "INSPECTION"
    | "DEMAND_NOTE"
    | "APPROVED"
    | "REJECTED"
    | "CERT_ISSUED";
  channel: "SMS" | "EMAIL" | "PORTAL";
  language: "bn" | "en";
  body: string;
  active: boolean;
}

export interface SmsEmailLog {
  id: string;
  timestamp: string;
  trackingNo: string;
  recipient: string;
  channel: "SMS" | "EMAIL" | "PORTAL";
  event: string;
  messagePreview: string;
  status: "SENT" | "DELIVERED" | "FAILED";
}

export interface CspAuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityRef: string;
  summary: string;
}

export interface CspSettings {
  hideOfficerNameOnCitizenTrack: boolean;
  defaultCitizenLang: "bn" | "en";
  trackingPrefix: string;
  certificatePrefix: string;
  nextTrackingSerial: number;
  nextCertificateSerial: number;
  nextReceiptSerial: number;
  nextDemandSerial: number;
  escalationWarnPercent: number;
  escalationOverduePercent: number;
  escalationHeadPercent: number;
  integrations: {
    ekPayEnabled: boolean;
    aChallanEnabled: boolean;
    porichoyEnabled: boolean;
    dNothiBridgeEnabled: boolean;
    smsGatewayEnabled: boolean;
  };
}

export interface CspMockDb {
  categories: ServiceCategory[];
  services: ServiceDefinition[];
  citizens: CitizenProfile[];
  applications: ServiceApplication[];
  certificates: IssuedCertificate[];
  payments: PaymentRecord[];
  notices: NoticeItem[];
  faqs: FaqItem[];
  notificationTemplates: NotificationTemplateItem[];
  commLogs: SmsEmailLog[];
  auditLogs: CspAuditLog[];
  settings: CspSettings;
}
