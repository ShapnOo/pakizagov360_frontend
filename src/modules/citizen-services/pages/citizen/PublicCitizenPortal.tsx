import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  FileSearch,
  FileText,
  HelpCircle,
  Info,
  Megaphone,
  MessageSquareReply,
  PhoneCall,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldX,
  Star,
  Upload,
  UserCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { useAppStore } from "@/stores/useAppStore";
import { useCspDb } from "../../hooks/useCspDb";
import { CSP_STATUS_META } from "../../constants/cspConstants";
import {
  recordMockPayment,
  replyToQuery,
  requestCitizenRefund,
  submitCitizenAppeal,
  submitCitizenApplication,
  submitCitizenFeedback,
  withdrawCitizenApplication,
} from "../../services/cspService";
import { getCspDb, updateCspDb } from "../../services/mockCspDb";
import { calculateServiceFee } from "../../utils/feeCalculator";
import { isFieldVisible, validateDynamicField } from "../../utils/formLogic";
import { bdtAmountInWords } from "../../utils/amountInWords";
import { maskPhone } from "../../utils/maskPii";
import { CitizenPortalShell } from "../../components/citizen/CitizenPortalShell";
import { GovernmentPaperForm } from "../../components/citizen/GovernmentPaperForm";
import { MaskedValue } from "../../components/shared/MaskedValue";
import { QrCodeDisplay } from "../../components/shared/QrCodeDisplay";
import { SlaCountdownBadge } from "../../components/shared/SlaCountdownBadge";
import type {
  IssuedCertificate,
  PaymentMethod,
  PaymentRecord,
  ServiceApplication,
  ServiceDefinition,
  UploadedDocItem,
} from "../../types/cspTypes";

