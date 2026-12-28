import { useMemo, useState } from "react";
import {
  Award,
  Ban,
  CheckCircle2,
  Eye,
  FileCheck2,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useCspDb } from "../../hooks/useCspDb";
import {
  issueCspCertificate,
  reissueCspCertificate,
  revokeCspCertificate,
  updateCertificateDelivery,
} from "../../services/cspService";
import { QrCodeDisplay } from "../../components/shared/QrCodeDisplay";
import { MaskedValue } from "../../components/shared/MaskedValue";
import type {
  IssuedCertificate,
  ServiceApplication,
} from "../../types/cspTypes";

export type CspCertMode =
  | "ISSUE"
  | "ISSUED"
  | "VERIFY"
  | "REVOKED"
  | "TEMPLATES";

const META: Record<CspCertMode, { en: string; bn: string }> = {
  ISSUE: { en: "Issue Certificate", bn: "সনদ ইস্যু করুন" },
  ISSUED: { en: "Issued Certificates", bn: "ইস্যুকৃত সনদসমূহ" },
  VERIFY: { en: "Verify Certificate", bn: "সনদ যাচাই" },
  REVOKED: { en: "Revoked / Corrected", bn: "বাতিল / সংশোধিত সনদ" },
  TEMPLATES: { en: "Certificate Templates", bn: "সনদ টেমপ্লেট" },
};

const CERT_STATUS_BADGE: Record<IssuedCertificate["status"], string> = {
  VALID: "bg-success/15 text-success border-success/25",
  REVOKED: "bg-destructive/15 text-destructive border-destructive/25",
  EXPIRED: "bg-warning/15 text-amber-700 dark:text-warning border-warning/30",
  SUPERSEDED: "bg-muted text-muted-foreground border-border",
};

interface CertificatesPageProps {
  mode: CspCertMode;
  onNavigate: (to: string) => void;
}

