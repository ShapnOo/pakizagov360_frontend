import { toBanglaDate } from "@/lib/formatters/banglaDate";
import { calculateServiceFee } from "../utils/feeCalculator";
import { addWorkingDays } from "../utils/slaWorkingDays";
import { canTransition, isTerminalStatus } from "../utils/transitionGuard";
import {
  formatCertificateNo,
  formatDemandNoteNo,
  formatReceiptNo,
  formatTrackingNo,
} from "../utils/trackingNoGenerator";
import {
  appendCspAuditLog,
  bridgeApplicationToEOfficedak,
  getCspDb,
  updateCspDb,
} from "./mockCspDb";
import type {
  ApplicationStatus,
  IssuedCertificate,
  PaymentMethod,
  ServiceApplication,
} from "../types/cspTypes";

export function submitCitizenApplication(params: {
  serviceId: string;
  citizenId: string;
  applicantName: string;
  applicantMobile: string;
  applicantNid: string;
  serviceArea: ServiceApplication["serviceArea"];
  purpose: string;
  deliveryMethod: ServiceApplication["deliveryMethod"];
  formValues: ServiceApplication["formValues"];
  documents: ServiceApplication["documents"];
  channel?: ServiceApplication["channel"];
}): { ok: boolean; application?: ServiceApplication; error?: string } {
  const db = getCspDb();
  const service = db.services.find((s) => s.id === params.serviceId);
  if (!service) return { ok: false, error: "Service not found." };
  if (service.status !== "ACTIVE") {
    return { ok: false, error: "This service is currently inactive and cannot accept applications." };
  }

  const trackingNo = formatTrackingNo(db.settings.trackingPrefix, db.settings.nextTrackingSerial);
  const _nowDt = new Date();
  const submittedAt = `${_nowDt.getFullYear()}-${String(_nowDt.getMonth() + 1).padStart(2, "0")}-${String(_nowDt.getDate()).padStart(2, "0")}`;
  const slaDueDate = addWorkingDays(submittedAt, service.slaWorkingDays);
  const fee = calculateServiceFee(service, params.formValues);
  const needsUpfrontPay = service.paymentTiming === "AT_APPLICATION" && fee.totalAmount > 0;
  const status: ApplicationStatus = needsUpfrontPay ? "PAYMENT_PENDING" : "SUBMITTED";

  const linkedDakNo = bridgeApplicationToEOfficedak({
    trackingNo,
    applicantName: params.applicantName,
    applicantMobile: params.applicantMobile,
    serviceNameEn: service.nameEn,
    purpose: params.purpose,
    dueDate: slaDueDate,
  });

  const app: ServiceApplication = {
    id: `csp-app-${Date.now()}`,
    trackingNo,
    linkedDakNo,
    serviceId: service.id,
    channel: params.channel || "ONLINE",
    citizenId: params.citizenId,
    applicantName: params.applicantName,
    applicantMobile: params.applicantMobile,
    applicantNid: params.applicantNid,
    serviceArea: params.serviceArea,
    purpose: params.purpose,
    deliveryMethod: params.deliveryMethod,
    formValues: params.formValues,
    documents: params.documents,
    status,
    submittedAt,
    slaDueDate,
    slaPaused: false,
    queries: [],
    history: [
      {
        id: `h-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorName: params.applicantName,
        actorRole: params.channel === "COUNTER" ? "UDC" : "CITIZEN",
        action: "SUBMITTED",
        toStatus: status,
        remark: `Submitted via ${params.channel || "ONLINE"} (linked Dak: ${linkedDakNo}).`,
      },
    ],
  };

  updateCspDb((curr) => {
    const payments = [...curr.payments];
    let nextReceiptSerial = curr.settings.nextReceiptSerial;
    if (fee.totalAmount > 0) {
      payments.unshift({
        id: `pay-${Date.now()}`,
        receiptNo: formatReceiptNo(nextReceiptSerial),
        applicationId: app.id,
        trackingNo,
        serviceNameEn: service.nameEn,
        serviceNameBn: service.nameBn,
        stage: "APPLICATION_FEE",
        baseAmount: fee.baseAmount,
        vatAmount: fee.vatAmount,
        otherTaxAmount: fee.otherTaxAmount,
        totalAmount: fee.totalAmount,
        status: "PENDING",
      });
      nextReceiptSerial += 1;
    }

    return appendCspAuditLog(
      {
        ...curr,
        applications: [app, ...curr.applications],
        payments,
        commLogs: [
          {
            id: `cl-${Date.now()}`,
            timestamp: new Date().toISOString(),
            trackingNo,
            recipient: params.applicantMobile,
            channel: "SMS",
            event: "SUBMITTED",
            messagePreview: `Application ${trackingNo} received for ${service.nameEn}.`,
            status: "SENT",
          },
          ...curr.commLogs,
        ],
        settings: {
          ...curr.settings,
          nextTrackingSerial: curr.settings.nextTrackingSerial + 1,
          nextReceiptSerial,
        },
      },
      {
        actorName: params.applicantName,
        actorRole: params.channel === "COUNTER" ? "UDC" : "CITIZEN",
        action: "APPLICATION_SUBMITTED",
        entityType: "APPLICATION",
        entityRef: trackingNo,
        summary: `New ${service.nameEn} application submitted (Dak ${linkedDakNo}).`,
      },
    );
  });

  return { ok: true, application: app };
}

export function transitionApplication(params: {
  applicationId: string;
  toStatus: ApplicationStatus;
  actorName: string;
  actorRole: string;
  actorPostId?: string;
  remark: string;
  assignedOfficerPostId?: string;
  queryText?: string;
  queryDeadline?: string;
  rejectionReasonCode?: string;
  rejectionReasonText?: string;
  approvalConditions?: string;
  approvalDecisionType?: "STANDARD" | "CONDITIONAL";
  approvalValidityFrom?: string;
  approvalValidityTo?: string;
}): { ok: boolean; error?: string } {
  const db = getCspDb();
  const target = db.applications.find((a) => a.id === params.applicationId);
  if (!target) return { ok: false, error: "Application not found." };

  const check = canTransition(target.status, params.toStatus);
  if (!check.ok) return check;

  const service = db.services.find((s) => s.id === target.serviceId);
  if (
    params.toStatus === "AWAITING_APPROVAL" &&
    service?.inspectionRequired &&
    !target.inspectionReport
  ) {
    return {
      ok: false,
      error: "Field inspection report is required before forwarding for approval.",
    };
  }
  if (
    params.toStatus === "AWAITING_APPROVAL" &&
    target.inspectionReport?.recommendation === "NOT_RECOMMENDED" &&
    params.remark.trim().length < 10
  ) {
    return {
      ok: false,
      error: "Override justification (min 10 chars) is required to forward a NOT_RECOMMENDED case.",
    };
  }
  if (
    params.toStatus === "AWAITING_APPROVAL" &&
    target.documents.some((d) => d.verificationStatus === "DEFICIENT" || d.verificationStatus === "WRONG")
  ) {
    return {
      ok: false,
      error: "Cannot forward for approval while a document is marked Deficient or Wrong.",
    };
  }
  if (params.toStatus === "APPROVED") {
    if (
      target.documents.some((d) => d.verificationStatus === "DEFICIENT" || d.verificationStatus === "WRONG")
    ) {
      return {
        ok: false,
        error: "Cannot approve while a document is marked Deficient or Wrong.",
      };
    }
    if (
      params.approvalDecisionType === "CONDITIONAL" &&
      (!params.approvalConditions || params.approvalConditions.trim().length < 5)
    ) {
      return {
        ok: false,
        error: "Conditions (min 5 chars) are required for a Conditional Approval.",
      };
    }
    if (
      params.approvalValidityFrom &&
      params.approvalValidityTo &&
      params.approvalValidityTo < params.approvalValidityFrom
    ) {
      return {
        ok: false,
        error: "Validity end date cannot be earlier than start date.",
      };
    }
    if (service?.inspectionRequired && !target.inspectionReport) {
      return {
        ok: false,
        error: "Field inspection report is required before approval.",
      };
    }
    const unpaidAny = db.payments.some(
      (p) => p.applicationId === target.id && p.status === "PENDING",
    );
    if (unpaidAny) {
      return {
        ok: false,
        error: "Cannot approve while fee or Demand Note payment is still pending.",
      };
    }
    if (
      params.actorPostId &&
      target.assignedOfficerPostId &&
      params.actorPostId === target.assignedOfficerPostId
    ) {
      return {
        ok: false,
        error: "Self-approval is blocked: the verifying officer cannot approve the same application.",
      };
    }
  }

  const now = new Date().toISOString();
  const pauseSla = params.toStatus === "QUERY_SENT";

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) => {
          if (a.id !== params.applicationId) return a;
          const nextQueries = [...a.queries];
          if (params.toStatus === "QUERY_SENT" && params.queryText) {
            nextQueries.push({
              id: `qry-${Date.now()}`,
              sentByPostId: params.actorPostId || "post-so-1",
              sentByName: params.actorName,
              sentAt: now.slice(0, 10),
              deadlineDate: params.queryDeadline || addWorkingDays(now.slice(0, 10), 5),
              queryText: params.queryText,
              status: "OPEN",
            });
          }
          return {
            ...a,
            status: params.toStatus,
            assignedOfficerPostId: params.assignedOfficerPostId || a.assignedOfficerPostId,
            slaPaused: pauseSla,
            slaPausedAt: pauseSla ? now : undefined,
            queries: nextQueries,
            rejectionReasonCode: params.rejectionReasonCode || a.rejectionReasonCode,
            rejectionReasonText: params.rejectionReasonText || a.rejectionReasonText,
            approvalConditions: params.approvalConditions || a.approvalConditions,
            approvalDecisionType: params.approvalDecisionType || a.approvalDecisionType,
            approvalValidityFrom: params.approvalValidityFrom || a.approvalValidityFrom,
            approvalValidityTo: params.approvalValidityTo || a.approvalValidityTo,
            approvedByPostId:
              params.toStatus === "APPROVED" ? params.actorPostId || a.approvedByPostId : a.approvedByPostId,
            history: [
              ...a.history,
              {
                id: `h-${Date.now()}`,
                timestamp: now,
                actorName: params.actorName,
                actorRole: params.actorRole,
                action: params.toStatus,
                fromStatus: a.status,
                toStatus: params.toStatus,
                remark: params.remark,
              },
            ],
          };
        }),
        commLogs:
          params.toStatus === "QUERY_SENT" ||
          params.toStatus === "APPROVED" ||
          params.toStatus === "REJECTED"
            ? [
                {
                  id: `cl-${Date.now()}`,
                  timestamp: now,
                  trackingNo: target.trackingNo,
                  recipient: target.applicantMobile,
                  channel: "SMS" as const,
                  event: params.toStatus,
                  messagePreview: renderNotificationMessage(
                    params.toStatus === "QUERY_SENT" ? "QUERY" : params.toStatus,
                    {
                      trackingNo: target.trackingNo,
                      status: params.toStatus.replace(/_/g, " "),
                      remark: params.remark.slice(0, 60),
                    },
                    `Status update for ${target.trackingNo}: ${params.toStatus.replace(/_/g, " ")}. ${params.remark.slice(0, 60)}`,
                  ),
                  status: "SENT" as const,
                },
                ...curr.commLogs,
              ]
            : curr.commLogs,
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: `APP_${params.toStatus}`,
        entityType: "APPLICATION",
        entityRef: target.trackingNo,
        summary: params.remark,
      },
    ),
  );

  return { ok: true };
}

export function issueDemandNote(params: {
  applicationId: string;
  amount: number;
  feeHead?: string;
  dueDate?: string;
  actorName: string;
  actorRole: string;
}): { ok: boolean; demandNoteNo?: string; error?: string } {
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (isTerminalStatus(app.status)) {
    return { ok: false, error: `Cannot issue a Demand Note on a ${app.status} application.` };
  }
  // Prevent Demand Bypass: must complete verification/inspection first
  if (!["UNDER_VERIFICATION", "INSPECTION_DONE", "AWAITING_APPROVAL"].includes(app.status)) {
    return {
      ok: false,
      error: "Demand Note can only be issued after verification or field inspection.",
    };
  }
  const hasPendingDn = db.payments.some(
    (p) => p.applicationId === app.id && p.stage === "DEMAND_NOTE" && p.status === "PENDING",
  );
  if (hasPendingDn) {
    return { ok: false, error: "A pending Demand Note already exists for this application." };
  }
  const service = db.services.find((s) => s.id === app.serviceId);
  if (!service) return { ok: false, error: "Service not found." };

  const dnNo = formatDemandNoteNo(db.settings.nextDemandSerial);
  const rcpNo = formatReceiptNo(db.settings.nextReceiptSerial);
  const vat = Math.round((params.amount * service.vatPercent) / 100);

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        payments: [
          {
            id: `pay-dn-${Date.now()}`,
            receiptNo: rcpNo,
            demandNoteNo: dnNo,
            applicationId: app.id,
            trackingNo: app.trackingNo,
            serviceNameEn: service.nameEn,
            serviceNameBn: service.nameBn,
            stage: "DEMAND_NOTE",
            baseAmount: params.amount,
            vatAmount: vat,
            otherTaxAmount: 0,
            totalAmount: params.amount + vat,
            feeHead: params.feeHead?.trim() || undefined,
            dueDate: params.dueDate || undefined,
            status: "PENDING",
          },
          ...curr.payments,
        ],
        applications: curr.applications.map((a) =>
          a.id === app.id
            ? {
                ...a,
                status: "DEMAND_NOTE_ISSUED",
                slaPaused: true,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    actorName: params.actorName,
                    actorRole: params.actorRole,
                    action: "DEMAND_NOTE_ISSUED",
                    fromStatus: a.status,
                    toStatus: "DEMAND_NOTE_ISSUED",
                    remark: `Issued Demand Note ${dnNo} for BDT ${params.amount + vat}.`,
                  },
                ],
              }
            : a,
        ),
        settings: {
          ...curr.settings,
          nextDemandSerial: curr.settings.nextDemandSerial + 1,
          nextReceiptSerial: curr.settings.nextReceiptSerial + 1,
        },
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "DEMAND_NOTE_ISSUED",
        entityType: "PAYMENT",
        entityRef: dnNo,
        summary: `Demand Note ${dnNo} issued for ${app.trackingNo} (BDT ${params.amount + vat}).`,
      },
    ),
  );

  return { ok: true, demandNoteNo: dnNo };
}

export function recordMockPayment(params: {
  paymentId: string;
  method: PaymentMethod;
  transactionRef?: string;
  challanNo?: string;
  payerMobile?: string;
  actorName: string;
}): { ok: boolean; error?: string } {
  const db = getCspDb();
  const pay = db.payments.find((p) => p.id === params.paymentId);
  if (!pay) return { ok: false, error: "Payment record not found." };
  if (pay.status === "PAID") {
    return { ok: false, error: "This payment record has already been paid." };
  }
  if (pay.status === "REFUNDED") {
    return { ok: false, error: "Cannot collect payment on a refunded record." };
  }
  const linkedPayApp = db.applications.find((a) => a.id === pay.applicationId);
  if (linkedPayApp && isTerminalStatus(linkedPayApp.status)) {
    return { ok: false, error: `Cannot collect payment on a ${linkedPayApp.status} application.` };
  }
  if (
    params.transactionRef &&
    db.payments.some(
      (p) => p.id !== pay.id && p.transactionRef === params.transactionRef?.trim(),
    )
  ) {
    return { ok: false, error: "Duplicate transaction reference detected." };
  }
  if (
    params.challanNo &&
    db.payments.some(
      (p) => p.id !== pay.id && p.challanNo === params.challanNo?.trim(),
    )
  ) {
    return { ok: false, error: "Duplicate A-Challan number detected." };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        payments: curr.payments.map((p) =>
          p.id === params.paymentId
            ? {
                ...p,
                status: "PAID",
                method: params.method,
                transactionRef: params.transactionRef?.trim() || `TXN-${Date.now().toString().slice(-6)}`,
                challanNo: params.challanNo?.trim() || undefined,
                payerMobile: params.payerMobile,
                paidAt: now.slice(0, 10),
              }
            : p,
        ),
        applications: curr.applications.map((a) => {
          if (a.id !== pay.applicationId) return a;
          const srv = curr.services.find((s) => s.id === a.serviceId);
          const readyForApproval = !srv?.inspectionRequired || Boolean(a.inspectionReport);
          const nextStatus: ApplicationStatus =
            a.status === "PAYMENT_PENDING"
              ? "SUBMITTED"
              : a.status === "DEMAND_NOTE_ISSUED"
                ? readyForApproval
                  ? "AWAITING_APPROVAL"
                  : "UNDER_VERIFICATION"
                : a.status;
          return {
            ...a,
            status: nextStatus,
            slaPaused: a.status === "DEMAND_NOTE_ISSUED" ? false : a.slaPaused,
            history: [
              ...a.history,
              {
                id: `h-${Date.now()}`,
                timestamp: now,
                actorName: params.actorName,
                actorRole: "PAYMENT",
                action: "PAYMENT_RECEIVED",
                fromStatus: a.status,
                toStatus: nextStatus,
                remark: `Paid BDT ${pay.totalAmount} via ${params.method} (${pay.receiptNo}).`,
              },
            ],
          };
        }),
        commLogs: [
          {
            id: `cl-${Date.now()}`,
            timestamp: now,
            trackingNo: pay.trackingNo,
            recipient: params.payerMobile || "CITIZEN",
            channel: "SMS" as const,
            event: "PAYMENT_RECEIVED",
            messagePreview: `Payment of BDT ${pay.totalAmount} received for ${pay.trackingNo} via ${params.method} (${pay.receiptNo}).`,
            status: "DELIVERED" as const,
          },
          ...curr.commLogs,
        ],
      },
      {
        actorName: params.actorName,
        actorRole: "PAYMENT",
        action: "PAYMENT_PAID",
        entityType: "PAYMENT",
        entityRef: pay.receiptNo,
        summary: `Payment completed for ${pay.trackingNo} via ${params.method}.`,
      },
    ),
  );

  return { ok: true };
}

export function issueCspCertificate(params: {
  applicationId: string;
  signatoryPostId: string;
  signatoryName: string;
  signatoryDesignation: string;
  deliveryMethod: IssuedCertificate["deliveryMethod"];
  issueDateIso?: string;
}): { ok: boolean; certificate?: IssuedCertificate; error?: string } {
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (app.status !== "APPROVED") {
    return { ok: false, error: "Certificate can only be issued for APPROVED applications." };
  }
  const dupCert = db.certificates.some(
    (c) => c.applicationId === app.id && c.status === "VALID",
  );
  if (dupCert) {
    return { ok: false, error: "A VALID certificate already exists for this application. Use Reissue instead." };
  }
  const service = db.services.find((s) => s.id === app.serviceId);
  if (!service) return { ok: false, error: "Service not found." };

  const certNo = formatCertificateNo(db.settings.certificatePrefix, db.settings.nextCertificateSerial);
  const dtNow = new Date();
  const localToday = `${dtNow.getFullYear()}-${String(dtNow.getMonth() + 1).padStart(2, "0")}-${String(dtNow.getDate()).padStart(2, "0")}`;
  const issueDateIso = params.issueDateIso || localToday;
  const cert: IssuedCertificate = {
    id: `csp-cert-${Date.now()}`,
    certificateNo: certNo,
    applicationId: app.id,
    trackingNo: app.trackingNo,
    serviceId: service.id,
    serviceNameEn: service.nameEn,
    serviceNameBn: service.nameBn,
    holderName: app.applicantName,
    holderNid: app.applicantNid,
    issueDateIso,
    issueDateBangla: toBanglaDate(issueDateIso),
    expiryDateIso: service.validityMonths
      ? (() => {
          const d = new Date(`${issueDateIso}T00:00:00`);
          d.setMonth(d.getMonth() + service.validityMonths);
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        })()
      : undefined,
    signatoryPostId: params.signatoryPostId,
    signatoryName: params.signatoryName,
    signatoryDesignation: params.signatoryDesignation,
    deliveryMethod: params.deliveryMethod,
    status: "VALID",
  };

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        certificates: [cert, ...curr.certificates],
        applications: curr.applications.map((a) =>
          a.id === app.id
            ? {
                ...a,
                status: "CERTIFICATE_ISSUED",
                certificateId: cert.id,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    actorName: params.signatoryName,
                    actorRole: "AUTH",
                    action: "CERTIFICATE_ISSUED",
                    fromStatus: a.status,
                    toStatus: "CERTIFICATE_ISSUED",
                    remark: `Issued certificate ${certNo}.`,
                  },
                ],
              }
            : a,
        ),
        settings: {
          ...curr.settings,
          nextCertificateSerial: curr.settings.nextCertificateSerial + 1,
        },
      },
      {
        actorName: params.signatoryName,
        actorRole: "AUTH",
        action: "CERTIFICATE_ISSUED",
        entityType: "CERTIFICATE",
        entityRef: certNo,
        summary: `Issued ${service.nameEn} certificate for ${app.trackingNo}.`,
      },
    ),
  );

  return { ok: true, certificate: cert };
}

export function updateCertificateDelivery(params: {
  certificateId: string;
  deliveryStatus: NonNullable<IssuedCertificate["deliveryStatus"]>;
  receiverName?: string;
  trackingRef?: string;
  actorName: string;
  actorRole: string;
}): { ok: boolean; error?: string } {
  const db = getCspDb();
  const cert = db.certificates.find((c) => c.id === params.certificateId);
  if (!cert) return { ok: false, error: "Certificate not found." };
  if (cert.status !== "VALID") {
    return { ok: false, error: `Cannot update delivery on a ${cert.status} certificate.` };
  }
  if (params.deliveryStatus === "HANDOVER" && !params.receiverName?.trim()) {
    return { ok: false, error: "Receiver name is required for handover." };
  }
  if (params.deliveryStatus === "DISPATCHED" && !params.trackingRef?.trim()) {
    return { ok: false, error: "Postal / courier tracking reference is required for dispatch." };
  }
  const now = new Date().toISOString();
  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        certificates: curr.certificates.map((c) =>
          c.id === params.certificateId
            ? {
                ...c,
                deliveryStatus: params.deliveryStatus,
                deliveryReceiverName: params.receiverName?.trim() || c.deliveryReceiverName,
                deliveryTrackingRef: params.trackingRef?.trim() || c.deliveryTrackingRef,
                deliveredAt: params.deliveryStatus === "DELIVERED" ? now.slice(0, 10) : c.deliveredAt,
              }
            : c,
        ),
        commLogs: [
          {
            id: `cl-${Date.now()}`,
            timestamp: now,
            trackingNo: cert.trackingNo,
            recipient: curr.applications.find((a) => a.id === cert.applicationId)?.applicantMobile || "CITIZEN",
            channel: "SMS" as const,
            event: `CERT_${params.deliveryStatus}`,
            messagePreview: `Certificate ${cert.certificateNo} delivery status: ${params.deliveryStatus}${params.trackingRef ? ` (Ref: ${params.trackingRef.trim()})` : ""}.`,
            status: "SENT" as const,
          },
          ...curr.commLogs,
        ],
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: `CERT_DELIVERY_${params.deliveryStatus}`,
        entityType: "CERTIFICATE",
        entityRef: cert.certificateNo,
        summary: `Updated delivery status to ${params.deliveryStatus}.`,
      },
    ),
  );
  return { ok: true };
}

export function revokeCspCertificate(params: {
  certificateId: string;
  reason: string;
  actorName: string;
  actorRole: string;
}): { ok: boolean; error?: string } {
  if (params.reason.trim().length < 5) {
    return { ok: false, error: "Revocation reason must be at least 5 characters." };
  }
  const db = getCspDb();
  const cert = db.certificates.find((c) => c.id === params.certificateId);
  if (!cert) return { ok: false, error: "Certificate not found." };

  const now = new Date().toISOString();
  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        certificates: curr.certificates.map((c) =>
          c.id === params.certificateId
            ? { ...c, status: "REVOKED", revokeReason: params.reason.trim() }
            : c,
        ),
        applications: curr.applications.map((a) =>
          a.id === cert.applicationId
            ? {
                ...a,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: now,
                    actorName: params.actorName,
                    actorRole: params.actorRole,
                    action: "CERTIFICATE_REVOKED",
                    remark: `Certificate ${cert.certificateNo} revoked: ${params.reason.trim()}`,
                  },
                ],
              }
            : a,
        ),
        commLogs: [
          {
            id: `cl-${Date.now()}`,
            timestamp: now,
            trackingNo: cert.trackingNo,
            recipient: curr.applications.find((a) => a.id === cert.applicationId)?.applicantMobile || "CITIZEN",
            channel: "SMS" as const,
            event: "CERTIFICATE_REVOKED",
            messagePreview: `Notice: Certificate ${cert.certificateNo} has been REVOKED. Reason: ${params.reason.trim()}`,
            status: "SENT" as const,
          },
          ...curr.commLogs,
        ],
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "CERTIFICATE_REVOKED",
        entityType: "CERTIFICATE",
        entityRef: cert.certificateNo,
        summary: `Revoked ${cert.certificateNo}: ${params.reason.trim()}`,
      },
    ),
  );

  return { ok: true };
}

export function reissueCspCertificate(params: {
  oldCertificateId: string;
  correctedHolderName: string;
  reason: string;
  signatoryPostId: string;
  signatoryName: string;
  signatoryDesignation: string;
}): { ok: boolean; certificate?: IssuedCertificate; error?: string } {
  if (params.reason.trim().length < 5) {
    return { ok: false, error: "Correction reason must be at least 5 characters." };
  }
  const db = getCspDb();
  const oldCert = db.certificates.find((c) => c.id === params.oldCertificateId);
  if (!oldCert) return { ok: false, error: "Original certificate not found." };
  if (oldCert.status !== "VALID") {
    return { ok: false, error: `Only VALID certificates can be corrected/reissued (current status: ${oldCert.status}).` };
  }

  const newCertNo = formatCertificateNo(
    db.settings.certificatePrefix,
    db.settings.nextCertificateSerial,
  );
  const issueDateIso = new Date().toISOString().slice(0, 10);
  // Preserve original expiry date on name/typo correction (no free renewal)
  const newCert: IssuedCertificate = {
    ...oldCert,
    id: `csp-cert-${Date.now()}`,
    certificateNo: newCertNo,
    holderName: params.correctedHolderName.trim() || oldCert.holderName,
    issueDateIso,
    issueDateBangla: toBanglaDate(issueDateIso),
    expiryDateIso: oldCert.expiryDateIso,
    signatoryPostId: params.signatoryPostId,
    signatoryName: params.signatoryName,
    signatoryDesignation: params.signatoryDesignation,
    status: "VALID",
    revokeReason: undefined,
    replacedByCertNo: undefined,
  };

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        certificates: [
          newCert,
          ...curr.certificates.map((c) =>
            c.id === oldCert.id
              ? {
                  ...c,
                  status: "SUPERSEDED" as const,
                  revokeReason: `Corrected & replaced: ${params.reason.trim()}`,
                  replacedByCertNo: newCertNo,
                }
              : c,
          ),
        ],
        applications: curr.applications.map((a) =>
          a.id === oldCert.applicationId
            ? {
                ...a,
                certificateId: newCert.id,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    actorName: params.signatoryName,
                    actorRole: "AUTH",
                    action: "CERTIFICATE_REISSUED",
                    remark: `Reissued ${oldCert.certificateNo} → ${newCertNo}: ${params.reason.trim()}`,
                  },
                ],
              }
            : a,
        ),
        settings: {
          ...curr.settings,
          nextCertificateSerial: curr.settings.nextCertificateSerial + 1,
        },
      },
      {
        actorName: params.signatoryName,
        actorRole: "AUTH",
        action: "CERTIFICATE_REISSUED",
        entityType: "CERTIFICATE",
        entityRef: newCertNo,
        summary: `Superseded ${oldCert.certificateNo} with ${newCertNo}: ${params.reason.trim()}`,
      },
    ),
  );
  return { ok: true, certificate: newCert };
}

export function replyToQuery(params: {
  applicationId: string;
  queryId?: string;
  replyText: string;
  citizenName: string;
  supplementaryFileName?: string;
}): { ok: boolean; error?: string } {
  if (params.replyText.trim().length < 5) {
    return { ok: false, error: "Reply must be at least 5 characters." };
  }
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (app.status !== "QUERY_SENT") {
    return { ok: false, error: "Replies can only be submitted while a query is open." };
  }
  const now = new Date().toISOString();
  const pausedDays = app.slaPausedAt
    ? Math.max(1, Math.round((Date.now() - new Date(app.slaPausedAt).getTime()) / 86400000))
    : 0;
  const nextDueDate = pausedDays > 0 ? addWorkingDays(app.slaDueDate, pausedDays) : app.slaDueDate;

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) => {
          if (a.id !== params.applicationId) return a;
          const nextQueries = a.queries.map((q) => {
            const match = params.queryId ? q.id === params.queryId : q.status === "OPEN";
            if (!match) return q;
            return {
              ...q,
              status: "REPLIED" as const,
              replyText: params.replyText.trim(),
              repliedAt: now.slice(0, 10),
            };
          });
          const nextDocs = params.supplementaryFileName
            ? [
                ...a.documents,
                {
                  checklistItemId: `qry-doc-${Date.now()}`,
                  documentName: "Query Clarification Attachment",
                  fileName: params.supplementaryFileName,
                  mimeType: "application/pdf",
                  sizeBytes: 210000,
                  url: "#mock-pdf",
                  uploadedAt: now,
                  verificationStatus: "PENDING" as const,
                },
              ]
            : a.documents;
          return {
            ...a,
            status: "UNDER_VERIFICATION",
            slaPaused: false,
            slaPausedAt: undefined,
            slaDueDate: nextDueDate,
            queries: nextQueries,
            documents: nextDocs,
            history: [
              ...a.history,
              {
                id: `h-${Date.now()}`,
                timestamp: now,
                actorName: params.citizenName,
                actorRole: "CITIZEN",
                action: "QUERY_REPLIED",
                fromStatus: a.status,
                toStatus: "UNDER_VERIFICATION",
                remark: params.replyText.trim(),
              },
            ],
          };
        }),
        commLogs: [
          {
            id: `cl-${Date.now()}`,
            timestamp: now,
            trackingNo: app.trackingNo,
            recipient: app.applicantMobile,
            channel: "PORTAL",
            event: "QUERY_REPLIED",
            messagePreview: `Citizen replied to query on ${app.trackingNo}. SLA resumed.`,
            status: "DELIVERED",
          },
          ...curr.commLogs,
        ],
      },
      {
        actorName: params.citizenName,
        actorRole: "CITIZEN",
        action: "QUERY_REPLIED",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Citizen replied to query and resumed SLA.`,
      },
    ),
  );
  return { ok: true };
}

