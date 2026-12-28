import {
  DEFAULT_GPF_PROFIT_SLABS,
  HRMIS_MAIN_USER,
  MOPA_QUOTA_JULY_2024,
  NPS_2015_BASE_PAY,
} from "../constants/hrmisConstants";
import type { EmployeeRecord, HrmisDbState } from "../types";

const makeEmp = (
  idx: number,
  nameEn: string,
  nameBn: string,
  designationEn: string,
  designationBn: string,
  grade: number,
  officeId: string,
  dob: string,
  overrides: Partial<EmployeeRecord> = {},
): EmployeeRecord => {
  const base = NPS_2015_BASE_PAY[grade]?.min ?? 22000;
  const code = `GOV-2026-${String(idx).padStart(4, "0")}`;
  const bloodPool: NonNullable<EmployeeRecord["bloodGroup"]>[] = ["A+", "B+", "O+", "AB+", "A-", "B-", "O-"];
  const distPool = [
    { d: "Dhaka", u: "Dhanmondi", pc: "1209" },
    { d: "Cumilla", u: "Daudkandi", pc: "3516" },
    { d: "Chattogram", u: "Kotwali", pc: "4000" },
    { d: "Rajshahi", u: "Boalia", pc: "6100" },
    { d: "Sylhet", u: "Sadar", pc: "3100" },
    { d: "Khulna", u: "Sonadanga", pc: "9100" },
  ];
  const home = distPool[idx % distPool.length];
  const fatherEn = ["Md. Abdul Karim", "Late Habibur Rahman", "Md. Shamsul Haque", "Syed Anwar Hossain", "Md. Nurul Islam"][idx % 5];
  const fatherBn = ["মোঃ আব্দুল করিম", "মরহুম হাবিবুর রহমান", "মোঃ শামসুল হক", "সৈয়দ আনোয়ার হোসেন", "মোঃ নুরুল ইসলাম"][idx % 5];
  const motherEn = ["Begum Rokeya", "Jahanara Begum", "Fatema Khatun", "Sufia Kamal", "Salma Begum"][idx % 5];
  const motherBn = ["বেগম রোকেয়া", "জাহানারা বেগম", "ফাতেমা খাতুন", "সুফিয়া কামাল", "সালমা বেগম"][idx % 5];
  const spouseEn = idx % 3 === 0 ? "Tanvir Ahmed" : "Farzana Chowdhury";
  const childCount = idx % 3;
  return {
    id: `emp-${String(idx).padStart(3, "0")}`,
    employeeCode: code,
    gemsId: `GEMS-${String(10000 + idx)}`,
    fullNameEn: nameEn,
    fullNameBn: nameBn,
    fatherNameEn: fatherEn,
    fatherNameBn: fatherBn,
    motherNameEn: motherEn,
    motherNameBn: motherBn,
    maritalStatus: idx % 7 === 0 ? "SINGLE" : "MARRIED",
    spouseNameEn: idx % 7 === 0 ? undefined : spouseEn,
    spouseOccupation: idx % 7 === 0 ? undefined : idx % 2 === 0 ? "Assistant Professor" : "Bank Officer",
    spouseNid: idx % 7 === 0 ? undefined : `198826904${String(1000 + idx)}`,
    bloodGroup: bloodPool[idx % bloodPool.length],
    birthRegNo: `${dob.slice(0, 4)}2690123${String(100000 + idx)}`,
    passportNo: `A0${String(4200000 + idx * 137)}`,
    passportExpiry: "2031-06-30",
    homeDistrict: home.d,
    homeUpazila: home.u,
    recruitmentQuota: idx % 10 === 0 ? "FF_CHILDREN" : "MERIT",
    emergencyContactName: idx % 7 === 0 ? fatherEn : spouseEn,
    emergencyContactRelation: idx % 7 === 0 ? "Father" : "Spouse",
    emergencyContactPhone: `01819-40${String(1000 + idx)}`,
    emergencyContactAltPhone: `01715-80${String(1000 + idx)}`,
    emergencyContactEmail: `family.${idx}@example.com`,
    emergencyContactAddress: `House ${10 + idx}, ${home.d}, Bangladesh`,
    officialEmail: `${nameEn.toLowerCase().replace(/[^a-z]+/g, ".")}@ministry.gov.bd`,
    officialMobile: `01552-10${String(1000 + idx)}`,
    officialPhoneExt: String(2100 + idx),
    drivingLicenseNo: `DK-${String(120000 + idx * 91)}`,
    professionalRegNo: grade <= 9 ? `BCS-${30 + (idx % 10)}-${String(100 + idx)}` : undefined,
    spouseIsGovtEmp: idx % 4 === 0,
    presentDivision: officeId === "OFF-CTG-01" ? "Chattogram" : officeId === "OFF-RAJ-01" ? "Rajshahi" : "Dhaka",
    presentPostOffice: officeId === "OFF-CTG-01" ? "Agrabad" : officeId === "OFF-RAJ-01" ? "Ghoramara" : "Dhanmondi",
    permanentDivision: home.d === "Cumilla" || home.d === "Chattogram" ? "Chattogram" : home.d === "Sylhet" ? "Sylhet" : home.d === "Rajshahi" ? "Rajshahi" : home.d === "Khulna" ? "Khulna" : "Dhaka",
    permanentPostOffice: home.u,
    wingOrBranch: idx <= 3 ? "Executive Oversight" : idx <= 10 ? "Establishment & Admin" : idx <= 15 ? "Accounts & Budget" : "Field Operations",
    sectionName: `Section-${(idx % 4) + 1}`,
    joiningSession: "FORENOON",
    probationMonths: 24,
    confirmationDate: "2017-07-01",
    confirmationMemoNo: `EST-CONF-2017-${100 + idx}`,
    reportingOfficerId: idx > 2 ? "emp-002" : "emp-001",
    countersigningOfficerId: "emp-001",
    jobDescription:
      grade <= 9
        ? "Responsible for policy review, official nothi disposal, inter-ministerial coordination, statutory compliance, and supervision of subordinate staff."
        : "Responsible for official file movement, register maintenance, data verification, citizen desk support, and daily administrative execution.",
    keyDeliverables:
      grade <= 9
        ? "100% timely Nothi disposal • Accurate quarterly compliance reports • Zero audit objections"
        : "Zero backlog in dak/register entries • Accurate monthly attendance & payroll data support",
    policeVerificationStatus: "CLEARED",
    policeVerificationRef: `SB-PV-2015-${200 + idx}`,
    medicalFitnessStatus: "FIT",
    medicalFitnessRef: `CS-MED-2015-${300 + idx}`,
    references: [
      {
        name: "Dr. Mohammad Kaykobad",
        designation: "Professor Emeritus",
        organization: "BUET, Dhaka",
        contact: "01711-223344",
        email: "ref1@univ.edu.bd",
      },
      {
        name: "Md. Anisur Rahman",
        designation: "Former Additional Secretary",
        organization: "Ministry of Public Administration",
        contact: "01711-556677",
        email: "ref2@mopa.gov.bd",
      },
    ],
    priorExperience:
      grade <= 9
        ? [
            {
              id: `exp-${idx}-1`,
              organization: "Bangladesh Institute of Development Studies",
              designation: "Research Associate",
              fromDate: "2013-01-10",
              toDate: "2015-06-20",
              leavingReason: "Joined BCS Cadre Service",
            },
          ]
        : [],
    certifications: [
      {
        id: `cert-${idx}-1`,
        certificateName: "e-GP & Digital Public Procurement",
        organization: "CPTU / IMED",
        credentialId: `CPTU-2023-${100 + idx}`,
        issueDate: "2023-08-14",
      },
    ],
    involvements: [
      {
        id: `inv-${idx}-1`,
        activityName: "APA & Integrity Implementation Committee",
        role: grade <= 6 ? "Member Secretary" : "Member",
        duration: "2024–Present",
        description: "Quarterly progress monitoring and compliance reporting.",
      },
    ],
    issuedAssets: [
      {
        id: `ast-${idx}-1`,
        assetType: "LAPTOP",
        brandOrLabel: grade <= 9 ? "HP EliteBook 840 G9" : "Dell Latitude 3420",
        assetId: `GOV-IT-${1000 + idx}`,
        issuedDate: "2024-02-10",
        condition: "Good",
      },
      {
        id: `ast-${idx}-2`,
        assetType: "ID_CARD",
        brandOrLabel: "Official Smart RFID ID Card",
        assetId: `RFID-${4000 + idx}`,
        issuedDate: "2023-01-05",
        condition: "Active",
      },
    ],
    gender: idx % 3 === 0 ? "FEMALE" : "MALE",
    religion: idx === 7 ? "HINDUISM" : idx === 14 ? "BUDDHISM" : "ISLAM",
    dob,
    isFreedomFighter: false,
    retirementDate: `${Number(dob.slice(0, 4)) + 59}${dob.slice(4)}`,
    nid: `19${dob.slice(2, 4)}26901${String(1000 + idx)}`,
    tin: `44556677${String(1000 + idx)}`,
    mobile: `01711-20${String(1000 + idx)}`,
    email: `${nameEn.toLowerCase().replace(/[^a-z]+/g, ".")}@gov360.gov.bd`,
    presentAddress: `House ${10 + idx}, Road ${2 + (idx % 9)}, ${officeId === "OFF-CTG-01" ? "Agrabad" : officeId === "OFF-RAJ-01" ? "Shaheb Bazar" : "Dhanmondi"}`,
    presentDistrict: officeId === "OFF-CTG-01" ? "Chattogram" : officeId === "OFF-RAJ-01" ? "Rajshahi" : "Dhaka",
    presentUpazila: officeId === "OFF-CTG-01" ? "Kotwali" : officeId === "OFF-RAJ-01" ? "Boalia" : "Dhanmondi",
    presentPostCode: officeId === "OFF-CTG-01" ? "4000" : officeId === "OFF-RAJ-01" ? "6100" : "1209",
    permanentAddress: `Village: Shantinagar, Post: ${home.u}`,
    permanentDistrict: home.d,
    permanentUpazila: home.u,
    permanentPostCode: home.pc,
    currentOfficeId: officeId,
    currentPostId: `pst-${String(Math.min(12, Math.max(1, Math.ceil(idx / 2)))).padStart(2, "0")}`,
    designationEn,
    designationBn,
    grade,
    step: 3,
    basicPay: base + 2500,
    cadreType: grade <= 9 ? "CADRE" : grade === 10 ? "NON_CADRE" : "DEPARTMENTAL",
    batchLabel: grade <= 9 ? `${30 + (idx % 10)}th BCS` : undefined,
    budgetType: "REVENUE",
    houseRentTier: officeId === "OFF-HQ-01" ? "DHAKA_METRO" : officeId === "OFF-CTG-01" ? "CITY_CORP_DIV" : "DISTRICT_OTHER",
    status: "ACTIVE",
    joiningDate: "2015-07-01",
    confirmed: true,
    ftcCompleted: grade <= 10,
    ftcBatch: grade <= 10 ? "P-62" : undefined,
    deptExamPassed: grade <= 10,
    lpcStatus: "CLEAR",
    lastRecreationLeaveDate: "2022-05-10",
    gpfAccountNo: `GPF-DHK-${String(40000 + idx)}`,
    gpfSubscriptionPct: 10,
    gpfBalance: 650_000 + idx * 45_000,
    earnedLeaveFullDays: 95 + (idx * 5),
    earnedLeaveHalfDays: 140 + (idx * 4),
    casualLeaveUsedThisYear: idx % 8,
    childrenCount: childCount,
    childrenDetails: Array.from({ length: childCount }, (_, cIdx) => ({
      id: `cld-${idx}-${cIdx + 1}`,
      name: cIdx === 0 ? "Aayan Rahman" : "Zara Tasnim",
      dob: cIdx === 0 ? "2016-05-14" : "2019-11-22",
      gender: cIdx === 0 ? "MALE" : "FEMALE",
      isStudent: true,
      isDisabled: false,
    })),
    psrSubmitted: idx % 5 !== 0,
    psrFiscalYear: "2025-26",
    psrAckNo: idx % 5 !== 0 ? `PSR-2026-${8800 + idx}` : undefined,
    nominees: [
      { id: `nom-${idx}-1`, name: idx % 7 === 0 ? fatherEn : spouseEn, relation: idx % 7 === 0 ? "Father" : "Spouse", nid: `198826904${String(1000 + idx)}`, sharePct: 60 },
      { id: `nom-${idx}-2`, name: motherEn, relation: "Mother", nid: `196026901${String(1000 + idx)}`, sharePct: 40 },
    ],
    education:
      grade <= 10
        ? [
            { id: `edu-${idx}-1`, examTitle: "MSS (Masters)", institution: "University of Dhaka", passingYear: 2010 + (idx % 5), resultGpa: "3.75 / 4.00", subject: "Public Administration" },
            { id: `edu-${idx}-2`, examTitle: "BSS (Hons)", institution: "University of Dhaka", passingYear: 2009 + (idx % 5), resultGpa: "3.68 / 4.00", subject: "Public Administration" },
            { id: `edu-${idx}-3`, examTitle: "HSC", institution: "Notre Dame College", passingYear: 2005 + (idx % 5), resultGpa: "5.00 / 5.00", subject: "Science" },
            { id: `edu-${idx}-4`, examTitle: "SSC", institution: "Dhaka Zilla School", passingYear: 2003 + (idx % 5), resultGpa: "5.00 / 5.00", subject: "Science" },
          ]
        : [
            { id: `edu-${idx}-1`, examTitle: "HSC", institution: "Govt. Titumir College", passingYear: 2008 + (idx % 5), resultGpa: "4.50 / 5.00", subject: "Humanities" },
            { id: `edu-${idx}-2`, examTitle: "SSC", institution: `${home.d} Govt. High School`, passingYear: 2006 + (idx % 5), resultGpa: "4.75 / 5.00", subject: "Humanities" },
          ],
    documentRefs: [
      { id: `doc-${idx}-1`, docType: "NID", title: "National ID Card Copy", refNo: `NID-VER-${idx}`, uploadedAt: "2020-01-12", verified: true },
      { id: `doc-${idx}-2`, docType: "APPOINTMENT_GO", title: "Appointment & Joining Order", refNo: `EST-2015-${100 + idx}`, uploadedAt: "2015-07-01", verified: true },
      { id: `doc-${idx}-3`, docType: "POLICE_VERIF", title: "Police Verification Report", refNo: `SB-PV-${200 + idx}`, uploadedAt: "2015-06-15", verified: true },
      { id: `doc-${idx}-4`, docType: "MEDICAL_FIT", title: "Medical Fitness Certificate", refNo: `CS-MED-${300 + idx}`, uploadedAt: "2015-06-20", verified: true },
    ],
    bankAccount: {
      bankName: "Sonali Bank PLC",
      branchName: "Secretariat Branch, Dhaka",
      accountNo: `0002634${String(10000 + idx)}`,
      routingNo: "200271934",
    },
    updatedAt: "2026-12-28T09:00:00Z",
    ...overrides,
  };
};

