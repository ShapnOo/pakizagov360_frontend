import { useMemo, useState } from "react";
import {
  Building2,
  Camera,
  Eye,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  Landmark,
  Pencil,
  Plus,
  Printer,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { GradeBadge, type CadreType } from "@/components/shared/feedback/GradeBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useAppStore } from "@/stores/useAppStore";
import { EmployeeProfile360Modal } from "../components/EmployeeProfile360Modal";
import { EmployeeStatusBadge, LpcLockBadge } from "../components/EmployeeStatusBadge";
import { NPS_2015_BASE_PAY, type HouseRentTier } from "../constants/hrmisConstants";
import { useHrmisDb } from "../hooks/useHrmisDb";
import { saveEmployeePds } from "../services/hrmisService";
import type {
  BloodGroup,
  ChildEntry,
  EducationEntry,
  EmployeeDocumentRef,
  EmployeeRecord,
  EmployeeStatus,
  MaritalStatus,
  NomineeEntry,
  ServiceBookEntry,
} from "../types";

export type EmployeeRegisterSection = "directory" | "service-book" | "separated";

type FormTabId = "personal" | "family" | "address" | "posting" | "bank" | "education" | "documents";

const FORM_TABS: Array<{ id: FormTabId; label: string; icon: typeof User }> = [
  { id: "personal", label: "1. Personal & ID", icon: User },
  { id: "family", label: "2. Family & Nominees", icon: HeartHandshake },
  { id: "address", label: "3. Address & Emergency", icon: Users },
  { id: "posting", label: "4. Posting, Cadre & Pay", icon: Building2 },
  { id: "bank", label: "5. Bank, GPF & Tax", icon: Landmark },
  { id: "education", label: "6. Education & FTC", icon: GraduationCap },
  { id: "documents", label: "7. Document Checklist", icon: FileCheck2 },
];

const BLOOD_GROUPS: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const DOC_TYPES: Array<{ value: EmployeeDocumentRef["docType"]; label: string }> = [
  { value: "NID", label: "National ID Card (NID)" },
  { value: "BIRTH_CERT", label: "Birth Registration Cert." },
  { value: "PASSPORT", label: "Passport Copy" },
  { value: "EDU_CERT", label: "Academic Certificate(s)" },
  { value: "APPOINTMENT_GO", label: "Appointment / Joining GO" },
  { value: "POLICE_VERIF", label: "Police Verification Clearance" },
  { value: "MEDICAL_FIT", label: "Medical Fitness Certificate" },
  { value: "FTC_CERT", label: "BPATC FTC Certificate" },
  { value: "OTHER", label: "Other Official Document" },
];

const META: Record<EmployeeRegisterSection, { en: string; bn: string }> = {
  directory: { en: "Employee Directory (PDS)", bn: "কর্মকর্তা-কর্মচারী তালিকা" },
  "service-book": { en: "Digital Service Book", bn: "ডিজিটাল সার্ভিস বুক" },
  separated: { en: "Retired & Separated", bn: "অবসরপ্রাপ্ত ও বিচ্ছিন্ন" },
};

const EMPTY_NOMINEE = (sharePct = 100): NomineeEntry => ({
  id: `nom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
  name: "",
  relation: "Spouse",
  nid: "",
  sharePct,
});

const EMPTY_CHILD = (): ChildEntry => ({
  id: `cld-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
  name: "",
  dob: "2018-01-01",
  gender: "MALE",
  isDisabled: false,
  isStudent: true,
});

const EMPTY_EDUCATION = (): EducationEntry => ({
  id: `edu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
  examTitle: "",
  institution: "",
  passingYear: 2015,
  resultGpa: "",
  subject: "",
});

const DEFAULT_DOCS = (): EmployeeDocumentRef[] => [
  { id: "doc-nid", docType: "NID", title: "National ID Card Copy", refNo: "", uploadedAt: "", verified: false },
  { id: "doc-go", docType: "APPOINTMENT_GO", title: "Appointment & Joining Order", refNo: "", uploadedAt: "", verified: false },
  { id: "doc-pv", docType: "POLICE_VERIF", title: "Police Verification Report", refNo: "", uploadedAt: "", verified: false },
  { id: "doc-med", docType: "MEDICAL_FIT", title: "Medical Fitness Certificate", refNo: "", uploadedAt: "", verified: false },
];

export function HrmisEmployeeRegisterPage({
  section,
  onNavigate,
}: {
  section: EmployeeRegisterSection;
  onNavigate?: (to: string) => void;
}) {
  const db = useHrmisDb();
  const { language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";

  const [officeFilter, setOfficeFilter] = useState("ALL");
  const [gradeFilter, setGradeFilter] = useState("ALL");
  const [cadreFilter, setCadreFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [profileItem, setProfileItem] = useState<EmployeeRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTab, setFormTab] = useState<FormTabId>("personal");

  // --- Tab 1: Personal & ID ---
  const [photoUrl, setPhotoUrl] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [gemsId, setGemsId] = useState("");
  const [gender, setGender] = useState<EmployeeRecord["gender"]>("MALE");
  const [religion, setReligion] = useState<EmployeeRecord["religion"]>("ISLAM");
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O+");
  const [dob, setDob] = useState("1990-01-15");
  const [nid, setNid] = useState("");
  const [birthRegNo, setBirthRegNo] = useState("");
  const [tin, setTin] = useState("");
  const [passportNo, setPassportNo] = useState("");
  const [passportExpiry, setPassportExpiry] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [recruitmentQuota, setRecruitmentQuota] = useState<NonNullable<EmployeeRecord["recruitmentQuota"]>>("MERIT");
  const [disabilityNote, setDisabilityNote] = useState("");
  const [isFF, setIsFF] = useState(false);

  // --- Tab 2: Family, Parents, Spouse, Children & Nominees ---
  const [fatherNameEn, setFatherNameEn] = useState("");
  const [fatherNameBn, setFatherNameBn] = useState("");
  const [motherNameEn, setMotherNameEn] = useState("");
  const [motherNameBn, setMotherNameBn] = useState("");
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>("MARRIED");
  const [spouseNameEn, setSpouseNameEn] = useState("");
  const [spouseNameBn, setSpouseNameBn] = useState("");
  const [spouseNid, setSpouseNid] = useState("");
  const [spouseOccupation, setSpouseOccupation] = useState("");
  const [childrenDetails, setChildrenDetails] = useState<ChildEntry[]>([]);
  const [nominees, setNominees] = useState<NomineeEntry[]>([EMPTY_NOMINEE(100)]);

  // --- Tab 3: Address & Emergency Contact ---
  const [homeDistrict, setHomeDistrict] = useState("Dhaka");
  const [homeUpazila, setHomeUpazila] = useState("");
  const [presentAddress, setPresentAddress] = useState("");
  const [presentDistrict, setPresentDistrict] = useState("Dhaka");
  const [presentUpazila, setPresentUpazila] = useState("");
  const [presentPostCode, setPresentPostCode] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");
  const [permanentDistrict, setPermanentDistrict] = useState("");
  const [permanentUpazila, setPermanentUpazila] = useState("");
  const [permanentPostCode, setPermanentPostCode] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyRelation, setEmergencyRelation] = useState("Spouse");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  // --- Tab 4: Posting, Cadre & Pay ---
  const [officeId, setOfficeId] = useState(db.offices[0]?.id ?? "OFF-HQ-01");
  const [postId, setPostId] = useState(db.posts[0]?.id ?? "pst-06");
  const [designationEn, setDesignationEn] = useState("Assistant Secretary");
  const [designationBn, setDesignationBn] = useState("সহকারী সচিব");
  const [cadreType, setCadreType] = useState<CadreType>("CADRE");
  const [batchLabel, setBatchLabel] = useState("42nd BCS");
  const [budgetType, setBudgetType] = useState<EmployeeRecord["budgetType"]>("REVENUE");
  const [grade, setGrade] = useState("9");
  const [step, setStep] = useState("1");
  const [basicPay, setBasicPay] = useState(String(NPS_2015_BASE_PAY[9].min));
  const [houseRentTier, setHouseRentTier] = useState<HouseRentTier>("DHAKA_METRO");
  const [status, setStatus] = useState<EmployeeStatus>("ACTIVE");
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [confirmed, setConfirmed] = useState(false);
  const [isChtPosted, setIsChtPosted] = useState(false);

  // --- Tab 5: Bank, GPF & Tax ---
  const [bankName, setBankName] = useState("Sonali Bank PLC");
  const [branchName, setBranchName] = useState("Secretariat Branch, Dhaka");
  const [accountNo, setAccountNo] = useState("");
  const [routingNo, setRoutingNo] = useState("200271934");
  const [gpfAccountNo, setGpfAccountNo] = useState("");
  const [gpfSubPct, setGpfSubPct] = useState("10");
  const [gpfBalance, setGpfBalance] = useState("0");
  const [elFull, setElFull] = useState("0");
  const [elHalf, setElHalf] = useState("0");
  const [psrSubmitted, setPsrSubmitted] = useState(false);
  const [psrFiscalYear, setPsrFiscalYear] = useState("2025-26");
  const [psrAckNo, setPsrAckNo] = useState("");

  // --- Tab 6: Education & FTC ---
  const [education, setEducation] = useState<EducationEntry[]>([]);
  const [ftcCompleted, setFtcCompleted] = useState(false);
  const [ftcBatch, setFtcBatch] = useState("");
  const [deptExamPassed, setDeptExamPassed] = useState(false);

  // --- Tab 7: Documents ---
  const [docRefs, setDocRefs] = useState<EmployeeDocumentRef[]>(DEFAULT_DOCS());

  const nomineeSum = nominees.reduce((s, n) => s + Number(n.sharePct || 0), 0);

  const rows = useMemo(() => {
    return db.employees.filter((e) => {
      if (section === "separated" && !["RETIRED", "SEPARATED", "PRL"].includes(e.status)) return false;
      if (officeFilter !== "ALL" && e.currentOfficeId !== officeFilter) return false;
      if (gradeFilter !== "ALL" && String(e.grade) !== gradeFilter) return false;
      if (cadreFilter !== "ALL" && e.cadreType !== cadreFilter) return false;
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      return true;
    });
  }, [db.employees, section, officeFilter, gradeFilter, cadreFilter, statusFilter]);

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (JPG/PNG).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoUrl(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  };

  const resetFormForNew = () => {
    setEditingId(null);
    setFormTab("personal");
    setPhotoUrl("");
    setNameEn("");
    setNameBn("");
    setGemsId(`GEMS-${10000 + db.employees.length + 1}`);
    setGender("MALE");
    setReligion("ISLAM");
    setBloodGroup("O+");
    setDob("1990-01-15");
    setNid("");
    setBirthRegNo("");
    setTin("");
    setPassportNo("");
    setPassportExpiry("");
    setMobile("");
    setEmail("");
    setRecruitmentQuota("MERIT");
    setDisabilityNote("");
    setIsFF(false);
    setFatherNameEn("");
    setFatherNameBn("");
    setMotherNameEn("");
    setMotherNameBn("");
    setMaritalStatus("MARRIED");
    setSpouseNameEn("");
    setSpouseNameBn("");
    setSpouseNid("");
    setSpouseOccupation("");
    setChildrenDetails([]);
    setNominees([EMPTY_NOMINEE(100)]);
    setHomeDistrict("Dhaka");
    setHomeUpazila("");
    setPresentAddress("");
    setPresentDistrict("Dhaka");
    setPresentUpazila("");
    setPresentPostCode("");
    setPermanentAddress("");
    setPermanentDistrict("");
    setPermanentUpazila("");
    setPermanentPostCode("");
    setEmergencyName("");
    setEmergencyRelation("Spouse");
    setEmergencyPhone("");
    setOfficeId(db.offices[0]?.id ?? "OFF-HQ-01");
    setPostId(db.posts[0]?.id ?? "pst-06");
    setDesignationEn("Assistant Secretary");
    setDesignationBn("সহকারী সচিব");
    setCadreType("CADRE");
    setBatchLabel("42nd BCS");
    setBudgetType("REVENUE");
    setGrade("9");
    setStep("1");
    setBasicPay(String(NPS_2015_BASE_PAY[9].min));
    setHouseRentTier("DHAKA_METRO");
    setStatus("ACTIVE");
    setJoiningDate(new Date().toISOString().slice(0, 10));
    setConfirmed(false);
    setIsChtPosted(false);
    setBankName("Sonali Bank PLC");
    setBranchName("Secretariat Branch, Dhaka");
    setAccountNo("");
    setRoutingNo("200271934");
    setGpfAccountNo(`GPF-DHK-${40000 + db.employees.length + 1}`);
    setGpfSubPct("10");
    setGpfBalance("0");
    setElFull("0");
    setElHalf("0");
    setPsrSubmitted(false);
    setPsrFiscalYear("2025-26");
    setPsrAckNo("");
    setEducation([]);
    setFtcCompleted(false);
    setFtcBatch("");
    setDeptExamPassed(false);
    setDocRefs(DEFAULT_DOCS());
    setFormOpen(true);
  };

  const openEditForm = (emp: EmployeeRecord) => {
    setEditingId(emp.id);
    setFormTab("personal");
    setPhotoUrl(emp.photoUrl ?? "");
    setNameEn(emp.fullNameEn);
    setNameBn(emp.fullNameBn);
    setGemsId(emp.gemsId ?? "");
    setGender(emp.gender);
    setReligion(emp.religion);
    setBloodGroup(emp.bloodGroup ?? "O+");
    setDob(emp.dob);
    setNid(emp.nid);
    setBirthRegNo(emp.birthRegNo ?? "");
    setTin(emp.tin ?? "");
    setPassportNo(emp.passportNo ?? "");
    setPassportExpiry(emp.passportExpiry ?? "");
    setMobile(emp.mobile);
    setEmail(emp.email ?? "");
    setRecruitmentQuota(emp.recruitmentQuota ?? "MERIT");
    setDisabilityNote(emp.disabilityNote ?? "");
    setIsFF(emp.isFreedomFighter);
    setFatherNameEn(emp.fatherNameEn ?? "");
    setFatherNameBn(emp.fatherNameBn ?? "");
    setMotherNameEn(emp.motherNameEn ?? "");
    setMotherNameBn(emp.motherNameBn ?? "");
    setMaritalStatus(emp.maritalStatus ?? "MARRIED");
    setSpouseNameEn(emp.spouseNameEn ?? "");
    setSpouseNameBn(emp.spouseNameBn ?? "");
    setSpouseNid(emp.spouseNid ?? "");
    setSpouseOccupation(emp.spouseOccupation ?? "");
    setChildrenDetails(emp.childrenDetails ? emp.childrenDetails.map((c) => ({ ...c })) : []);
    setNominees(emp.nominees.length > 0 ? emp.nominees.map((n) => ({ ...n })) : [EMPTY_NOMINEE(100)]);
    setHomeDistrict(emp.homeDistrict ?? "Dhaka");
    setHomeUpazila(emp.homeUpazila ?? "");
    setPresentAddress(emp.presentAddress);
    setPresentDistrict(emp.presentDistrict ?? "Dhaka");
    setPresentUpazila(emp.presentUpazila ?? "");
    setPresentPostCode(emp.presentPostCode ?? "");
    setPermanentAddress(emp.permanentAddress);
    setPermanentDistrict(emp.permanentDistrict ?? "");
    setPermanentUpazila(emp.permanentUpazila ?? "");
    setPermanentPostCode(emp.permanentPostCode ?? "");
    setEmergencyName(emp.emergencyContactName ?? "");
    setEmergencyRelation(emp.emergencyContactRelation ?? "Spouse");
    setEmergencyPhone(emp.emergencyContactPhone ?? "");
    setOfficeId(emp.currentOfficeId);
    setPostId(emp.currentPostId);
    setDesignationEn(emp.designationEn);
    setDesignationBn(emp.designationBn);
    setCadreType(emp.cadreType);
    setBatchLabel(emp.batchLabel ?? "");
    setBudgetType(emp.budgetType);
    setGrade(String(emp.grade));
    setStep(String(emp.step));
    setBasicPay(String(emp.basicPay));
    setHouseRentTier(emp.houseRentTier);
    setStatus(emp.status);
    setJoiningDate(emp.joiningDate);
    setConfirmed(emp.confirmed);
    setIsChtPosted(Boolean(emp.isChtPosted));
    setBankName(emp.bankAccount.bankName);
    setBranchName(emp.bankAccount.branchName);
    setAccountNo(emp.bankAccount.accountNo);
    setRoutingNo(emp.bankAccount.routingNo);
    setGpfAccountNo(emp.gpfAccountNo);
    setGpfSubPct(String(emp.gpfSubscriptionPct));
    setGpfBalance(String(emp.gpfBalance));
    setElFull(String(emp.earnedLeaveFullDays));
    setElHalf(String(emp.earnedLeaveHalfDays));
    setPsrSubmitted(emp.psrSubmitted);
    setPsrFiscalYear(emp.psrFiscalYear ?? "2025-26");
    setPsrAckNo(emp.psrAckNo ?? "");
    setEducation(emp.education.map((ed) => ({ ...ed })));
    setFtcCompleted(emp.ftcCompleted);
    setFtcBatch(emp.ftcBatch ?? "");
    setDeptExamPassed(emp.deptExamPassed);
    setDocRefs(emp.documentRefs && emp.documentRefs.length > 0 ? emp.documentRefs.map((d) => ({ ...d })) : DEFAULT_DOCS());
    setFormOpen(true);
  };

  const handleGradeChange = (val: string) => {
    setGrade(val);
    const g = Number(val) || 9;
    const minPay = NPS_2015_BASE_PAY[g]?.min;
    if (minPay && !editingId) setBasicPay(String(minPay));
  };

  const handleCopyPresentToPermanent = () => {
    setPermanentAddress(presentAddress);
    setPermanentDistrict(presentDistrict);
    setPermanentUpazila(presentUpazila);
    setPermanentPostCode(presentPostCode);
    toast.success("Copied Present Address to Permanent Address.");
  };

  const handleSaveEmployee = async () => {
    if (!nameEn.trim() || !nid.trim() || !mobile.trim()) {
      setFormTab("personal");
      toast.error("Full Name (EN), NID, and Mobile are required.");
      return;
    }
    if (!/^(?:\d{10}|\d{13}|\d{17})$/.test(nid.trim())) {
      setFormTab("personal");
      toast.error("NID must be 10, 13, or 17 digits.");
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(mobile.trim())) {
      setFormTab("personal");
      toast.error("Mobile must be a valid 11-digit Bangladesh number (01XXXXXXXXX).");
      return;
    }
    if (tin.trim() && !/^\d{12}$/.test(tin.trim())) {
      setFormTab("personal");
      toast.error("TIN must be 12 digits.");
      return;
    }
    if (!fatherNameEn.trim() || !motherNameEn.trim()) {
      setFormTab("family");
      toast.error("Father's Name (EN) and Mother's Name (EN) are required.");
      return;
    }
    const cleanNominees = nominees.filter((n) => n.name.trim());
    if (cleanNominees.length === 0) {
      setFormTab("family");
      toast.error("Add at least one nominee with a name.");
      return;
    }
    const sum = cleanNominees.reduce((s, n) => s + Number(n.sharePct || 0), 0);
    if (Math.abs(sum - 100) > 0.001) {
      setFormTab("family");
      toast.error(`BR-13 Guard: Nominee shares must total exactly 100% (currently ${sum.toFixed(1)}%).`);
      return;
    }
    if (!designationEn.trim()) {
      setFormTab("posting");
      toast.error("Designation (EN) is required.");
      return;
    }
    if (!accountNo.trim() || !/^\d{9}$/.test(routingNo.trim())) {
      setFormTab("bank");
      toast.error("Bank Account No and 9-digit Routing No are required.");
      return;
    }

    const ok = await confirm({
      title: editingId ? `Update full PDS for "${nameEn.trim()}"?` : `Register new employee "${nameEn.trim()}"?`,
      description: `Grade ${grade} (${cadreType}) • Basic ৳${Number(basicPay || 0).toLocaleString("en-IN")} • Parents ✓ • ${cleanNominees.length} nominee(s) • ${childrenDetails.length} child(ren) • ${education.length} degree(s).`,
      confirmLabel: editingId ? "Yes, Update PDS" : "Yes, Save Employee PDS",
    });
    if (!ok) return;

    const existing = editingId ? db.employees.find((e) => e.id === editingId) : undefined;
    const g = Number(grade) || 9;
    const cleanChildren = childrenDetails.filter((c) => c.name.trim());
    const emp: EmployeeRecord = {
      id: existing?.id ?? `emp-${Date.now().toString(36)}`,
      employeeCode: existing?.employeeCode ?? `GOV-2026-${String(db.employees.length + 1).padStart(4, "0")}`,
      gemsId: gemsId.trim() || undefined,
      photoUrl: photoUrl || undefined,
      fullNameEn: nameEn.trim(),
      fullNameBn: nameBn.trim() || nameEn.trim(),
      fatherNameEn: fatherNameEn.trim(),
      fatherNameBn: fatherNameBn.trim() || undefined,
      motherNameEn: motherNameEn.trim(),
      motherNameBn: motherNameBn.trim() || undefined,
      maritalStatus,
      spouseNameEn: spouseNameEn.trim() || undefined,
      spouseNameBn: spouseNameBn.trim() || undefined,
      spouseNid: spouseNid.trim() || undefined,
      spouseOccupation: spouseOccupation.trim() || undefined,
      bloodGroup,
      birthRegNo: birthRegNo.trim() || undefined,
      passportNo: passportNo.trim() || undefined,
      passportExpiry: passportExpiry || undefined,
      homeDistrict: homeDistrict.trim() || undefined,
      homeUpazila: homeUpazila.trim() || undefined,
      recruitmentQuota,
      disabilityNote: disabilityNote.trim() || undefined,
      emergencyContactName: emergencyName.trim() || undefined,
      emergencyContactRelation: emergencyRelation.trim() || undefined,
      emergencyContactPhone: emergencyPhone.trim() || undefined,
      gender,
      religion,
      dob,
      isFreedomFighter: isFF,
      retirementDate: existing?.retirementDate ?? "",
      nid: nid.trim(),
      tin: tin.trim() || undefined,
      mobile: mobile.trim(),
      email: email.trim() || undefined,
      presentAddress: presentAddress.trim() || `${presentUpazila}, ${presentDistrict}`.replace(/^,\s*/, "") || "Dhaka",
      presentDistrict: presentDistrict.trim() || undefined,
      presentUpazila: presentUpazila.trim() || undefined,
      presentPostCode: presentPostCode.trim() || undefined,
      permanentAddress: permanentAddress.trim() || `${permanentUpazila}, ${permanentDistrict}`.replace(/^,\s*/, "") || "Dhaka",
      permanentDistrict: permanentDistrict.trim() || undefined,
      permanentUpazila: permanentUpazila.trim() || undefined,
      permanentPostCode: permanentPostCode.trim() || undefined,
      currentOfficeId: officeId,
      currentPostId: postId,
      designationEn: designationEn.trim(),
      designationBn: designationBn.trim() || designationEn.trim(),
      grade: g,
      step: Math.max(1, Number(step) || 1),
      basicPay: Math.max(8250, Number(basicPay) || NPS_2015_BASE_PAY[g]?.min || 22000),
      cadreType,
      batchLabel: batchLabel.trim() || undefined,
      budgetType,
      houseRentTier,
      status,
      joiningDate,
      confirmed,
      ftcCompleted,
      ftcBatch: ftcBatch.trim() || undefined,
      deptExamPassed,
      lpcStatus: existing?.lpcStatus ?? "CLEAR",
      lastRecreationLeaveDate: existing?.lastRecreationLeaveDate,
      gpfAccountNo: gpfAccountNo.trim() || `GPF-DHK-${40000 + db.employees.length + 1}`,
      gpfSubscriptionPct: Math.min(25, Math.max(5, Number(gpfSubPct) || 10)),
      gpfBalance: Math.max(0, Number(gpfBalance) || 0),
      earnedLeaveFullDays: Math.max(0, Number(elFull) || 0),
      earnedLeaveHalfDays: Math.max(0, Number(elHalf) || 0),
      casualLeaveUsedThisYear: existing?.casualLeaveUsedThisYear ?? 0,
      childrenCount: cleanChildren.length,
      childrenDetails: cleanChildren,
      psrSubmitted,
      psrFiscalYear: psrSubmitted ? psrFiscalYear : undefined,
      psrAckNo: psrSubmitted ? psrAckNo.trim() || undefined : undefined,
      nominees: cleanNominees,
      education: education.filter((ed) => ed.examTitle.trim()),
      documentRefs: docRefs,
      bankAccount: {
        bankName: bankName.trim() || "Sonali Bank PLC",
        branchName: branchName.trim() || "Secretariat Branch",
        accountNo: accountNo.trim(),
        routingNo: routingNo.trim(),
      },
      isChtPosted,
      updatedAt: new Date().toISOString(),
    };

    const res = saveEmployeePds(emp, !existing);
    if (res.ok) {
      toast.success(existing ? `Updated ${emp.employeeCode}` : `Registered ${emp.employeeCode} (GEMS: ${emp.gemsId ?? "—"})`);
      setFormOpen(false);
    } else {
      toast.error(res.error ?? "Failed to save employee PDS.");
    }
  };

  const empCols: DataTableColumn<EmployeeRecord>[] = [
    {
      key: "fullNameEn",
      label: "Officer / Staff",
      render: (r) => (
        <div className="flex items-center gap-2.5 min-w-[235px]">
          {r.photoUrl ? (
            <img src={r.photoUrl} alt={r.fullNameEn} className="size-8 shrink-0 rounded-full object-cover border border-border" />
          ) : (
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-extrabold text-primary">
              {r.fullNameEn.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            </div>
          )}
          <div>
            <p className="text-xs font-extrabold text-foreground">{isBn ? r.fullNameBn : r.fullNameEn}</p>
            <p className="font-mono text-[10px] text-primary">{r.employeeCode} • {r.designationEn}</p>
          </div>
        </div>
      ),
    },
    { key: "grade", label: "Grade & Cadre", render: (r) => <GradeBadge grade={r.grade} cadreType={r.cadreType} compact /> },
    { key: "basicPay", label: "Basic Pay", render: (r) => <span className="font-mono text-xs font-bold">৳{r.basicPay.toLocaleString("en-IN")}</span> },
    { key: "currentOfficeId", label: "Office", render: (r) => <span className="text-xs font-medium">{r.currentOfficeId}</span> },
    { key: "lpcStatus", label: "LPC", render: (r) => <LpcLockBadge status={r.lpcStatus} /> },
    { key: "status", label: "Status", render: (r) => <EmployeeStatusBadge status={r.status} /> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (onNavigate ? onNavigate(`/hrmis/employees/${r.id}`) : setProfileItem(r))}
            className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
            title="Open Full Profile 360"
          >
            <Eye className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => (onNavigate ? onNavigate(`/hrmis/employees/${r.id}/edit`) : openEditForm(r))}
            className="inline-flex size-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
            title="Edit Full PDS"
          >
            <Pencil className="size-3.5" />
          </button>
          <button type="button" onClick={() => setProfileItem(r)} className="inline-flex size-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer" title="Service Book A4">
            <Printer className="size-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const sbCols: DataTableColumn<ServiceBookEntry>[] = [
    { key: "entryDate", label: "Date", render: (r) => <span className="font-mono text-xs">{r.entryDate}</span> },
    { key: "memoNo", label: "Memo No", render: (r) => <span className="font-mono text-xs font-bold text-primary">{r.memoNo}</span> },
    { key: "entryType", label: "Event", render: (r) => <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">{r.entryType}</span> },
    { key: "descriptionEn", label: "Description", render: (r) => <span className="text-xs">{r.descriptionEn}</span> },
    { key: "verifiedBy", label: "Verified By", render: (r) => <span className="text-xs text-muted-foreground">{r.verifiedBy}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এইচআরএমআইএস ও বেতন" : "HRMIS & Payroll" },
          { label: isBn ? "কর্মকর্তা-কর্মচারী রেজিস্টার" : "Employee Register" },
          { label: isBn ? META[section].bn : META[section].en },
        ]}
        statPills={[
          { label: "Total", value: section === "service-book" ? db.serviceBook.length : rows.length, tone: "primary" },
          { label: "Active", value: db.employees.filter((e) => e.status === "ACTIVE").length, tone: "success" },
          { label: "PRL / Ret.", value: db.employees.filter((e) => ["PRL", "RETIRED", "SEPARATED"].includes(e.status)).length, tone: "warning" },
        ]}
        primaryAction={
          section === "directory"
            ? {
                label: "Add Employee (Full PDS)",
                icon: Plus,
                onClick: () => (onNavigate ? onNavigate("/hrmis/employees/new") : resetFormForNew()),
              }
            : undefined
        }
      />

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-3">
        {section !== "service-book" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FormSelect label="Office" value={officeFilter} onChange={(e) => setOfficeFilter(e.target.value || "ALL")} options={[{ value: "ALL", label: "All Offices" }, ...db.offices.map((o) => ({ value: o.id, label: o.nameEn }))]} />
            <FormSelect label="Grade" value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value || "ALL")} options={[{ value: "ALL", label: "All Grades (1–20)" }, ...Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1}` }))]} />
            <FormSelect label="Cadre / Type" value={cadreFilter} onChange={(e) => setCadreFilter(e.target.value || "ALL")} options={[{ value: "ALL", label: "All Types" }, { value: "CADRE", label: "BCS Cadre" }, { value: "NON_CADRE", label: "Non-Cadre" }, { value: "CONTRACTUAL", label: "Contractual" }, { value: "PROJECT", label: "Project" }]} />
            <FormSelect label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value || "ALL")} options={[{ value: "ALL", label: "All Statuses" }, { value: "ACTIVE", label: "Active" }, { value: "ON_LEAVE", label: "On Leave" }, { value: "ON_DEPUTATION", label: "Deputation" }, { value: "SUSPENDED", label: "Suspended" }, { value: "PRL", label: "PRL" }, { value: "RETIRED", label: "Retired" }]} />
          </div>
        )}
        {section === "service-book" ? (
          <DataTable data={db.serviceBook} columns={sbCols} exportFilename="hrmis-service-book" />
        ) : (
          <DataTable data={rows} columns={empCols} exportFilename={`hrmis-${section}`} />
        )}
      </div>

      <EmployeeProfile360Modal employee={profileItem} open={Boolean(profileItem)} onClose={() => setProfileItem(null)} />

      {/* Full 7-Tab Bangladesh Government / GEMS PDS Modal */}
      <ViewModal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editingId ? `Edit Full GEMS PDS — ${nameEn}` : "Register New Employee — Full Bangladesh Govt / GEMS PDS"}
        subtitle="Photo, Parents, Spouse, Children, Blood Group, Birth Reg, Passport, Quota, District/Upazila, Emergency Contact, NPS 2015 Pay, Bank/EFT, GPF, PSR, Nominees (100%), Education/FTC & Document Checklist"
        size="2xl"
        fixedHeight
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className={`text-[11px] font-bold ${Math.abs(nomineeSum - 100) < 0.001 ? "text-emerald-700" : "text-rose-700"}`}>
              Nominee Total: {nomineeSum.toFixed(1)}% {Math.abs(nomineeSum - 100) < 0.001 ? "✓" : "(must = 100%)"} • Children: {childrenDetails.length} • Degrees: {education.length}
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className="h-9 rounded-lg border border-border px-4 text-xs font-bold cursor-pointer">Cancel</button>
              <button type="button" onClick={handleSaveEmployee} className="h-9 rounded-lg bg-primary px-5 text-xs font-bold text-primary-foreground cursor-pointer">
                {editingId ? "Update Full PDS" : "Save Employee PDS"}
              </button>
            </div>
          </div>
        }
      >
        <div className="flex h-full flex-col gap-3">
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2.5">
            {FORM_TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFormTab(t.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold cursor-pointer ${
                    formTab === t.id ? "bg-primary text-primary-foreground" : "bg-muted/60 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="size-3.5" /> {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto pr-1 space-y-4">
            {/* TAB 1: PERSONAL, PHOTO & IDENTITY */}
            {formTab === "personal" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/20 p-3.5">
                  {photoUrl ? (
                    <img src={photoUrl} alt="Employee preview" className="size-20 rounded-xl object-cover border border-border" />
                  ) : (
                    <div className="flex size-20 items-center justify-center rounded-xl border border-dashed border-border bg-card text-muted-foreground">
                      <Camera className="size-6" />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <p className="text-xs font-extrabold">Official Passport-Size Photo</p>
                    <p className="text-[11px] text-muted-foreground">JPG or PNG — displayed in Employee Directory, Profile 360 & GEMS PDS A4 Sheet</p>
                    <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-[11px] font-bold text-white">
                      <Camera className="size-3.5" /> Upload Photo
                      <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e.target.files?.[0])} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <FormInput label="Full Name (EN) *" value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Dr. Mahmudul Hasan" />
                  <FormInput label="Full Name (BN)" value={nameBn} onChange={(e) => setNameBn(e.target.value)} placeholder="ড. মাহমুদুল হাসান" />
                  <FormInput label="GEMS ID (gems.gov.bd)" value={gemsId} onChange={(e) => setGemsId(e.target.value)} placeholder="GEMS-10025" />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <FormSelect label="Gender" value={gender} onChange={(e) => setGender(e.target.value as EmployeeRecord["gender"])} options={[{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }, { value: "OTHER", label: "Other" }]} />
                  <FormSelect label="Religion" value={religion} onChange={(e) => setReligion(e.target.value as EmployeeRecord["religion"])} options={[{ value: "ISLAM", label: "Islam" }, { value: "HINDUISM", label: "Hinduism" }, { value: "BUDDHISM", label: "Buddhism" }, { value: "CHRISTIANITY", label: "Christianity" }, { value: "OTHER", label: "Other" }]} />
                  <FormSelect label="Blood Group" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value as BloodGroup)} options={BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg }))} />
                  <FormInput label="Date of Birth *" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <FormInput label="NID (10/13/17 digits) *" value={nid} onChange={(e) => setNid(e.target.value)} placeholder="1990123456789" />
                  <FormInput label="Birth Reg. No (17 digits)" value={birthRegNo} onChange={(e) => setBirthRegNo(e.target.value)} placeholder="19902612345678901" />
                  <FormInput label="TIN (12 digits)" value={tin} onChange={(e) => setTin(e.target.value)} placeholder="123456789012" />
                  <FormSelect label="Recruitment Quota" value={recruitmentQuota} onChange={(e) => setRecruitmentQuota(e.target.value as NonNullable<EmployeeRecord["recruitmentQuota"]>)} options={[{ value: "MERIT", label: "Merit (93%)" }, { value: "FF_CHILDREN", label: "FF Children (5%)" }, { value: "ETHNIC_MINORITY", label: "Ethnic Minority (1%)" }, { value: "DISABLED_THIRD_GENDER", label: "Challenged / 3rd Gender (1%)" }]} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <FormInput label="Passport No" value={passportNo} onChange={(e) => setPassportNo(e.target.value)} placeholder="A09876543" />
                  <FormInput label="Passport Expiry" type="date" value={passportExpiry} onChange={(e) => setPassportExpiry(e.target.value)} />
                  <FormInput label="Mobile (01XXXXXXXXX) *" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="01711000000" />
                  <FormInput label="Official Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="officer@gov.bd" />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
                  <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2.5 text-xs font-bold cursor-pointer">
                    <input type="checkbox" checked={isFF} onChange={(e) => setIsFF(e.target.checked)} className="size-4 accent-primary" />
                    Freedom Fighter (Auto-sets statutory retirement age to 60 instead of 59)
                  </label>
                  <FormInput label="Disability / Special Accommodation Note" value={disabilityNote} onChange={(e) => setDisabilityNote(e.target.value)} placeholder="Optional" />
                </div>
              </div>
            )}

            {/* TAB 2: FAMILY, PARENTS, SPOUSE, CHILDREN & NOMINEES */}
            {formTab === "family" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                  <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">Parents & Marital Details (Required for GEMS & Passport NOC)</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormInput label="Father's Name (EN) *" value={fatherNameEn} onChange={(e) => setFatherNameEn(e.target.value)} placeholder="Late Md. Abdul Karim" />
                    <FormInput label="Father's Name (BN)" value={fatherNameBn} onChange={(e) => setFatherNameBn(e.target.value)} placeholder="মরহুম মো. আব্দুল করিম" />
                    <FormInput label="Mother's Name (EN) *" value={motherNameEn} onChange={(e) => setMotherNameEn(e.target.value)} placeholder="Begum Rokeya" />
                    <FormInput label="Mother's Name (BN)" value={motherNameBn} onChange={(e) => setMotherNameBn(e.target.value)} placeholder="বেগম রোকেয়া" />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <FormSelect label="Marital Status" value={maritalStatus} onChange={(e) => setMaritalStatus(e.target.value as MaritalStatus)} options={[{ value: "SINGLE", label: "Single" }, { value: "MARRIED", label: "Married" }, { value: "WIDOWED", label: "Widowed" }, { value: "DIVORCED", label: "Divorced" }]} />
                    <FormInput label="Spouse Name (EN)" value={spouseNameEn} onChange={(e) => setSpouseNameEn(e.target.value)} />
                    <FormInput label="Spouse NID" value={spouseNid} onChange={(e) => setSpouseNid(e.target.value)} />
                    <FormInput label="Spouse Occupation" value={spouseOccupation} onChange={(e) => setSpouseOccupation(e.target.value)} />
                  </div>
                </div>

                {/* Children Details Array */}
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">Children Details (For Education Allowance — Max 2 Eligible)</h4>
                    <button type="button" onClick={() => setChildrenDetails((p) => [...p, EMPTY_CHILD()])} className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[10.5px] font-bold text-white cursor-pointer">
                      <Plus className="size-3" /> Add Child
                    </button>
                  </div>
                  {childrenDetails.length === 0 && <p className="text-xs text-muted-foreground">No children recorded.</p>}
                  {childrenDetails.map((c, idx) => (
                    <div key={c.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-card p-2.5 border border-border/60">
                      <div className="sm:col-span-4"><FormInput label="Child Name" value={c.name} onChange={(e) => setChildrenDetails((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} /></div>
                      <div className="sm:col-span-3"><FormInput label="DOB" type="date" value={c.dob} onChange={(e) => setChildrenDetails((p) => p.map((x, i) => (i === idx ? { ...x, dob: e.target.value } : x)))} /></div>
                      <div className="sm:col-span-2"><FormSelect label="Gender" value={c.gender} onChange={(e) => setChildrenDetails((p) => p.map((x, i) => (i === idx ? { ...x, gender: e.target.value as ChildEntry["gender"] } : x)))} options={[{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }, { value: "OTHER", label: "Other" }]} /></div>
                      <div className="sm:col-span-2 flex items-center gap-2 pb-2">
                        <label className="inline-flex items-center gap-1 text-[10.5px] font-bold"><input type="checkbox" checked={Boolean(c.isDisabled)} onChange={(e) => setChildrenDetails((p) => p.map((x, i) => (i === idx ? { ...x, isDisabled: e.target.checked } : x)))} className="size-3.5 accent-primary" /> Disabled</label>
                      </div>
                      <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setChildrenDetails((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
                    </div>
                  ))}
                </div>

                {/* Nominees Array */}
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">GPF & Pension Nominees (BR-13: Must Total 100%)</h4>
                    <button type="button" onClick={() => setNominees((p) => [...p, EMPTY_NOMINEE(0)])} className="inline-flex h-7 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[10.5px] font-bold text-white cursor-pointer">
                      <Plus className="size-3" /> Add Nominee
                    </button>
                  </div>
                  {nominees.map((nom, idx) => (
                    <div key={nom.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-lg bg-card p-2.5 border border-border/60">
                      <div className="sm:col-span-4"><FormInput label="Nominee Name *" value={nom.name} onChange={(e) => setNominees((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} /></div>
                      <div className="sm:col-span-3"><FormInput label="Relation" value={nom.relation} onChange={(e) => setNominees((p) => p.map((x, i) => (i === idx ? { ...x, relation: e.target.value } : x)))} /></div>
                      <div className="sm:col-span-2"><FormInput label="NID" value={nom.nid ?? ""} onChange={(e) => setNominees((p) => p.map((x, i) => (i === idx ? { ...x, nid: e.target.value } : x)))} /></div>
                      <div className="sm:col-span-2"><FormInput label="Share %" type="number" value={String(nom.sharePct)} onChange={(e) => setNominees((p) => p.map((x, i) => (i === idx ? { ...x, sharePct: Number(e.target.value) || 0 } : x)))} /></div>
                      <div className="sm:col-span-1 flex justify-end"><button type="button" disabled={nominees.length <= 1} onClick={() => setNominees((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 disabled:opacity-40 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: ADDRESS & EMERGENCY CONTACT */}
            {formTab === "address" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormInput label="Home District *" value={homeDistrict} onChange={(e) => setHomeDistrict(e.target.value)} placeholder="e.g., Cumilla" />
                  <FormInput label="Home Upazila / Thana" value={homeUpazila} onChange={(e) => setHomeUpazila(e.target.value)} placeholder="e.g., Daudkandi" />
                </div>

                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                  <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">Present Address</h4>
                  <FormInput label="House / Road / Area" value={presentAddress} onChange={(e) => setPresentAddress(e.target.value)} placeholder="House 14, Road 5, Dhanmondi" />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <FormInput label="District" value={presentDistrict} onChange={(e) => setPresentDistrict(e.target.value)} />
                    <FormInput label="Upazila / Thana" value={presentUpazila} onChange={(e) => setPresentUpazila(e.target.value)} />
                    <FormInput label="Post Code" value={presentPostCode} onChange={(e) => setPresentPostCode(e.target.value)} placeholder="1209" />
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">Permanent Address</h4>
                    <button type="button" onClick={handleCopyPresentToPermanent} className="text-[11px] font-bold text-primary hover:underline cursor-pointer">Copy from Present</button>
                  </div>
                  <FormInput label="Village / Holding / Post Office" value={permanentAddress} onChange={(e) => setPermanentAddress(e.target.value)} />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <FormInput label="District" value={permanentDistrict} onChange={(e) => setPermanentDistrict(e.target.value)} />
                    <FormInput label="Upazila / Thana" value={permanentUpazila} onChange={(e) => setPermanentUpazila(e.target.value)} />
                    <FormInput label="Post Code" value={permanentPostCode} onChange={(e) => setPermanentPostCode(e.target.value)} />
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                  <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">Emergency Contact</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <FormInput label="Contact Person Name" value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} />
                    <FormInput label="Relationship" value={emergencyRelation} onChange={(e) => setEmergencyRelation(e.target.value)} />
                    <FormInput label="Phone Number" value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} placeholder="01711000000" />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: POSTING, CADRE & PAY */}
            {formTab === "posting" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormSelect label="Current Office *" value={officeId} onChange={(e) => setOfficeId(e.target.value)} options={db.offices.map((o) => ({ value: o.id, label: `${o.code} — ${o.nameEn}` }))} />
                  <FormSelect label="Sanctioned Post" value={postId} onChange={(e) => setPostId(e.target.value)} options={db.posts.map((p) => ({ value: p.id, label: `${p.postCode} — ${p.titleEn} (G-${p.grade})` }))} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormInput label="Designation (EN) *" value={designationEn} onChange={(e) => setDesignationEn(e.target.value)} />
                  <FormInput label="Designation (BN)" value={designationBn} onChange={(e) => setDesignationBn(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <FormSelect label="Cadre Type" value={cadreType} onChange={(e) => setCadreType(e.target.value as CadreType)} options={[{ value: "CADRE", label: "BCS Cadre" }, { value: "NON_CADRE", label: "Non-Cadre" }, { value: "CONTRACTUAL", label: "Contractual" }, { value: "PROJECT", label: "Project" }]} />
                  <FormInput label="BCS / Batch" value={batchLabel} onChange={(e) => setBatchLabel(e.target.value)} placeholder="35th BCS" />
                  <FormSelect label="Budget Type" value={budgetType} onChange={(e) => setBudgetType(e.target.value as EmployeeRecord["budgetType"])} options={[{ value: "REVENUE", label: "Revenue Budget" }, { value: "DEVELOPMENT", label: "Development Project" }]} />
                  <FormSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value as EmployeeStatus)} options={[{ value: "ACTIVE", label: "Active" }, { value: "ON_LEAVE", label: "On Leave" }, { value: "ON_DEPUTATION", label: "On Deputation" }, { value: "SUSPENDED", label: "Suspended" }, { value: "PRL", label: "PRL" }, { value: "RETIRED", label: "Retired" }]} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <FormSelect label="Grade (NPS 2015)" value={grade} onChange={(e) => handleGradeChange(e.target.value)} options={Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1} (${NPS_2015_BASE_PAY[i + 1].classLabel})` }))} />
                  <FormInput label="Pay Step" type="number" value={step} onChange={(e) => setStep(e.target.value)} />
                  <FormInput label="Basic Pay (BDT) *" type="number" value={basicPay} onChange={(e) => setBasicPay(e.target.value)} />
                  <FormSelect label="House Rent Tier" value={houseRentTier} onChange={(e) => setHouseRentTier(e.target.value as HouseRentTier)} options={[{ value: "DHAKA_METRO", label: "Dhaka Metro" }, { value: "CITY_CORP_DIV", label: "City Corp / Div. HQ" }, { value: "DISTRICT_OTHER", label: "District / Upazila" }]} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-center">
                  <FormInput label="First Joining Date *" type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} />
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer mt-4"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="size-4 accent-primary" /> Service Confirmed</label>
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer mt-4"><input type="checkbox" checked={isChtPosted} onChange={(e) => setIsChtPosted(e.target.checked)} className="size-4 accent-primary" /> CHT Posting (CL cap 15d)</label>
                </div>
              </div>
            )}

            {/* TAB 5: BANK, GPF & TAX */}
            {formTab === "bank" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                  <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">Bank & iBAS++ EFT Account</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormInput label="Bank Name *" value={bankName} onChange={(e) => setBankName(e.target.value)} />
                    <FormInput label="Branch Name *" value={branchName} onChange={(e) => setBranchName(e.target.value)} />
                    <FormInput label="Account Number *" value={accountNo} onChange={(e) => setAccountNo(e.target.value)} />
                    <FormInput label="9-Digit Routing No *" value={routingNo} onChange={(e) => setRoutingNo(e.target.value)} />
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                  <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">GPF & Opening Leave Balances</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                    <FormInput label="GPF Account No" value={gpfAccountNo} onChange={(e) => setGpfAccountNo(e.target.value)} />
                    <FormInput label="GPF Sub % (5–25)" type="number" value={gpfSubPct} onChange={(e) => setGpfSubPct(e.target.value)} />
                    <FormInput label="GPF Balance (BDT)" type="number" value={gpfBalance} onChange={(e) => setGpfBalance(e.target.value)} />
                    <FormInput label="Full EL (Days)" type="number" value={elFull} onChange={(e) => setElFull(e.target.value)} />
                    <FormInput label="Half EL (Days)" type="number" value={elHalf} onChange={(e) => setElHalf(e.target.value)} />
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={psrSubmitted} onChange={(e) => setPsrSubmitted(e.target.checked)} className="size-4 accent-primary" /> PSR Income Tax Return Submitted (Sec 264)</label>
                  {psrSubmitted && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <FormInput label="Fiscal Year" value={psrFiscalYear} onChange={(e) => setPsrFiscalYear(e.target.value)} />
                      <FormInput label="PSR Acknowledgement No" value={psrAckNo} onChange={(e) => setPsrAckNo(e.target.value)} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: EDUCATION & FTC */}
            {formTab === "education" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3 items-center">
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={ftcCompleted} onChange={(e) => setFtcCompleted(e.target.checked)} className="size-4 accent-primary" /> FTC Completed (BPATC)</label>
                  <FormInput label="FTC Batch / Year" value={ftcBatch} onChange={(e) => setFtcBatch(e.target.value)} placeholder="72nd FTC" />
                  <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer"><input type="checkbox" checked={deptExamPassed} onChange={(e) => setDeptExamPassed(e.target.checked)} className="size-4 accent-primary" /> Departmental Exam Passed</label>
                </div>
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">Academic Qualifications</h4>
                  <button type="button" onClick={() => setEducation((p) => [...p, EMPTY_EDUCATION()])} className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-3 text-[11px] font-bold text-white cursor-pointer"><Plus className="size-3.5" /> Add Degree</button>
                </div>
                {education.map((ed, idx) => (
                  <div key={ed.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-xl border border-border bg-muted/20 p-3">
                    <div className="sm:col-span-3"><FormInput label="Exam / Degree *" value={ed.examTitle} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, examTitle: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-3"><FormInput label="Institution / Board" value={ed.institution} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, institution: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="Subject" value={ed.subject} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, subject: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-1"><FormInput label="Year" type="number" value={String(ed.passingYear)} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, passingYear: Number(e.target.value) || 2015 } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="GPA / Class" value={ed.resultGpa} onChange={(e) => setEducation((p) => p.map((x, i) => (i === idx ? { ...x, resultGpa: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setEducation((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 7: DOCUMENT CHECKLIST */}
            {formTab === "documents" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-extrabold uppercase text-muted-foreground">Official Service Dossier Document Checklist</h4>
                  <button
                    type="button"
                    onClick={() => setDocRefs((p) => [...p, { id: `doc-${Date.now()}`, docType: "OTHER", title: "", refNo: "", uploadedAt: new Date().toISOString().slice(0, 10), verified: false }])}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-3 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <Plus className="size-3.5" /> Add Document
                  </button>
                </div>
                {docRefs.map((d, idx) => (
                  <div key={d.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12 items-end rounded-xl border border-border bg-muted/20 p-3">
                    <div className="sm:col-span-3">
                      <FormSelect label="Type" value={d.docType} onChange={(e) => setDocRefs((p) => p.map((x, i) => (i === idx ? { ...x, docType: e.target.value as EmployeeDocumentRef["docType"] } : x)))} options={DOC_TYPES} />
                    </div>
                    <div className="sm:col-span-4"><FormInput label="Document Title" value={d.title} onChange={(e) => setDocRefs((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2"><FormInput label="Ref / Memo No" value={d.refNo} onChange={(e) => setDocRefs((p) => p.map((x, i) => (i === idx ? { ...x, refNo: e.target.value } : x)))} /></div>
                    <div className="sm:col-span-2 flex items-center pb-2">
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                        <input type="checkbox" checked={d.verified} onChange={(e) => setDocRefs((p) => p.map((x, i) => (i === idx ? { ...x, verified: e.target.checked } : x)))} className="size-4 accent-emerald-600" /> Verified
                      </label>
                    </div>
                    <div className="sm:col-span-1 flex justify-end"><button type="button" onClick={() => setDocRefs((p) => p.filter((_, i) => i !== idx))} className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 cursor-pointer"><Trash2 className="size-3.5" /></button></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