export function withdrawCitizenApplication(params: {
  applicationId: string;
  reason: string;
  citizenName: string;
}): { ok: boolean; error?: string } {
  if (params.reason.trim().length < 5) {
    return { ok: false, error: "Withdrawal reason must be at least 5 characters." };
  }
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (isTerminalStatus(app.status) || app.status === "APPROVED") {
    return { ok: false, error: `Cannot withdraw an application that is already ${app.status}.` };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === params.applicationId
            ? {
                ...a,
                status: "WITHDRAWN",
                slaPaused: true,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: now,
                    actorName: params.citizenName,
                    actorRole: "CITIZEN",
                    action: "WITHDRAWN",
                    fromStatus: a.status,
                    toStatus: "WITHDRAWN",
                    remark: `Withdrawn by citizen: ${params.reason.trim()}`,
                  },
                ],
              }
            : a,
        ),
      },
      {
        actorName: params.citizenName,
        actorRole: "CITIZEN",
        action: "APPLICATION_WITHDRAWN",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Withdrawn: ${params.reason.trim()}`,
      },
    ),
  );
  return { ok: true };
}

export function submitCitizenFeedback(params: {
  applicationId: string;
  overallRating: number;
  timeSatisfaction: number;
  officerBehaviour: number;
  comment: string;
  escalatedToGrievance: boolean;
  citizenName: string;
}): { ok: boolean; error?: string } {
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (!["APPROVED", "CERTIFICATE_ISSUED", "REJECTED", "CLOSED", "WITHDRAWN"].includes(app.status)) {
    return { ok: false, error: "Feedback is available after an application decision or closure." };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === params.applicationId
            ? {
                ...a,
                feedback: {
                  overallRating: params.overallRating,
                  timeSatisfaction: params.timeSatisfaction,
                  officerBehaviour: params.officerBehaviour,
                  comment: params.comment.trim() || undefined,
                  escalatedToGrievance: params.escalatedToGrievance,
                  submittedAt: now.slice(0, 10),
                },
              }
            : a,
        ),
      },
      {
        actorName: params.citizenName,
        actorRole: "CITIZEN",
        action: "FEEDBACK_SUBMITTED",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Rated ${params.overallRating}/5${params.escalatedToGrievance ? " (Grievance flagged)" : ""}.`,
      },
    ),
  );
  return { ok: true };
}