interface PublicCitizenPortalProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function PublicCitizenPortal({
  currentPath,
  onNavigate,
}: PublicCitizenPortalProps) {
  useAppStore();
  const confirm = useConfirm();
  const { db } = useCspDb();
  const [portalLang, setPortalLang] = useState<"bn" | "en">("bn");
  const isBn = portalLang === "bn";
  const cleanPath = currentPath.split("?")[0];
  const statusLabel = (st: ServiceApplication["status"]) => {
    const m = CSP_STATUS_META[st];
    return m ? (isBn ? m.labelBn : m.labelEn) : st;
  };
  const statusTone = (st: ServiceApplication["status"]) =>
    CSP_STATUS_META[st]?.tone || "bg-muted text-muted-foreground";
  const effectiveCertStatus = (c: IssuedCertificate): IssuedCertificate["status"] => {
    if (c.status === "VALID" && c.expiryDateIso && c.expiryDateIso < new Date().toISOString().slice(0, 10)) {
      return "EXPIRED";
    }
    return c.status;
  };

  // Active demo citizen session
  const [activeCitizenId, setActiveCitizenId] = useState(
    db.citizens[0]?.id || "",
  );
  const activeCitizen =
    db.citizens.find((c) => c.id === activeCitizenId) || db.citizens[0];

  // Search / filter state
  const [serviceSearch, setServiceSearch] = useState("");
  const [trackQuery, setTrackQuery] = useState("");
  const [trackMobile, setTrackMobile] = useState("");
  const [trackResult, setTrackResult] = useState<
    ServiceApplication | "NOT_FOUND" | null
  >(null);
  const [demoPanelOpen, setDemoPanelOpen] = useState(false);
  const [verifyQuery, setVerifyQuery] = useState("");
  const [verifyResult, setVerifyResult] = useState<
    IssuedCertificate | "NOT_FOUND" | null
  >(null);

  // Modals
  const [detailService, setDetailService] = useState<ServiceDefinition | null>(null);
  const [detailApp, setDetailApp] = useState<ServiceApplication | null>(null);
  const [viewCert, setViewCert] = useState<IssuedCertificate | null>(null);
  const [ackApp, setAckApp] = useState<ServiceApplication | null>(null);
  const [payTarget, setPayTarget] = useState<PaymentRecord | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("EKPAY");
  const [payRef, setPayRef] = useState("");
  const [payChallan, setPayChallan] = useState("");
  const [payMobile, setPayMobile] = useState("");
  const [receiptTarget, setReceiptTarget] = useState<PaymentRecord | null>(null);
  const [queryTarget, setQueryTarget] = useState<ServiceApplication | null>(null);
  const [queryReplyText, setQueryReplyText] = useState("");
  const [queryReplyFile, setQueryReplyFile] = useState("");
  const [withdrawTarget, setWithdrawTarget] = useState<ServiceApplication | null>(null);
  const [withdrawReason, setWithdrawReason] = useState("");
  const [appealTarget, setAppealTarget] = useState<ServiceApplication | null>(null);
  const [appealText, setAppealText] = useState("");
  const [feedbackTarget, setFeedbackTarget] = useState<ServiceApplication | null>(null);
  const [fbOverall, setFbOverall] = useState(5);
  const [fbSpeed, setFbSpeed] = useState(5);
  const [fbBehaviour, setFbBehaviour] = useState(5);
  const [fbComment, setFbComment] = useState("");
  const [fbGrievance, setFbGrievance] = useState(false);

  // Apply Form state (single scrollable page)
  const [applyServiceId, setApplyServiceId] = useState(
    db.services.find((s) => s.status === "ACTIVE")?.id || "",
  );
  const [purpose, setPurpose] = useState("");
  const [deliveryMethod, setDeliveryMethod] =
    useState<ServiceApplication["deliveryMethod"]>("ONLINE");
  const [formValues, setFormValues] = useState<
    Record<string, string | number | boolean>
  >({});
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDocItem[]>([]);
  const [applyErrors, setApplyErrors] = useState<Record<string, string>>({});
  const [applyDeclared, setApplyDeclared] = useState(false);
  const [applySignature, setApplySignature] = useState("");
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editEmail, setEditEmail] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editOccupation, setEditOccupation] = useState("");

  const applyService = db.services.find((s) => s.id === applyServiceId);
  const feeBreakdown = useMemo(
    () => (applyService ? calculateServiceFee(applyService, formValues) : null),
    [applyService, formValues],
  );

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return db.services
      .filter((s) => s.status === "ACTIVE")
      .filter(
        (s) =>
          !q ||
          s.nameEn.toLowerCase().includes(q) ||
          s.nameBn.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q),
      );
  }, [db.services, serviceSearch]);

  const myApps = useMemo(
    () =>
      activeCitizen
        ? db.applications.filter((a) => a.citizenId === activeCitizen.id)
        : [],
    [db.applications, activeCitizen],
  );

  const myCerts = useMemo(
    () =>
      activeCitizen
        ? db.certificates.filter((c) => c.holderNid === activeCitizen.nidNumber)
        : [],
    [db.certificates, activeCitizen],
  );

  const myPayments = useMemo(() => {
    const appIds = new Set(myApps.map((a) => a.id));
    return db.payments.filter((p) => appIds.has(p.applicationId));
  }, [db.payments, myApps]);

  const handleOpenPayForApp = (appId: string) => {
    const latestDb = getCspDb();
    const pending = latestDb.payments.find(
      (p) => p.applicationId === appId && p.status === "PENDING",
    );
    if (!pending) {
      toast.info("No pending payment found for this application.");
      return;
    }
    setPayTarget(pending);
    setPayMethod("EKPAY");
    setPayMobile(activeCitizen?.mobile || "");
  };

  const handleConfirmCitizenPayment = () => {
    if (!payTarget) return;
    const txn = payRef.trim() || `EKP-${Date.now().toString().slice(-7)}`;
    const res = recordMockPayment({
      paymentId: payTarget.id,
      method: payMethod,
      transactionRef: txn,
      challanNo: payChallan.trim() || undefined,
      payerMobile: payMobile.trim() || activeCitizen?.mobile,
      actorName: activeCitizen?.fullNameEn || "Citizen",
    });
    if (!res.ok) {
      toast.error(res.error || "Payment failed.");
      return;
    }
    toast.success(`Payment successful! Receipt: ${payTarget.receiptNo}`);
    setReceiptTarget({
      ...payTarget,
      status: "PAID",
      method: payMethod,
      transactionRef: txn,
      challanNo: payChallan.trim() || undefined,
      payerMobile: payMobile.trim() || activeCitizen?.mobile,
      paidAt: new Date().toISOString().slice(0, 10),
    });
    setPayTarget(null);
    setAckApp(null);
    setPayRef("");
    setPayChallan("");
  };

  const handleSendQueryReply = () => {
    if (!queryTarget || !activeCitizen) return;
    const openQuery = queryTarget.queries.find((q) => q.status === "OPEN");
    const res = replyToQuery({
      applicationId: queryTarget.id,
      queryId: openQuery?.id,
      replyText: queryReplyText,
      citizenName: activeCitizen.fullNameEn,
      supplementaryFileName: queryReplyFile || undefined,
    });
    if (!res.ok) {
      toast.error(res.error || "Could not submit reply.");
      return;
    }
    toast.success(`Reply sent for ${queryTarget.trackingNo}. SLA resumed.`);
    setQueryTarget(null);
    setQueryReplyText("");
    setQueryReplyFile("");
  };

  const handleWithdraw = async () => {
    if (!withdrawTarget || !activeCitizen) return;
    const ok = await confirm({ title: `Withdraw application ${withdrawTarget.trackingNo}?`, description: "Withdrawing stops further processing.", confirmLabel: "Yes, Withdraw", variant: "destructive" });
    if (!ok) return;
    const res = withdrawCitizenApplication({
      applicationId: withdrawTarget.id,
      reason: withdrawReason,
      citizenName: activeCitizen.fullNameEn,
    });
    if (!res.ok) {
      toast.error(res.error || "Could not withdraw application.");
      return;
    }
    toast.success(`Application ${withdrawTarget.trackingNo} withdrawn.`);
    setWithdrawTarget(null);
    setWithdrawReason("");
  };

  const handleSubmitAppeal = async () => {
    if (!appealTarget || !activeCitizen) return;
    const ok = await confirm({ title: `Submit appeal for ${appealTarget.trackingNo}?`, confirmLabel: "Yes, Submit Appeal" });
    if (!ok) return;
    const res = submitCitizenAppeal({
      applicationId: appealTarget.id,
      appealText,
      citizenName: activeCitizen.fullNameEn,
    });
    if (!res.ok) {
      toast.error(res.error || "Could not submit appeal.");
      return;
    }
    toast.success(`Appeal submitted for ${appealTarget.trackingNo}.`);
    setAppealTarget(null);
    setAppealText("");
  };

  const handleSubmitFeedback = () => {
    if (!feedbackTarget || !activeCitizen) return;
    const res = submitCitizenFeedback({
      applicationId: feedbackTarget.id,
      overallRating: fbOverall,
      timeSatisfaction: fbSpeed,
      officerBehaviour: fbBehaviour,
      comment: fbComment,
      escalatedToGrievance: fbGrievance,
      citizenName: activeCitizen.fullNameEn,
    });
    if (!res.ok) {
      toast.error(res.error || "Could not submit feedback.");
      return;
    }
    toast.success("Thank you for your feedback!");
    setFeedbackTarget(null);
    setFbComment("");
    setFbGrievance(false);
  };

  const getServiceName = (id: string) => {
    const s = db.services.find((x) => x.id === id);
    return s ? (isBn ? s.nameBn : s.nameEn) : id;
  };

  // Auto-read ?cert= and ?trk= from URL (e.g. when scanning real QR codes)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const certParam = params.get("cert");
    const trkParam = params.get("trk");
    if (certParam) {
      setVerifyQuery(certParam);
      const found = db.certificates.find(
        (c) =>
          c.certificateNo.toLowerCase() === certParam.toLowerCase() ||
          c.trackingNo.toLowerCase() === certParam.toLowerCase(),
      );
      setVerifyResult(found || "NOT_FOUND");
    }
    if (trkParam) {
      setTrackQuery(trkParam);
    }
  }, [currentPath, db.certificates]);

  const handleTrack = () => {
    const q = trackQuery.trim().toLowerCase();
    const mob = trackMobile.replace(/\D/g, "");
    if (!q) {
      toast.error(isBn ? "ট্র্যাকিং নম্বর দিন।" : "Enter a Tracking Number.");
      return;
    }
    if (mob.length < 10) {
      toast.error(
        isBn
          ? "গোপনীয়তার জন্য নিবন্ধিত পূর্ণ মোবাইল নম্বর দিন (১১ সংখ্যা)।"
          : "Enter the full registered mobile number (11 digits) for privacy verification.",
      );
      return;
    }
    const found = db.applications.find((a) => {
      if (a.trackingNo.toLowerCase() !== q) return false;
      const appMob = a.applicantMobile.replace(/\D/g, "");
      return appMob === mob;
    });
    setTrackResult(found || "NOT_FOUND");
  };

  const handleVerify = () => {
    const q = verifyQuery.trim().toLowerCase();
    if (!q) {
      toast.error("Enter a Certificate or Tracking Number.");
      return;
    }
    const found = db.certificates.find(
      (c) =>
        c.certificateNo.toLowerCase() === q ||
        c.trackingNo.toLowerCase() === q,
    );
    setVerifyResult(found || "NOT_FOUND");
  };

  const handleStartApply = (serviceId: string) => {
    setApplyServiceId(serviceId);
    setFormValues({});
    setUploadedDocs([]);
    setPurpose("");
    onNavigate("/portal/apply");
  };

  const handleSubmitOnline = () => {
    if (!applyService || !activeCitizen) return;
    if (purpose.trim().length < 3) {
      toast.error("Please enter the purpose of your application.");
      return;
    }
    if (!applyDeclared || applySignature.trim().length < 2) {
      toast.error(
        isBn
          ? "দাখিলের আগে ঘোষণাপত্রে টিক দিন এবং আপনার নাম স্বাক্ষর হিসেবে লিখুন।"
          : "Please accept the declaration and type your name as signature.",
      );
      return;
    }
    // Conditional & rule-based validation: skip hidden required fields, block invalid visible ones
    for (const f of applyService.customFields) {
      if (!isFieldVisible(f, formValues)) continue;
      const err = validateDynamicField(f, formValues[f.key], isBn);
      if (err) {
        toast.error(`${isBn ? f.labelBn : f.labelEn}: ${err}`);
        return;
      }
    }
    const missingReqDocs = applyService.documentChecklist.filter(
      (d) => d.required && !uploadedDocs.some((u) => u.checklistItemId === d.id),
    );
    if (missingReqDocs.length > 0) {
      toast.error(
        isBn
          ? `আবশ্যিক কাগজপত্র সংযুক্ত করুন: ${missingReqDocs[0].nameBn}`
          : `Please attach required document: ${missingReqDocs[0].nameEn}`,
      );
      return;
    }
    const res = submitCitizenApplication({
      serviceId: applyService.id,
      citizenId: activeCitizen.id,
      applicantName: activeCitizen.fullNameEn,
      applicantMobile: activeCitizen.mobile,
      applicantNid: activeCitizen.nidNumber,
      serviceArea: {
        division: activeCitizen.division,
        district: activeCitizen.district,
        zone: activeCitizen.upazila,
        ward: activeCitizen.ward,
      },
      purpose: purpose.trim(),
      deliveryMethod,
      formValues,
      documents: uploadedDocs,
      channel: "ONLINE",
    });
    if (!res.ok || !res.application) {
      toast.error(res.error || "Could not submit application.");
      return;
    }
    try {
      localStorage.removeItem(`csp_draft_${applyService.id}`);
    } catch {
      // Ignore storage cleanup error
    }
    toast.success(`Application submitted! Tracking: ${res.application.trackingNo}`);
    setAckApp(res.application);
    setPurpose("");
    setFormValues({});
    setUploadedDocs([]);
    setApplyDeclared(false);
    setApplySignature("");
  };

  return (
    <CitizenPortalShell
      currentPath={cleanPath}
      onNavigate={onNavigate}
      portalLang={portalLang}
      onTogglePortalLang={() => setPortalLang((l) => (l === "bn" ? "en" : "bn"))}
    >
      {/* Subtle Collapsible Demo Controls (hidden by default for privacy-safe demos) */}
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => setDemoPanelOpen((v) => !v)}
          className="h-7 px-2.5 rounded-full border border-border/70 bg-card text-[10.5px] font-bold text-muted-foreground hover:text-foreground cursor-pointer inline-flex items-center gap-1.5"
        >
          <UserCheck className="size-3 text-primary" />
          {demoPanelOpen ? "Hide Demo Controls" : "Demo Controls"}
        </button>
      </div>
      {demoPanelOpen && activeCitizen && (
        <div className="mb-5 rounded-xl bg-muted/40 border border-border/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <UserCheck className="size-4 text-primary" />
            <span className="text-muted-foreground">Active Citizen:</span>
            <strong className="text-foreground">
              {isBn ? activeCitizen.fullNameBn : activeCitizen.fullNameEn}
            </strong>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-64">
              <FormSelect
                label=""
                value={activeCitizenId}
                onChange={(e) => setActiveCitizenId(e.target.value)}
                options={db.citizens.map((c) => ({
                  value: c.id,
                  label: `${isBn ? c.fullNameBn : c.fullNameEn} (${maskPhone(c.mobile)})`,
                }))}
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/login")}
              className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {isBn ? "অফিসার লগইন" : "Officer Login"}
            </button>
          </div>
        </div>
      )}

      {/* === /portal HOME === */}
      {(cleanPath === "/portal" || cleanPath === "/portal/") && (
        <div className="space-y-8">
          <section className="rounded-2xl bg-gradient-to-br from-[#064e3b] via-[#0b6e4f] to-[#1d4ed8] text-white p-7 md:p-10 shadow-md space-y-5">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold">
                <ShieldCheck className="size-3.5" />
                {isBn ? "ডিজিটাল নাগরিক সেবা বাতায়ন" : "Digital Public Service Gateway"}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                {isBn
                  ? "সরকারি সেবা এখন আপনার হাতের মুঠোয়"
                  : "Fast, Transparent Government Services Online"}
              </h1>
              <p className="text-sm text-white/85">
                {isBn
                  ? "আবেদন করুন, লাইভ অবস্থা জানুন এবং QR কোডের মাধ্যমে ডিজিটাল সনদ যাচাই করুন।"
                  : "Apply online, track real-time SLA status, pay fees securely, and verify QR certificates."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate("/portal/services")}
                className="h-10 px-5 rounded-lg bg-white text-[#064e3b] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/95"
              >
                {isBn ? "সেবাসমূহ দেখুন" : "Browse Services"}
                <ArrowRight className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("/portal/track")}
                className="h-10 px-5 rounded-lg bg-white/15 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/20"
              >
                <FileSearch className="size-3.5" />
                {isBn ? "আবেদন ট্র্যাক করুন" : "Track Application"}
              </button>
              <button
                type="button"
                onClick={() => onNavigate("/portal/verify")}
                className="h-10 px-5 rounded-lg bg-white/15 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/20"
              >
                <CheckCircle2 className="size-3.5" />
                {isBn ? "সনদ যাচাই" : "Verify Certificate"}
              </button>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-foreground">
                {isBn ? "জনপ্রিয় সেবাসমূহ" : "Popular Services"}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("/portal/services")}
                className="text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                View All →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {db.services
                .filter((s) => s.status === "ACTIVE")
                .map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl bg-card border border-border/80 p-4 shadow-xs flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase text-primary font-mono">
                        {s.code}
                      </span>
                      <h3 className="text-sm font-extrabold text-foreground">
                        {isBn ? s.nameBn : s.nameEn}
                      </h3>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {isBn ? s.descriptionBn : s.descriptionEn}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-border flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-muted-foreground">
                        {isBn ? `${s.slaWorkingDays} দিন` : `SLA: ${s.slaWorkingDays}d`} •{" "}
                        {s.baseFee > 0 ? `৳${s.baseFee}` : isBn ? "বিনামূল্যে" : "Free"}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailService(s)}
                          className="font-semibold text-muted-foreground hover:text-primary cursor-pointer"
                        >
                          {isBn ? "বিস্তারিত" : "Details"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartApply(s.id)}
                          className="font-extrabold text-primary hover:underline cursor-pointer"
                        >
                          {isBn ? "আবেদন →" : "Apply →"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <Megaphone className="size-4 text-primary" />
                {isBn ? "সাম্প্রতিক নোটিশ" : "Public Notices"}
              </div>
              <div className="divide-y divide-border">
                {db.notices
                  .filter((n) => n.active)
                  .slice(0, 3)
                  .map((n) => (
                    <div key={n.id} className="py-2.5 text-xs space-y-0.5">
                      <div className="font-bold text-foreground">
                        {isBn ? n.titleBn : n.titleEn}
                      </div>
                      <div className="text-muted-foreground line-clamp-1">
                        {isBn ? n.bodyBn : n.bodyEn}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-5 space-y-2 flex flex-col justify-center">
              <PhoneCall className="size-6 text-emerald-700 dark:text-emerald-400" />
              <div className="text-base font-extrabold text-foreground">
                {isBn ? "জাতীয় হেল্পলাইন ৩৩৩" : "National Helpline 333"}
              </div>
              <p className="text-xs text-muted-foreground">
                24/7 citizen support for service queries, SLA escalations, and grievance assistance.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* === /portal/services === */}
      {cleanPath === "/portal/services" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-lg font-extrabold text-foreground">
                {isBn ? "সব নাগরিক সেবা" : "All Citizen Services"}
              </h1>
              <p className="text-xs text-muted-foreground">
                Browse Citizen Charter time limits, fees, and apply online.
              </p>
            </div>
            <div className="w-full sm:w-72">
              <FormInput
                label=""
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder="Search service name or code..."
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredServices.map((s) => (
              <div
                key={s.id}
                className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-bold font-mono text-primary">
                      {s.code}
                    </span>
                    <h3 className="text-sm font-extrabold text-foreground">
                      {isBn ? s.nameBn : s.nameEn}
                    </h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10.5px] font-bold tabular-nums">
                    {s.slaWorkingDays} working days
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {isBn ? s.descriptionBn : s.descriptionEn}
                </p>
                <div className="text-[11px] text-muted-foreground flex flex-wrap gap-3">
                  <span>
                    Fee:{" "}
                    <strong className="text-foreground">
                      {s.baseFee > 0 ? `৳${s.baseFee} + ${s.vatPercent}% VAT` : "Free"}
                    </strong>
                  </span>
                  <span>
                    Docs:{" "}
                    <strong className="text-foreground">
                      {s.documentChecklist.length} items
                    </strong>
                  </span>
                </div>
                <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailService(s)}
                    className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Info className="size-3.5 text-primary" />
                    {isBn ? "যোগ্যতা ও চার্টার" : "Details & Charter"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartApply(s.id)}
                    className="h-8 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {isBn ? "অনলাইনে আবেদন" : "Apply Online"} <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === /portal/apply === */}
      {cleanPath === "/portal/apply" && applyService && activeCitizen && (
        <div className="space-y-4">
          <div className="max-w-4xl mx-auto flex flex-wrap items-end justify-between gap-3 bg-card border border-border/80 rounded-xl p-4 shadow-xs">
            <div className="flex-1 min-w-[240px]">
              <FormSelect
                label={isBn ? "সেবা পরিবর্তন করুন" : "Select Service Form"}
                value={applyServiceId}
                onChange={(e) => {
                  setApplyServiceId(e.target.value);
                  setFormValues({});
                  setUploadedDocs([]);
                  setApplyErrors({});
                }}
                options={db.services
                  .filter((s) => s.status === "ACTIVE")
                  .map((s) => ({
                    value: s.id,
                    label: `${s.code} — ${isBn ? s.nameBn : s.nameEn}`,
                  }))}
              />
            </div>
            <div className="inline-flex items-center gap-2">
              {typeof window !== "undefined" && localStorage.getItem(`csp_draft_${applyService.id}`) && (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const raw = localStorage.getItem(`csp_draft_${applyService.id}`);
                      if (!raw) return;
                      const parsed = JSON.parse(raw) as {
                        values?: Record<string, string | number | boolean>;
                        purpose?: string;
                        deliveryMethod?: ServiceApplication["deliveryMethod"];
                        signature?: string;
                      };
                      if (parsed.values) setFormValues(parsed.values);
                      if (parsed.purpose) setPurpose(parsed.purpose);
                      if (parsed.deliveryMethod) setDeliveryMethod(parsed.deliveryMethod);
                      if (parsed.signature) setApplySignature(parsed.signature);
                      toast.success(isBn ? "সংরক্ষিত খসড়া লোড হয়েছে!" : "Saved draft resumed!");
                    } catch {
                      toast.error("Could not load saved draft.");
                    }
                  }}
                  className="h-9 px-3.5 rounded-lg border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold cursor-pointer"
                >
                  {isBn ? "খসড়া পুনরুদ্ধার" : "Resume Draft"}
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5" />
                {isBn ? "খালি ফর্ম প্রিন্ট" : "Print Form"}
              </button>
            </div>
          </div>

          <GovernmentPaperForm
            service={applyService}
            citizen={activeCitizen}
            values={formValues}
            errors={applyErrors}
            purpose={purpose}
            deliveryMethod={deliveryMethod}
            uploadedDocs={uploadedDocs}
            declared={applyDeclared}
            signature={applySignature}
            feeSummary={{
              baseAmount: feeBreakdown?.baseAmount || 0,
              vatAmount: feeBreakdown?.vatAmount || 0,
              totalAmount: feeBreakdown?.totalAmount || 0,
            }}
            language={isBn ? "bn" : "en"}
            onValueChange={(k, v) => {
              setFormValues((p) => ({ ...p, [k]: v }));
              setApplyErrors((prev) => {
                if (!prev[k]) return prev;
                const next = { ...prev };
                delete next[k];
                return next;
              });
            }}
            onPurposeChange={setPurpose}
            onDeliveryChange={setDeliveryMethod}
            onUploadDoc={(doc) =>
              setUploadedDocs((prev) => [
                ...prev.filter((d) => d.checklistItemId !== doc.checklistItemId),
                doc,
              ])
            }
            onRemoveDoc={(checklistItemId) =>
              setUploadedDocs((prev) => prev.filter((d) => d.checklistItemId !== checklistItemId))
            }
            onDeclaredChange={setApplyDeclared}
            onSignatureChange={setApplySignature}
            onSubmit={() => {
              if (purpose.trim().length < 5) {
                toast.error(
                  isBn
                    ? "অনুগ্রহ করে আবেদনের উদ্দেশ্য লিখুন (ন্যূনতম ৫ অক্ষর)।"
                    : "Please enter the application purpose (min 5 characters).",
                );
                return;
              }
              const errs: Record<string, string> = {};
              for (const f of applyService.customFields) {
                if (f.required) {
                  const val = formValues[f.key];
                  if (val === undefined || val === "" || val === null) {
                    errs[f.key] = isBn ? `${f.labelBn} আবশ্যক।` : `${f.labelEn} is required.`;
                  }
                }
              }
              if (Object.keys(errs).length > 0) {
                setApplyErrors(errs);
                toast.error(
                  isBn
                    ? "অনুগ্রহ করে চিহ্নিত আবশ্যক ঘরগুলো পূরণ করুন।"
                    : "Please fill in the highlighted required fields.",
                );
                return;
              }
              const attachedIds = new Set(uploadedDocs.map((d) => d.checklistItemId));
              const missing = applyService.documentChecklist.filter(
                (c) => c.required && !attachedIds.has(c.id),
              );
              if (missing.length > 0) {
                toast.error(
                  `Missing mandatory document(s): ${missing.map((m) => (isBn ? m.nameBn : m.nameEn)).join(", ")}`,
                );
                return;
              }
              handleSubmitOnline();
            }}
          />
        </div>
      )}

      {/* === /portal/track === */}
      {cleanPath === "/portal/track" && (
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
            <h1 className="text-base font-extrabold flex items-center gap-2">
              <FileSearch className="size-4 text-primary" />
              {isBn ? "আবেদনের অবস্থা জানুন" : "Track Application Status"}
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-12 items-end gap-3">
              <div className="sm:col-span-5">
                <FormInput
                  label={isBn ? "ট্র্যাকিং নম্বর" : "Tracking Number"}
                  required
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="e.g. CSP-2026-00001"
                />
              </div>
              <div className="sm:col-span-4">
                <FormInput
                  label={isBn ? "মোবাইল নম্বর (শেষ ৪ বা পূর্ণ ১১ সংখ্যা)" : "Registered Mobile (Last 4 / Full)"}
                  required
                  value={trackMobile}
                  onChange={(e) => setTrackMobile(e.target.value)}
                  placeholder="e.g. 5678 or 017XXXXXXXX"
                />
              </div>
              <button
                type="button"
                onClick={handleTrack}
                className="sm:col-span-3 h-10 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Search className="size-3.5" />
                {isBn ? "অবস্থা দেখুন" : "Track"}
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isBn
                ? "গোপনীয়তা রক্ষায় ট্র্যাকিং নম্বরের সাথে নিবন্ধিত মোবাইল নম্বর যাচাই করা বাধ্যতামূলক।"
                : "For privacy, mobile verification is required alongside the Tracking Number."}
            </p>
            {demoPanelOpen && (
              <div className="flex flex-wrap gap-1.5 text-[11px] pt-1 border-t border-border">
                <span className="text-muted-foreground">Demo hint:</span>
                {db.applications.slice(0, 3).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setTrackQuery(a.trackingNo);
                      setTrackMobile(a.applicantMobile.slice(-4));
                      setTrackResult(a);
                    }}
                    className="px-2 py-0.5 rounded bg-muted text-primary font-mono font-semibold cursor-pointer"
                  >
                    {a.trackingNo} (***{a.applicantMobile.slice(-4)})
                  </button>
                ))}
              </div>
            )}
          </div>

          {trackResult === "NOT_FOUND" && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-xs text-destructive font-bold">
              {isBn
                ? "ট্র্যাকিং নম্বর বা মোবাইল নম্বর মিলছে না।"
                : "No matching application found for that Tracking Number & mobile."}
            </div>
          )}

          {trackResult && trackResult !== "NOT_FOUND" && (
            <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-primary tabular-nums">
                    {trackResult.trackingNo}
                  </div>
                  <div className="font-bold text-foreground">
                    {getServiceName(trackResult.serviceId)}
                  </div>
                </div>
                <SlaCountdownBadge
                  dueDateIso={trackResult.slaDueDate}
                  paused={trackResult.slaPaused}
                  language={isBn ? "bn" : "en"}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/30 p-3">
                <div><strong>{isBn ? "অবস্থা:" : "Status:"}</strong> {statusLabel(trackResult.status)}</div>
                <div><strong>{isBn ? "দাখিলের তারিখ:" : "Submitted:"}</strong> {trackResult.submittedAt}</div>
                <div><strong>{isBn ? "আবেদনকারী:" : "Applicant:"}</strong> {trackResult.applicantName}</div>
                <div><strong>{isBn ? "এনআইডি:" : "NID:"}</strong> <MaskedValue value={trackResult.applicantNid} kind="NID" /></div>
                {trackResult.approvalConditions && (
                  <div className="col-span-2 text-amber-800 dark:text-amber-300 font-semibold">
                    <strong>{isBn ? "অনুমোদনের শর্ত:" : "Approval Conditions:"}</strong> {trackResult.approvalConditions}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDetailApp(db.applications.find((a) => a.id === trackResult.id) || trackResult)}
                  className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
                >
                  {isBn ? "বিস্তারিত দেখুন" : "View Full Details"}
                </button>
                {(trackResult.status === "PAYMENT_PENDING" || trackResult.status === "DEMAND_NOTE_ISSUED") && (
                  <button
                    type="button"
                    onClick={() => onNavigate("/portal/payments")}
                    className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                  >
                    {isBn ? "ফি পরিশোধ করুন" : "Pay Fee"}
                  </button>
                )}
                {trackResult.status === "CERTIFICATE_ISSUED" && (
                  <button
                    type="button"
                    onClick={() => onNavigate("/portal/my-certificates")}
                    className="h-8 px-3 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {isBn ? "সনদ দেখুন" : "View Certificate"}
                  </button>
                )}
              </div>
              <div className="space-y-2">
                <div className="font-extrabold text-muted-foreground uppercase text-[10.5px]">
                  Progress Timeline
                </div>
                <div className="space-y-1.5 border-l-2 border-primary/30 pl-3">
                  {trackResult.history.map((h) => (
                    <div key={h.id} className="space-y-0.5">
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <Clock className="size-3 text-primary" />
                        {h.action.replace(/_/g, " ")}
                        <span className="text-[10.5px] font-normal text-muted-foreground">
                          ({h.timestamp.slice(0, 10)})
                        </span>
                      </div>
                      <div className="text-muted-foreground">
                        {h.remark}
                        {!db.settings.hideOfficerNameOnCitizenTrack &&
                          ` — ${h.actorName}`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* === /portal/verify === */}
      {cleanPath === "/portal/verify" && (
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
            <h1 className="text-base font-extrabold flex items-center gap-2">
              <CheckCircle2 className="size-4 text-primary" />
              {isBn ? "সনদ যাচাই করুন" : "Verify Digital Certificate"}
            </h1>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <FormInput
                  label="Certificate No or Tracking No"
                  value={verifyQuery}
                  onChange={(e) => setVerifyQuery(e.target.value)}
                  placeholder="e.g. CERT-2026-00001"
                />
              </div>
              <button
                type="button"
                onClick={handleVerify}
                className="h-10 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                Verify
              </button>
            </div>
          </div>

          {verifyResult === "NOT_FOUND" && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-xs text-destructive font-bold flex flex-col items-center gap-2">
              <ShieldX className="size-6" />
              Certificate not found.
            </div>
          )}

          {verifyResult && verifyResult !== "NOT_FOUND" && (() => {
            const effStatus = effectiveCertStatus(verifyResult);
            return (
              <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold ${
                      effStatus === "VALID"
                        ? "bg-success/15 text-success"
                        : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {effStatus}
                  </span>
                  <div className="text-sm font-extrabold pt-1">
                    {isBn ? verifyResult.serviceNameBn : verifyResult.serviceNameEn}
                  </div>
                  <div>Holder: <strong>{verifyResult.holderName}</strong> • NID: <MaskedValue value={verifyResult.holderNid} kind="NID" /></div>
                  <div>Issue Date: <strong>{verifyResult.issueDateIso}</strong> ({verifyResult.issueDateBangla})</div>
                  {verifyResult.expiryDateIso && (
                    <div>Valid Until: <strong>{verifyResult.expiryDateIso}</strong></div>
                  )}
                  {verifyResult.revokeReason && (
                    <div className="text-destructive font-semibold">
                      Reason: {verifyResult.revokeReason}
                    </div>
                  )}
                </div>
                <QrCodeDisplay value={`${window.location.origin}/portal/verify?cert=${encodeURIComponent(verifyResult.certificateNo)}`} size={84} />
              </div>
            );
          })()}
        </div>
      )}

      {/* === /portal/my-applications === */}
      {cleanPath === "/portal/my-applications" && (() => {
        const myTrks = new Set(myApps.map((a) => a.trackingNo));
        const myNotifications = db.commLogs
          .filter((l) => myTrks.has(l.trackingNo))
          .slice(0, 5);
        return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg font-extrabold flex items-center gap-2">
              <FileText className="size-4 text-primary" />
              {isBn ? "আমার আবেদনসমূহ" : "My Applications"} ({myApps.length})
            </h1>
          </div>
          {myNotifications.length > 0 && (
            <div className="rounded-xl bg-primary/5 border border-primary/20 p-3.5 space-y-2 text-xs">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary">
                {isBn ? "সাম্প্রতিক নোটিফিকেশন ইনবক্স" : "Recent Notification Inbox"} ({myNotifications.length})
              </div>
              <div className="space-y-1.5">
                {myNotifications.map((n) => (
                  <div key={n.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 pb-1 last:border-b-0 last:pb-0">
                    <div>
                      <span className="font-mono font-bold text-primary mr-1.5">{n.trackingNo}</span>
                      <span className="text-foreground">{n.messagePreview}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{n.timestamp.slice(0, 10)} • {n.channel}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {myApps.length === 0 ? (
            <p className="text-xs text-muted-foreground">No applications yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myApps.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-card border border-border/80 p-4 shadow-xs space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-primary tabular-nums">{a.trackingNo}</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${statusTone(a.status)}`}>
                      {statusLabel(a.status)}
                    </span>
                  </div>
                  <div className="font-bold text-foreground">{getServiceName(a.serviceId)}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                    <SlaCountdownBadge dueDateIso={a.slaDueDate} paused={a.slaPaused} language={isBn ? "bn" : "en"} />
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(a.status === "PAYMENT_PENDING" || a.status === "DEMAND_NOTE_ISSUED") && (
                        <button
                          type="button"
                          onClick={() => handleOpenPayForApp(a.id)}
                          className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CreditCard className="size-3" />
                          {a.status === "DEMAND_NOTE_ISSUED" ? "Pay Demand Note" : "Pay Fee"}
                        </button>
                      )}
                      {a.status === "QUERY_SENT" && (
                        <button
                          type="button"
                          onClick={() => {
                            setQueryTarget(a);
                            setQueryReplyText("");
                            setQueryReplyFile("");
                          }}
                          className="h-7 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquareReply className="size-3" />
                          Reply Query
                        </button>
                      )}
                      {a.status === "REJECTED" && (
                        <button
                          type="button"
                          onClick={() => {
                            setAppealTarget(a);
                            setAppealText("");
                          }}
                          className="h-7 px-2.5 rounded-lg bg-destructive text-destructive-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="size-3" />
                          Appeal / Reapply
                        </button>
                      )}
                      {a.status === "CERTIFICATE_ISSUED" && !a.feedback && (
                        <button
                          type="button"
                          onClick={() => {
                            setFeedbackTarget(a);
                            setFbOverall(5);
                            setFbSpeed(5);
                            setFbBehaviour(5);
                            setFbComment("");
                            setFbGrievance(false);
                          }}
                          className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Star className="size-3" />
                          Rate Service
                        </button>
                      )}
                      {(a.status === "SUBMITTED" ||
                        a.status === "PAYMENT_PENDING" ||
                        a.status === "QUERY_SENT") && (
                        <button
                          type="button"
                          onClick={() => {
                            setWithdrawTarget(a);
                            setWithdrawReason("");
                          }}
                          className="h-7 px-2 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          title="Withdraw Application"
                        >
                          <XCircle className="size-3" />
                          Withdraw
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetailApp(a)}
                        className="text-primary font-bold hover:underline cursor-pointer"
                      >
                        {isBn ? "বিস্তারিত →" : "Details →"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAckApp(a)}
                        className="text-muted-foreground font-semibold hover:text-primary cursor-pointer"
                      >
                        Ack Slip
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        );
      })()}

      {/* === /portal/payments === */}
      {cleanPath === "/portal/payments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg font-extrabold flex items-center gap-2">
              <CreditCard className="size-4 text-primary" />
              {isBn ? "আমার পেমেন্ট ও রসিদ" : "My Payments & Receipts"} ({myPayments.length})
            </h1>
            <span className="text-xs text-muted-foreground">
              {myPayments.filter((p) => p.status === "PENDING").length} pending •{" "}
              {myPayments.filter((p) => p.status === "PAID").length} paid
            </span>
          </div>
          {myPayments.length === 0 ? (
            <div className="rounded-xl bg-card border border-border p-8 text-center text-xs text-muted-foreground">
              No payment records for this citizen yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myPayments.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl bg-card border border-border/80 p-4 shadow-xs space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-primary tabular-nums">{p.receiptNo}</div>
                      <div className="text-[10.5px] text-muted-foreground">
                        {p.trackingNo} • {p.stage === "DEMAND_NOTE" ? `Demand Note ${p.demandNoteNo || ""}` : "Application Fee"}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        p.status === "PAID"
                          ? "bg-success/15 text-success"
                          : p.status === "PENDING"
                            ? "bg-warning/15 text-amber-700 dark:text-warning"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {p.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="font-bold text-foreground">
                    {isBn ? p.serviceNameBn : p.serviceNameEn}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <span className="text-sm font-extrabold tabular-nums">
                      ৳{p.totalAmount.toLocaleString()}
                    </span>
                    {p.status === "PENDING" || p.status === "FAILED" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPayTarget(p);
                          setPayMethod("EKPAY");
                          setPayMobile(activeCitizen?.mobile || "");
                        }}
                        className="h-8 px-3.5 rounded-lg bg-primary text-primary-foreground font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CreditCard className="size-3.5" />
                        {p.status === "FAILED" ? "Retry Payment" : "Pay Now"}
                      </button>
                    ) : p.status === "PAID" ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReceiptTarget(p)}
                          className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="size-3.5" />
                          Receipt
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const reason = window.prompt(
                              isBn
                                ? "রিফান্ডের কারণ লিখুন (কমপক্ষে ৫ অক্ষর):"
                                : "Enter refund reason (min 5 characters):",
                            );
                            if (!reason) return;
                            const res = requestCitizenRefund({
                              paymentId: p.id,
                              reason,
                              citizenName: activeCitizen?.fullNameEn || "Citizen",
                            });
                            if (!res.ok) {
                              toast.error(res.error || "Could not request refund.");
                              return;
                            }
                            toast.success("Refund request submitted for officer review.");
                          }}
                          className="h-8 px-2.5 rounded-lg border border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 font-bold cursor-pointer"
                        >
                          Refund
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10.5px] font-bold text-muted-foreground">
                        {p.status === "REFUND_PENDING" ? "Under Review" : "Refunded"}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* === /portal/my-certificates === */}
      {cleanPath === "/portal/my-certificates" && (
        <div className="space-y-4">
          <h1 className="text-lg font-extrabold flex items-center gap-2">
            <Award className="size-4 text-primary" />
            {isBn ? "আমার সনদসমূহ" : "My Certificates"} ({myCerts.length})
          </h1>
          {myCerts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No certificates issued to this profile yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myCerts.map((c) => {
                const effSt = effectiveCertStatus(c);
                return (
                <div
                  key={c.id}
                  className="rounded-xl bg-card border border-border/80 p-4 shadow-xs flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-mono font-bold text-primary">{c.certificateNo}</div>
                    <div className="font-bold">{isBn ? c.serviceNameBn : c.serviceNameEn}</div>
                    <div className="text-muted-foreground">
                      Issued: {c.issueDateIso}
                      {c.expiryDateIso ? ` • Expires: ${c.expiryDateIso}` : ""} •{" "}
                      <strong className={effSt === "VALID" ? "text-success" : "text-destructive"}>
                        {effSt}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewCert(c)}
                    className="h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold cursor-pointer"
                  >
                    View / Print
                  </button>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* === /portal/help === */}
      {cleanPath === "/portal/help" && (
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <PhoneCall className="size-6 text-emerald-700 dark:text-emerald-400" />
              <div>
                <h1 className="text-base font-extrabold text-foreground">
                  {isBn ? "সাহায্য ও সাধারণ প্রশ্নোত্তর" : "Help & Frequently Asked Questions"}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {isBn
                    ? "যেকোনো সেবা বা অভিযোগের জন্য জাতীয় হেল্পলাইন ৩৩৩ নম্বরে কল করুন।"
                    : "Call National Helpline 333 for 24/7 service & grievance support."}
                </p>
              </div>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold">
              {isBn ? "হেল্পলাইন: ৩৩৩" : "Helpline: 333"}
            </span>
          </div>
          <div className="space-y-3">
            {db.faqs.map((f) => (
              <div
                key={f.id}
                className="rounded-xl bg-card border border-border/80 p-4 shadow-xs space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="size-4 text-primary shrink-0" />
                  <h3 className="text-sm font-bold text-foreground">
                    {isBn ? f.questionBn : f.questionEn}
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold text-muted-foreground">
                    {f.category}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground pl-6 leading-relaxed">
                  {isBn ? f.answerBn : f.answerEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === /portal/profile === */}
      {cleanPath === "/portal/profile" && activeCitizen && (
        <div className="max-w-3xl space-y-4">
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-base font-extrabold">{isBn ? activeCitizen.fullNameBn : activeCitizen.fullNameEn}</h1>
              <button
                type="button"
                onClick={() => {
                  setEditEmail(activeCitizen.email || "");
                  setEditAddress(activeCitizen.address || "");
                  setEditOccupation(activeCitizen.occupation || "");
                  setEditProfileOpen(true);
                }}
                className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted font-bold cursor-pointer"
              >
                {isBn ? "প্রোফাইল সম্পাদনা" : "Edit Profile"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><strong>NID:</strong> <MaskedValue value={activeCitizen.nidNumber} kind="NID" canReveal /></div>
              <div><strong>Mobile:</strong> <MaskedValue value={activeCitizen.mobile} kind="PHONE" canReveal /></div>
              <div><strong>Email:</strong> <MaskedValue value={activeCitizen.email} kind="EMAIL" canReveal /></div>
              <div><strong>DOB:</strong> {activeCitizen.dob}</div>
              <div className="sm:col-span-2"><strong>Location:</strong> {activeCitizen.address}</div>
            </div>
          </div>
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold">
                {isBn ? "ডকুমেন্ট ভল্ট" : "Document Vault"} ({activeCitizen.vaultDocuments.length})
              </div>
              <label className="h-7 px-3 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                <span>+ {isBn ? "ফাইল যোগ করুন" : "Add Document"}</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 3 * 1024 * 1024) {
                      toast.error("File must be 3 MB or smaller.");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      const url = typeof reader.result === "string" ? reader.result : "";
                      updateCspDb((curr) => ({
                        ...curr,
                        citizens: curr.citizens.map((c) =>
                          c.id === activeCitizen.id
                            ? {
                                ...c,
                                vaultDocuments: [
                                  {
                                    id: `vd-${Date.now()}`,
                                    label: file.name.replace(/\.[^.]+$/, ""),
                                    fileName: file.name,
                                    mimeType: file.type,
                                    sizeBytes: file.size,
                                    url,
                                    uploadedAt: new Date().toISOString().slice(0, 10),
                                  },
                                  ...c.vaultDocuments,
                                ],
                              }
                            : c,
                        ),
                      }));
                      toast.success(`Added "${file.name}" to Vault.`);
                    };
                    reader.readAsDataURL(file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            {activeCitizen.vaultDocuments.length === 0 ? (
              <p className="text-muted-foreground italic">No saved documents yet.</p>
            ) : (
              activeCitizen.vaultDocuments.map((d) => (
                <div key={d.id} className="py-2 border-b last:border-0 border-border flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-foreground">{d.label}</div>
                    <div className="text-[10.5px] text-muted-foreground">{d.fileName} • {Math.round(d.sizeBytes / 1024)} KB</div>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    {d.url.startsWith("data:") && (
                      <a
                        href={d.url}
                        download={d.fileName}
                        className="h-6 px-2 rounded border border-border bg-background hover:bg-muted text-[10.5px] font-bold inline-flex items-center"
                      >
                        Download
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        updateCspDb((curr) => ({
                          ...curr,
                          citizens: curr.citizens.map((c) =>
                            c.id === activeCitizen.id
                              ? { ...c, vaultDocuments: c.vaultDocuments.filter((x) => x.id !== d.id) }
                              : c,
                          ),
                        }));
                        toast.success(`Removed "${d.label}" from Vault.`);
                      }}
                      className="h-6 px-2 rounded border border-destructive/30 text-destructive hover:bg-destructive/10 text-[10.5px] font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Unknown Portal Route 404 Fallback */}
      {![
        "/portal",
        "/portal/",
        "/portal/services",
        "/portal/apply",
        "/portal/track",
        "/portal/verify",
        "/portal/my-applications",
        "/portal/payments",
        "/portal/my-certificates",
        "/portal/help",
        "/portal/profile",
      ].includes(cleanPath) && (
        <div className="max-w-lg mx-auto rounded-2xl bg-card border border-border/80 p-10 text-center space-y-4 shadow-xs my-10">
          <div className="text-4xl font-black text-primary">404</div>
          <h2 className="text-lg font-extrabold text-foreground">
            {isBn ? "পৃষ্ঠাটি পাওয়া যায়নি" : "Page Not Found"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {isBn
              ? `আপনি যে ঠিকানায় (${cleanPath}) যেতে চাইছেন তা পাওয়া যায়নি।`
              : `The portal page "${cleanPath}" does not exist.`}
          </p>
          <button
            type="button"
            onClick={() => onNavigate("/portal")}
            className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
          >
            {isBn ? "প্রথম পাতায় ফিরুন" : "Back to Home"}
          </button>
        </div>
      )}

      {/* Service Detail & 7-Col Citizen Charter Modal */}
      <ViewModal
        open={Boolean(detailService)}
        onOpenChange={(open) => !open && setDetailService(null)}
        title={
          detailService
            ? isBn
              ? detailService.nameBn
              : detailService.nameEn
            : "Service Details"
        }
        subtitle={
          detailService
            ? `${detailService.code} • ${detailService.recipientTypes.join(" / ")} • ${isBn ? `সময়সীমা: ${detailService.slaWorkingDays} কর্মদিবস` : `SLA: ${detailService.slaWorkingDays} working days`}`
            : undefined
        }
        size="xl"
        footer={
          detailService ? (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDetailService(null)}
                className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
              >
                {isBn ? "বন্ধ করুন" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const sid = detailService.id;
                  setDetailService(null);
                  handleStartApply(sid);
                }}
                className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isBn ? "এখনই আবেদন করুন" : "Apply Now"}
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          ) : undefined
        }
      >
        {detailService && (
          <div className="space-y-4 text-xs">
            <p className="text-muted-foreground leading-relaxed">
              {isBn ? detailService.descriptionBn : detailService.descriptionEn}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-border p-3.5 space-y-2">
                <div className="font-extrabold text-foreground">
                  {isBn ? "আবেদনের যোগ্যতা" : "Eligibility Rules"}
                </div>
                <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                  {(isBn
                    ? detailService.eligibilityRulesBn
                    : detailService.eligibilityRulesEn
                  ).map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-border p-3.5 space-y-2">
                <div className="font-extrabold text-foreground">
                  {isBn ? "প্রয়োজনীয় কাগজপত্র ও প্রাপ্তিস্থান" : "Document Checklist & Source"}
                </div>
                <ul className="space-y-1.5">
                  {detailService.documentChecklist.map((d) => (
                    <li key={d.id} className="text-muted-foreground">
                      <strong className="text-foreground">
                        {isBn ? d.nameBn : d.nameEn}
                      </strong>
                      {d.required && <span className="text-destructive ml-1">*</span>}
                      <span className="block text-[11px]">
                        {d.allowedTypes}
                        {(isBn ? d.whereToGetBn : d.whereToGetEn)
                          ? ` • ${isBn ? d.whereToGetBn : d.whereToGetEn}`
                          : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-lg border border-primary/25 bg-primary/5 p-4 space-y-2">
              <div className="font-extrabold text-primary">
                {isBn ? "সেবা প্রদান প্রতিশ্রুতি (Citizen Charter)" : "Citizen Charter (7-Column Summary)"}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <strong>{isBn ? "সেবা প্রদানের পদ্ধতি:" : "Delivery Method:"}</strong>{" "}
                  {isBn
                    ? detailService.charter.deliveryMethodBn
                    : detailService.charter.deliveryMethodEn}
                </div>
                <div>
                  <strong>{isBn ? "সেবা প্রদানের সময়সীমা:" : "Time Limit:"}</strong>{" "}
                  {isBn
                    ? detailService.charter.timeLimitTextBn
                    : detailService.charter.timeLimitTextEn}
                </div>
                <div>
                  <strong>{isBn ? "সেবার মূল্য ও পরিশোধ পদ্ধতি:" : "Fee & Payment:"}</strong>{" "}
                  {isBn
                    ? detailService.charter.feeAndPaymentMethodBn
                    : detailService.charter.feeAndPaymentMethodEn}
                </div>
                <div>
                  <strong>{isBn ? "দায়িত্বপ্রাপ্ত কর্মকর্তা:" : "Responsible Officer:"}</strong>{" "}
                  {isBn
                    ? detailService.charter.designationBn
                    : detailService.charter.designationEn}{" "}
                  ({detailService.charter.phone})
                </div>
                <div className="sm:col-span-2">
                  <strong>{isBn ? "অভিযোগ নিষ্পত্তি:" : "Grievance Contact:"}</strong>{" "}
                  {detailService.charter.grievanceContact}
                </div>
              </div>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Rich Citizen Application Detail Modal */}
      <ViewModal
        open={Boolean(detailApp)}
        onOpenChange={(open) => !open && setDetailApp(null)}
        title={detailApp ? getServiceName(detailApp.serviceId) : "Application Details"}
        subtitle={detailApp ? `${detailApp.trackingNo} • ${isBn ? "দাখিল:" : "Submitted:"} ${detailApp.submittedAt}` : undefined}
        size="lg"
        footer={
          detailApp ? (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full text-xs">
              <span className="text-muted-foreground inline-flex items-center gap-1">
                <PhoneCall className="size-3.5 text-emerald-600" />
                {isBn ? "সহায়তার জন্য কল করুন: ৩৩৩" : "Need help? Call 333"}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {detailApp.status === "QUERY_SENT" && (
                  <button
                    type="button"
                    onClick={() => {
                      const app = detailApp;
                      setDetailApp(null);
                      setQueryTarget(app);
                    }}
                    className="h-8 px-3 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
                  >
                    {isBn ? "উত্তর দিন" : "Reply Query"}
                  </button>
                )}
                {(detailApp.status === "PAYMENT_PENDING" || detailApp.status === "DEMAND_NOTE_ISSUED") && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = detailApp.id;
                      setDetailApp(null);
                      handleOpenPayForApp(id);
                    }}
                    className="h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold cursor-pointer"
                  >
                    {isBn ? "ফি পরিশোধ" : "Pay Now"}
                  </button>
                )}
                {detailApp.certificateId && (
                  <button
                    type="button"
                    onClick={() => {
                      const cert = db.certificates.find((c) => c.id === detailApp.certificateId);
                      if (cert) {
                        setDetailApp(null);
                        setViewCert(cert);
                      }
                    }}
                    className="h-8 px-3 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    {isBn ? "সনদ দেখুন / প্রিন্ট" : "View Certificate"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailApp(null)}
                  className="h-8 px-3 rounded-lg border border-border bg-card font-bold cursor-pointer"
                >
                  {isBn ? "বন্ধ করুন" : "Close"}
                </button>
              </div>
            </div>
          ) : undefined
        }
      >
        {detailApp && (() => {
          const steps = [
            { label: isBn ? "জমা" : "Submitted", done: true },
            {
              label: isBn ? "যাচাই" : "Verification",
              done: ["UNDER_VERIFICATION", "QUERY_SENT", "INSPECTION_PENDING", "INSPECTION_DONE", "DEMAND_NOTE_ISSUED", "AWAITING_APPROVAL", "APPROVED", "CERTIFICATE_ISSUED"].includes(detailApp.status),
            },
            {
              label: isBn ? "অনুমোদন" : "Approval",
              done: ["AWAITING_APPROVAL", "APPROVED", "CERTIFICATE_ISSUED"].includes(detailApp.status),
            },
            {
              label: isBn ? "সনদ" : "Certificate",
              done: detailApp.status === "CERTIFICATE_ISSUED",
            },
          ];
          const appPays = db.payments.filter((p) => p.applicationId === detailApp.id);
          return (
            <div className="space-y-4 text-xs">
              <div className={`rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 ${statusTone(detailApp.status)}`}>
                <div>
                  <div className="text-[10.5px] font-bold uppercase opacity-80">
                    {isBn ? "বর্তমান অবস্থা" : "Current Status"}
                  </div>
                  <div className="text-base font-extrabold">{statusLabel(detailApp.status)}</div>
                </div>
                <SlaCountdownBadge dueDateIso={detailApp.slaDueDate} paused={detailApp.slaPaused} language={isBn ? "bn" : "en"} />
              </div>

              <div className="grid grid-cols-4 gap-2">
                {steps.map((st, idx) => (
                  <div
                    key={st.label}
                    className={`rounded-lg border p-2 text-center font-bold ${
                      st.done ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted/20 text-muted-foreground"
                    }`}
                  >
                    {idx + 1}. {st.label}
                  </div>
                ))}
              </div>

              {detailApp.approvalConditions && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300 space-y-0.5">
                  <div className="font-extrabold">{isBn ? "অনুমোদনের শর্তসমূহ" : "Approval Conditions"}</div>
                  <div>{detailApp.approvalConditions}</div>
                </div>
              )}

              <div className="rounded-lg border border-border bg-muted/20 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div><strong>{isBn ? "উদ্দেশ্য:" : "Purpose:"}</strong> {detailApp.purpose}</div>
                <div><strong>{isBn ? "বিতরণ মাধ্যম:" : "Delivery:"}</strong> {detailApp.deliveryMethod}</div>
                {detailApp.linkedDakNo && (
                  <div><strong>{isBn ? "ই-অফিস ডাক:" : "Linked Dak:"}</strong> <span className="font-mono text-primary">{detailApp.linkedDakNo}</span></div>
                )}
              </div>

              {detailApp.status === "REJECTED" && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive space-y-1">
                  <div className="font-extrabold">Rejection Reason ({detailApp.rejectionReasonCode || "POLICY"})</div>
                  <div>{detailApp.rejectionReasonText || "Please contact office or submit an appeal."}</div>
                </div>
              )}

              {detailApp.queries.length > 0 && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-1">
                  <div className="font-extrabold text-amber-800 dark:text-amber-200">
                    {isBn ? "কর্মকর্তার তথ্য চাওয়া / প্রশ্ন" : "Officer Queries"}
                  </div>
                  {detailApp.queries.map((q) => (
                    <div key={q.id} className="space-y-0.5">
                      <div>{q.queryText} <span className="text-[10.5px] text-muted-foreground">(Due: {q.deadlineDate})</span></div>
                      {q.replyText && <div className="text-success font-semibold">Reply: {q.replyText}</div>}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <div className="font-extrabold">{isBn ? "দাখিলকৃত কাগজপত্র" : "Documents"} ({detailApp.documents.length})</div>
                  {detailApp.documents.length === 0 ? (
                    <div className="text-muted-foreground">None uploaded</div>
                  ) : (
                    detailApp.documents.map((d) => (
                      <div key={d.checklistItemId} className="flex justify-between gap-2">
                        <span className="truncate">{d.documentName}</span>
                        <span className="font-semibold text-[10.5px]">{d.verificationStatus}</span>
                      </div>
                    ))
                  )}
                </div>
                <div className="rounded-lg border border-border p-3 space-y-1">
                  <div className="font-extrabold">{isBn ? "পেমেন্ট ও রসিদ" : "Payments"} ({appPays.length})</div>
                  {appPays.length === 0 ? (
                    <div className="text-muted-foreground">No fee required</div>
                  ) : (
                    appPays.map((p) => (
                      <div key={p.id} className="flex justify-between gap-2">
                        <span>{p.receiptNo} (৳{p.totalAmount})</span>
                        <span className="font-bold">{p.status}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </ViewModal>

      {/* Edit Profile Modal */}
      <ViewModal
        open={editProfileOpen}
        onOpenChange={setEditProfileOpen}
        title={isBn ? "প্রোফাইল হালনাগাদ" : "Edit Citizen Profile"}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditProfileOpen(false)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!activeCitizen) return;
                updateCspDb((curr) => ({
                  ...curr,
                  citizens: curr.citizens.map((c) =>
                    c.id === activeCitizen.id
                      ? {
                          ...c,
                          email: editEmail.trim() || c.email,
                          address: editAddress.trim() || c.address,
                          occupation: editOccupation.trim() || c.occupation,
                        }
                      : c,
                  ),
                }));
                toast.success("Profile updated.");
                setEditProfileOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Changes
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <FormInput label="Email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
          <FormInput label="Occupation" value={editOccupation} onChange={(e) => setEditOccupation(e.target.value)} />
          <FormTextarea label="Address" value={editAddress} onChange={(e) => setEditAddress(e.target.value)} />
        </div>
      </ViewModal>

      {/* Ack Slip Modal */}
      <ViewModal
        open={Boolean(ackApp)}
        onOpenChange={(open) => !open && setAckApp(null)}
        title="Acknowledgement Slip"
        subtitle={ackApp?.trackingNo}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            {ackApp?.status === "PAYMENT_PENDING" && (
              <button
                type="button"
                onClick={() => handleOpenPayForApp(ackApp.id)}
                className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CreditCard className="size-3.5" />
                Pay Fee Now
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="size-3.5" />
              Print
            </button>
          </div>
        }
      >
        {ackApp && (
          <div className="printable-a4 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="font-extrabold text-sm">{getServiceName(ackApp.serviceId)}</div>
                <div>Tracking: <strong className="text-primary">{ackApp.trackingNo}</strong></div>
                <div>SLA Due: <strong>{ackApp.slaDueDate}</strong></div>
                <div>Applicant: <strong>{ackApp.applicantName}</strong></div>
              </div>
              <QrCodeDisplay value={`${window.location.origin}/portal/track?trk=${encodeURIComponent(ackApp.trackingNo)}`} size={80} />
            </div>
            <PrintMetaFooter classification="CITIZEN RECEIPT" />
          </div>
        )}
      </ViewModal>

      {/* Citizen Pay Modal */}
      <ViewModal
        open={Boolean(payTarget)}
        onOpenChange={(open) => !open && setPayTarget(null)}
        title="Complete Online Payment (Mock)"
        subtitle={
          payTarget
            ? `${payTarget.receiptNo} • ${payTarget.trackingNo}`
            : undefined
        }
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPayTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmCitizenPayment}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="size-3.5" />
              Pay ৳{payTarget?.totalAmount.toLocaleString() || 0}
            </button>
          </div>
        }
      >
        {payTarget && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-primary/5 border border-primary/20 p-3.5 space-y-1">
              <div className="font-bold text-foreground">
                {isBn ? payTarget.serviceNameBn : payTarget.serviceNameEn}
              </div>
              <div className="text-muted-foreground">
                Base ৳{payTarget.baseAmount.toLocaleString()} + VAT ৳{payTarget.vatAmount.toLocaleString()}
                {payTarget.otherTaxAmount > 0 ? ` + Other Tax ৳${payTarget.otherTaxAmount.toLocaleString()}` : ""}
              </div>
              <div className="text-base font-extrabold text-primary tabular-nums pt-1">
                Total Payable: ৳{payTarget.totalAmount.toLocaleString()}
              </div>
              <div className="text-[11px] text-muted-foreground italic">
                In words: {bdtAmountInWords(payTarget.totalAmount)}
              </div>
            </div>
            <FormSelect
              label="Payment Method"
              required
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              options={[
                { value: "EKPAY", label: "ekPay (Cards / MFS / Net Banking)" },
                { value: "MFS", label: "MFS (bKash / Nagad / Rocket)" },
                { value: "A_CHALLAN", label: "A-Challan (Treasury)" },
                { value: "CARD", label: "Debit / Credit Card" },
                { value: "BANK", label: "Bank Transfer / Pay Order" },
              ]}
            />
            <FormInput
              label="Payer Mobile Number"
              value={payMobile}
              onChange={(e) => setPayMobile(e.target.value)}
              placeholder="01XXXXXXXXX"
            />
            <FormInput
              label="Transaction / Reference No (Optional)"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="Auto-generated mock TXN if blank"
            />
            {payMethod === "A_CHALLAN" && (
              <FormInput
                label="A-Challan Number"
                value={payChallan}
                onChange={(e) => setPayChallan(e.target.value)}
                placeholder="e.g. CHL-2026-00412"
              />
            )}
          </div>
        )}
      </ViewModal>

      {/* Citizen Printable Receipt Modal */}
      <ViewModal
        open={Boolean(receiptTarget)}
        onOpenChange={(open) => !open && setReceiptTarget(null)}
        title="Official Payment Receipt"
        subtitle={receiptTarget ? `${receiptTarget.receiptNo} • ${receiptTarget.trackingNo}` : undefined}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="size-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={() => setReceiptTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        }
      >
        {receiptTarget && (() => {
          const linkedApp = db.applications.find((a) => a.id === receiptTarget.applicationId);
          return (
            <div className="printable-a4 space-y-4 text-xs">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-success font-extrabold text-sm">
                    <CheckCircle2 className="size-4" />
                    Payment Confirmed
                  </div>
                  <div className="font-bold text-foreground">
                    {isBn ? receiptTarget.serviceNameBn : receiptTarget.serviceNameEn}
                  </div>
                  <div className="text-muted-foreground">
                    Receipt: <strong className="text-foreground">{receiptTarget.receiptNo}</strong> • Tracking: <strong className="text-primary">{receiptTarget.trackingNo}</strong>
                  </div>
                  <div className="text-muted-foreground">
                    Paid Date: {receiptTarget.paidAt || new Date().toISOString().slice(0, 10)} • Method: {receiptTarget.method} • Ref: {receiptTarget.transactionRef}
                  </div>
                </div>
                <QrCodeDisplay value={`${window.location.origin}/portal/track?trk=${encodeURIComponent(receiptTarget.trackingNo)}`} size={76} />
              </div>

              <div className="rounded-lg border border-border p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Base Fee</span>
                  <span className="font-semibold tabular-nums">৳{receiptTarget.baseAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">VAT</span>
                  <span className="font-semibold tabular-nums">৳{receiptTarget.vatAmount.toLocaleString()}</span>
                </div>
                {receiptTarget.otherTaxAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Other / Signboard Tax</span>
                    <span className="font-semibold tabular-nums">৳{receiptTarget.otherTaxAmount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-border text-sm font-extrabold">
                  <span>Total Paid</span>
                  <span className="text-primary tabular-nums">৳{receiptTarget.totalAmount.toLocaleString()}</span>
                </div>
                <div className="text-[11px] text-muted-foreground italic">
                  In words: {bdtAmountInWords(receiptTarget.totalAmount)}
                </div>
              </div>

              {linkedApp && (
                <div className="rounded-lg bg-muted/30 border border-border p-3 space-y-1">
                  <div><strong>Documents Submitted:</strong> {linkedApp.documents.length > 0 ? linkedApp.documents.map((d) => d.documentName).join(", ") : "None attached yet"}</div>
                  <div><strong>Next Step:</strong> Your application is now queued for officer verification. Expected SLA due date: <strong>{linkedApp.slaDueDate}</strong>.</div>
                </div>
              )}

              <PrintMetaFooter classification="PAYMENT RECEIPT" />
            </div>
          );
        })()}
      </ViewModal>

      {/* Query Reply Modal */}
      <ViewModal
        open={Boolean(queryTarget)}
        onOpenChange={(open) => !open && setQueryTarget(null)}
        title="Reply to Officer Query"
        subtitle={queryTarget?.trackingNo}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setQueryTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSendQueryReply}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Submit Reply & Resume SLA
            </button>
          </div>
        }
      >
        {queryTarget && (() => {
          const openQ =
            queryTarget.queries.find((q) => q.status === "OPEN") ||
            queryTarget.queries[queryTarget.queries.length - 1];
          return (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1">
                <div className="font-extrabold text-amber-800 dark:text-amber-200">
                  Officer Clarification Request
                </div>
                <div className="text-foreground">
                  {openQ?.queryText || "Please provide clarification or missing documents."}
                </div>
                {openQ && (
                  <div className="text-[11px] text-muted-foreground pt-1">
                    Sent: {openQ.sentAt} • Reply Deadline: <strong>{openQ.deadlineDate}</strong>
                  </div>
                )}
              </div>
              <FormTextarea
                label="Your Reply"
                required
                value={queryReplyText}
                onChange={(e) => setQueryReplyText(e.target.value)}
                placeholder="Write your clarification or explanation (min 5 chars)..."
              />
              <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border p-3">
                <div>
                  <div className="font-bold">Supplementary Document (Optional)</div>
                  <div className="text-[11px] text-muted-foreground">
                    {queryReplyFile || "No additional file attached"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQueryReplyFile(`clarification-${Date.now().toString().slice(-4)}.pdf`)}
                  className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="size-3.5" />
                  Attach Sample
                </button>
              </div>
            </div>
          );
        })()}
      </ViewModal>

      {/* Withdraw Application Modal */}
      <ViewModal
        open={Boolean(withdrawTarget)}
        onOpenChange={(open) => !open && setWithdrawTarget(null)}
        title="Withdraw Application"
        subtitle={withdrawTarget?.trackingNo}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setWithdrawTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleWithdraw}
              className="h-9 px-4 rounded-lg bg-destructive text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Withdrawal
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="text-muted-foreground">
            Withdrawing stops processing for <strong>{withdrawTarget?.trackingNo}</strong>. Please state your reason.
          </p>
          <FormTextarea
            label="Withdrawal Reason"
            required
            value={withdrawReason}
            onChange={(e) => setWithdrawReason(e.target.value)}
            placeholder="e.g. Submitted in error / no longer required (min 5 chars)"
          />
        </div>
      </ViewModal>

      {/* Appeal / Reapply Modal */}
      <ViewModal
        open={Boolean(appealTarget)}
        onOpenChange={(open) => !open && setAppealTarget(null)}
        title="Rejection Details & Appeal"
        subtitle={appealTarget?.trackingNo}
        size="md"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {appealTarget && (
              <button
                type="button"
                onClick={() => {
                  const sid = appealTarget.serviceId;
                  setAppealTarget(null);
                  handleStartApply(sid);
                }}
                className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
              >
                Start Fresh Reapplication
              </button>
            )}
            <button
              type="button"
              onClick={handleSubmitAppeal}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Submit Appeal
            </button>
          </div>
        }
      >
        {appealTarget && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 space-y-1">
              <div className="font-extrabold text-destructive">
                Rejection Reason ({appealTarget.rejectionReasonCode || "POLICY"})
              </div>
              <div>{appealTarget.rejectionReasonText || "Application did not meet eligibility or documentation requirements."}</div>
            </div>
            <FormTextarea
              label="Appeal Justification"
              required
              value={appealText}
              onChange={(e) => setAppealText(e.target.value)}
              placeholder="Explain why this application should be reconsidered (min 10 chars)..."
            />
          </div>
        )}
      </ViewModal>

      {/* Citizen Feedback Modal */}
      <ViewModal
        open={Boolean(feedbackTarget)}
        onOpenChange={(open) => !open && setFeedbackTarget(null)}
        title="Rate This Service"
        subtitle={feedbackTarget?.trackingNo}
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setFeedbackTarget(null)}
              className="h-9 px-4 rounded-lg border border-border bg-card text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmitFeedback}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Submit Feedback
            </button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          {(
            [
              ["Overall Satisfaction", fbOverall, setFbOverall],
              ["Delivery Speed / SLA", fbSpeed, setFbSpeed],
              ["Officer Behaviour", fbBehaviour, setFbBehaviour],
            ] as const
          ).map(([label, val, setter]) => (
            <div key={label} className="flex items-center justify-between gap-2">
              <span className="font-bold">{label}</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setter(n)}
                    className={`size-8 rounded-lg border font-bold cursor-pointer inline-flex items-center justify-center ${
                      n <= val
                        ? "bg-amber-500/15 border-amber-500 text-amber-600"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    <Star className={`size-3.5 ${n <= val ? "fill-amber-500" : ""}`} />
                  </button>
                ))}
              </div>
            </div>
          ))}
          <FormTextarea
            label="Comment (Optional)"
            value={fbComment}
            onChange={(e) => setFbComment(e.target.value)}
            placeholder="Share your experience..."
          />
          {fbOverall <= 2 && (
            <label className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/25 text-destructive font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={fbGrievance}
                onChange={(e) => setFbGrievance(e.target.checked)}
                className="size-4 accent-destructive"
              />
              <span>Escalate this low rating as a formal grievance</span>
            </label>
          )}
        </div>
      </ViewModal>

      {/* Certificate Modal */}
      <ViewModal
        open={Boolean(viewCert)}
        onOpenChange={(open) => !open && setViewCert(null)}
        title={viewCert ? (isBn ? viewCert.serviceNameBn : viewCert.serviceNameEn) : "Certificate"}
        subtitle={viewCert?.certificateNo}
        size="lg"
        footer={
          viewCert && (
            <div className="flex items-center justify-end gap-2">
              {effectiveCertStatus(viewCert) !== "VALID" && (
                <span className="text-xs font-bold text-destructive mr-auto">
                  This certificate is {effectiveCertStatus(viewCert)} — printing is disabled.
                </span>
              )}
              <button
                type="button"
                disabled={effectiveCertStatus(viewCert) !== "VALID"}
                onClick={() => window.print()}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Printer className="size-3.5" />
                Print Certificate
              </button>
            </div>
          )
        }
      >
        {viewCert && (() => {
          const effStatus = effectiveCertStatus(viewCert);
          const linkedApp = db.applications.find((a) => a.id === viewCert.applicationId);
          return (
            <div className="printable-a4 space-y-5 border-2 border-primary/25 rounded-xl p-6 bg-background text-xs">
              <div className="text-center border-b border-border pb-4 space-y-1">
                <img
                  src="/images/bangladesh-gov-logo.png"
                  alt="Government of Bangladesh"
                  className="size-12 mx-auto object-contain mb-1"
                />
                <div className="text-[11px] font-bold uppercase tracking-widest text-primary">
                  Government of the People&apos;s Republic of Bangladesh • Digital Certificate
                </div>
                <div className="text-lg font-extrabold text-foreground">
                  {isBn ? viewCert.serviceNameBn : viewCert.serviceNameEn}
                </div>
                <div className="font-mono text-muted-foreground">
                  {viewCert.certificateNo} • Status: <strong>{effStatus}</strong>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-muted-foreground block">Certificate Holder</span>
                  <div className="text-sm font-extrabold">{viewCert.holderName}</div>
                  <div className="text-muted-foreground">NID: <MaskedValue value={viewCert.holderNid} kind="NID" /></div>
                  <div className="text-muted-foreground mt-0.5">Delivery: {viewCert.deliveryMethod}</div>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground block">Issue Date (Dual)</span>
                  <div className="font-bold tabular-nums">{viewCert.issueDateIso}</div>
                  <div className="text-muted-foreground">{viewCert.issueDateBangla}</div>
                  {viewCert.expiryDateIso && (
                    <div className="font-semibold text-primary mt-1">Valid Until: {viewCert.expiryDateIso}</div>
                  )}
                </div>
              </div>
              {linkedApp?.approvalConditions && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300">
                  <strong>Conditions:</strong> {linkedApp.approvalConditions}
                </div>
              )}
              <div className="flex flex-wrap items-end justify-between gap-4 pt-4 border-t border-border">
                <QrCodeDisplay value={`${window.location.origin}/portal/verify?cert=${encodeURIComponent(viewCert.certificateNo)}`} size={84} />
                <div className="text-right">
                  <div className="font-extrabold">{viewCert.signatoryName}</div>
                  <div className="text-muted-foreground">{viewCert.signatoryDesignation}</div>
                </div>
              </div>
              <PrintMetaFooter classification={effStatus} />
            </div>
          );
        })()}
      </ViewModal>
    </CitizenPortalShell>
  );
}
