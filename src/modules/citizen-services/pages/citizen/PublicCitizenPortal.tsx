import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileSearch,
  FileText,
  Megaphone,
  PhoneCall,
  Printer,
  Search,
  ShieldCheck,
  ShieldX,
  Upload,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { PrintMetaFooter } from "@/components/shared/feedback/PrintMetaFooter";
import { useAppStore } from "@/stores/useAppStore";
import { useCspDb } from "../../hooks/useCspDb";
import { submitCitizenApplication } from "../../services/cspService";
import { calculateServiceFee } from "../../utils/feeCalculator";
import { CitizenPortalShell } from "../../components/citizen/CitizenPortalShell";
import { StepperWizard } from "../../components/shared/StepperWizard";
import { DynamicFormRenderer } from "../../components/shared/DynamicFormRenderer";
import { MaskedValue } from "../../components/shared/MaskedValue";
import { QrCodeDisplay } from "../../components/shared/QrCodeDisplay";
import { SlaCountdownBadge } from "../../components/shared/SlaCountdownBadge";
import type {
  IssuedCertificate,
  ServiceApplication,
  UploadedDocItem,
} from "../../types/cspTypes";

interface PublicCitizenPortalProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

const APPLY_STEPS = [
  { labelEn: "Service & Info", labelBn: "সেবা ও তথ্য" },
  { labelEn: "Form Details", labelBn: "ফরমের বিবরণ" },
  { labelEn: "Documents & Fee", labelBn: "কাগজপত্র ও ফি" },
  { labelEn: "Review & Submit", labelBn: "যাচাই ও দাখিল" },
];