export function submitCitizenAppeal(params: {
  applicationId: string;
  appealText: string;
  citizenName: string;
}): { ok: boolean; error?: string } {
  if (params.appealText.trim().length < 10) {
    return { ok: false, error: "Appeal justification must be at least 10 characters." };
  }
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (app.status !== "REJECTED") {
    return { ok: false, error: "Appeals can only be submitted on rejected applications." };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === params.applicationId
            ? {
                ...a,
                status: "UNDER_VERIFICATION",
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: now,
                    actorName: params.citizenName,
                    actorRole: "CITIZEN",
                    action: "APPEAL_SUBMITTED",
                    fromStatus: a.status,
                    toStatus: "UNDER_VERIFICATION",
                    remark: `Appeal / Reconsideration request: ${params.appealText.trim()}`,
                  },
                ],
              }
            : a,
        ),
        commLogs: [
          {
            id: `cl-${Date.now()}`,
            timestamp: now,
            trackingNo: app.trackingNo,
            recipient: app.applicantMobile,
            channel: "PORTAL",
            event: "APPEAL_SUBMITTED",
            messagePreview: `Appeal logged for ${app.trackingNo} and routed for reconsideration.`,
            status: "DELIVERED",
          },
          ...curr.commLogs,
        ],
      },
      {
        actorName: params.citizenName,
        actorRole: "CITIZEN",
        action: "APPEAL_SUBMITTED",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Appeal filed: ${params.appealText.trim().slice(0, 60)}`,
      },
    ),
  );
  return { ok: true };
}

export function updateDocumentVerification(params: {
  applicationId: string;
  checklistItemId: string;
  verificationStatus: "PENDING" | "VERIFIED" | "DEFICIENT" | "WRONG";
  remark?: string;
  actorName: string;
  actorRole: string;
}): { ok: boolean; error?: string } {
  if (
    (params.verificationStatus === "DEFICIENT" ||
      params.verificationStatus === "WRONG") &&
    (!params.remark || params.remark.trim().length < 4)
  ) {
    return {
      ok: false,
      error: "Remark (min 4 chars) is required when marking a document Deficient or Wrong.",
    };
  }
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (isTerminalStatus(app.status)) {
    return { ok: false, error: `Cannot verify documents on a ${app.status} application.` };
  }

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) => {
          if (a.id !== params.applicationId) return a;
          return {
            ...a,
            documents: a.documents.map((d) =>
              d.checklistItemId === params.checklistItemId
                ? {
                    ...d,
                    verificationStatus: params.verificationStatus,
                    remark: params.remark?.trim() || undefined,
                  }
                : d,
            ),
          };
        }),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: `DOC_${params.verificationStatus}`,
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Marked document ${params.checklistItemId} as ${params.verificationStatus}.`,
      },
    ),
  );
  return { ok: true };
}

