import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Baby,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  DollarSign,
  GraduationCap,
  Laptop,
  Plus,
  Save,
  Scan,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { type CadreType } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { BD_GEO_DATA } from "../constants/bdGeoData";
import { NPS_2015_BASE_PAY, type HouseRentTier } from "../constants/hrmisConstants";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { saveEmployeePds } from "../services/hrmisService";
import type {
  BloodGroup,
  CertificationEntry,
  ChildEntry,
  EducationEntry,
  EmployeeDocumentRef,
  EmployeeRecord,
  EmployeeStatus,
  InvolvementEntry,
  IssuedAssetEntry,
  MaritalStatus,
  NomineeEntry,
  PriorExperienceEntry,
  ReferenceEntry,
} from "../types";

type MasterTab = "personal" | "posting" | "qualifications" | "family" | "verification";

const TABS: Array<{ id: MasterTab; label: string; icon: typeof User }> = [
  { id: "personal", label: "Personal & Identity", icon: User },
  { id: "posting", label: "Posting, Cadre & Payroll", icon: DollarSign },
  { id: "qualifications", label: "Qualifications & Exp.", icon: GraduationCap },
  { id: "family", label: "Family & Nominees", icon: Baby },
  { id: "verification", label: "Verification, Assets & Docs", icon: ShieldCheck },
];

const BLOOD_GROUPS: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const EMPTY_DOCS = (): EmployeeDocumentRef[] => [
  { id: "doc-nid", docType: "NID", title: "National ID Card (Front & Back)", refNo: "", uploadedAt: "", verified: false },
  { id: "doc-go", docType: "APPOINTMENT_GO", title: "Appointment & Joining Order (GO)", refNo: "", uploadedAt: "", verified: false },
  { id: "doc-pv", docType: "POLICE_VERIF", title: "Police Verification Clearance (SB)", refNo: "", uploadedAt: "", verified: false },
  { id: "doc-med", docType: "MEDICAL_FIT", title: "Medical Fitness Certificate (CS)", refNo: "", uploadedAt: "", verified: false },
];

