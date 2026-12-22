import { toBanglaDate } from "@/lib/formatters/banglaDate";
import { calculateServiceFee } from "../utils/feeCalculator";
import { addWorkingDays } from "../utils/slaWorkingDays";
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

  const trackingNo = formatTrackingNo(db.settings.trackingPrefix, db.settings.nextTrackingSerial);
  const submittedAt = new Date().toISOString().slice(0, 10);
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
}): { ok: boolean; error?: string } {
  const db = getCspDb();
  const target = db.applications.find((a) => a.id === params.applicationId);
  if (!target) return { ok: false, error: "Application not found." };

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
  actorName: string;
  actorRole: string;
}): { ok: boolean; demandNoteNo?: string; error?: string } {
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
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
            status: "PENDING",
          },
          ...curr.payments,
        ],
        applications: curr.applications.map((a) =>
          a.id === app.id
            ? {
                ...a,
                status: "DEMAND_NOTE_ISSUED",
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
                transactionRef: params.transactionRef || `TXN-${Date.now().toString().slice(-6)}`,
                challanNo: params.challanNo,
                payerMobile: params.payerMobile,
                paidAt: now.slice(0, 10),
              }
            : p,
        ),
        applications: curr.applications.map((a) => {
          if (a.id !== pay.applicationId) return a;
          const nextStatus: ApplicationStatus =
            a.status === "PAYMENT_PENDING"
              ? "SUBMITTED"
              : a.status === "DEMAND_NOTE_ISSUED"
                ? "AWAITING_APPROVAL"
                : a.status;
          return {
            ...a,
            status: nextStatus,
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
}): { ok: boolean; certificate?: IssuedCertificate; error?: string } {
  const db = getCspDb();
  const app = db.applications.find((a) => a.id === params.applicationId);
  if (!app) return { ok: false, error: "Application not found." };
  const service = db.services.find((s) => s.id === app.serviceId);
  if (!service) return { ok: false, error: "Service not found." };

  const certNo = formatCertificateNo(db.settings.certificatePrefix, db.settings.nextCertificateSerial);
  const issueDateIso = new Date().toISOString().slice(0, 10);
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
      ? addWorkingDays(issueDateIso, service.validityMonths * 20)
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

  updateCspDb((curr) =>
    appendCspAuditLog(
      {
        ...curr,
        certificates: curr.certificates.map((c) =>
          c.id === params.certificateId
            ? { ...c, status: "REVOKED", revokeReason: params.reason.trim() }
            : c,
        ),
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