export const createInitialHrmisSeed = (): HrmisDbState => {
  const employees: EmployeeRecord[] = [
    makeEmp(1, HRMIS_MAIN_USER.name, HRMIS_MAIN_USER.nameBn, "Cabinet Super Admin & Secretary Oversight", "ক্যাবিনেট সুপার অ্যাডমিন", 1, "OFF-HQ-01", "1982-04-12"),
    makeEmp(2, "Dr. Ashraful Haque", "ড. আশরাফুল হক", "Additional Secretary", "অতিরিক্ত সচিব", 2, "OFF-HQ-01", "1968-01-15", { isFreedomFighter: true, retirementDate: "2028-01-15" }),
    makeEmp(3, "Nazmul Karim", "নাজমুল করিম", "Joint Secretary", "যুগ্ম সচিব", 3, "OFF-HQ-01", "1972-08-20"),
    makeEmp(4, "Farhana Rahman", "ফারহানা রহমান", "Deputy Secretary (HR & Admin)", "উপসচিব (এইচআর ও প্রশাসন)", 5, "OFF-HQ-01", "1978-03-11"),
    makeEmp(5, "Md. Rafiqul Islam", "মোঃ রফিকুল ইসলাম", "Deputy Secretary (PRL Active)", "উপসচিব (পিআরএল)", 5, "OFF-HQ-01", "1967-12-15", { status: "PRL", prlStartDate: "2026-12-15", retirementDate: "2027-12-15", earnedLeaveFullDays: 560 }),
    makeEmp(6, "Mahbubul Alam", "মাহবুবুল আলম", "Senior Assistant Secretary", "সিনিয়র সহকারী সচিব", 6, "OFF-CTG-01", "1984-06-05", { lpcStatus: "ISSUED_AWAITING_JOIN" }),
    makeEmp(7, "Ananya Chakraborty", "অনন্যা চক্রবর্তী", "Senior Assistant Secretary", "সিনিয়র সহকারী সচিব", 6, "OFF-HQ-01", "1986-09-14"),
    makeEmp(8, "Kamrul Hasan", "কামরুল হাসান", "Assistant Secretary", "সহকারী সচিব", 9, "OFF-RAJ-01", "1989-11-02"),
    makeEmp(9, "Nusrat Jahan", "নুসরাত জাহান", "Assistant Secretary", "সহকারী সচিব", 9, "OFF-HQ-01", "1991-02-18", { lastRecreationLeaveDate: "2025-02-01" }),
    makeEmp(10, "Adv. Sabina Yasmin", "এডভোকেট সাবিনা ইয়াসমিন", "Legal Officer", "আইন কর্মকর্তা", 6, "OFF-HQ-01", "1983-05-22"),
    makeEmp(11, "Sajjad Hossain", "সাজ্জাদ হোসেন", "Accounts Officer", "হিসাবরক্ষণ কর্মকর্তা", 9, "OFF-HQ-01", "1980-07-08"),
    makeEmp(12, "Shirin Akter", "শিরিন আক্তার", "Administrative Officer", "প্রশাসনিক কর্মকর্তা", 10, "OFF-CTG-01", "1985-10-30"),
    makeEmp(13, "Mizanur Rahman", "মিজানুর রহমান", "Personal Officer (Suspended)", "ব্যক্তিগত কর্মকর্তা (সাময়িক বরখাস্ত)", 10, "OFF-RAJ-01", "1982-03-04", { status: "SUSPENDED" }),
    makeEmp(14, "U Khin Maung", "উ খিন মং", "Field Inspector (CHT)", "মাঠ পরিদর্শক (পার্বত্য চট্টগ্রাম)", 11, "OFF-CHT-01", "1988-01-19", { isChtPosted: true }),
    makeEmp(15, "Rima Sultana", "রিমা সুলতানা", "Assistant Maintenance Engineer", "সহকারী রক্ষণাবেক্ষণ প্রকৌশলী", 9, "OFF-HQ-01", "1992-04-27"),
    makeEmp(16, "Tariqul Bari", "তারিকুল বারী", "Upper Division Assistant", "উচ্চমান সহকারী", 13, "OFF-HQ-01", "1987-12-09"),
    makeEmp(17, "Salma Akter", "সালমা আক্তার", "Data Entry Operator", "ডাটা এন্ট্রি অপারেটর", 14, "OFF-CTG-01", "1993-08-12"),
    makeEmp(18, "Rubel Mia", "রুবেল মিয়া", "Office Assistant cum Typist", "অফিস সহকারী কাম মুদ্রাক্ষরিক", 16, "OFF-RAJ-01", "1994-06-21"),
    makeEmp(19, "Shamsul Alam", "শামসুল আলম", "Driver", "গাড়িচালক", 16, "OFF-HQ-01", "1979-02-14"),
    makeEmp(20, "Kazi Shakil", "কাজী শাকিল", "Despatch Rider", "ডেসপ্যাচ রাইডার", 17, "OFF-HQ-01", "1990-09-03"),
    makeEmp(21, "Hasina Begum", "হাসিনা বেগম", "Office Support Staff", "অফিস সহায়ক", 20, "OFF-HQ-01", "1981-05-16"),
    makeEmp(22, "Faruk Ahmed", "ফারুক আহমেদ", "Office Support Staff", "অফিস সহায়ক", 20, "OFF-CTG-01", "1974-11-28", { gpfBalance: 1_850_000 }),
    makeEmp(23, "Tanvir Hossain", "তানভীর হোসেন", "Project Coordinator (Dev Budget)", "প্রকল্প সমন্বয়কারী", 6, "OFF-HQ-01", "1988-03-17", { cadreType: "PROJECT", budgetType: "DEVELOPMENT" }),
    makeEmp(24, "Nizam Uddin", "নিজাম উদ্দিন", "Security Guard", "নিরাপত্তা প্রহরী", 20, "OFF-CHT-01", "1975-07-01", { isChtPosted: true }),
  ];

  return {
    version: 1,
    lastUpdated: "2026-12-28T15:30:00Z",
    institution: {
      institutionNameEn: "Ministry of Public Infrastructure & Estates (Sample)",
      institutionNameBn: "জনঅবকাঠামো ও এস্টেট মন্ত্রণালয় (নমুনা)",
      institutionType: "MINISTRY_DIVISION",
      pensionScheme: "GOVT_PENSION_GPF",
      retirementAgeGeneral: 59,
      retirementAgeFF: 60,
      prlMaxMonths: 12,
      lumpGrantMaxMonths: 18,
      activePayScaleName: "National Pay Scale 2015",
      chargeAllowanceCapBdt: 1500,
      minChargeDays: 15,
      pensionSurrenderRate: 230,
      gpfProfitSlabs: DEFAULT_GPF_PROFIT_SLABS.map((s) => ({ ...s })),
      defaultQuotaSplit: MOPA_QUOTA_JULY_2024.map((q) => ({ code: q.code, labelEn: q.labelEn, pct: q.pct })),
    },
    offices: [
      { id: "OFF-HQ-01", code: "HQ-DHK", nameEn: "Ministry HQ — Secretariat, Dhaka", nameBn: "মন্ত্রণালয় সদর দপ্তর — সচিবালয়, ঢাকা", officeType: "MINISTRY_DIVISION", division: "Dhaka", district: "Dhaka", houseRentTier: "DHAKA_METRO", headOfficerName: "Tahmid Afsar Shapno", active: true },
      { id: "OFF-CTG-01", code: "DIV-CTG", nameEn: "Chattogram Divisional Office", nameBn: "চট্টগ্রাম বিভাগীয় কার্যালয়", parentOfficeId: "OFF-HQ-01", officeType: "DIRECTORATE_DEPARTMENT", division: "Chattogram", district: "Chattogram", houseRentTier: "CITY_CORP_DIV", headOfficerName: "Mahbubul Alam", active: true },
      { id: "OFF-RAJ-01", code: "REG-RAJ", nameEn: "Rajshahi Regional Office", nameBn: "রাজশাহী আঞ্চলিক কার্যালয়", parentOfficeId: "OFF-HQ-01", officeType: "DIRECTORATE_DEPARTMENT", division: "Rajshahi", district: "Rajshahi", houseRentTier: "DISTRICT_OTHER", headOfficerName: "Kamrul Hasan", active: true },
      { id: "OFF-CHT-01", code: "CHT-RGM", nameEn: "Rangamati Hill District Unit (CHT)", nameBn: "রাঙ্গামাটি পার্বত্য জেলা ইউনিট", parentOfficeId: "OFF-CTG-01", officeType: "DIRECTORATE_DEPARTMENT", division: "Chattogram", district: "Rangamati", houseRentTier: "DISTRICT_OTHER", headOfficerName: "U Khin Maung", active: true },
    ],
    posts: [
      { id: "pst-01", postCode: "PST-SEC-01", officeId: "OFF-HQ-01", wingOrBranch: "Executive", titleEn: "Secretary / Chief Oversight", titleBn: "সচিব", grade: 1, sanctionedCount: 1, filledCount: 1, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "BCS_CADRE", effectiveDate: "2018-01-01", memoNo: "EST-ORG-2018-01", status: "ACTIVE" },
      { id: "pst-02", postCode: "PST-ADS-02", officeId: "OFF-HQ-01", wingOrBranch: "Admin Wing", titleEn: "Additional Secretary", titleBn: "অতিরিক্ত সচিব", grade: 2, sanctionedCount: 2, filledCount: 1, additionalChargeCount: 1, budgetType: "REVENUE", recruitmentMode: "BCS_CADRE", effectiveDate: "2018-01-01", memoNo: "EST-ORG-2018-02", status: "ACTIVE" },
      { id: "pst-03", postCode: "PST-JS-03", officeId: "OFF-HQ-01", wingOrBranch: "Policy Wing", titleEn: "Joint Secretary", titleBn: "যুগ্ম সচিব", grade: 3, sanctionedCount: 3, filledCount: 2, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "BCS_CADRE", effectiveDate: "2018-01-01", memoNo: "EST-ORG-2018-03", status: "ACTIVE" },
      { id: "pst-04", postCode: "PST-DS-05", officeId: "OFF-HQ-01", wingOrBranch: "HR & Discipline", titleEn: "Deputy Secretary", titleBn: "উপসচিব", grade: 5, sanctionedCount: 4, filledCount: 3, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "BCS_CADRE", effectiveDate: "2019-07-01", memoNo: "EST-ORG-2019-05", status: "ACTIVE" },
      { id: "pst-05", postCode: "PST-SAS-06", officeId: "OFF-HQ-01", wingOrBranch: "Establishment", titleEn: "Senior Assistant Secretary", titleBn: "সিনিয়র সহকারী সচিব", grade: 6, sanctionedCount: 5, filledCount: 4, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "BCS_CADRE", effectiveDate: "2020-01-01", memoNo: "EST-ORG-2020-06", status: "ACTIVE" },
      { id: "pst-06", postCode: "PST-AS-09", officeId: "OFF-RAJ-01", wingOrBranch: "Field Admin", titleEn: "Assistant Secretary", titleBn: "সহকারী সচিব", grade: 9, sanctionedCount: 4, filledCount: 4, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "BCS_CADRE", effectiveDate: "2021-01-01", memoNo: "EST-ORG-2021-09", status: "ACTIVE" },
      { id: "pst-07", postCode: "PST-AO-10", officeId: "OFF-CTG-01", wingOrBranch: "General", titleEn: "Administrative Officer", titleBn: "প্রশাসনিক কর্মকর্তা", grade: 10, sanctionedCount: 4, filledCount: 3, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "NON_CADRE_PSC", effectiveDate: "2021-06-01", memoNo: "EST-ORG-2021-10", status: "ACTIVE" },
      { id: "pst-08", postCode: "PST-FI-11", officeId: "OFF-CHT-01", wingOrBranch: "Field Unit", titleEn: "Field Inspector", titleBn: "মাঠ পরিদর্শক", grade: 11, sanctionedCount: 3, filledCount: 3, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "DEPARTMENTAL", effectiveDate: "2022-01-01", memoNo: "EST-ORG-2022-11", status: "ACTIVE" },
      { id: "pst-09", postCode: "PST-UDA-13", officeId: "OFF-HQ-01", wingOrBranch: "Record Room", titleEn: "Upper Division Assistant", titleBn: "উচ্চমান সহকারী", grade: 13, sanctionedCount: 4, filledCount: 4, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "DIRECT", effectiveDate: "2022-01-01", memoNo: "EST-ORG-2022-13", status: "ACTIVE" },
      { id: "pst-10", postCode: "PST-OSS-20", officeId: "OFF-HQ-01", wingOrBranch: "Support", titleEn: "Office Support Staff", titleBn: "অফিস সহায়ক", grade: 20, sanctionedCount: 5, filledCount: 5, additionalChargeCount: 0, budgetType: "REVENUE", recruitmentMode: "DIRECT", effectiveDate: "2022-01-01", memoNo: "EST-ORG-2022-20", status: "ACTIVE" },
    ],
    postChangeOrders: [
      { id: "pco-01", orderNo: "PCO-2026-001", officeId: "OFF-HQ-01", postTitle: "Cyber Security Analyst", grade: 9, changeType: "CREATION", countDelta: 2, effectiveDate: "2027-01-01", memoNo: "EST-CRE-2026-114", status: "APPROVED" },
    ],
    employees,
    serviceBook: [
      { id: "sb-01", employeeId: "emp-004", entryDate: "2015-07-01", entryType: "APPOINTMENT", memoNo: "EST-APP-2015-41", descriptionEn: "Joined as Assistant Secretary (Grade 9).", verifiedBy: "Tahmid Afsar Shapno" },
      { id: "sb-02", employeeId: "emp-004", entryDate: "2017-07-01", entryType: "CONFIRMATION", memoNo: "EST-CNF-2017-88", descriptionEn: "Confirmed after FTC P-62 & Departmental Exam pass.", verifiedBy: "Dr. Ashraful Haque" },
      { id: "sb-03", employeeId: "emp-004", entryDate: "2024-09-10", entryType: "PROMOTION", memoNo: "EST-PRO-2024-210", descriptionEn: "Promoted to Deputy Secretary (Grade 5).", verifiedBy: "Tahmid Afsar Shapno" },
    ],
    assetDeclarations: [
      { id: "ad-01", employeeId: "emp-004", employeeCode: "GOV-2026-0004", employeeName: "Farhana Rahman", fiscalYear: "2025-26", immovableValueBdt: 4_500_000, movableValueBdt: 1_200_000, liabilitiesBdt: 800_000, submittedAt: "2026-11-20", status: "VERIFIED" },
      { id: "ad-02", employeeId: "emp-006", employeeCode: "GOV-2026-0006", employeeName: "Mahbubul Alam", fiscalYear: "2025-26", immovableValueBdt: 0, movableValueBdt: 650_000, liabilitiesBdt: 0, submittedAt: "2026-12-10", status: "SUBMITTED" },
      { id: "ad-03", employeeId: "emp-013", employeeCode: "GOV-2026-0013", employeeName: "Mizanur Rahman", fiscalYear: "2025-26", immovableValueBdt: 0, movableValueBdt: 0, liabilitiesBdt: 0, submittedAt: "", status: "OVERDUE" },
    ],
    trainings: [
      { id: "tr-01", employeeId: "emp-004", employeeName: "Farhana Rahman", title: "Foundation Training Course (FTC)", institute: "BPATC, Savar", locationType: "DOMESTIC", isMandatoryFtc: true, startDate: "2016-01-10", endDate: "2016-07-08", status: "COMPLETED" },
      { id: "tr-02", employeeId: "emp-007", employeeName: "Ananya Chakraborty", title: "Digital Public Governance Executive Program", institute: "LKY School, Singapore", locationType: "FOREIGN", isMandatoryFtc: false, startDate: "2027-02-01", endDate: "2027-02-14", foreignGoMemoNo: "GO-TRN-2026-409", status: "NOMINATED" },
    ],
    circulars: [
      { id: "cir-01", circularNo: "REC-2026-001", postId: "pst-07", postTitle: "Administrative Officer", grade: 10, vacancies: 2, recruitmentAuthority: "PSC", publishDate: "2026-11-01", closingDate: "2026-12-15", quotaSplitSummary: "93% Merit / 5% FF / 1% Ethnic / 1% Challenged", applicantsCount: 412, status: "INTERVIEW" },
      { id: "cir-02", circularNo: "REC-2026-002", postId: "pst-09", postTitle: "Upper Division Assistant", grade: 13, vacancies: 3, recruitmentAuthority: "MINISTRY_COMMITTEE", publishDate: "2026-12-10", closingDate: "2027-01-15", quotaSplitSummary: "93% Merit / 5% FF / 1% Ethnic / 1% Challenged", applicantsCount: 185, status: "PUBLISHED" },
    ],
    candidates: [
      { id: "cnd-01", circularId: "cir-01", rollNo: "100452", name: "Ariful Haque", nid: "1996269011223", dob: "1996-05-12", mobile: "01715-009911", quotaCode: "MERIT", writtenMarks: 78, vivaMarks: 16, totalMarks: 94, meritPosition: 1, policeVerification: "CLEARED", medicalFit: "FIT", status: "SELECTED" },
      { id: "cnd-02", circularId: "cir-01", rollNo: "100819", name: "Farzana Yasmin", nid: "1997269044556", dob: "1997-08-22", mobile: "01812-334499", quotaCode: "FF_CHILDREN", writtenMarks: 72, vivaMarks: 15, totalMarks: 87, meritPosition: 2, policeVerification: "PENDING", medicalFit: "FIT", status: "SHORTLISTED" },
    ],
    postingOrders: [
      { id: "po-01", memoNo: "TRN-2026-204", employeeId: "emp-006", employeeCode: "GOV-2026-0006", employeeName: "Mahbubul Alam", fromOfficeId: "OFF-HQ-01", toOfficeId: "OFF-CTG-01", toPostTitle: "Senior Assistant Secretary", transferType: "ADMINISTRATIVE", effectiveDate: "2026-12-20", joiningTimeDays: 7, taDaApplicable: true, remarks: "Standard rotational transfer; LPC issued.", initiatedBy: "Farhana Rahman", status: "LPC_ISSUED" },
      { id: "po-02", memoNo: "TRN-2026-219", employeeId: "emp-009", employeeCode: "GOV-2026-0009", employeeName: "Nusrat Jahan", fromOfficeId: "OFF-HQ-01", toOfficeId: "OFF-RAJ-01", toPostTitle: "Assistant Secretary", transferType: "REQUEST", effectiveDate: "2027-01-10", joiningTimeDays: 7, taDaApplicable: false, remarks: "Own request posting.", initiatedBy: "Farhana Rahman", status: "PENDING_APPROVAL" },
    ],
    lpcRecords: [
      { id: "lpc-01", lpcTrackingNo: "LPC-2026-00412", postingOrderId: "po-01", employeeId: "emp-006", employeeCode: "GOV-2026-0006", employeeName: "Mahbubul Alam", releasingOfficeId: "OFF-HQ-01", receivingOfficeId: "OFF-CTG-01", releaseDate: "2026-12-22", lastPaidMonth: "Nov 2026", basicPayAtRelease: 38000, nextIncrementDate: "2027-07-01", gpfAccountNo: "GPF-DHK-40006", gpfBalance: 920_000, earnedLeaveFullDays: 125, activeLoanBalanceBdt: 0, assetClearanceChecked: true, status: "ISSUED_AWAITING_JOIN" },
    ],
    specialAssignments: [
      { id: "sa-01", employeeId: "emp-023", employeeName: "Tanvir Hossain", assignmentType: "DEPUTATION", hostOrganization: "Digital Governance Project (Phase II)", startDate: "2025-07-01", endDate: "2027-06-30", retainLien: true, salaryPayingOffice: "HOST", chargeAllowanceMonthlyBdt: 0, lscAmountBdt: 5200, pcAmountBdt: 6100, contributionBearingEntity: "Project Budget", goMemoNo: "GO-DEP-2025-88", status: "ACTIVE" },
      { id: "sa-02", employeeId: "emp-003", employeeName: "Nazmul Karim", assignmentType: "ADDITIONAL_CHARGE", hostOrganization: "Policy Wing (Additional)", startDate: "2026-10-01", endDate: "2027-03-31", retainLien: true, salaryPayingOffice: "PARENT", chargeAllowanceMonthlyBdt: 1500, lscAmountBdt: 0, pcAmountBdt: 0, contributionBearingEntity: "Revenue Budget", goMemoNo: "GO-CHG-2026-119", status: "ACTIVE" },
    ],
    leaveApps: [
      { id: "lv-01", appNo: "LV-2026-001", employeeId: "emp-004", employeeCode: "GOV-2026-0004", employeeName: "Farhana Rahman", leaveType: "EARNED_FULL", isExBangladesh: true, destinationCountry: "Malaysia", passportNo: "A04512988", passportExpiry: "2031-05-10", goConditionsAccepted: true, fromDate: "2027-01-12", toDate: "2027-01-21", totalDays: 10, convertHalfToFullMedical: false, reason: "Family medical visit", relievingOfficerName: "Nazmul Karim", initiatedBy: "Farhana Rahman", memoNo: "GO-EXBD-2026-77", status: "PENDING", createdAt: "2026-12-22" },
      { id: "lv-02", appNo: "LV-2026-002", employeeId: "emp-008", employeeCode: "GOV-2026-0008", employeeName: "Kamrul Hasan", leaveType: "RECREATION", isExBangladesh: false, goConditionsAccepted: false, fromDate: "2027-01-05", toDate: "2027-01-19", totalDays: 15, convertHalfToFullMedical: false, reason: "3-year Rest & Recreation Leave", relievingOfficerName: "Nusrat Jahan", initiatedBy: "Kamrul Hasan", status: "PENDING", createdAt: "2026-12-24" },
      { id: "lv-03", appNo: "LV-2026-003", employeeId: "emp-014", employeeCode: "GOV-2026-0014", employeeName: "U Khin Maung", leaveType: "CASUAL", isExBangladesh: false, goConditionsAccepted: false, fromDate: "2026-12-29", toDate: "2027-01-02", totalDays: 5, convertHalfToFullMedical: false, reason: "Personal family work (CHT)", initiatedBy: "U Khin Maung", status: "APPROVED", createdAt: "2026-12-20" },
    ],
    passportNocs: [
      { id: "noc-01", memoNo: "NOC-2026-044", employeeId: "emp-007", employeeCode: "GOV-2026-0007", employeeName: "Ananya Chakraborty", fatherName: "Subrata Chakraborty", motherName: "Mita Chakraborty", nocPurpose: "OFFICIAL", passportType: "OFFICIAL", validUntil: "2027-06-25", status: "ISSUED", createdAt: "2026-12-25" },
    ],
    attendance: [
      { id: "att-01", employeeId: "emp-001", employeeName: HRMIS_MAIN_USER.name, officeId: "OFF-HQ-01", date: "2026-12-28", checkIn: "08:52 AM", checkOut: "05:05 PM", status: "PRESENT" },
      { id: "att-02", employeeId: "emp-004", employeeName: "Farhana Rahman", officeId: "OFF-HQ-01", date: "2026-12-28", checkIn: "09:01 AM", status: "PRESENT" },
      { id: "att-03", employeeId: "emp-009", employeeName: "Nusrat Jahan", officeId: "OFF-HQ-01", date: "2026-12-28", checkIn: "09:42 AM", status: "LATE", correctionRequested: true, correctionNote: "Attended traffic-delayed Secretariat meeting." },
      { id: "att-04", employeeId: "emp-014", employeeName: "U Khin Maung", officeId: "OFF-CHT-01", date: "2026-12-28", status: "ON_LEAVE" },
    ],
    acrRecords: [
      { id: "acr-01", assessmentYear: "2025", employeeId: "emp-008", employeeCode: "GOV-2026-0008", employeeName: "Kamrul Hasan", reportingOfficerId: "emp-004", reportingOfficerName: "Farhana Rahman", countersigningOfficerId: "emp-003", countersigningOfficerName: "Nazmul Karim", scoreNumeric: 92, overallGrade: "Outstanding", integrityRemarks: "Satisfactory & upright", hasAdverseRemark: false, status: "FINALIZED" },
      { id: "acr-02", assessmentYear: "2025", employeeId: "emp-013", employeeCode: "GOV-2026-0013", employeeName: "Mizanur Rahman", reportingOfficerId: "emp-008", reportingOfficerName: "Kamrul Hasan", countersigningOfficerId: "emp-003", countersigningOfficerName: "Nazmul Karim", scoreNumeric: 54, overallGrade: "Below Average", integrityRemarks: "Pending inquiry review", hasAdverseRemark: true, adverseCommunicatedDate: "2026-11-15", employeeRepresentation: "Requested reconsideration after inquiry.", status: "COUNTERSIGN_PENDING" },
    ],
    promotions: [
      { id: "pro-01", proposalNo: "DPC-2026-001", employeeId: "emp-008", employeeCode: "GOV-2026-0008", employeeName: "Kamrul Hasan", fromGrade: 9, toGrade: 6, targetPostTitle: "Senior Assistant Secretary", serviceYears: 11, ftcPassed: true, acrThresholdMet: true, noActiveMajorProceeding: true, dpcMeetingDate: "2027-01-18", recommendation: "RECOMMENDED", status: "DPC_PENDING" },
    ],
    proxyDelegations: [
      { id: "px-01", principalOfficerName: "Farhana Rahman", delegateOfficerName: "Nazmul Karim", workflowScopes: ["Leave", "Transfer", "ACR"], fromDate: "2027-01-12", toDate: "2027-01-21", reason: "Ex-Bangladesh Leave", officeOrderMemoNo: "EST-PRX-2026-12", isActive: true },
    ],
    holidays: [
      { id: "hol-01", date: "2026-12-16", nameEn: "Victory Day", nameBn: "বিজয় দিবস", type: "PUBLIC" },
      { id: "hol-02", date: "2026-12-25", nameEn: "Christmas Day", nameBn: "বড়দিন", type: "PUBLIC" },
      { id: "hol-03", date: "2027-02-21", nameEn: "Language Martyrs' Day", nameBn: "শহীদ দিবস", type: "PUBLIC" },
      { id: "hol-04", date: "2027-03-26", nameEn: "Independence Day", nameBn: "স্বাধীনতা দিবস", type: "PUBLIC" },
      { id: "hol-05", date: "2027-04-14", nameEn: "Pohela Boishakh", nameBn: "পহেলা বৈশাখ", type: "PUBLIC" },
      { id: "hol-06", date: "2027-05-01", nameEn: "May Day", nameBn: "মে দিবস", type: "PUBLIC" },
    ],
    payFixations: [
      { id: "pf-01", fixationNo: "FIX-2026-001", employeeId: "emp-004", employeeCode: "GOV-2026-0004", employeeName: "Farhana Rahman", reason: "PROMOTION", payScaleName: "National Pay Scale 2015", grade: 5, step: 3, previousBasicPay: 38000, newBasicPay: 45500, effectiveDate: "2024-09-10", crossFyArrear: true, arrearAmountBdt: 42000, ibasFixationRefNo: "IBAS-FIX-88412", status: "APPROVED" },
    ],
    payBills: [
      {
        id: "pb-01",
        billNo: "BILL-2026-12-HQ",
        officeId: "OFF-HQ-01",
        officeName: "Ministry HQ — Secretariat, Dhaka",
        billMonth: 12,
        billYear: 2026,
        billType: "REGULAR",
        lines: [],
        totalGrossBdt: 0,
        totalDeductionBdt: 0,
        totalNetBdt: 0,
        initiatedBy: "Sajjad Hossain",
        status: "DRAFT",
        createdAt: "2026-12-26",
      },
    ],
    payAdjustments: [
      { id: "adj-01", employeeId: "emp-003", employeeName: "Nazmul Karim", componentName: "Additional Charge Allowance", entryType: "ALLOWANCE", amountBdt: 1500, frequency: "RECURRING", startMonth: "2026-10", orderMemoNo: "GO-CHG-2026-119", remarks: "Policy Wing additional charge (capped)", status: "ACTIVE" },
      { id: "adj-02", employeeId: "emp-004", employeeName: "Farhana Rahman", componentName: "Welfare Fund", entryType: "DEDUCTION", amountBdt: 150, frequency: "RECURRING", startMonth: "2026-01", orderMemoNo: "STAT-WF-2026", remarks: "Statutory cap", status: "ACTIVE" },
    ],
    openingBalances: [
      { id: "ob-01", employeeId: "emp-001", employeeCode: "GOV-2026-0001", asOfDate: "2026-07-01", openingElFullDays: 120, openingElHalfDays: 180, openingGpfBalanceBdt: 1_250_000, activeHouseLoanBalanceBdt: 0, activeCarLoanBalanceBdt: 0, sourceFileRef: "Legacy_ServiceBook_Cutover_FY26.csv", verifiedByAccounts: true },
    ],
    gpfAdvances: [
      { id: "gpf-01", refNo: "GPF-ADV-2026-01", employeeId: "emp-022", employeeCode: "GOV-2026-0022", employeeName: "Faruk Ahmed", currentBalanceBdt: 1_850_000, withdrawalType: "NON_REFUNDABLE", purpose: "HOUSE_BUILDING", requestedAmountBdt: 800_000, installments: 0, monthlyRecoveryBdt: 0, completedAgeYears: 52, initiatedBy: "Faruk Ahmed", status: "PENDING", createdAt: "2026-12-20" },
      { id: "gpf-02", refNo: "GPF-ADV-2026-02", employeeId: "emp-008", employeeCode: "GOV-2026-0008", employeeName: "Kamrul Hasan", currentBalanceBdt: 1_010_000, withdrawalType: "REFUNDABLE", purpose: "MEDICAL", requestedAmountBdt: 250_000, installments: 25, monthlyRecoveryBdt: 10_000, completedAgeYears: 37, initiatedBy: "Kamrul Hasan", status: "APPROVED", createdAt: "2026-12-10" },
    ],
    pensionCases: [
      { id: "pen-01", caseNo: "PEN-2026-001", employeeId: "emp-005", employeeCode: "GOV-2026-0005", employeeName: "Md. Rafiqul Islam", caseType: "REGULAR_RETIREMENT", dob: "1967-12-15", retirementDate: "2027-12-15", prlStartDate: "2026-12-15", qualifyingServiceYears: 27, lastBasicPayBdt: 45500, earnedLeaveEncashMonths: 18, grossPensionBdt: 40950, netMonthlyPensionBdt: 20475, gratuityBdt: 4709250, lumpGrantBdt: 819000, immediateGrantBdt: 0, welfareFundClaimStatus: "NOT_APPLICABLE", checklistCompletedCount: 6, checklistTotalCount: 7, status: "PRL_ACTIVE" },
      { id: "pen-02", caseNo: "PEN-2026-002", employeeId: "emp-021", employeeCode: "GOV-2026-0021", employeeName: "Hasina Begum (Family Sample)", caseType: "FAMILY_PENSION_DEATH", dob: "1981-05-16", retirementDate: "2026-12-01", qualifyingServiceYears: 14, lastBasicPayBdt: 12000, earnedLeaveEncashMonths: 10, grossPensionBdt: 4320, netMonthlyPensionBdt: 4320, gratuityBdt: 0, lumpGrantBdt: 120000, immediateGrantBdt: 800_000, welfareFundClaimStatus: "PENDING", checklistCompletedCount: 4, checklistTotalCount: 7, status: "DOC_VERIFICATION" },
    ],
    proceedings: [
      { id: "dp-01", caseNo: "DP-2026-001", employeeId: "emp-013", employeeCode: "GOV-2026-0013", employeeName: "Mizanur Rahman", allegationGround: "MISCONDUCT", chargeFramingDate: "2026-10-12", showCauseIssuedDate: "2026-10-15", replyDeadline: "2026-11-01", isSuspended: true, suspensionDate: "2026-10-20", subsistenceAllowanceMonthlyBdt: 9250, inquiryOfficerId: "emp-010", inquiryOfficerName: "Adv. Sabina Yasmin", hearingDate: "2027-01-08", appealFiled: false, status: "HEARING" },
      { id: "dp-02", caseNo: "DP-2026-002", employeeId: "emp-018", employeeCode: "GOV-2026-0018", employeeName: "Rubel Mia", allegationGround: "INEFFICIENCY", chargeFramingDate: "2026-11-10", showCauseIssuedDate: "2026-11-12", replyDeadline: "2026-11-28", employeeReply: "Acknowledged delay and apologized.", isSuspended: false, subsistenceAllowanceMonthlyBdt: 0, penaltyCategory: "MINOR", specificPenalty: "CENSURE", finalOrderMemoNo: "DP-ORD-2026-19", appealFiled: false, status: "CLOSED" },
    ],
    discAppeals: [
      { id: "da-01", appealNo: "DAPP-2026-001", proceedingId: "dp-02", employeeName: "Rubel Mia", filedAt: "2026-12-18", grounds: "Requested expungement of censure citing medical emergency.", status: "FILED" },
    ],
    courtCases: [
      { id: "crt-01", refNo: "AT-2026-001", employeeName: "Mizanur Rahman", courtName: "Administrative Tribunal, Dhaka", caseNumber: "AT Case No. 312/2026", nextDate: "2027-01-28", counselName: "Solicitor Wing, HQ", summary: "Interim challenge regarding suspension date calculation.", status: "PENDING" },
    ],
    auditLogs: [
      { id: "aud-01", timestamp: "2026-12-22T11:30:00Z", actorName: "Farhana Rahman", actorRole: "SO", action: "LPC_ISSUED", entityRef: "LPC-2026-00412", category: "LPC", details: "Issued LPC (Form ATC 5A) for Mahbubul Alam — releasing office Pay Bill locked." },
      { id: "aud-02", timestamp: "2026-12-26T15:00:00Z", actorName: HRMIS_MAIN_USER.name, actorRole: "SUPER_ADMIN", action: "PAY_BILL_DRAFTED", entityRef: "BILL-2026-12-HQ", category: "PAYROLL", details: "Initialized December 2026 HQ Pay Bill with PRL split check." },
    ],
  };
};