export function CertificatesPage({ mode, onNavigate }: CertificatesPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canIssue =
    activeRole === "SUPER_ADMIN" ||
    activeRole === "ADMIN" ||
    activeRole === "SO" ||
    activeRole === "AUTH";
  const { db } = useCspDb();
  const meta = META[mode];

  // Issue modal state
  const [issueTarget, setIssueTarget] = useState<ServiceApplication | null>(
    null,
  );
  const [deliveryMethod, setDeliveryMethod] =
    useState<IssuedCertificate["deliveryMethod"]>("ONLINE");
  const [issueVerified, setIssueVerified] = useState(false);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [issueSignatory, setIssueSignatory] = useState("post-js");
  const [postAddress, setPostAddress] = useState("");

  // Reissue / Correct modal state
  const [reissueTarget, setReissueTarget] = useState<IssuedCertificate | null>(
    null,
  );
  const [reissueName, setReissueName] = useState("");
  const [reissueReason, setReissueReason] = useState("");

  // View / Print certificate modal
  const [viewCert, setViewCert] = useState<IssuedCertificate | null>(null);

  // Revoke modal state
  const [revokeTarget, setRevokeTarget] = useState<IssuedCertificate | null>(
    null,
  );
  const [revokeReason, setRevokeReason] = useState("");

  // Delivery lifecycle modal state
  const [deliveryTarget, setDeliveryTarget] = useState<IssuedCertificate | null>(null);
  const [deliveryNextStatus, setDeliveryNextStatus] = useState<NonNullable<IssuedCertificate["deliveryStatus"]>>("READY");
  const [deliveryReceiver, setDeliveryReceiver] = useState("");
  const [deliveryRef, setDeliveryRef] = useState("");

  // Verify mode state
  const [verifyQuery, setVerifyQuery] = useState("");
  const [verifyResult, setVerifyResult] = useState<
    IssuedCertificate | "NOT_FOUND" | null
  >(null);

  const readyToIssue = useMemo(
    () => db.applications.filter((a) => a.status === "APPROVED"),
    [db.applications],
  );

  const revokedCerts = useMemo(
    () =>
      db.certificates.filter(
        (c) => c.status === "REVOKED" || c.status === "SUPERSEDED",
      ),
    [db.certificates],
  );

  const getServiceName = (id: string) => {
    const s = db.services.find((x) => x.id === id);
    return s ? (isBn ? s.nameBn : s.nameEn) : id;
  };

  const effectiveCertStatus = (c: IssuedCertificate): IssuedCertificate["status"] => {
    if (c.status === "VALID" && c.expiryDateIso && c.expiryDateIso < new Date().toISOString().slice(0, 10)) {
      return "EXPIRED";
    }
    return c.status;
  };

  const handleIssue = async () => {
    if (!issueTarget || !canIssue) return;
    if (!issueVerified) {
      toast.error("Please confirm that you have verified all certificate details.");
      return;
    }
    const ok = await confirm({ title: `Issue certificate for ${issueTarget.trackingNo}?`, description: "Generates official certificate number & QR verification record.", confirmLabel: "Yes, Issue Certificate" });
    if (!ok) return;
    const res = issueCspCertificate({
      applicationId: issueTarget.id,
      signatoryPostId: issueSignatory || `post-${activeRole.toLowerCase()}`,
      signatoryName: profile.nameEn,
      signatoryDesignation: profile.designationEn,
      deliveryMethod,
      issueDateIso: issueDate || undefined,
    });
    if (!res.ok || !res.certificate) {
      toast.error(res.error || "Could not issue certificate.");
      return;
    }
    toast.success(`Issued certificate ${res.certificate.certificateNo}.`);
    setIssueTarget(null);
    setIssueVerified(false);
    setViewCert(res.certificate);
  };

  const handleReissue = async () => {
    if (!reissueTarget || !canIssue) return;
    const ok = await confirm({ title: `Reissue certificate ${reissueTarget.certificateNo}?`, confirmLabel: "Yes, Reissue" });
    if (!ok) return;
    const res = reissueCspCertificate({
      oldCertificateId: reissueTarget.id,
      correctedHolderName: reissueName,
      reason: reissueReason,
      signatoryPostId: `post-${activeRole.toLowerCase()}`,
      signatoryName: profile.nameEn,
      signatoryDesignation: profile.designationEn,
    });
    if (!res.ok || !res.certificate) {
      toast.error(res.error || "Could not reissue certificate.");
      return;
    }
    toast.success(`Reissued ${reissueTarget.certificateNo} → ${res.certificate.certificateNo}.`);
    setReissueTarget(null);
    setReissueReason("");
    setViewCert(res.certificate);
  };

  const handleRevoke = async () => {
    if (!revokeTarget || !canIssue) return;
    const ok = await confirm({ title: `Revoke certificate ${revokeTarget.certificateNo}?`, description: "This marks the certificate permanently REVOKED on public QR verification.", confirmLabel: "Yes, Revoke", variant: "destructive" });
    if (!ok) return;
    const res = revokeCspCertificate({
      certificateId: revokeTarget.id,
      reason: revokeReason,
      actorName: profile.nameEn,
      actorRole: activeRole,
    });
    if (!res.ok) {
      toast.error(res.error || "Could not revoke certificate.");
      return;
    }
    toast.success(`Revoked certificate ${revokeTarget.certificateNo}.`);
    setRevokeTarget(null);
    setRevokeReason("");
  };

  const handleVerify = () => {
    const q = verifyQuery.trim().toLowerCase();
    if (!q) {
      toast.error("Enter a Certificate No or Tracking No.");
      return;
    }
    const found = db.certificates.find(
      (c) =>
        c.certificateNo.toLowerCase() === q ||
        c.trackingNo.toLowerCase() === q,
    );
    setVerifyResult(found || "NOT_FOUND");
  };

  const issueCols: DataTableColumn<ServiceApplication>[] = [
    {
      key: "trackingNo",
      label: isBn ? "ট্র্যাকিং নম্বর" : "Tracking No",
      accessor: (a) => a.trackingNo,
      render: (a) => (
        <span className="font-bold text-primary tabular-nums">
          {a.trackingNo}
        </span>
      ),
    },
    {
      key: "applicant",
      label: isBn ? "আবেদনকারী" : "Applicant",
      accessor: (a) => a.applicantName,
      render: (a) => (
        <div>
          <div className="font-semibold text-foreground">{a.applicantName}</div>
          <div className="text-[11px] text-muted-foreground">
            <MaskedValue value={a.applicantNid} kind="NID" />
          </div>
        </div>
      ),
    },
    {
      key: "service",
      label: isBn ? "সেবা" : "Service",
      accessor: (a) => getServiceName(a.serviceId),
      render: (a) => (
        <span className="text-xs">{getServiceName(a.serviceId)}</span>
      ),
    },
    {
      key: "delivery",
      label: isBn ? "বিতরণ" : "Delivery",
      accessor: (a) => a.deliveryMethod,
      render: (a) => (
        <span className="text-[10.5px] font-bold">{a.deliveryMethod}</span>
      ),
    },
    {
      key: "action",
      label: isBn ? "কার্যক্রম" : "Action",
      accessor: (a) => a.id,
      render: (a) => (
        <button
          type="button"
          disabled={!canIssue}
          onClick={() => {
            setIssueTarget(a);
            setDeliveryMethod(a.deliveryMethod);
          }}
          className="h-7 px-3 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <Award className="size-3" />
          {isBn ? "সনদ ইস্যু" : "Issue"}
        </button>
      ),
    },
  ];

  const certCols: DataTableColumn<IssuedCertificate>[] = [
    {
      key: "certificateNo",
      label: isBn ? "সনদ নম্বর" : "Certificate No",
      accessor: (c) => c.certificateNo,
      render: (c) => (
        <div>
          <div className="font-bold text-primary tabular-nums">
            {c.certificateNo}
          </div>
          <div className="text-[10.5px] text-muted-foreground tabular-nums">
            {c.trackingNo}
          </div>
        </div>
      ),
    },
    {
      key: "holder",
      label: isBn ? "গ্রহীতা" : "Holder",
      accessor: (c) => c.holderName,
      render: (c) => (
        <div>
          <div className="font-semibold text-foreground">{c.holderName}</div>
          <div className="text-[11px] text-muted-foreground">
            <MaskedValue value={c.holderNid} kind="NID" />
          </div>
        </div>
      ),
    },
    {
      key: "service",
      label: isBn ? "সেবা" : "Service",
      accessor: (c) => c.serviceNameEn,
      render: (c) => (
        <span className="text-xs">
          {isBn ? c.serviceNameBn : c.serviceNameEn}
        </span>
      ),
    },
    {
      key: "dates",
      label: isBn ? "ইস্যু তারিখ" : "Issue Date (Dual)",
      accessor: (c) => c.issueDateIso,
      render: (c) => (
        <div className="text-xs">
          <div className="font-semibold tabular-nums">{c.issueDateIso}</div>
          <div className="text-[10.5px] text-muted-foreground">
            {c.issueDateBangla}
          </div>
        </div>
      ),
    },
    {
      key: "expiryDate",
      label: isBn ? "মেয়াদ" : "Expiry Date",
      accessor: (c) => c.expiryDateIso || "—",
      render: (c) => (
        <span className={`text-xs tabular-nums ${effectiveCertStatus(c) === "EXPIRED" ? "font-bold text-amber-700 dark:text-warning" : "text-muted-foreground"}`}>
          {c.expiryDateIso || "No expiry"}
        </span>
      ),
    },
    {
      key: "delivery",
      label: isBn ? "বিতরণ" : "Delivery",
      accessor: (c) => c.deliveryStatus || "READY",
      render: (c) => (
        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
          {c.deliveryStatus || "READY"}
        </span>
      ),
    },
    {
      key: "status",
      label: isBn ? "অবস্থা" : "Status",
      accessor: (c) => effectiveCertStatus(c),
      render: (c) => {
        const st = effectiveCertStatus(c);
        return (
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${CERT_STATUS_BADGE[st]}`}
          >
            {st}
          </span>
        );
      },
    },
    {
      key: "actions",
      label: isBn ? "কার্যক্রম" : "Actions",
      accessor: (c) => c.id,
      render: (c) => {
        const st = effectiveCertStatus(c);
        return (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewCert(c)}
            className="h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" />
            {isBn ? "দেখুন" : "View"}
          </button>
          {st === "VALID" && canIssue && (
            <>
              <button
                type="button"
                onClick={() => {
                  setDeliveryTarget(c);
                  setDeliveryNextStatus(c.deliveryStatus || "READY");
                  setDeliveryReceiver(c.deliveryReceiverName || "");
                  setDeliveryRef(c.deliveryTrackingRef || "");
                }}
                className="h-7 px-2 rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 text-[10.5px] font-bold cursor-pointer"
                title="Update delivery status"
              >
                Deliver
              </button>
              <button
                type="button"
                onClick={() => {
                  setReissueTarget(c);
                  setReissueName(c.holderName);
                  setReissueReason("");
                }}
                className="h-7 px-2 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                title="Correct & Reissue certificate"
              >
                <RefreshCw className="size-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setRevokeTarget(c);
                  setRevokeReason("");
                }}
                className="h-7 px-2 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                title="Revoke certificate"
              >
                <Ban className="size-3" />
              </button>
            </>
          )}
        </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "নাগরিক সেবা" : "Citizen Services" },
          { label: isBn ? "সনদ ও সার্টিফিকেট" : "Certificates" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          mode !== "VERIFY"
            ? {
                label: isBn ? "সনদ যাচাই" : "Verify Certificate",
                icon: ShieldCheck,
                onClick: () => onNavigate("/citizen-services/certificates/verify"),
              }
            : undefined
        }
      />

      {!canIssue && mode === "ISSUE" && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="size-4 shrink-0" />
          Current role ({activeRole}) cannot issue or revoke certificates.
        </div>
      )}

      {/* === ISSUE MODE === */}
      {mode === "ISSUE" && (
        <DataTable
          data={readyToIssue}
          columns={issueCols}
          searchPlaceholder="Search approved applications ready for issuance..."
          emptyTitle="No approved applications pending issuance"
          emptyDescription="Approve an application from My Desk or Applications to issue its digital certificate here."
          exportFilename="csp-certificates-to-issue"
        />
      )}

      {/* === ISSUED MODE === */}
      {mode === "ISSUED" && (
        <DataTable
          data={db.certificates}
          columns={certCols}
          searchPlaceholder="Search by certificate no, tracking no, holder, or service..."
          emptyTitle="No certificates issued yet"
          exportFilename="csp-issued-certificates"
        />
      )}

      {/* === VERIFY MODE === */}
      {mode === "VERIFY" && (
        <div className="max-w-3xl space-y-5">
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-extrabold text-foreground">
              <FileCheck2 className="size-4 text-primary" />
              {isBn
                ? "সনদ নম্বর বা ট্র্যাকিং নম্বর দিয়ে যাচাই করুন"
                : "Verify Official Certificate Authenticity"}
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[240px]">
                <FormInput
                  label={
                    isBn
                      ? "সনদ নম্বর / ট্র্যাকিং নম্বর"
                      : "Certificate No or Tracking No"
                  }
                  value={verifyQuery}
                  onChange={(e) => setVerifyQuery(e.target.value)}
                  placeholder="e.g. CERT-2026-00001 or CSP-2026-00001"
                />
              </div>
              <button
                type="button"
                onClick={handleVerify}
                className="h-10 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="size-3.5" />
                {isBn ? "যাচাই করুন" : "Verify Now"}
              </button>
            </div>
            {db.certificates.length > 0 && (
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="text-muted-foreground">Quick try:</span>
                {db.certificates.slice(0, 3).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setVerifyQuery(c.certificateNo);
                      setVerifyResult(c);
                    }}
                    className="px-2 py-0.5 rounded-md bg-muted hover:bg-muted/80 font-mono font-semibold text-primary cursor-pointer"
                  >
                    {c.certificateNo}
                  </button>
                ))}
              </div>
            )}
          </div>

          {verifyResult === "NOT_FOUND" && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center space-y-2">
              <ShieldX className="size-8 text-destructive mx-auto" />
              <div className="text-sm font-extrabold text-destructive">
                Certificate Not Found
              </div>
              <p className="text-xs text-muted-foreground">
                No issued certificate matches &ldquo;{verifyQuery}&rdquo;. Please
                check the number and try again.
              </p>
            </div>
          )}

          {verifyResult && verifyResult !== "NOT_FOUND" && (() => {
            const verifySt = effectiveCertStatus(verifyResult);
            return (
            <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${CERT_STATUS_BADGE[verifySt]}`}
                  >
                    {verifySt === "VALID" ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      <ShieldX className="size-3.5" />
                    )}
                    {verifySt}
                  </span>
                  <h3 className="text-base font-extrabold text-foreground pt-1">
                    {isBn
                      ? verifyResult.serviceNameBn
                      : verifyResult.serviceNameEn}
                  </h3>
                  <div className="text-xs text-muted-foreground font-mono">
                    {verifyResult.certificateNo} • Tracking:{" "}
                    {verifyResult.trackingNo}
                  </div>
                </div>
                <QrCodeDisplay value={`${window.location.origin}/portal/verify?cert=${encodeURIComponent(verifyResult.certificateNo)}`} size={84} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-border">
                <div>
                  <span className="text-muted-foreground">Holder: </span>
                  <strong>{verifyResult.holderName}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground">NID: </span>
                  <MaskedValue value={verifyResult.holderNid} kind="NID" />
                </div>
                <div>
                  <span className="text-muted-foreground">Issue Date: </span>
                  <strong>{verifyResult.issueDateIso}</strong> (
                  {verifyResult.issueDateBangla})
                </div>
                <div>
                  <span className="text-muted-foreground">Expiry Date: </span>
                  <strong className={verifySt === "EXPIRED" ? "text-amber-700 dark:text-warning" : ""}>
                    {verifyResult.expiryDateIso || "No expiry"}
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Signatory: </span>
                  <strong>{verifyResult.signatoryName}</strong> (
                  {verifyResult.signatoryDesignation})
                </div>
                {verifyResult.revokeReason && (
                  <div className="sm:col-span-2 text-destructive font-semibold">
                    Revocation Reason: {verifyResult.revokeReason}
                  </div>
                )}
              </div>
            </div>
            );
          })()}
        </div>
      )}

      {/* === REVOKED / CORRECTED MODE === */}
      {mode === "REVOKED" && (
        <DataTable
          data={revokedCerts}
          columns={[
            ...certCols.slice(0, 5),
            {
              key: "reason",
              label: isBn ? "কারণ / প্রতিস্থাপন" : "Reason / Replacement",
              accessor: (c) => c.revokeReason || c.replacedByCertNo || "—",
              render: (c) => (
                <div className="text-xs max-w-[260px]">
                  {c.revokeReason && (
                    <div className="text-destructive font-medium">
                      {c.revokeReason}
                    </div>
                  )}
                  {c.replacedByCertNo && (
                    <div className="text-muted-foreground">
                      Replaced by:{" "}
                      <span className="font-mono font-bold text-primary">
                        {c.replacedByCertNo}
                      </span>
                    </div>
                  )}
                </div>
              ),
            },
          ]}
          searchPlaceholder="Search revoked or superseded certificates..."
          emptyTitle="No revoked or corrected certificates"
          exportFilename="csp-revoked-certificates"
        />
      )}

      {/* === TEMPLATES MODE === */}
      {mode === "TEMPLATES" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.services.map((svc) => (
            <div
              key={svc.id}
              className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-primary">
                    {svc.code} • A4 Official Certificate
                  </div>
                  <h3 className="text-sm font-extrabold text-foreground mt-0.5">
                    {isBn ? svc.nameBn : svc.nameEn}
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">
                  Active
                </span>
              </div>
              <div className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-[11px] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">
                    Header: Dual Date (Gregorian + Bangla)
                  </span>
                  <span className="font-mono text-muted-foreground">
                    {db.settings.certificatePrefix}-YYYY-XXXXX
                  </span>
                </div>
                <div className="text-muted-foreground">
                  Body: Holder name, masked NID, service area, validity:{" "}
                  <strong className="text-foreground">
                    {svc.validityMonths
                      ? `${svc.validityMonths} months`
                      : "Permanent"}
                  </strong>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border/60 text-muted-foreground">
                  <span>QR Code: Bottom-Left</span>
                  <span>Digital Signature Block: Bottom-Right</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* --- Issue Certificate Modal --- */}
      <ViewModal
        open={Boolean(issueTarget)}
        onOpenChange={(open) => !open && setIssueTarget(null)}
        title="Issue Digital Certificate"
        subtitle={issueTarget ? issueTarget.trackingNo : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIssueTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleIssue}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Award className="size-3.5" />
              Confirm & Issue
            </button>
          </div>
        }
      >
        {issueTarget && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-muted/40 border border-border p-3.5 space-y-1.5">
              <div className="text-[10.5px] font-extrabold uppercase text-primary">
                Live Certificate Preview Summary
              </div>
              <div>
                <strong>Holder:</strong> {issueTarget.applicantName} •{" "}
                <strong>NID:</strong> <MaskedValue value={issueTarget.applicantNid} kind="NID" />
              </div>
              <div>
                <strong>Service:</strong> {getServiceName(issueTarget.serviceId)}
              </div>
              <div>
                <strong>Issue Date:</strong> {issueDate} • <strong>Delivery:</strong> {deliveryMethod}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormSelect
                label="Signatory Authority"
                value={issueSignatory}
                onChange={(e) => setIssueSignatory(e.target.value)}
                options={[
                  { value: "post-js", label: "Dr. Farhana Rahman (Joint Secretary)" },
                  { value: "post-sa", label: `${profile.nameEn} (${profile.designationEn})` },
                ]}
              />
              <FormInput
                label="Issue Date"
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>
            {deliveryMethod === "POST" && (
              <FormInput
                label="Verified Postal Mailing Address"
                required
                value={postAddress}
                onChange={(e) => setPostAddress(e.target.value)}
                placeholder="House, Road, Thana, District, Postal Code"
              />
            )}
            <FormSelect
              label="Delivery Method"
              value={deliveryMethod}
              onChange={(e) =>
                setDeliveryMethod(
                  e.target.value as IssuedCertificate["deliveryMethod"],
                )
              }
              options={[
                { value: "ONLINE", label: "Online Download" },
                { value: "COUNTER", label: "Counter Pickup" },
                { value: "POST", label: "By Post" },
              ]}
            />
            <label className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-muted/20 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={issueVerified}
                onChange={(e) => setIssueVerified(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>I have verified holder name, NID, service details, and validity dates.</span>
            </label>
          </div>
        )}
      </ViewModal>

      {/* --- Reissue / Correct Certificate Modal --- */}
      <ViewModal
        open={Boolean(reissueTarget)}
        onOpenChange={(open) => !open && setReissueTarget(null)}
        title="Correct & Reissue Certificate"
        subtitle={reissueTarget ? `Supersedes ${reissueTarget.certificateNo}` : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setReissueTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleReissue}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="size-3.5" />
              Issue Corrected Certificate
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <FormInput
            label="Corrected Holder Name"
            required
            value={reissueName}
            onChange={(e) => setReissueName(e.target.value)}
          />
          <FormTextarea
            label="Correction Reason"
            required
            value={reissueReason}
            onChange={(e) => setReissueReason(e.target.value)}
            placeholder="e.g. Spelling correction in applicant name (min 5 chars)..."
          />
        </div>
      </ViewModal>

      {/* --- View / Print Certificate Modal --- */}
      <ViewModal
        open={Boolean(viewCert)}
        onOpenChange={(open) => !open && setViewCert(null)}
        title={
          viewCert
            ? isBn
              ? viewCert.serviceNameBn
              : viewCert.serviceNameEn
            : "Certificate"
        }
        subtitle={viewCert ? viewCert.certificateNo : undefined}
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            {viewCert && effectiveCertStatus(viewCert) === "VALID" ? (
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5" />
                Print Certificate
              </button>
            ) : viewCert ? (
              <span className="px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive text-[11px] font-bold">
                Print disabled ({effectiveCertStatus(viewCert)})
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setViewCert(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        }
      >
        {viewCert && (() => {
          const linkedApp = db.applications.find((a) => a.id === viewCert.applicationId);
          const linkedSrv = db.services.find((s) => s.id === viewCert.serviceId);
          const effStatus = effectiveCertStatus(viewCert);
          return (
            <div className="printable-a4 space-y-5 border-2 border-primary/25 rounded-xl p-6 bg-background">
              <div className="text-center border-b border-border pb-4 space-y-1">
                <img
                  src="/images/bangladesh-gov-logo.png"
                  alt="Government of Bangladesh"
                  className="size-12 mx-auto object-contain mb-1"
                />
                <div className="text-[11px] font-bold uppercase tracking-widest text-primary">
                  Government of the People&apos;s Republic of Bangladesh • Digital Certificate
                </div>
                <h2 className="text-lg font-extrabold text-foreground">
                  {isBn ? viewCert.serviceNameBn : viewCert.serviceNameEn}
                </h2>
                <div className="text-xs text-muted-foreground font-mono">
                  {viewCert.certificateNo} • Tracking: {viewCert.trackingNo} • Status: <strong>{effStatus}</strong>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground">Certificate Holder</span>
                  <div className="font-extrabold text-sm text-foreground mt-0.5">
                    {viewCert.holderName}
                  </div>
                  <div className="text-muted-foreground mt-0.5">
                    NID: <MaskedValue value={viewCert.holderNid} kind="NID" />
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground">Issue Date (Dual)</span>
                  <div className="font-bold text-foreground mt-0.5 tabular-nums">
                    {viewCert.issueDateIso}
                  </div>
                  <div className="text-muted-foreground">
                    {viewCert.issueDateBangla}
                  </div>
                  {viewCert.expiryDateIso && (
                    <div className="text-[11px] font-semibold text-primary mt-1">
                      Valid Until: {viewCert.expiryDateIso}
                    </div>
                  )}
                </div>
              </div>

              {linkedApp && Object.keys(linkedApp.formValues).length > 0 && (
                <div className="rounded-lg bg-muted/25 border border-border/70 p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                  {Object.entries(linkedApp.formValues).slice(0, 6).map(([k, v]) => {
                    const f = linkedSrv?.customFields.find((cf) => cf.key === k);
                    return (
                      <div key={k}>
                        <span className="text-muted-foreground block">{f ? (isBn ? f.labelBn : f.labelEn) : k}</span>
                        <strong className="text-foreground">{typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)}</strong>
                      </div>
                    );
                  })}
                </div>
              )}

              {linkedApp?.approvalConditions && (
                <div className="text-[11px] rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-300">
                  <strong>Conditions:</strong> {linkedApp.approvalConditions}
                </div>
              )}

            <div className="flex flex-wrap items-end justify-between gap-4 pt-6 border-t border-border">
              <div className="flex items-center gap-3">
                <QrCodeDisplay value={`${window.location.origin}/portal/verify?cert=${encodeURIComponent(viewCert.certificateNo)}`} size={88} />
                <div className="text-[11px] text-muted-foreground max-w-[180px]">
                  Scan to verify authenticity on the Citizen Services Portal.
                  Status:{" "}
                  <strong className="text-foreground">{effStatus}</strong>
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="font-extrabold text-foreground">
                  {viewCert.signatoryName}
                </div>
                <div className="text-muted-foreground">
                  {viewCert.signatoryDesignation}
                </div>
                <div className="text-[10.5px] text-primary font-semibold mt-0.5">
                  (Preview Digital Signature)
                </div>
              </div>
            </div>

              <PrintMetaFooter classification={effStatus} />
            </div>
          );
        })()}
      </ViewModal>

      {/* --- Revoke Certificate Modal --- */}
      <ViewModal
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => !open && setRevokeTarget(null)}
        title="Revoke Certificate"
        subtitle={revokeTarget ? revokeTarget.certificateNo : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setRevokeTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRevoke}
              className="h-9 px-4 rounded-lg bg-destructive text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Revocation
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Provide an official reason (minimum 5 characters) for revoking{" "}
            <strong className="text-foreground">
              {revokeTarget?.certificateNo}
            </strong>
            . This action is recorded in the audit log.
          </p>
          <FormTextarea
            label="Revocation Reason"
            required
            value={revokeReason}
            onChange={(e) => setRevokeReason(e.target.value)}
            placeholder="e.g. Issued with incorrect holder address; re-issuance requested."
          />
        </div>
      </ViewModal>

      {/* --- Delivery Lifecycle Modal --- */}
      <ViewModal
        open={Boolean(deliveryTarget)}
        onOpenChange={(open) => !open && setDeliveryTarget(null)}
        title="Update Certificate Delivery"
        subtitle={deliveryTarget ? `${deliveryTarget.certificateNo} • ${deliveryTarget.deliveryMethod}` : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeliveryTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!deliveryTarget) return;
                const res = updateCertificateDelivery({
                  certificateId: deliveryTarget.id,
                  deliveryStatus: deliveryNextStatus,
                  receiverName: deliveryReceiver,
                  trackingRef: deliveryRef,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error || "Could not update delivery.");
                  return;
                }
                toast.success(`Delivery updated to ${deliveryNextStatus}.`);
                setDeliveryTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Status
            </button>
          </div>
        }
      >
        <div className="space-y-3">
          <FormSelect
            label="Delivery Stage"
            value={deliveryNextStatus}
            onChange={(e) => setDeliveryNextStatus(e.target.value as NonNullable<IssuedCertificate["deliveryStatus"]>)}
            options={[
              { value: "READY", label: "Ready for Pickup / Download" },
              { value: "HANDOVER", label: "Counter Handover" },
              { value: "DISPATCHED", label: "Postal / Courier Dispatched" },
              { value: "DELIVERED", label: "Delivered to Citizen" },
            ]}
          />
          {deliveryNextStatus === "HANDOVER" && (
            <FormInput
              label="Receiver Name"
              required
              value={deliveryReceiver}
              onChange={(e) => setDeliveryReceiver(e.target.value)}
            />
          )}
          {deliveryNextStatus === "DISPATCHED" && (
            <FormInput
              label="Postal / Courier Tracking Ref"
              required
              value={deliveryRef}
              onChange={(e) => setDeliveryRef(e.target.value)}
            />
          )}
        </div>
      </ViewModal>
    </div>
  );
}