export function PublicCitizenPortal({
  currentPath,
  onNavigate,
}: PublicCitizenPortalProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useCspDb();
  const cleanPath = currentPath.split("?")[0];

  // Active demo citizen session
  const [activeCitizenId, setActiveCitizenId] = useState(
    db.citizens[0]?.id || "",
  );
  const activeCitizen =
    db.citizens.find((c) => c.id === activeCitizenId) || db.citizens[0];

  // Search / filter state
  const [serviceSearch, setServiceSearch] = useState("");
  const [trackQuery, setTrackQuery] = useState("");
  const [trackResult, setTrackResult] = useState<
    ServiceApplication | "NOT_FOUND" | null
  >(null);
  const [verifyQuery, setVerifyQuery] = useState("");
  const [verifyResult, setVerifyResult] = useState<
    IssuedCertificate | "NOT_FOUND" | null
  >(null);

  // Modals
  const [viewCert, setViewCert] = useState<IssuedCertificate | null>(null);
  const [ackApp, setAckApp] = useState<ServiceApplication | null>(null);

  // Apply Wizard state
  const [applyStep, setApplyStep] = useState(0);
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

  const getServiceName = (id: string) => {
    const s = db.services.find((x) => x.id === id);
    return s ? (isBn ? s.nameBn : s.nameEn) : id;
  };

  const handleTrack = () => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) {
      toast.error("Enter a Tracking Number.");
      return;
    }
    const found = db.applications.find((a) => a.trackingNo.toLowerCase() === q);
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
    setApplyStep(0);
    setFormValues({});
    setUploadedDocs([]);
    setPurpose("");
    onNavigate("/portal/apply");
  };

  const handleSubmitOnline = () => {
    if (!applyService || !activeCitizen) return;
    if (purpose.trim().length < 3) {
      toast.error("Please enter the purpose of your application.");
      setApplyStep(0);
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
    toast.success(`Application submitted! Tracking: ${res.application.trackingNo}`);
    setAckApp(res.application);
    setApplyStep(0);
    setPurpose("");
    setFormValues({});
    setUploadedDocs([]);
  };

  return (
    <CitizenPortalShell currentPath={cleanPath} onNavigate={onNavigate}>
      {/* Demo Citizen Switcher Bar */}
      {activeCitizen && (
        <div className="mb-5 rounded-xl bg-muted/40 border border-border/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <UserCheck className="size-4 text-primary" />
            <span className="text-muted-foreground">Demo Citizen Session:</span>
            <strong className="text-foreground">
              {isBn ? activeCitizen.fullNameBn : activeCitizen.fullNameEn}
            </strong>
          </div>
          <div className="w-64">
            <FormSelect
              label=""
              value={activeCitizenId}
              onChange={(e) => setActiveCitizenId(e.target.value)}
              options={db.citizens.map((c) => ({
                value: c.id,
                label: `${isBn ? c.fullNameBn : c.fullNameEn} (${c.mobile})`,
              }))}
            />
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
                    <div className="pt-2 border-t border-border flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-muted-foreground">
                        SLA: {s.slaWorkingDays}d •{" "}
                        {s.baseFee > 0 ? `৳${s.baseFee}` : "Free"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStartApply(s.id)}
                        className="font-extrabold text-primary hover:underline cursor-pointer"
                      >
                        Apply →
                      </button>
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
                <div className="pt-2 border-t border-border flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleStartApply(s.id)}
                    className="h-8 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    Apply Online <ArrowRight className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === /portal/apply === */}
      {cleanPath === "/portal/apply" && applyService && activeCitizen && (
        <div className="max-w-4xl mx-auto rounded-2xl bg-card border border-border/80 p-6 shadow-xs space-y-5">
          <div>
            <h1 className="text-lg font-extrabold text-foreground">
              {isBn ? "অনলাইন সেবা আবেদন" : "Online Service Application"}
            </h1>
            <p className="text-xs text-muted-foreground">
              Complete all steps to submit your request and receive an instant Tracking ID.
            </p>
          </div>
          <StepperWizard
            steps={APPLY_STEPS}
            currentStep={applyStep}
            language={isBn ? "bn" : "en"}
            onStepClick={(i) => setApplyStep(i)}
          />

          {applyStep === 0 && (
            <div className="space-y-4">
              <FormSelect
                label="Select Service"
                required
                value={applyServiceId}
                onChange={(e) => {
                  setApplyServiceId(e.target.value);
                  setFormValues({});
                  setUploadedDocs([]);
                }}
                options={db.services
                  .filter((s) => s.status === "ACTIVE")
                  .map((s) => ({
                    value: s.id,
                    label: `${s.code} — ${isBn ? s.nameBn : s.nameEn}`,
                  }))}
              />
              <FormSelect
                label="Certificate Delivery Method"
                value={deliveryMethod}
                onChange={(e) =>
                  setDeliveryMethod(
                    e.target.value as ServiceApplication["deliveryMethod"],
                  )
                }
                options={[
                  { value: "ONLINE", label: "Online Download (QR Verified)" },
                  { value: "COUNTER", label: "Counter Pickup" },
                  { value: "POST", label: "By Post" },
                ]}
              />
              <FormTextarea
                label="Purpose of Application"
                required
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Explain why you are applying for this service..."
              />
            </div>
          )}

          {applyStep === 1 && (
            <DynamicFormRenderer
              fields={applyService.customFields}
              values={formValues}
              language={isBn ? "bn" : "en"}
              onChange={(k, v) => setFormValues((p) => ({ ...p, [k]: v }))}
            />
          )}

          {applyStep === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-2.5">
                {applyService.documentChecklist.map((doc) => {
                  const has = uploadedDocs.some(
                    (d) => d.checklistItemId === doc.id,
                  );
                  return (
                    <div
                      key={doc.id}
                      className="rounded-lg border border-border p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold">
                          {isBn ? doc.nameBn : doc.nameEn}
                          {doc.required && (
                            <span className="text-destructive ml-1">*</span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {doc.allowedTypes}
                          {has && (
                            <span className="text-success font-bold ml-2">
                              • Attached
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedDocs((prev) => [
                            ...prev.filter((d) => d.checklistItemId !== doc.id),
                            {
                              checklistItemId: doc.id,
                              documentName: doc.nameEn,
                              fileName: `${doc.id}.pdf`,
                              mimeType: "application/pdf",
                              sizeBytes: 180000,
                              url: "#mock-pdf",
                              uploadedAt: new Date().toISOString(),
                              verificationStatus: "PENDING",
                            },
                          ]);
                          toast.success(`Attached ${doc.nameEn} (demo PDF).`);
                        }}
                        className="h-8 px-3 rounded-lg border border-border hover:bg-muted font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Upload className="size-3.5" />
                        {has ? "Replace" : "Upload"}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 text-xs space-y-2 h-fit">
                <div className="font-extrabold text-primary">Fee Summary</div>
                <div className="flex justify-between">
                  <span>Base Fee</span>
                  <span className="font-bold">৳{feeBreakdown?.baseAmount || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>VAT ({applyService.vatPercent}%)</span>
                  <span className="font-bold">৳{feeBreakdown?.vatAmount || 0}</span>
                </div>
                <div className="pt-2 border-t border-border flex justify-between text-sm font-extrabold">
                  <span>Total</span>
                  <span className="text-primary">৳{feeBreakdown?.totalAmount || 0}</span>
                </div>
              </div>
            </div>
          )}

          {applyStep === 3 && (
            <div className="rounded-lg border border-border bg-muted/20 p-4 text-xs space-y-1.5">
              <div><strong>Applicant:</strong> {activeCitizen.fullNameEn}</div>
              <div><strong>Service:</strong> {applyService.nameEn}</div>
              <div><strong>Delivery:</strong> {deliveryMethod}</div>
              <div><strong>Purpose:</strong> {purpose}</div>
              <div><strong>Attached Docs:</strong> {uploadedDocs.length}</div>
              <div><strong>Total Payable:</strong> ৳{feeBreakdown?.totalAmount || 0}</div>
            </div>
          )}

          <div className="pt-4 border-t border-border flex items-center justify-between">
            <button
              type="button"
              disabled={applyStep === 0}
              onClick={() => setApplyStep((s) => Math.max(0, s - 1))}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer disabled:opacity-40"
            >
              Back
            </button>
            {applyStep < 3 ? (
              <button
                type="button"
                onClick={() => setApplyStep((s) => Math.min(3, s + 1))}
                className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                Next Step
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitOnline}
                className="h-9 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="size-3.5" />
                Submit Application
              </button>
            )}
          </div>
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
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <FormInput
                  label="Tracking Number"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="e.g. CSP-2026-00001"
                />
              </div>
              <button
                type="button"
                onClick={handleTrack}
                className="h-10 px-5 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="size-3.5" />
                Track
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="text-muted-foreground">Try:</span>
              {db.applications.slice(0, 3).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setTrackQuery(a.trackingNo);
                    setTrackResult(a);
                  }}
                  className="px-2 py-0.5 rounded bg-muted text-primary font-mono font-semibold cursor-pointer"
                >
                  {a.trackingNo}
                </button>
              ))}
            </div>
          </div>

          {trackResult === "NOT_FOUND" && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-xs text-destructive font-bold">
              No application found for &ldquo;{trackQuery}&rdquo;.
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
                <div><strong>Status:</strong> {trackResult.status.replace(/_/g, " ")}</div>
                <div><strong>Submitted:</strong> {trackResult.submittedAt}</div>
                <div><strong>Applicant:</strong> {trackResult.applicantName}</div>
                <div><strong>NID:</strong> <MaskedValue value={trackResult.applicantNid} kind="NID" /></div>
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

          {verifyResult && verifyResult !== "NOT_FOUND" && (
            <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                  {verifyResult.status}
                </span>
                <div className="text-sm font-extrabold pt-1">
                  {isBn ? verifyResult.serviceNameBn : verifyResult.serviceNameEn}
                </div>
                <div>Holder: <strong>{verifyResult.holderName}</strong></div>
                <div>Issue Date: <strong>{verifyResult.issueDateIso}</strong> ({verifyResult.issueDateBangla})</div>
                {verifyResult.revokeReason && (
                  <div className="text-destructive font-semibold">
                    Reason: {verifyResult.revokeReason}
                  </div>
                )}
              </div>
              <QrCodeDisplay value={verifyResult.certificateNo} size={84} />
            </div>
          )}
        </div>
      )}

      {/* === /portal/my-applications === */}
      {cleanPath === "/portal/my-applications" && (
        <div className="space-y-4">
          <h1 className="text-lg font-extrabold flex items-center gap-2">
            <FileText className="size-4 text-primary" />
            {isBn ? "আমার আবেদনসমূহ" : "My Applications"} ({myApps.length})
          </h1>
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
                    <span className="px-2 py-0.5 rounded-full bg-muted font-bold text-[10px]">
                      {a.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="font-bold text-foreground">{getServiceName(a.serviceId)}</div>
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <SlaCountdownBadge dueDateIso={a.slaDueDate} paused={a.slaPaused} language={isBn ? "bn" : "en"} />
                    <button
                      type="button"
                      onClick={() => setAckApp(a)}
                      className="text-primary font-bold hover:underline cursor-pointer"
                    >
                      Ack Slip →
                    </button>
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
              {myCerts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl bg-card border border-border/80 p-4 shadow-xs flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-mono font-bold text-primary">{c.certificateNo}</div>
                    <div className="font-bold">{isBn ? c.serviceNameBn : c.serviceNameEn}</div>
                    <div className="text-muted-foreground">Issued: {c.issueDateIso} • {c.status}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewCert(c)}
                    className="h-8 px-3 rounded-lg bg-primary text-primary-foreground font-bold cursor-pointer"
                  >
                    View / Print
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* === /portal/profile === */}
      {cleanPath === "/portal/profile" && activeCitizen && (
        <div className="max-w-3xl space-y-4">
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-3 text-xs">
            <h1 className="text-base font-extrabold">{isBn ? activeCitizen.fullNameBn : activeCitizen.fullNameEn}</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><strong>NID:</strong> <MaskedValue value={activeCitizen.nidNumber} kind="NID" canReveal /></div>
              <div><strong>Mobile:</strong> <MaskedValue value={activeCitizen.mobile} kind="PHONE" canReveal /></div>
              <div><strong>DOB:</strong> {activeCitizen.dob}</div>
              <div><strong>Location:</strong> {activeCitizen.address}</div>
            </div>
          </div>
          <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-2 text-xs">
            <div className="font-extrabold">Document Vault ({activeCitizen.vaultDocuments.length})</div>
            {activeCitizen.vaultDocuments.map((d) => (
              <div key={d.id} className="py-2 border-b last:border-0 border-border flex justify-between">
                <span className="font-semibold">{d.label}</span>
                <span className="text-muted-foreground">{d.fileName}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ack Slip Modal */}
      <ViewModal
        open={Boolean(ackApp)}
        onOpenChange={(open) => !open && setAckApp(null)}
        title="Acknowledgement Slip"
        subtitle={ackApp?.trackingNo}
        size="md"
        footer={
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="size-3.5" />
            Print
          </button>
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
              <QrCodeDisplay value={ackApp.trackingNo} size={80} />
            </div>
            <PrintMetaFooter classification="CITIZEN RECEIPT" />
          </div>
        )}
      </ViewModal>

      {/* Certificate Modal */}
      <ViewModal
        open={Boolean(viewCert)}
        onOpenChange={(open) => !open && setViewCert(null)}
        title={viewCert?.serviceNameEn || "Certificate"}
        subtitle={viewCert?.certificateNo}
        size="lg"
        footer={
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="size-3.5" />
            Print Certificate
          </button>
        }
      >
        {viewCert && (
          <div className="printable-a4 space-y-4 text-xs border border-border rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="text-base font-extrabold">{viewCert.serviceNameEn}</div>
                <div className="font-mono text-primary font-bold">{viewCert.certificateNo}</div>
                <div>Holder: <strong>{viewCert.holderName}</strong></div>
                <div>Issued: {viewCert.issueDateIso} ({viewCert.issueDateBangla})</div>
              </div>
              <QrCodeDisplay value={viewCert.certificateNo} size={84} />
            </div>
            <PrintMetaFooter classification={viewCert.status} />
          </div>
        )}
      </ViewModal>
    </CitizenPortalShell>
  );
}