export function HrmisEmployeeFormPage({
  employeeId,
  onBack,
  onSaved,
}: {
  employeeId?: string;
  onBack: () => void;
  onSaved?: (id: string) => void;
}) {
  const db = useHrmisDb();
  const confirm = useConfirm();
  const existing = useMemo(
    () => (employeeId ? db.employees.find((e) => e.id === employeeId) : undefined),
    [employeeId, db.employees],
  );

  const [activeTab, setActiveTab] = useState<MasterTab>("personal");
  const [ocrOpen, setOcrOpen] = useState(false);
  const [openAcc, setOpenAcc] = useState<Record<string, boolean>>({
    academic: true,
    experience: false,
    certs: false,
    involvements: false,
  });

  // --- Tab 1: Personal & Identity ---
  const [photoUrl, setPhotoUrl] = useState(existing?.photoUrl ?? "");
  const [signatureUrl, setSignatureUrl] = useState(existing?.signatureUrl ?? "");
  const [nameEn, setNameEn] = useState(existing?.fullNameEn ?? "");
  const [nameBn, setNameBn] = useState(existing?.fullNameBn ?? "");
  const [gemsId, setGemsId] = useState(existing?.gemsId ?? `GEMS-${10000 + db.employees.length + 1}`);
  const [fatherEn, setFatherEn] = useState(existing?.fatherNameEn ?? "");
  const [fatherBn, setFatherBn] = useState(existing?.fatherNameBn ?? "");
  const [motherEn, setMotherEn] = useState(existing?.motherNameEn ?? "");
  const [motherBn, setMotherBn] = useState(existing?.motherNameBn ?? "");
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>(existing?.maritalStatus ?? "MARRIED");
  const [spouseEn, setSpouseEn] = useState(existing?.spouseNameEn ?? "");
  const [spouseNid, setSpouseNid] = useState(existing?.spouseNid ?? "");
  const [spouseOcc, setSpouseOcc] = useState(existing?.spouseOccupation ?? "");
  const [spouseGovt, setSpouseGovt] = useState(Boolean(existing?.spouseIsGovtEmp));
  const [gender, setGender] = useState<EmployeeRecord["gender"]>(existing?.gender ?? "MALE");
  const [religion, setReligion] = useState<EmployeeRecord["religion"]>(existing?.religion ?? "ISLAM");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(existing?.bloodGroup ?? "O+");
  const [dob, setDob] = useState(existing?.dob ?? "1990-01-15");
  const [nid, setNid] = useState(existing?.nid ?? "");
  const [birthRegNo, setBirthRegNo] = useState(existing?.birthRegNo ?? "");
  const [tin, setTin] = useState(existing?.tin ?? "");
  const [passportNo, setPassportNo] = useState(existing?.passportNo ?? "");
  const [passportExpiry, setPassportExpiry] = useState(existing?.passportExpiry ?? "");
  const [drivingLicense, setDrivingLicense] = useState(existing?.drivingLicenseNo ?? "");
  const [profRegNo, setProfRegNo] = useState(existing?.professionalRegNo ?? "");
  const [quota, setQuota] = useState<NonNullable<EmployeeRecord["recruitmentQuota"]>>(existing?.recruitmentQuota ?? "MERIT");
  const [isFF, setIsFF] = useState(Boolean(existing?.isFreedomFighter));
  // Cascading Address
  const [presDiv, setPresDiv] = useState(existing?.presentDivision ?? "Dhaka");
  const [presDist, setPresDist] = useState(existing?.presentDistrict ?? "Dhaka");
  const [presUpa, setPresUpa] = useState(existing?.presentUpazila ?? "Dhanmondi");
  const [presPo, setPresPo] = useState(existing?.presentPostOffice ?? "Dhanmondi");
  const [presPc, setPresPc] = useState(existing?.presentPostCode ?? "1209");
  const [presAddr, setPresAddr] = useState(existing?.presentAddress ?? "");
  const [permDiv, setPermDiv] = useState(existing?.permanentDivision ?? "Dhaka");
  const [permDist, setPermDist] = useState(existing?.permanentDistrict ?? existing?.homeDistrict ?? "Dhaka");
  const [permUpa, setPermUpa] = useState(existing?.permanentUpazila ?? existing?.homeUpazila ?? "");
  const [permPo, setPermPo] = useState(existing?.permanentPostOffice ?? "");
  const [permPc, setPermPc] = useState(existing?.permanentPostCode ?? "");
  const [permAddr, setPermAddr] = useState(existing?.permanentAddress ?? "");
  // Contacts
  const [mobile, setMobile] = useState(existing?.mobile ?? "");
  const [email, setEmail] = useState(existing?.email ?? "");
  const [offcEmail, setOffcEmail] = useState(existing?.officialEmail ?? "");
  const [offcMobile, setOffcMobile] = useState(existing?.officialMobile ?? "");
  const [offcExt, setOffcExt] = useState(existing?.officialPhoneExt ?? "");
  const [emName, setEmName] = useState(existing?.emergencyContactName ?? "");
  const [emRel, setEmRel] = useState(existing?.emergencyContactRelation ?? "Spouse");
  const [emPhone, setEmPhone] = useState(existing?.emergencyContactPhone ?? "");
  const [emAlt, setEmAlt] = useState(existing?.emergencyContactAltPhone ?? "");
  const [emAddr, setEmAddr] = useState(existing?.emergencyContactAddress ?? "");
  const [refs, setRefs] = useState<ReferenceEntry[]>(
    existing?.references && existing.references.length >= 2
      ? existing.references
      : [
          { name: "", designation: "", organization: "", contact: "", email: "" },
          { name: "", designation: "", organization: "", contact: "", email: "" },
        ],
  );

  // --- Tab 2: Posting, Cadre & Payroll ---
  const [officeId, setOfficeId] = useState(existing?.currentOfficeId ?? db.offices[0]?.id ?? "OFF-HQ-01");
  const [postId, setPostId] = useState(existing?.currentPostId ?? db.posts[0]?.id ?? "pst-06");
  const [wing, setWing] = useState(existing?.wingOrBranch ?? "Establishment & Admin");
  const [sectionName, setSectionName] = useState(existing?.sectionName ?? "Section-1");
  const [desigEn, setDesigEn] = useState(existing?.designationEn ?? "Assistant Secretary");
  const [desigBn, setDesigBn] = useState(existing?.designationBn ?? "সহকারী সচিব");
  const [cadreType, setCadreType] = useState<CadreType>(existing?.cadreType ?? "CADRE");
  const [batch, setBatch] = useState(existing?.batchLabel ?? "42nd BCS");
  const [budgetType, setBudgetType] = useState<EmployeeRecord["budgetType"]>(existing?.budgetType ?? "REVENUE");
  const [grade, setGrade] = useState(String(existing?.grade ?? 9));
  const [step, setStep] = useState(String(existing?.step ?? 1));
  const [basicPay, setBasicPay] = useState(String(existing?.basicPay ?? NPS_2015_BASE_PAY[9].min));
  const [hrTier, setHrTier] = useState<HouseRentTier>(existing?.houseRentTier ?? "DHAKA_METRO");
  const [status, setStatus] = useState<EmployeeStatus>(existing?.status ?? "ACTIVE");
  const [joiningDate, setJoiningDate] = useState(existing?.joiningDate ?? new Date().toISOString().slice(0, 10));
  const [joinSession, setJoinSession] = useState<"FORENOON" | "AFTERNOON">(existing?.joiningSession ?? "FORENOON");
  const [probMonths, setProbMonths] = useState(String(existing?.probationMonths ?? 24));
  const [confirmed, setConfirmed] = useState(Boolean(existing?.confirmed));
  const [roId, setRoId] = useState(existing?.reportingOfficerId ?? "emp-002");
  const [csId, setCsId] = useState(existing?.countersigningOfficerId ?? "emp-001");
  const [jd, setJd] = useState(existing?.jobDescription ?? "");
  const [deliverables, setDeliverables] = useState(existing?.keyDeliverables ?? "");
  const [bankName, setBankName] = useState(existing?.bankAccount.bankName ?? "Sonali Bank PLC");
  const [branchName, setBranchName] = useState(existing?.bankAccount.branchName ?? "Secretariat Branch, Dhaka");
  const [accountNo, setAccountNo] = useState(existing?.bankAccount.accountNo ?? "");
  const [routingNo, setRoutingNo] = useState(existing?.bankAccount.routingNo ?? "200271934");
  const [gpfNo, setGpfNo] = useState(existing?.gpfAccountNo ?? `GPF-DHK-${40000 + db.employees.length + 1}`);
  const [gpfPct, setGpfPct] = useState(String(existing?.gpfSubscriptionPct ?? 10));
  const [gpfBal, setGpfBal] = useState(String(existing?.gpfBalance ?? 0));
  const [psrSubmitted, setPsrSubmitted] = useState(Boolean(existing?.psrSubmitted));
  const [psrAck, setPsrAck] = useState(existing?.psrAckNo ?? "");

  // --- Tab 3: Qualifications & Experience ---
  const [ftcCompleted, setFtcCompleted] = useState(Boolean(existing?.ftcCompleted));
  const [ftcBatch, setFtcBatch] = useState(existing?.ftcBatch ?? "");
  const [deptExam, setDeptExam] = useState(Boolean(existing?.deptExamPassed));
  const [education, setEducation] = useState<EducationEntry[]>(existing?.education ?? []);
  const [experience, setExperience] = useState<PriorExperienceEntry[]>(existing?.priorExperience ?? []);
  const [certs, setCerts] = useState<CertificationEntry[]>(existing?.certifications ?? []);
  const [involvements, setInvolvements] = useState<InvolvementEntry[]>(existing?.involvements ?? []);

  // --- Tab 4: Family, Children & Nominees ---
  const [children, setChildren] = useState<ChildEntry[]>(existing?.childrenDetails ?? []);
  const [nominees, setNominees] = useState<NomineeEntry[]>(
    existing?.nominees && existing.nominees.length > 0
      ? existing.nominees
      : [{ id: `nom-${Date.now()}`, name: "", relation: "Spouse", nid: "", sharePct: 100 }],
  );

  // --- Tab 5: Verification, Assets & Docs ---
  const [pvStatus, setPvStatus] = useState<"PENDING" | "CLEARED" | "OBJECTION">(existing?.policeVerificationStatus ?? "PENDING");
  const [pvRef, setPvRef] = useState(existing?.policeVerificationRef ?? "");
  const [medStatus, setMedStatus] = useState<"PENDING" | "FIT" | "UNFIT">(existing?.medicalFitnessStatus ?? "PENDING");
  const [medRef, setMedRef] = useState(existing?.medicalFitnessRef ?? "");
  const [assets, setAssets] = useState<IssuedAssetEntry[]>(existing?.issuedAssets ?? []);
  const [docs, setDocs] = useState<EmployeeDocumentRef[]>(
    existing?.documentRefs && existing.documentRefs.length > 0 ? existing.documentRefs : EMPTY_DOCS(),
  );

  const presDivObj = BD_GEO_DATA.find((d) => d.division === presDiv) ?? BD_GEO_DATA[0];
  const presDistObj = presDivObj.districts.find((x) => x.district === presDist) ?? presDivObj.districts[0];
  const permDivObj = BD_GEO_DATA.find((d) => d.division === permDiv) ?? BD_GEO_DATA[0];
  const permDistObj = permDivObj.districts.find((x) => x.district === permDist) ?? permDivObj.districts[0];

  const nomineeSum = nominees.reduce((s, n) => s + Number(n.sharePct || 0), 0);

  // Live Completion % per tab & overall
  const pct = useMemo(() => {
    const t1Checks = [nameEn, fatherEn, motherEn, nid, mobile, dob, presAddr || presDist, permAddr || permDist, emName, emPhone];
    const t2Checks = [desigEn, officeId, basicPay, accountNo, routingNo, jd];
    const t3Checks = [education.length > 0 ? "ok" : "", ftcCompleted ? "ok" : ""];
    const t4Checks = [nominees.some((n) => n.name.trim()) ? "ok" : "", Math.abs(nomineeSum - 100) < 0.001 ? "ok" : ""];
    const t5Checks = [pvStatus === "CLEARED" ? "ok" : "", medStatus === "FIT" ? "ok" : "", docs.some((d) => d.verified) ? "ok" : ""];
    const calc = (arr: string[]) => Math.round((arr.filter((v) => String(v).trim().length > 0).length / arr.length) * 100);
    const map: Record<MasterTab, number> = {
      personal: calc(t1Checks),
      posting: calc(t2Checks),
      qualifications: calc(t3Checks),
      family: calc(t4Checks),
      verification: calc(t5Checks),
    };
    const overall = Math.round((map.personal + map.posting + map.qualifications + map.family + map.verification) / 5);
    return { ...map, overall };
  }, [nameEn, fatherEn, motherEn, nid, mobile, dob, presAddr, presDist, permAddr, permDist, emName, emPhone, desigEn, officeId, basicPay, accountNo, routingNo, jd, education.length, ftcCompleted, nominees, nomineeSum, pvStatus, medStatus, docs]);

  const handleImagePick = (file: File | undefined, target: "photo" | "sig") => {
    if (!file || !file.type.startsWith("image/")) {
      toast.error("Select a valid JPG/PNG image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (target === "photo") setPhotoUrl(String(reader.result ?? ""));
      else setSignatureUrl(String(reader.result ?? ""));
      toast.success(target === "photo" ? "Photo attached." : "Specimen signature attached.");
    };
    reader.readAsDataURL(file);
  };

  const handleDocUpload = (idx: number, file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size exceeds 5MB limit.");
      return;
    }
    const sz = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : `${(file.size / 1024).toFixed(1)} KB`;
    setDocs((p) =>
      p.map((d, i) =>
        i === idx ? { ...d, fileName: file.name, fileSize: sz, uploadedAt: new Date().toISOString().slice(0, 10), verified: true } : d,
      ),
    );
    toast.success(`${file.name} (${sz}) attached.`);
  };

  const applyMockOcr = () => {
    setNameEn("Md. Rafiqul Hasan");
    setNameBn("মোঃ রফিকুল হাসান");
    setFatherEn("Late Abdul Mannan");
    setFatherBn("মরহুম আব্দুল মান্নান");
    setMotherEn("Halima Khatun");
    setMotherBn("হালিমা খাতুন");
    setDob("1991-08-22");
    setNid("1991269045566");
    setOcrOpen(false);
    toast.success("NID Front/Back OCR auto-filled personal identity fields.");
  };

  const handleSave = async () => {
    if (!nameEn.trim() || !nid.trim() || !mobile.trim()) {
      setActiveTab("personal");
      toast.error("Name (EN), NID, and Mobile are required.");
      return;
    }
    if (Math.abs(nomineeSum - 100) > 0.001) {
      setActiveTab("family");
      toast.error(`BR-13 Guard: Nominee shares must total 100% (current: ${nomineeSum.toFixed(1)}%).`);
      return;
    }
    const ok = await confirm({
      title: existing ? `Update full PDS for "${nameEn}"?` : `Register new officer "${nameEn}"?`,
      description: `Profile Completion: ${pct.overall}% • Grade ${grade} • Basic ৳${Number(basicPay || 0).toLocaleString("en-IN")}`,
      confirmLabel: existing ? "Yes, Save Changes" : "Yes, Register Officer",
    });
    if (!ok) return;

    const g = Number(grade) || 9;
    const record: EmployeeRecord = {
      id: existing?.id ?? `emp-${Date.now().toString(36)}`,
      employeeCode: existing?.employeeCode ?? `GOV-2026-${String(db.employees.length + 1).padStart(4, "0")}`,
      gemsId: gemsId.trim() || undefined,
      photoUrl: photoUrl || undefined,
      signatureUrl: signatureUrl || undefined,
      fullNameEn: nameEn.trim(),
      fullNameBn: nameBn.trim() || nameEn.trim(),
      fatherNameEn: fatherEn.trim() || undefined,
      fatherNameBn: fatherBn.trim() || undefined,
      motherNameEn: motherEn.trim() || undefined,
      motherNameBn: motherBn.trim() || undefined,
      maritalStatus,
      spouseNameEn: spouseEn.trim() || undefined,
      spouseNid: spouseNid.trim() || undefined,
      spouseOccupation: spouseOcc.trim() || undefined,
      spouseIsGovtEmp: spouseGovt,
      bloodGroup,
      birthRegNo: birthRegNo.trim() || undefined,
      drivingLicenseNo: drivingLicense.trim() || undefined,
      professionalRegNo: profRegNo.trim() || undefined,
      passportNo: passportNo.trim() || undefined,
      passportExpiry: passportExpiry || undefined,
      homeDistrict: permDist,
      homeUpazila: permUpa,
      recruitmentQuota: quota,
      officialEmail: offcEmail.trim() || undefined,
      officialMobile: offcMobile.trim() || undefined,
      officialPhoneExt: offcExt.trim() || undefined,
      emergencyContactName: emName.trim() || undefined,
      emergencyContactRelation: emRel.trim() || undefined,
      emergencyContactPhone: emPhone.trim() || undefined,
      emergencyContactAltPhone: emAlt.trim() || undefined,
      emergencyContactAddress: emAddr.trim() || undefined,
      references: refs.filter((r) => r.name.trim()),
      gender,
      religion,
      dob,
      isFreedomFighter: isFF,
      retirementDate: existing?.retirementDate ?? "",
      nid: nid.trim(),
      tin: tin.trim() || undefined,
      mobile: mobile.trim(),
      email: email.trim() || undefined,
      presentAddress: presAddr.trim() || `${presUpa}, ${presDist}`,
      presentDivision: presDiv,
      presentDistrict: presDist,
      presentUpazila: presUpa,
      presentPostOffice: presPo,
      presentPostCode: presPc,
      permanentAddress: permAddr.trim() || `${permUpa}, ${permDist}`,
      permanentDivision: permDiv,
      permanentDistrict: permDist,
      permanentUpazila: permUpa,
      permanentPostOffice: permPo,
      permanentPostCode: permPc,
      currentOfficeId: officeId,
      currentPostId: postId,
      wingOrBranch: wing,
      sectionName,
      designationEn: desigEn.trim(),
      designationBn: desigBn.trim() || desigEn.trim(),
      grade: g,
      step: Math.max(1, Number(step) || 1),
      basicPay: Math.max(8250, Number(basicPay) || NPS_2015_BASE_PAY[g]?.min || 22000),
      cadreType,
      batchLabel: batch.trim() || undefined,
      budgetType,
      houseRentTier: hrTier,
      status,
      joiningDate,
      joiningSession: joinSession,
      probationMonths: Number(probMonths) || 24,
      confirmed,
      reportingOfficerId: roId,
      countersigningOfficerId: csId,
      jobDescription: jd.trim() || undefined,
      keyDeliverables: deliverables.trim() || undefined,
      ftcCompleted,
      ftcBatch: ftcBatch.trim() || undefined,
      deptExamPassed: deptExam,
      policeVerificationStatus: pvStatus,
      policeVerificationRef: pvRef.trim() || undefined,
      medicalFitnessStatus: medStatus,
      medicalFitnessRef: medRef.trim() || undefined,
      lpcStatus: existing?.lpcStatus ?? "CLEAR",
      lastRecreationLeaveDate: existing?.lastRecreationLeaveDate,
      gpfAccountNo: gpfNo.trim(),
      gpfSubscriptionPct: Math.min(25, Math.max(5, Number(gpfPct) || 10)),
      gpfBalance: Math.max(0, Number(gpfBal) || 0),
      earnedLeaveFullDays: existing?.earnedLeaveFullDays ?? 0,
      earnedLeaveHalfDays: existing?.earnedLeaveHalfDays ?? 0,
      casualLeaveUsedThisYear: existing?.casualLeaveUsedThisYear ?? 0,
      childrenCount: children.length,
      childrenDetails: children.filter((c) => c.name.trim()),
      psrSubmitted,
      psrFiscalYear: psrSubmitted ? "2025-26" : undefined,
      psrAckNo: psrSubmitted ? psrAck.trim() || undefined : undefined,
      nominees: nominees.filter((n) => n.name.trim()),
      education: education.filter((e) => e.examTitle.trim()),
      priorExperience: experience.filter((x) => x.organization.trim()),
      certifications: certs.filter((c) => c.certificateName.trim()),
      involvements: involvements.filter((v) => v.activityName.trim()),
      issuedAssets: assets.filter((a) => a.assetId.trim()),
      documentRefs: docs,
      bankAccount: { bankName, branchName, accountNo: accountNo.trim(), routingNo: routingNo.trim() },
      updatedAt: new Date().toISOString(),
    };

    const res = saveEmployeePds(record, !existing);
    if (res.ok && res.data) {
      toast.success(existing ? `Updated ${res.data.employeeCode}` : `Registered ${res.data.employeeCode}`);
      if (onSaved) onSaved(res.data.id);
      else onBack();
    } else toast.error(res.error ?? "Save failed.");
  };

  return (
    <div className="space-y-4 pb-20">
      <PageHeader
        breadcrumbs={[
          { label: "HRMIS & Payroll" },
          { label: "Employee Register", onClick: onBack },
          { label: existing ? `Edit ${existing.employeeCode}` : "Add New Employee (Full PDS)" },
        ]}
        statPills={[
          { label: "Completion", value: `${pct.overall}%`, tone: pct.overall >= 80 ? "success" : "warning" },
          { label: "Nominees", value: `${nomineeSum}%`, tone: Math.abs(nomineeSum - 100) < 0.001 ? "success" : "destructive" },
        ]}
        primaryAction={{ label: existing ? "Save Changes" : "Save Employee PDS", icon: Save, onClick: handleSave }}
      />

      {/* Sticky Progress + Pill Tab Strip (Clean Gov360 Deep Blue System) */}
      <div className="sticky top-0 z-20 rounded-xl border border-border bg-card/95 p-2 shadow-xs backdrop-blur-md space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <button type="button" onClick={onBack} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-bold hover:bg-muted cursor-pointer">
              <ArrowLeft className="size-3.5" /> Back
            </button>
            <button type="button" onClick={() => setOcrOpen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary/10 px-3 text-xs font-bold text-primary hover:bg-primary/15 cursor-pointer">
              <Scan className="size-3.5" /> NID OCR Auto-Fill
            </button>
          </div>
          <div className="flex items-center gap-2 min-w-[200px]">
            <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct.overall}%` }} />
            </div>
            <span className="font-mono text-[11px] font-extrabold text-primary">{pct.overall}% Complete</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-bold cursor-pointer transition-all ${
                  active ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted/50 text-muted-foreground hover:bg-muted"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{t.label}</span>
                <span className={`rounded-full px-1.5 py-0.5 font-mono text-[9.5px] ${active ? "bg-white/20 text-white" : "bg-card text-foreground"}`}>
                  {pct[t.id]}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: PERSONAL & IDENTITY */}
      {activeTab === "personal" && (
        <div className="space-y-4">
          {/* Photo & Specimen Signature */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-4">
              {photoUrl ? (
                <img src={photoUrl} alt="Photo" className="size-20 rounded-xl object-cover border border-border" />
              ) : (
                <div className="flex size-20 items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 text-muted-foreground"><Camera className="size-6" /></div>
              )}
              <div className="space-y-1.5">
                <h4 className="text-xs font-extrabold">Official Passport Photo</h4>
                <p className="text-[11px] text-muted-foreground">Used on Directory, Profile 360 & QR ID Card</p>
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-[11px] font-bold text-primary-foreground">
                  <Upload className="size-3.5" /> Upload Photo
                  <input type="file" accept="image/*" onChange={(e) => handleImagePick(e.target.files?.[0], "photo")} className="hidden" />
                </label>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 flex items-center gap-4">
              {signatureUrl ? (
                <img src={signatureUrl} alt="Signature" className="h-20 w-36 rounded-xl object-contain border border-border bg-white p-1" />
              ) : (
                <div className="flex h-20 w-36 items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 text-[10.5px] font-bold text-muted-foreground">Signature Scan</div>
              )}
              <div className="space-y-1.5">
                <h4 className="text-xs font-extrabold">Specimen Signature</h4>
                <p className="text-[11px] text-muted-foreground">Printed on Service Book (Form B) & LPC (ATC 5A)</p>
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[11px] font-bold hover:bg-muted">
                  <Upload className="size-3.5" /> Upload Signature
                  <input type="file" accept="image/*" onChange={(e) => handleImagePick(e.target.files?.[0], "sig")} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          {/* Primary Identity */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">A. Primary Personal & Statutory Identity</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormInput label="Full Name (EN) *" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
              <FormInput label="Full Name (BN)" value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
              <FormInput label="GEMS ID (gems.gov.bd)" value={gemsId} onChange={(e) => setGemsId(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormInput label="Father's Name (EN) *" value={fatherEn} onChange={(e) => setFatherEn(e.target.value)} />
              <FormInput label="Father's Name (BN)" value={fatherBn} onChange={(e) => setFatherBn(e.target.value)} />
              <FormInput label="Mother's Name (EN) *" value={motherEn} onChange={(e) => setMotherEn(e.target.value)} />
              <FormInput label="Mother's Name (BN)" value={motherBn} onChange={(e) => setMotherBn(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormSelect label="Gender" value={gender} onChange={(e) => setGender(e.target.value as EmployeeRecord["gender"])} options={[{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }, { value: "OTHER", label: "Other" }]} />
              <FormSelect label="Religion" value={religion} onChange={(e) => setReligion(e.target.value as EmployeeRecord["religion"])} options={[{ value: "ISLAM", label: "Islam" }, { value: "HINDUISM", label: "Hinduism" }, { value: "BUDDHISM", label: "Buddhism" }, { value: "CHRISTIANITY", label: "Christianity" }, { value: "OTHER", label: "Other" }]} />
              <FormSelect label="Blood Group" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value as BloodGroup)} options={BLOOD_GROUPS.map((b) => ({ value: b, label: b }))} />
              <FormInput label="Date of Birth *" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormInput label="NID (10/13/17 digits) *" value={nid} onChange={(e) => setNid(e.target.value)} />
              <FormInput label="Birth Reg. No (17 digits)" value={birthRegNo} onChange={(e) => setBirthRegNo(e.target.value)} />
              <FormInput label="TIN (12 digits)" value={tin} onChange={(e) => setTin(e.target.value)} />
              <FormSelect label="Recruitment Quota" value={quota} onChange={(e) => setQuota(e.target.value as NonNullable<EmployeeRecord["recruitmentQuota"]>)} options={[{ value: "MERIT", label: "Merit (93%)" }, { value: "FF_CHILDREN", label: "FF Children (5%)" }, { value: "ETHNIC_MINORITY", label: "Ethnic Minority (1%)" }, { value: "DISABLED_THIRD_GENDER", label: "Challenged / 3rd Gender (1%)" }]} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormInput label="Passport No" value={passportNo} onChange={(e) => setPassportNo(e.target.value)} />
              <FormInput label="Passport Expiry" type="date" value={passportExpiry} onChange={(e) => setPassportExpiry(e.target.value)} />
              <FormInput label="Driving License No" value={drivingLicense} onChange={(e) => setDrivingLicense(e.target.value)} />
              <FormInput label="Prof. Reg. (IEB/BMDC/Bar)" value={profRegNo} onChange={(e) => setProfRegNo(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormSelect label="Marital Status" value={maritalStatus} onChange={(e) => setMaritalStatus(e.target.value as MaritalStatus)} options={[{ value: "SINGLE", label: "Single" }, { value: "MARRIED", label: "Married" }, { value: "WIDOWED", label: "Widowed" }, { value: "DIVORCED", label: "Divorced" }]} />
              <FormInput label="Spouse Name" value={spouseEn} onChange={(e) => setSpouseEn(e.target.value)} />
              <FormInput label="Spouse NID" value={spouseNid} onChange={(e) => setSpouseNid(e.target.value)} />
              <FormInput label="Spouse Occupation" value={spouseOcc} onChange={(e) => setSpouseOcc(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={isFF} onChange={(e) => setIsFF(e.target.checked)} className="size-4 accent-primary" /> Freedom Fighter (Retirement Age 60)</label>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={spouseGovt} onChange={(e) => setSpouseGovt(e.target.checked)} className="size-4 accent-primary" /> Spouse is Govt Employee (Couple Posting)</label>
            </div>
          </div>

          {/* Cascading Present & Permanent Address */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">B. Present Address (Cascading BD Geo)</h3>
              <div className="grid grid-cols-2 gap-3">
                <FormSelect label="Division" value={presDiv} onChange={(e) => { setPresDiv(e.target.value); const d = BD_GEO_DATA.find((x) => x.division === e.target.value)?.districts[0]; if (d) { setPresDist(d.district); setPresUpa(d.upazilas[0].upazila); setPresPo(d.upazilas[0].postOffice); setPresPc(d.upazilas[0].postCode); } }} options={BD_GEO_DATA.map((d) => ({ value: d.division, label: d.division }))} />
                <FormSelect label="District" value={presDist} onChange={(e) => { setPresDist(e.target.value); const u = presDivObj.districts.find((x) => x.district === e.target.value)?.upazilas[0]; if (u) { setPresUpa(u.upazila); setPresPo(u.postOffice); setPresPc(u.postCode); } }} options={presDivObj.districts.map((d) => ({ value: d.district, label: d.district }))} />
                <FormSelect label="Upazila / Thana" value={presUpa} onChange={(e) => { setPresUpa(e.target.value); const u = presDistObj.upazilas.find((x) => x.upazila === e.target.value); if (u) { setPresPo(u.postOffice); setPresPc(u.postCode); } }} options={presDistObj.upazilas.map((u) => ({ value: u.upazila, label: u.upazila }))} />
                <FormInput label="Post Office & Code" value={`${presPo}${presPc ? ` (${presPc})` : ""}`} onChange={(e) => setPresPo(e.target.value)} />
              </div>
              <FormInput label="House / Road / Area" value={presAddr} onChange={(e) => setPresAddr(e.target.value)} />
            </div>

            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">C. Permanent Address & Home District</h3>
                <button type="button" onClick={() => { setPermDiv(presDiv); setPermDist(presDist); setPermUpa(presUpa); setPermPo(presPo); setPermPc(presPc); setPermAddr(presAddr); toast.success("Copied Present → Permanent."); }} className="text-[11px] font-bold text-primary hover:underline cursor-pointer">Same as Present</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FormSelect label="Division" value={permDiv} onChange={(e) => { setPermDiv(e.target.value); const d = BD_GEO_DATA.find((x) => x.division === e.target.value)?.districts[0]; if (d) { setPermDist(d.district); setPermUpa(d.upazilas[0].upazila); setPermPo(d.upazilas[0].postOffice); setPermPc(d.upazilas[0].postCode); } }} options={BD_GEO_DATA.map((d) => ({ value: d.division, label: d.division }))} />
                <FormSelect label="Home District" value={permDist} onChange={(e) => { setPermDist(e.target.value); const u = permDivObj.districts.find((x) => x.district === e.target.value)?.upazilas[0]; if (u) { setPermUpa(u.upazila); setPermPo(u.postOffice); setPermPc(u.postCode); } }} options={permDivObj.districts.map((d) => ({ value: d.district, label: d.district }))} />
                <FormSelect label="Upazila / Thana" value={permUpa} onChange={(e) => { setPermUpa(e.target.value); const u = permDistObj.upazilas.find((x) => x.upazila === e.target.value); if (u) { setPermPo(u.postOffice); setPermPc(u.postCode); } }} options={permDistObj.upazilas.map((u) => ({ value: u.upazila, label: u.upazila }))} />
                <FormInput label="Post Office & Code" value={`${permPo}${permPc ? ` (${permPc})` : ""}`} onChange={(e) => setPermPo(e.target.value)} />
              </div>
              <FormInput label="Village / Holding / Road" value={permAddr} onChange={(e) => setPermAddr(e.target.value)} />
            </div>
          </div>

          {/* Contacts, Emergency & References */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">D. Official & Personal Contacts + Emergency</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <FormInput label="Personal Mobile *" value={mobile} onChange={(e) => setMobile(e.target.value)} />
              <FormInput label="Personal Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <FormInput label="Official Mobile" value={offcMobile} onChange={(e) => setOffcMobile(e.target.value)} />
              <FormInput label="Official Email" value={offcEmail} onChange={(e) => setOffcEmail(e.target.value)} />
              <FormInput label="Desk Extension" value={offcExt} onChange={(e) => setOffcExt(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <FormInput label="Emergency Contact *" value={emName} onChange={(e) => setEmName(e.target.value)} />
              <FormInput label="Relation" value={emRel} onChange={(e) => setEmRel(e.target.value)} />
              <FormInput label="Phone *" value={emPhone} onChange={(e) => setEmPhone(e.target.value)} />
              <FormInput label="Alternate Phone" value={emAlt} onChange={(e) => setEmAlt(e.target.value)} />
              <FormInput label="Address" value={emAddr} onChange={(e) => setEmAddr(e.target.value)} />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">E. Gazetted / Academic References (2)</h3>
            {refs.map((r, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-3 sm:grid-cols-5 rounded-lg border border-border/60 bg-muted/20 p-3">
                <FormInput label={`Ref #${idx + 1} Name`} value={r.name} onChange={(e) => setRefs((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} />
                <FormInput label="Designation" value={r.designation} onChange={(e) => setRefs((p) => p.map((x, i) => (i === idx ? { ...x, designation: e.target.value } : x)))} />
                <FormInput label="Organization" value={r.organization} onChange={(e) => setRefs((p) => p.map((x, i) => (i === idx ? { ...x, organization: e.target.value } : x)))} />
                <FormInput label="Phone" value={r.contact} onChange={(e) => setRefs((p) => p.map((x, i) => (i === idx ? { ...x, contact: e.target.value } : x)))} />
                <FormInput label="Email" value={r.email ?? ""} onChange={(e) => setRefs((p) => p.map((x, i) => (i === idx ? { ...x, email: e.target.value } : x)))} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: POSTING, CADRE & PAYROLL */}
      {activeTab === "posting" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">A. Placement, Cadre & Reporting Line</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormSelect label="Office *" value={officeId} onChange={(e) => setOfficeId(e.target.value)} options={db.offices.map((o) => ({ value: o.id, label: o.nameEn }))} />
              <FormSelect label="Sanctioned Post" value={postId} onChange={(e) => setPostId(e.target.value)} options={db.posts.map((p) => ({ value: p.id, label: `${p.postCode} — ${p.titleEn}` }))} />
              <FormInput label="Wing / Branch" value={wing} onChange={(e) => setWing(e.target.value)} />
              <FormInput label="Section" value={sectionName} onChange={(e) => setSectionName(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormInput label="Designation (EN) *" value={desigEn} onChange={(e) => setDesigEn(e.target.value)} />
              <FormInput label="Designation (BN)" value={desigBn} onChange={(e) => setDesigBn(e.target.value)} />
              <FormSelect label="Cadre Type" value={cadreType} onChange={(e) => setCadreType(e.target.value as CadreType)} options={[{ value: "CADRE", label: "BCS Cadre" }, { value: "NON_CADRE", label: "Non-Cadre" }, { value: "CONTRACTUAL", label: "Contractual" }, { value: "PROJECT", label: "Project" }]} />
              <FormInput label="BCS / Batch" value={batch} onChange={(e) => setBatch(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value as EmployeeStatus)} options={[{ value: "ACTIVE", label: "Active" }, { value: "ON_LEAVE", label: "On Leave" }, { value: "ON_DEPUTATION", label: "Deputation" }, { value: "SUSPENDED", label: "Suspended" }, { value: "PRL", label: "PRL" }, { value: "RETIRED", label: "Retired" }]} />
              <FormSelect label="Budget Type" value={budgetType} onChange={(e) => setBudgetType(e.target.value as EmployeeRecord["budgetType"])} options={[{ value: "REVENUE", label: "Revenue" }, { value: "DEVELOPMENT", label: "Development" }]} />
              <FormSelect label="Reporting Officer (RO)" value={roId} onChange={(e) => setRoId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: e.fullNameEn }))} />
              <FormSelect label="Countersigning Officer (CS)" value={csId} onChange={(e) => setCsId(e.target.value)} options={db.employees.map((e) => ({ value: e.id, label: e.fullNameEn }))} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
              <FormInput label="First Joining Date *" type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} />
              <FormSelect label="Joining Session" value={joinSession} onChange={(e) => setJoinSession(e.target.value as "FORENOON" | "AFTERNOON")} options={[{ value: "FORENOON", label: "Forenoon" }, { value: "AFTERNOON", label: "Afternoon" }]} />
              <FormInput label="Probation (Months)" type="number" value={probMonths} onChange={(e) => setProbMonths(e.target.value)} />
              <label className="inline-flex h-9 items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="size-4 accent-primary" /> Service Confirmed</label>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">B. NPS 2015 Pay, iBAS++ Bank EFT, GPF & Tax</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormSelect label="Grade (1–20)" value={grade} onChange={(e) => { setGrade(e.target.value); const m = NPS_2015_BASE_PAY[Number(e.target.value)]?.min; if (m && !existing) setBasicPay(String(m)); }} options={Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1} (${NPS_2015_BASE_PAY[i + 1].classLabel})` }))} />
              <FormInput label="Step" type="number" value={step} onChange={(e) => setStep(e.target.value)} />
              <FormInput label="Basic Pay (BDT) *" type="number" value={basicPay} onChange={(e) => setBasicPay(e.target.value)} />
              <FormSelect label="House Rent Tier" value={hrTier} onChange={(e) => setHrTier(e.target.value as HouseRentTier)} options={[{ value: "DHAKA_METRO", label: "Dhaka Metro" }, { value: "CITY_CORP_DIV", label: "City Corp / Div HQ" }, { value: "DISTRICT_OTHER", label: "District / Upazila" }]} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <FormInput label="Bank Name" value={bankName} onChange={(e) => setBankName(e.target.value)} />
              <FormInput label="Branch Name" value={branchName} onChange={(e) => setBranchName(e.target.value)} />
              <FormInput label="Bank Account No *" value={accountNo} onChange={(e) => setAccountNo(e.target.value)} />
              <FormInput label="9-Digit Routing No *" value={routingNo} onChange={(e) => setRoutingNo(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
              <FormInput label="GPF Account No" value={gpfNo} onChange={(e) => setGpfNo(e.target.value)} />
              <FormInput label="GPF Sub % (5–25)" type="number" value={gpfPct} onChange={(e) => setGpfPct(e.target.value)} />
              <FormInput label="GPF Balance (BDT)" type="number" value={gpfBal} onChange={(e) => setGpfBal(e.target.value)} />
              <FormInput label="PSR Ack No (Sec 264)" value={psrAck} onChange={(e) => { setPsrAck(e.target.value); setPsrSubmitted(Boolean(e.target.value.trim())); }} />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">C. Charter of Duties / Job Description</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormInput label="Job Description (Responsibilities)" value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Policy analysis, Nothi disposal, inter-ministerial coordination..." />
              <FormInput label="Key Deliverables (KPIs for APAR/ACR)" value={deliverables} onChange={(e) => setDeliverables(e.target.value)} placeholder="Timely file disposal, compliance reports..." />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: QUALIFICATIONS & EXPERIENCE (COLLAPSIBLE ACCORDIONS) */}
      {activeTab === "qualifications" && (
        <div className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-4 grid grid-cols-1 gap-3 sm:grid-cols-3 items-center">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={ftcCompleted} onChange={(e) => setFtcCompleted(e.target.checked)} className="size-4 accent-primary" /> BPATC FTC Completed</label>
            <FormInput label="FTC Batch" value={ftcBatch} onChange={(e) => setFtcBatch(e.target.value)} placeholder="e.g., 72nd FTC" />
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={deptExam} onChange={(e) => setDeptExam(e.target.checked)} className="size-4 accent-primary" /> Departmental Exam Passed</label>
          </div>

          {/* Academic */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <button type="button" onClick={() => setOpenAcc((p) => ({ ...p, academic: !p.academic }))} className="flex w-full items-center justify-between px-4 py-3 text-xs font-extrabold hover:bg-muted/40 cursor-pointer">
              <span className="inline-flex items-center gap-2">{openAcc.academic ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />} Academic Qualifications ({education.length})</span>
              <span className="text-[11px] font-bold text-primary" onClick={(e) => { e.stopPropagation(); setEducation((p) => [...p, { id: `edu-${Date.now()}`, examTitle: "", institution: "", passingYear: 2015, resultGpa: "", subject: "" }]); }}>+ Add Degree</span>
            </button>
            {openAcc.academic && (
              <div className="border-t border-border p-4 space-y-2.5">
                {education.map((ed, idx) => (
                  <div key={ed.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-muted/20 p-2.5">
                    <div className="sm:col-span-3"><FormInput label="Degree *" value={ed.examTitle} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, examTitle: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-3"><FormInput label="Institution" value={ed.institution} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, institution: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="Subject" value={ed.subject} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, subject: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-1"><FormInput label="Year" type="number" value={String(ed.passingYear)} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, passingYear: Number(e.target.value) || 2015 } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="GPA / Class" value={ed.resultGpa} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, resultGpa: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setEducation((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Prior Experience */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <button type="button" onClick={() => setOpenAcc((p) => ({ ...p, experience: !p.experience }))} className="flex w-full items-center justify-between px-4 py-3 text-xs font-extrabold hover:bg-muted/40 cursor-pointer">
              <span className="inline-flex items-center gap-2">{openAcc.experience ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />} Prior Service / Experience ({experience.length})</span>
              <span className="text-[11px] font-bold text-primary" onClick={(e) => { e.stopPropagation(); setExperience((p) => [...p, { id: `exp-${Date.now()}`, organization: "", designation: "", fromDate: "2013-01-01", toDate: "2015-06-30" }]); }}>+ Add Experience</span>
            </button>
            {openAcc.experience && (
              <div className="border-t border-border p-4 space-y-2.5">
                {experience.map((ex, idx) => (
                  <div key={ex.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-muted/20 p-2.5">
                    <div className="sm:col-span-3"><FormInput label="Organization" value={ex.organization} onChange={(e) => setExperience((p) => p.map((x, i) => (i === idx ? { ...x, organization: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-3"><FormInput label="Designation" value={ex.designation} onChange={(e) => setExperience((p) => p.map((x, i) => (i === idx ? { ...x, designation: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="From" type="date" value={ex.fromDate} onChange={(e) => setExperience((p) => p.map((x, i) => (i === idx ? { ...x, fromDate: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="To" type="date" value={ex.toDate} onChange={(e) => setExperience((p) => p.map((x, i) => (i === idx ? { ...x, toDate: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-1"><FormInput label="Reason" value={ex.leavingReason ?? ""} onChange={(e) => setExperience((p) => p.map((x, i) => (i === idx ? { ...x, leavingReason: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setExperience((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Certifications */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <button type="button" onClick={() => setOpenAcc((p) => ({ ...p, certs: !p.certs }))} className="flex w-full items-center justify-between px-4 py-3 text-xs font-extrabold hover:bg-muted/40 cursor-pointer">
              <span className="inline-flex items-center gap-2">{openAcc.certs ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />} Certifications & Licenses ({certs.length})</span>
              <span className="text-[11px] font-bold text-primary" onClick={(e) => { e.stopPropagation(); setCerts((p) => [...p, { id: `crt-${Date.now()}`, certificateName: "", organization: "", issueDate: "2024-01-01" }]); }}>+ Add Certificate</span>
            </button>
            {openAcc.certs && (
              <div className="border-t border-border p-4 space-y-2.5">
                {certs.map((c, idx) => (
                  <div key={c.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-muted/20 p-2.5">
                    <div className="sm:col-span-4"><FormInput label="Certificate" value={c.certificateName} onChange={(e) => setCerts((p) => p.map((x, i) => (i === idx ? { ...x, certificateName: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-3"><FormInput label="Issuing Org" value={c.organization} onChange={(e) => setCerts((p) => p.map((x, i) => (i === idx ? { ...x, organization: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="Credential ID" value={c.credentialId ?? ""} onChange={(e) => setCerts((p) => p.map((x, i) => (i === idx ? { ...x, credentialId: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="Issue Date" type="date" value={c.issueDate} onChange={(e) => setCerts((p) => p.map((x, i) => (i === idx ? { ...x, issueDate: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setCerts((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Committees / Involvements */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <button type="button" onClick={() => setOpenAcc((p) => ({ ...p, involvements: !p.involvements }))} className="flex w-full items-center justify-between px-4 py-3 text-xs font-extrabold hover:bg-muted/40 cursor-pointer">
              <span className="inline-flex items-center gap-2">{openAcc.involvements ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />} Committees, Awards & Involvements ({involvements.length})</span>
              <span className="text-[11px] font-bold text-primary" onClick={(e) => { e.stopPropagation(); setInvolvements((p) => [...p, { id: `inv-${Date.now()}`, activityName: "", role: "Member" }]); }}>+ Add Entry</span>
            </button>
            {openAcc.involvements && (
              <div className="border-t border-border p-4 space-y-2.5">
                {involvements.map((iv, idx) => (
                  <div key={iv.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-muted/20 p-2.5">
                    <div className="sm:col-span-4"><FormInput label="Committee / Award" value={iv.activityName} onChange={(e) => setInvolvements((p) => p.map((x, i) => (i === idx ? { ...x, activityName: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="Role" value={iv.role} onChange={(e) => setInvolvements((p) => p.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="Duration" value={iv.duration ?? ""} onChange={(e) => setInvolvements((p) => p.map((x, i) => (i === idx ? { ...x, duration: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-3"><FormInput label="Description" value={iv.description ?? ""} onChange={(e) => setInvolvements((p) => p.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setInvolvements((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: FAMILY & NOMINEES */}
      {activeTab === "family" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">A. Children & Dependents (Education Allowance — Max 2)</h3>
              <button type="button" onClick={() => setChildren((p) => [...p, { id: `cld-${Date.now()}`, name: "", dob: "2018-01-01", gender: "MALE", isStudent: true }])} className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="size-3.5" /> Add Child</button>
            </div>
            {children.map((c, idx) => (
              <div key={c.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-muted/20 p-3">
                <div className="sm:col-span-4"><FormInput label="Child Name" value={c.name} onChange={(e) => setChildren((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} /></div>
                <div className="sm:col-span-3"><FormInput label="DOB" type="date" value={c.dob} onChange={(e) => setChildren((p) => p.map((x, i) => (i === idx ? { ...x, dob: e.target.value } : x)))} /></div>
                <div className="sm:col-span-2"><FormSelect label="Gender" value={c.gender} onChange={(e) => setChildren((p) => p.map((x, i) => (i === idx ? { ...x, gender: e.target.value as ChildEntry["gender"] } : x)))} options={[{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }, { value: "OTHER", label: "Other" }]} /></div>
                <div className="sm:col-span-2 flex items-center pb-2"><label className="inline-flex items-center gap-1.5 text-xs font-bold"><input type="checkbox" checked={Boolean(c.isDisabled)} onChange={(e) => setChildren((p) => p.map((x, i) => (i === idx ? { ...x, isDisabled: e.target.checked } : x)))} className="size-4 accent-primary" /> Disabled</label></div>
                <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setChildren((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">B. GPF, Pension & Gratuity Nominees (BR-13: Must Total 100%)</h3>
              <button type="button" onClick={() => setNominees((p) => [...p, { id: `nom-${Date.now()}`, name: "", relation: "Mother", sharePct: 0 }])} className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="size-3.5" /> Add Nominee</button>
            </div>
            {nominees.map((n, idx) => (
              <div key={n.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-muted/20 p-3">
                <div className="sm:col-span-4"><FormInput label="Nominee Name *" value={n.name} onChange={(e) => setNominees((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} /></div>
                <div className="sm:col-span-3"><FormInput label="Relation" value={n.relation} onChange={(e) => setNominees((p) => p.map((x, i) => (i === idx ? { ...x, relation: e.target.value } : x)))} /></div>
                <div className="sm:col-span-2"><FormInput label="NID" value={n.nid ?? ""} onChange={(e) => setNominees((p) => p.map((x, i) => (i === idx ? { ...x, nid: e.target.value } : x)))} /></div>
                <div className="sm:col-span-2"><FormInput label="Share %" type="number" value={String(n.sharePct)} onChange={(e) => setNominees((p) => p.map((x, i) => (i === idx ? { ...x, sharePct: Number(e.target.value) || 0 } : x)))} /></div>
                <div className="sm:col-span-1 flex justify-end"><button type="button" disabled={nominees.length <= 1} onClick={() => setNominees((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 disabled:opacity-40 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: VERIFICATION, ASSETS & DOCS */}
      {activeTab === "verification" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <FormSelect label="Police Verification (SB)" value={pvStatus} onChange={(e) => setPvStatus(e.target.value as "PENDING" | "CLEARED" | "OBJECTION")} options={[{ value: "PENDING", label: "Pending" }, { value: "CLEARED", label: "Cleared" }, { value: "OBJECTION", label: "Objection" }]} />
            <FormInput label="SB Reference No" value={pvRef} onChange={(e) => setPvRef(e.target.value)} />
            <FormSelect label="Medical Fitness (CS)" value={medStatus} onChange={(e) => setMedStatus(e.target.value as "PENDING" | "FIT" | "UNFIT")} options={[{ value: "PENDING", label: "Pending" }, { value: "FIT", label: "Fit" }, { value: "UNFIT", label: "Unfit" }]} />
            <FormInput label="Civil Surgeon Ref" value={medRef} onChange={(e) => setMedRef(e.target.value)} />
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary"><Laptop className="size-3.5" /> Issued Government Assets</h3>
              <button type="button" onClick={() => setAssets((p) => [...p, { id: `ast-${Date.now()}`, assetType: "LAPTOP", brandOrLabel: "", assetId: "", issuedDate: new Date().toISOString().slice(0, 10) }])} className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground cursor-pointer"><Plus className="size-3.5" /> Issue Asset</button>
            </div>
            {assets.map((a, idx) => (
              <div key={a.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-muted/20 p-3">
                <div className="sm:col-span-3"><FormSelect label="Type" value={a.assetType} onChange={(e) => setAssets((p) => p.map((x, i) => (i === idx ? { ...x, assetType: e.target.value as IssuedAssetEntry["assetType"] } : x)))} options={[{ value: "LAPTOP", label: "Laptop" }, { value: "MOBILE", label: "Mobile Phone" }, { value: "ID_CARD", label: "RFID ID Card" }, { value: "VEHICLE", label: "Vehicle" }, { value: "QUARTER", label: "Govt Quarter" }, { value: "OTHER", label: "Other" }]} /></div>
                <div className="sm:col-span-3"><FormInput label="Brand / Label" value={a.brandOrLabel} onChange={(e) => setAssets((p) => p.map((x, i) => (i === idx ? { ...x, brandOrLabel: e.target.value } : x)))} /></div>
                <div className="sm:col-span-3"><FormInput label="Asset Tag ID" value={a.assetId} onChange={(e) => setAssets((p) => p.map((x, i) => (i === idx ? { ...x, assetId: e.target.value } : x)))} /></div>
                <div className="sm:col-span-2"><FormInput label="Issued Date" type="date" value={a.issuedDate} onChange={(e) => setAssets((p) => p.map((x, i) => (i === idx ? { ...x, issuedDate: e.target.value } : x)))} /></div>
                <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setAssets((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">Service Dossier Uploads (PDF/JPG/PNG • Max 5MB)</h3>
            {docs.map((d, idx) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 p-3 text-xs">
                <div>
                  <p className="font-bold">{d.title}</p>
                  <p className="font-mono text-[10.5px] text-muted-foreground">{d.fileName ? `${d.fileName} (${d.fileSize})` : "No file attached yet"}</p>
                </div>
                <div className="flex items-center gap-2">
                  {d.verified && <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700"><CheckCircle2 className="size-3" /> Verified</span>}
                  <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-[11px] font-bold text-primary-foreground">
                    <Upload className="size-3.5" /> Attach File
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleDocUpload(idx, e.target.files?.[0])} className="hidden" />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mock NID OCR Modal */}
      <ViewModal
        open={ocrOpen}
        onOpenChange={setOcrOpen}
        title="NID Front / Back OCR Auto-Fill"
        subtitle="Simulates instant Bangladesh Smart NID extraction into Personal & Identity fields"
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button type="button" onClick={() => setOcrOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="button" onClick={applyMockOcr} className="h-9 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground cursor-pointer">Extract & Auto-Fill</button>
          </div>
        }
      >
        <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-6 text-center space-y-2 text-xs">
          <Scan className="mx-auto size-8 text-primary" />
          <p className="font-bold">Smart NID Sample Extraction Ready</p>
          <p className="text-muted-foreground">Extracts Name (EN/BN), Father/Mother (EN/BN), Date of Birth, and NID number directly into Tab 1.</p>
        </div>
      </ViewModal>
    </div>
  );
}