export function assignInspector(params: {
  applicationId: string;
  inspectorPostId: string;
  inspectorName: string;
  scheduledDate: string;
  notifyCitizen: boolean;
  actorName: string;
  actorRole: string;
}): { ok: boolean; error?: string } {
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (isTerminalStatus(app.status)) {
    return { ok: false, error: `Cannot assign inspector on a ${app.status} application.` };
  }
  if (!["UNDER_VERIFICATION", "INSPECTION_PENDING"].includes(app.status)) {
    return { ok: false, error: "Inspector can only be assigned during verification stage." };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === params.applicationId
            ? {
                ...a,
                status: "INSPECTION_PENDING",
                inspectorPostId: params.inspectorPostId,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: now,
                    actorName: params.actorName,
                    actorRole: params.actorRole,
                    action: "INSPECTION_ASSIGNED",
                    fromStatus: a.status,
                    toStatus: "INSPECTION_PENDING",
                    remark: `Assigned to ${params.inspectorName} (scheduled: ${params.scheduledDate}).`,
                  },
                ],
              }
            : a,
        ),
        commLogs: params.notifyCitizen
          ? [
              {
                id: `cl-${Date.now()}`,
                timestamp: now,
                trackingNo: app.trackingNo,
                recipient: app.applicantMobile,
                channel: "SMS",
                event: "INSPECTION_SCHEDULED",
                messagePreview: `Field inspection for ${app.trackingNo} scheduled on ${params.scheduledDate}.`,
                status: "SENT",
              },
              ...curr.commLogs,
            ]
          : curr.commLogs,
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "INSPECTION_ASSIGNED",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Assigned inspector ${params.inspectorName} for ${params.scheduledDate}.`,
      },
    ),
  );
  return { ok: true };
}

export function submitInspectionReport(params: {
  applicationId: string;
  inspectorPostId: string;
  inspectorName: string;
  visitedAddress: string;
  findings: string;
  measurements?: string;
  recommendation: "RECOMMENDED" | "CONDITIONAL" | "NOT_RECOMMENDED";
  actorName: string;
  actorRole: string;
}): { ok: boolean; error?: string } {
  if (params.visitedAddress.trim().length < 3 || params.findings.trim().length < 10) {
    return {
      ok: false,
      error: "Visited address and detailed findings (min 10 chars) are required.",
    };
  }
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (isTerminalStatus(app.status) || app.status !== "INSPECTION_PENDING") {
    return { ok: false, error: "Inspection report can only be submitted while status is INSPECTION_PENDING." };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === params.applicationId
            ? {
                ...a,
                status: "INSPECTION_DONE",
                inspectionReport: {
                  id: `insp-${Date.now()}`,
                  inspectorPostId: params.inspectorPostId,
                  inspectorName: params.inspectorName,
                  inspectionDateTime: now,
                  visitedAddress: params.visitedAddress.trim(),
                  findings: params.findings.trim(),
                  measurements: params.measurements?.trim() || undefined,
                  sitePhotos: [],
                  recommendation: params.recommendation,
                  submittedAt: now,
                },
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: now,
                    actorName: params.actorName,
                    actorRole: params.actorRole,
                    action: "INSPECTION_DONE",
                    fromStatus: a.status,
                    toStatus: "INSPECTION_DONE",
                    remark: `Inspection completed (${params.recommendation}): ${params.findings.trim().slice(0, 80)}`,
                  },
                ],
              }
            : a,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "INSPECTION_SUBMITTED",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Inspection report saved (${params.recommendation}).`,
      },
    ),
  );
  return { ok: true };
}

