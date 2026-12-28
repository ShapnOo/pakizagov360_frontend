export interface HelpdeskTicket {
  id: string;
  ticketNo: string;
  citizenName: string;
  mobile: string;
  email?: string;
  channel: "HELPLINE_333" | "CITIZEN_PORTAL" | "COUNTER" | "EMAIL";
  topic: string;
  summary: string;
  officeId: string;
  assignedToName: string;
  priority: "LOW" | "NORMAL" | "HIGH";
  status: "OPEN" | "IN_PROGRESS" | "WAITING_CITIZEN" | "RESOLVED" | "CONVERTED_COMPLAINT";
  convertedComplaintId?: string;
  convertedTrackingNo?: string;
  createdAt: string;
  resolvedAt?: string;
  resolutionNote?: string;
}

export interface CallbackRequest {
  id: string;
  requestNo: string;
  citizenName: string;
  mobile: string;
  preferredSlot: string;
  topic: string;
  language: "bn" | "en";
  assignedAgentName: string;
  status: "PENDING" | "CALLED" | "NO_ANSWER" | "COMPLETED";
  outcomeNote?: string;
  createdAt: string;
}

export interface KnowledgeArticle {
  id: string;
  code: string;
  category: string;
  questionEn: string;
  questionBn: string;
  answerEn: string;
  answerBn: string;
  helpfulCount: number;
  viewsCount: number;
  published: boolean;
  updatedAt: string;
}

export interface ServiceGuide {
  id: string;
  titleEn: string;
  titleBn: string;
  helplineNumber: string;
  hoursLabel: string;
  slaSummaryEn: string;
  slaSummaryBn: string;
  officeScope: string;
  active: boolean;
}

export interface CsatFeedback {
  id: string;
  complaintId?: string;
  trackingNo?: string;
  ticketNo?: string;
  citizenName: string;
  isAnonymous: boolean;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  serviceArea: string;
  submittedAt: string;
}