export function assignApplicationOfficer(params: {
  applicationId: string;
  officerPostId: string;
  officerName: string;
  actorName: string;
  actorRole: string;
}): { ok: boolean; error?: string } {
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (isTerminalStatus(app.status)) {
    return { ok: false, error: `Cannot assign officer on a ${app.status} application.` };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === params.applicationId
            ? {
                ...a,
                assignedOfficerPostId: params.officerPostId,
                status: a.status === "SUBMITTED" ? "UNDER_VERIFICATION" : a.status,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: now,
                    actorName: params.actorName,
                    actorRole: params.actorRole,
                    action: "OFFICER_ASSIGNED",
                    remark: `Assigned to ${params.officerName} (${params.officerPostId}).`,
                  },
                ],
              }
            : a,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "OFFICER_ASSIGNED",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Assigned to ${params.officerName}.`,
      },
    ),
  );
  return { ok: true };
}

export function toggleParkApplication(params: {
  applicationId: string;
  park: boolean;
  reason?: string;
  followUpDate?: string;
  actorName: string;
  actorRole: string;
}): { ok: boolean; error?: string } {
  if (params.park && (!params.reason || params.reason.trim().length < 5)) {
    return { ok: false, error: "Park reason (min 5 chars) is required." };
  }
  if (params.park && params.followUpDate) {
    const today = new Date().toISOString().slice(0, 10);
    if (params.followUpDate < today) {
      return { ok: false, error: "Follow-up date cannot be in the past." };
    }
  }
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (isTerminalStatus(app.status)) {
    return { ok: false, error: `Cannot park a ${app.status} application.` };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === params.applicationId
            ? {
                ...a,
                isParked: params.park,
                slaPaused: params.park,
                parkReason: params.park ? params.reason?.trim() : undefined,
                parkFollowUpDate: params.park ? params.followUpDate || undefined : undefined,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: now,
                    actorName: params.actorName,
                    actorRole: params.actorRole,
                    action: params.park ? "PARKED" : "UNPARKED",
                    remark: params.park
                      ? `Parked: ${params.reason?.trim()}`
                      : "Unparked and returned to active desk queue.",
                  },
                ],
              }
            : a,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: params.park ? "APP_PARKED" : "APP_UNPARKED",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: params.park ? `Parked: ${params.reason?.trim()}` : "Unparked.",
      },
    ),
  );
  return { ok: true };
}

export function closeApplication(params: {
  applicationId: string;
  reason: string;
  actorName: string;
  actorRole: string;
}): { ok: boolean; error?: string } {
  if (params.reason.trim().length < 5) {
    return { ok: false, error: "Close reason (min 5 chars) is required." };
  }
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  if (isTerminalStatus(app.status)) {
    return { ok: false, error: `Application is already ${app.status}.` };
  }
  const now = new Date().toISOString();

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) =>
          a.id === params.applicationId
            ? {
                ...a,
                status: "CLOSED",
                isParked: false,
                history: [
                  ...a.history,
                  {
                    id: `h-${Date.now()}`,
                    timestamp: now,
                    actorName: params.actorName,
                    actorRole: params.actorRole,
                    action: "CLOSED",
                    fromStatus: a.status,
                    toStatus: "CLOSED",
                    remark: `Closed: ${params.reason.trim()}`,
                  },
                ],
              }
            : a,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "APP_CLOSED",
        entityType: "APPLICATION",
        entityRef: app.trackingNo,
        summary: `Closed: ${params.reason.trim()}`,
      },
    ),
  );
  return { ok: true };
}

/**
 * Renders a notification message using editable Settings -> Notification Templates.
 */
export function renderNotificationMessage(
  event: string,
  vars: Record<string, string>,
  fallback: string,
): string {
  const db = getCspDb();
  const tpl = db.notificationTemplates?.find(
    (t) => t.active && t.event.toUpperCase() === event.toUpperCase(),
  );
  if (!tpl) return fallback;
  let body = tpl.body || fallback;
  for (const [k, v] of Object.entries(vars)) {
    body = body.replace(new RegExp(`\\{\\{?${k}\\}?\\}`, "g"), v);
  }
  return body;
}

/**
 * Citizen refund request for a PAID payment record.
 */
export function requestCitizenRefund(params: {
  paymentId: string;
  reason: string;
  citizenName: string;
}): { ok: boolean; error?: string } {
  if (params.reason.trim().length < 5) {
    return { ok: false, error: "Refund reason must be at least 5 characters." };
  }
  const db = getCspDb();
  const pay = db.payments.find((p) => p.id === params.paymentId);
  if (!pay) return { ok: false, error: "Payment record not found." };
  if (pay.status !== "PAID") {
    return { ok: false, error: "Only PAID payments are eligible for a refund request." };
  }
  const now = new Date().toISOString();
  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        payments: curr.payments.map((p) =>
          p.id === params.paymentId
            ? { ...p, status: "REFUND_PENDING" as const, refundReason: params.reason.trim() }
            : p,
        ),
        commLogs: [
          {
            id: `cl-${Date.now()}`,
            timestamp: now,
            trackingNo: pay.trackingNo,
            recipient: pay.payerMobile || "CITIZEN",
            channel: "PORTAL" as const,
            event: "REFUND_REQUESTED",
            messagePreview: renderNotificationMessage(
              "REFUND_REQUESTED",
              { trackingNo: pay.trackingNo, receiptNo: pay.receiptNo },
              `Refund request logged for ${pay.receiptNo} (${pay.trackingNo}).`,
            ),
            status: "DELIVERED" as const,
          },
          ...curr.commLogs,
        ],
      },
      {
        actorName: params.citizenName,
        actorRole: "CITIZEN",
        action: "REFUND_REQUESTED",
        entityType: "PAYMENT",
        entityRef: pay.receiptNo,
        summary: `Refund requested: ${params.reason.trim()}`,
      },
    ),
  );
  return { ok: true };
}

/**
 * Safely bulk-assigns selected non-terminal applications to an officer post.
 */
export function bulkAssignApplications(params: {
  applicationIds: string[];
  officerPostId: string;
  officerName: string;
  actorName: string;
  actorRole: string;
}): { ok: boolean; assignedCount: number; skippedCount: number } {
  const now = new Date().toISOString();
  let assignedCount = 0;
  let skippedCount = 0;
  const idSet = new Set(params.applicationIds);

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        applications: curr.applications.map((a) => {
          if (!idSet.has(a.id)) return a;
          if (isTerminalStatus(a.status)) {
            skippedCount += 1;
            return a;
          }
          assignedCount += 1;
          return {
            ...a,
            assignedOfficerPostId: params.officerPostId,
            status: a.status === "SUBMITTED" ? "UNDER_VERIFICATION" : a.status,
            history: [
              ...a.history,
              {
                id: `h-${Date.now()}-${assignedCount}`,
                timestamp: now,
                actorName: params.actorName,
                actorRole: params.actorRole,
                action: "OFFICER_ASSIGNED",
                remark: `Bulk-assigned to ${params.officerName}.`,
              },
            ],
          };
        }),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "BULK_ASSIGN",
        entityType: "APPLICATION",
        entityRef: `${params.applicationIds.length} apps`,
        summary: `Bulk-assigned to ${params.officerName} (${params.officerPostId}).`,
      },
    ),
  );
  return { ok: true, assignedCount, skippedCount };
}
