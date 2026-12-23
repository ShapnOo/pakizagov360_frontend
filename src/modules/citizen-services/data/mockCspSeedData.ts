import { toBanglaDate } from "@/lib/formatters/banglaDate";
import { addWorkingDays } from "../utils/slaWorkingDays";
import type {
  ApplicationStatus,
  CitizenProfile,
  CspMockDb,
  IssuedCertificate,
  PaymentRecord,
  ServiceApplication,
  ServiceCategory,
  ServiceDefinition,
} from "../types/cspTypes";

function daysAgoIso(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  return dt.toISOString().slice(0, 10);
}

const CATEGORIES: ServiceCategory[] = [
  {
    id: "cat-trade",
    code: "TRD",
    nameEn: "Trade & Business",
    nameBn: "ব্যবসা ও বাণিজ্য",
    descriptionEn: "Trade licences, renewals, and commercial approvals.",
    descriptionBn: "ট্রেড লাইসেন্স, নবায়ন ও বাণিজ্যিক অনুমোদন।",
  },
  {
    id: "cat-utility",
    code: "UTL",
    nameEn: "Utility & Connections",
    nameBn: "নাগরিক সংযোগ ও ইউটিলিটি",
    descriptionEn: "Water, sewerage, and civic utility connection services.",
    descriptionBn: "পানির সংযোগ, পয়োনিষ্কাশন ও অন্যান্য ইউটিলিটি সেবা।",
  },
  {
    id: "cat-cert",
    code: "CRT",
    nameEn: "Certificates & Identity",
    nameBn: "সনদ ও পরিচয়পত্র",
    descriptionEn: "Citizenship, character, family, and succession certificates.",
    descriptionBn: "নাগরিকত্ব, চারিত্রিক, পারিবারিক ও উত্তরাধিকার সনদ।",
  },
  {
    id: "cat-noc",
    code: "NOC",
    nameEn: "Permits & NOC",
    nameBn: "অনুমতি ও অনাপত্তিপত্র",
    descriptionEn: "Building, event, road-cutting, and operational NOCs.",
    descriptionBn: "ভবন নির্মাণ, অনুষ্ঠান, রাস্তা কাটা ও অন্যান্য অনাপত্তিপত্র।",
  },
];

const SERVICES: ServiceDefinition[] = [
  {
    id: "srv-trade-licence",
    code: "SRV-TL-01",
    nameEn: "Trade Licence (New / Renewal)",
    nameBn: "ট্রেড লাইসেন্স (নতুন / নবায়ন)",
    categoryId: "cat-trade",
    recipientTypes: ["G2B"],
    lifeEvent: "START_BUSINESS",
    descriptionEn: "Official authorization required to operate a commercial shop, firm, or enterprise within the jurisdiction.",
    descriptionBn: "অধিক্ষেত্রের মধ্যে দোকান, প্রতিষ্ঠান বা ব্যবসা পরিচালনার জন্য সরকারি অনুমতিপত্র।",
    eligibilityRulesEn: [
      "Valid commercial holding / rental agreement inside the service area",
      "Applicant must hold a valid 10 or 17-digit NID or Birth Registration",
      "Valid 12-digit e-TIN certificate required for corporate entities",
    ],
    eligibilityRulesBn: [
      "সেবা এলাকার মধ্যে বৈধ বাণিজ্যিক হোল্ডিং বা ভাড়ার চুক্তিপত্র থাকতে হবে",
      "আবেদনকারীর বৈধ ১০/১৭ ডিজিটের এনআইডি থাকতে হবে",
      "কোম্পানির ক্ষেত্রে বৈধ ১২-ডিজিটের ই-টিআইএন আবশ্যক",
    ],
    feeType: "FORMULA",
    baseFee: 1500,
    vatPercent: 15,
    signboardTaxPerSqft: 80,
    paymentTiming: "AT_APPLICATION",
    slaWorkingDays: 5,
    pauseSlaOnQuery: true,
    inspectionRequired: true,
    validityMonths: 12,
    customFields: [
      { id: "cf-tl-1", key: "businessNameEn", labelEn: "Business Name (English)", labelBn: "প্রতিষ্ঠানের নাম (ইংরেজি)", type: "text", required: true, placeholderEn: "e.g. Padma Enterprise" },
      { id: "cf-tl-2", key: "businessNameBn", labelEn: "Business Name (Bangla)", labelBn: "প্রতিষ্ঠানের নাম (বাংলা)", type: "text", required: true, placeholderBn: "যেমন: পদ্মা এন্টারপ্রাইজ" },
      {
        id: "cf-tl-3",
        key: "ownershipType",
        labelEn: "Ownership Type",
        labelBn: "মালিকানার ধরন",
        type: "select",
        required: true,
        options: [
          { value: "PROPRIETORSHIP", labelEn: "Sole Proprietorship", labelBn: "একক মালিকানা" },
          { value: "PARTNERSHIP", labelEn: "Partnership", labelBn: "অংশীদারি" },
          { value: "COMPANY", labelEn: "Limited Company", labelBn: "লিমিটেড কোম্পানি" },
        ],
      },
      { id: "cf-tl-4", key: "shopSizeSqft", labelEn: "Shop / Office Area (sq.ft)", labelBn: "দোকান / অফিসের আয়তন (বর্গফুট)", type: "number", required: true, placeholderEn: "400" },
      { id: "cf-tl-5", key: "signboardSizeSqft", labelEn: "Signboard Size (sq.ft)", labelBn: "সাইনবোর্ডের আকার (বর্গফুট)", type: "number", required: false, placeholderEn: "20" },
      { id: "cf-tl-6", key: "tinNumber", labelEn: "e-TIN Number", labelBn: "ই-টিআইএন নম্বর", type: "text", required: true, placeholderEn: "12-digit TIN" },
    ],
    documentChecklist: [
      { id: "doc-tl-1", nameEn: "Applicant NID Copy", nameBn: "আবেদনকারীর এনআইডি কপি", required: true, allowedTypes: "PDF/JPG ≤ 2MB", maxSizeMb: 2, whereToGetEn: "Election Commission / Vault", whereToGetBn: "নির্বাচন কমিশন / ভল্ট" },
      { id: "doc-tl-2", nameEn: "Rental Agreement / Holding Tax Receipt", nameBn: "ভাড়ার চুক্তি / হোল্ডিং ট্যাক্স রসিদ", required: true, allowedTypes: "PDF/JPG ≤ 5MB", maxSizeMb: 5, whereToGetEn: "Landlord / Revenue Section", whereToGetBn: "বাড়ির মালিক / রাজস্ব শাখা" },
      { id: "doc-tl-3", nameEn: "Passport Size Photo", nameBn: "পাসপোর্ট সাইজের ছবি", required: true, allowedTypes: "JPG/PNG ≤ 1MB", maxSizeMb: 1, whereToGetEn: "Personal Vault", whereToGetBn: "ব্যক্তিগত ভল্ট" },
      { id: "doc-tl-4", nameEn: "e-TIN Certificate", nameBn: "ই-টিআইএন সনদ", required: false, allowedTypes: "PDF ≤ 2MB", maxSizeMb: 2, whereToGetEn: "NBR e-TIN Portal", whereToGetBn: "এনবিআর ই-টিআইএন পোর্টাল" },
    ],
    charter: {
      serviceId: "srv-trade-licence",
      deliveryMethodEn: "Online Portal / Assisted Counter (UDC)",
      deliveryMethodBn: "অনলাইন পোর্টাল / সহায়তা কাউন্টার (ইউডিসি)",
      requiredDocsAndSourceEn: "NID Copy, Holding Tax/Rental Deed, Photo, e-TIN (Vault / Revenue Office)",
      requiredDocsAndSourceBn: "এনআইডি কপি, ভাড়ার চুক্তি/হোল্ডিং রসিদ, ছবি, ই-টিআইএন",
      feeAndPaymentMethodEn: "BDT 1,500 base + Signboard Tax + 15% VAT (ekPay / A-Challan / Counter)",
      feeAndPaymentMethodBn: "১,৫০০ টাকা মূল ফি + সাইনবোর্ড কর + ১৫% ভ্যাট (একপে / এ-চালান)",
      timeLimitTextEn: "5 Working Days (excluding Fri/Sat)",
      timeLimitTextBn: "৫ কার্যদিবস (শুক্র/শনি ব্যতীত)",
      responsibleOfficerName: "Md. Kamrul Hasan",
      designationEn: "Senior Assistant Secretary (Licensing)",
      designationBn: "সিনিয়র সহকারী সচিব (লাইসেন্সিং)",
      phone: "02-9551234",
      email: "licensing@gov360.gov.bd",
      grievanceContact: "GRS Focal Point — Joint Secretary (Admin), Ext. 201",
    },
    status: "ACTIVE",
    effectiveFrom: "2026-01-01",
  },
  {
    id: "srv-water-connection",
    code: "SRV-WC-02",
    nameEn: "New Water Connection",
    nameBn: "নতুন পানির সংযোগ",
    categoryId: "cat-utility",
    recipientTypes: ["G2C", "G2B"],
    lifeEvent: "BUILD_HOME",
    descriptionEn: "Residential or commercial piped water supply connection including site inspection and two-stage Demand Note billing.",
    descriptionBn: "আবাসিক বা বাণিজ্যিক ভবনে পাইপলাইনে পানি সরবরাহ সংযোগ (মাঠ পরিদর্শন ও দাবিনামাসহ)।",
    eligibilityRulesEn: [
      "Approved building plan or valid property ownership deed",
      "No overdue holding tax on the target property",
    ],
    eligibilityRulesBn: [
      "অনুমোদিত ভবন নকশা বা বৈধ মালিকানা দলিল থাকতে হবে",
      "সংশ্লিষ্ট হোল্ডিংয়ে কোনো বকেয়া কর থাকা যাবে না",
    ],
    feeType: "DEMAND_NOTE",
    baseFee: 500,
    vatPercent: 15,
    paymentTiming: "POST_VERIFICATION",
    slaWorkingDays: 10,
    pauseSlaOnQuery: true,
    inspectionRequired: true,
    customFields: [
      {
        id: "cf-wc-1",
        key: "connectionType",
        labelEn: "Connection Type",
        labelBn: "সংযোগের ধরন",
        type: "select",
        required: true,
        options: [
          { value: "RESIDENTIAL", labelEn: "Residential", labelBn: "আবাসিক" },
          { value: "COMMERCIAL", labelEn: "Commercial", labelBn: "বাণিজ্যিক" },
          { value: "INDUSTRIAL", labelEn: "Industrial", labelBn: "শিল্প" },
        ],
      },
      { id: "cf-wc-2", key: "holdingNo", labelEn: "Holding Number", labelBn: "হোল্ডিং নম্বর", type: "text", required: true, placeholderEn: "e.g. 42/A" },
      { id: "cf-wc-3", key: "floorsOrFlats", labelEn: "Total Floors / Flats", labelBn: "মোট তলা / ফ্ল্যাট সংখ্যা", type: "number", required: true, placeholderEn: "4" },
      { id: "cf-wc-4", key: "roadCuttingNeeded", labelEn: "Road Cutting Required?", labelBn: "রাস্তা কাটার প্রয়োজন আছে?", type: "checkbox", required: false },
    ],
    documentChecklist: [
      { id: "doc-wc-1", nameEn: "NID Copy", nameBn: "এনআইডি কপি", required: true, allowedTypes: "PDF/JPG ≤ 2MB", maxSizeMb: 2 },
      { id: "doc-wc-2", nameEn: "Property Ownership Deed / Mutation", nameBn: "মালিকানা দলিল / নামজারি খতিয়ান", required: true, allowedTypes: "PDF ≤ 5MB", maxSizeMb: 5 },
      { id: "doc-wc-3", nameEn: "Approved Building Plan", nameBn: "অনুমোদিত ভবনের নকশা", required: true, allowedTypes: "PDF ≤ 5MB", maxSizeMb: 5 },
    ],
    charter: {
      serviceId: "srv-water-connection",
      deliveryMethodEn: "Online + Field Inspection + Demand Note",
      deliveryMethodBn: "অনলাইন + মাঠ পরিদর্শন + দাবিনামা",
      requiredDocsAndSourceEn: "NID, Ownership Deed, Building Plan (AC Land / RAJUK)",
      requiredDocsAndSourceBn: "এনআইডি, মালিকানা দলিল, ভবনের নকশা",
      feeAndPaymentMethodEn: "Stage 1: BDT 500 + Stage 2 Demand Note after inspection (ekPay / A-Challan)",
      feeAndPaymentMethodBn: "ধাপ ১: ৫০০ টাকা + পরিদর্শন শেষে দাবিনামা (একপে / এ-চালান)",
      timeLimitTextEn: "10 Working Days (excluding Fri/Sat)",
      timeLimitTextBn: "১০ কার্যদিবস (শুক্র/শনি ব্যতীত)",
      responsibleOfficerName: "Engr. Ashraful Alam",
      designationEn: "Assistant Engineer (Water)",
      designationBn: "সহকারী প্রকৌশলী (পানি)",
      phone: "02-9551290",
      email: "water@gov360.gov.bd",
      grievanceContact: "GRS Focal Point — Executive Engineer, Ext. 310",
    },
    status: "ACTIVE",
    effectiveFrom: "2026-01-01",
  },
  {
    id: "srv-certificate",
    code: "SRV-CT-03",
    nameEn: "Citizenship / Character / Family Certificate",
    nameBn: "নাগরিকত্ব / চারিত্রিক / পারিবারিক সনদ",
    categoryId: "cat-cert",
    recipientTypes: ["G2C"],
    lifeEvent: "FAMILY_CERT",
    descriptionEn: "Official identity, character, or family membership certificate with QR verification.",
    descriptionBn: "কিউআর কোড যাচাইযোগ্য সরকারি নাগরিকত্ব, চারিত্রিক অথবা পারিবারিক সনদ।",
    eligibilityRulesEn: [
      "Permanent or verified resident of the selected Ward",
      "Valid NID or Birth Registration certificate",
    ],
    eligibilityRulesBn: [
      "সংশ্লিষ্ট ওয়ার্ডের স্থায়ী বা যাচাইকৃত বাসিন্দা হতে হবে",
      "বৈধ এনআইডি বা জন্ম নিবন্ধন সনদ থাকতে হবে",
    ],
    feeType: "FIXED",
    baseFee: 50,
    vatPercent: 0,
    paymentTiming: "AT_APPLICATION",
    slaWorkingDays: 3,
    pauseSlaOnQuery: true,
    inspectionRequired: false,
    validityMonths: 6,
    customFields: [
      {
        id: "cf-ct-1",
        key: "certificateType",
        labelEn: "Certificate Type",
        labelBn: "সনদের ধরন",
        type: "select",
        required: true,
        options: [
          { value: "CITIZENSHIP", labelEn: "Citizenship Certificate", labelBn: "নাগরিকত্ব সনদ" },
          { value: "CHARACTER", labelEn: "Character Certificate", labelBn: "চারিত্রিক সনদ" },
          { value: "FAMILY", labelEn: "Family Certificate", labelBn: "পারিবারিক সনদ" },
        ],
      },
      { id: "cf-ct-2", key: "guardianName", labelEn: "Father / Mother / Spouse Name", labelBn: "পিতা / মাতা / স্বামীর নাম", type: "text", required: true },
      { id: "cf-ct-3", key: "purposeType", labelEn: "Purpose", labelBn: "উদ্দেশ্য", type: "select", required: true, options: [
        { value: "JOB", labelEn: "Job Application", labelBn: "চাকরি" },
        { value: "ADMISSION", labelEn: "Academic Admission", labelBn: "ভর্তি" },
        { value: "BANK", labelEn: "Banking / Financial", labelBn: "ব্যাংকিং" },
        { value: "OTHER", labelEn: "Other", labelBn: "অন্যান্য" },
      ]},
    ],
    documentChecklist: [
      { id: "doc-ct-1", nameEn: "NID / Birth Certificate", nameBn: "এনআইডি / জন্ম নিবন্ধন", required: true, allowedTypes: "PDF/JPG ≤ 2MB", maxSizeMb: 2 },
      { id: "doc-ct-2", nameEn: "Passport Size Photo", nameBn: "পাসপোর্ট সাইজের ছবি", required: true, allowedTypes: "JPG/PNG ≤ 1MB", maxSizeMb: 1 },
    ],
    charter: {
      serviceId: "srv-certificate",
      deliveryMethodEn: "Online QR PDF / Ward Counter",
      deliveryMethodBn: "অনলাইন কিউআর পিডিএফ / ওয়ার্ড কাউন্টার",
      requiredDocsAndSourceEn: "NID / Birth Reg, Photo (Personal Vault)",
      requiredDocsAndSourceBn: "এনআইডি / জন্ম নিবন্ধন, ছবি",
      feeAndPaymentMethodEn: "BDT 50 Fixed (ekPay / Counter Cash)",
      feeAndPaymentMethodBn: "৫০ টাকা নির্ধারিত (একপে / কাউন্টার নগদ)",
      timeLimitTextEn: "3 Working Days (excluding Fri/Sat)",
      timeLimitTextBn: "৩ কার্যদিবস (শুক্র/শনি ব্যতীত)",
      responsibleOfficerName: "Tahmid Afsar Shapno",
      designationEn: "Section Officer (Civil Registry)",
      designationBn: "শাখা কর্মকর্তা (সিভিল রেজিস্ট্রি)",
      phone: "02-9551100",
      email: "registry@gov360.gov.bd",
      grievanceContact: "GRS Focal Point — Deputy Secretary, Ext. 104",
    },
    status: "ACTIVE",
    effectiveFrom: "2026-01-01",
  },
  {
    id: "srv-noc",
    code: "SRV-NC-04",
    nameEn: "No Objection Certificate (NOC)",
    nameBn: "অনাপত্তিপত্র (NOC)",
    categoryId: "cat-noc",
    recipientTypes: ["G2C", "G2B", "G2G"],
    lifeEvent: "PERMITS_NOC",
    descriptionEn: "Formal No Objection Certificate for building projects, public events, road cutting, or official clearances.",
    descriptionBn: "ভবন নির্মাণ, অনুষ্ঠান, রাস্তা কাটা বা দাপ্তরিক প্রয়োজনে সরকারি অনাপত্তিপত্র।",
    eligibilityRulesEn: [
      "Detailed project/event location & safety plan required",
      "At least 7 working days prior notice for public events",
    ],
    eligibilityRulesBn: [
      "প্রকল্প বা অনুষ্ঠানের বিস্তারিত স্থান ও নিরাপত্তা পরিকল্পনা দিতে হবে",
      "অনুষ্ঠানের ক্ষেত্রে ন্যূনতম ৭ কার্যদিবস পূর্বে আবেদন করতে হবে",
    ],
    feeType: "FIXED",
    baseFee: 1000,
    vatPercent: 15,
    paymentTiming: "AT_APPLICATION",
    slaWorkingDays: 7,
    pauseSlaOnQuery: true,
    inspectionRequired: true,
    validityMonths: 12,
    customFields: [
      {
        id: "cf-nc-2",
        key: "presentAddress",
        labelEn: "Present Address",
        labelBn: "বর্তমান ঠিকানা",
        type: "textarea",
        required: true,
        colSpan: 12,
      },
      {
        id: "cf-nc-3",
        key: "nidOrBrn",
        labelEn: "NID / Birth Registration Number",
        labelBn: "জাতীয় পরিচয়পত্র/জন্ম নিবন্ধন নম্বর",
        type: "digit_boxes",
        required: true,
        colSpan: 12,
        inputStyle: "boxes",
        boxCount: 17,
      },
      {
        id: "cf-nc-4",
        key: "retirementDate",
        labelEn: "Retirement Date (DDMMYYYY)",
        labelBn: "অবসর গ্রহণের তারিখ",
        type: "digit_boxes",
        required: false,
        colSpan: 12,
        inputStyle: "boxes",
        boxCount: 8,
      },
      {
        id: "cf-nc-5",
        key: "familyMembers",
        labelEn: "Applicant's Family Members Details (for dependent spouse & minor children under 15)",
        labelBn: "আবেদনকারীর পরিবারবর্গের বিবরণ (নির্ভরশীল স্বামী/স্ত্রী এবং ১৫ বছরের নীচে অপ্রাপ্তবয়স্ক সন্তানদের পাসপোর্ট করার ক্ষেত্রে প্রযোজ্য)",
        type: "table",
        required: false,
        colSpan: 12,
        tableRows: 2,
        tableColumns: [
          { id: "col-sl", labelEn: "SL", labelBn: "ক্রমিক নং", type: "text" },
          { id: "col-name", labelEn: "Name", labelBn: "নাম", type: "text" },
          { id: "col-rel", labelEn: "Relation (Tick)", labelBn: "সম্পর্ক (টিক দিন)", type: "text" },
          { id: "col-dob", labelEn: "Date of Birth", labelBn: "জন্ম তারিখ", type: "date" },
          { id: "col-nid", labelEn: "NID / Birth Reg No", labelBn: "জাতীয় পরিচয়পত্র/জন্ম নিবন্ধন সনদ নম্বর", type: "text" },
        ],
      },
    ],
    formLayout: {
      govTitleEn: "No Objection Certificate (NOC)",
      govTitleBn: "অনাপত্তি সনদ (NOC)",
      officeNameEn: "(Name of Ministry / Division / Office)",
      officeNameBn: "(মন্ত্রণালয়/বিভাগ/কার্যালয়-এর নাম)",
      formTitleEn: "",
      formTitleBn: "",
      websiteUrl: "www.gov360.gov.bd",
      showLogo: true,
      showPhotoBox: false,
      showApplicantSection: false,
      showDocumentsSection: false,
      showDeclaration: false,
      declarationEn: "",
      declarationBn: "",
      leftSignLabelEn: "Date",
      leftSignLabelBn: "তারিখ",
      rightSignLabelEn: "Authorized Officer",
      rightSignLabelBn: "অনুমোদিত কর্মকর্তা",
      accentColor: "slate",
      borderStyle: "bold",
      fontDensity: "standard",
      numberFormat: "bn",
      showFieldNumbers: true,
      showMemoBar: true,
      memoLabelEn: "Memo No:",
      memoLabelBn: "স্মারক নং-",
      memoDefaultValue: "",
      showSubjectLine: true,
      subjectTextEn: "No Objection Certificate (NOC) for Passport Issuance.",
      subjectTextBn: "জনাব .................................. পিতা/স্বামী .................................. এর পাসপোর্ট করার জন্য অনাপত্তি প্রদান।",
      showIntroParagraph: true,
      introParagraphEn:
        "This is to certify that the applicant is employed permanently/temporarily at this office (Official ID: ..................) as ................... His/her passport application is forwarded herewith for necessary action. Police verification has been completed/not completed earlier and there is no adverse information against him/her.",
      introParagraphBn:
        "জনাব ..................................; .................................. কার্যালয়ে স্থায়ী/অস্থায়ী ভিত্তিতে (প্রযোজ্য ক্ষেত্রে দাপ্তরিক পরিচিতি নম্বর ..........................), .......................... পদে নিযুক্ত আছেন। তার পাসপোর্টের আবেদনপত্র প্রয়োজনীয় ব্যবস্থা গ্রহণের জন্য এর সঙ্গে প্রেরণ করা হ'ল। পুলিশ বিভাগের মাধ্যমে ইতোপূর্বে তার পূর্ব পরিচয় ও চরিত্র প্রতিপাদিত হয়েছে/হয়নি এবং তার বিরুদ্ধে বিরূপ কোন তথ্য নেই।",
      clauses: [
        {
          id: "noc-cl-6",
          textEn: "The applicant/applicants is/are citizen(s) of Bangladesh. There is no objection to issuing passport(s).",
          textBn: "আবেদনকারী/আবেদনকারীগণ বাংলাদেশের নাগরিক। তাকে/তাদেরকে পাসপোর্ট প্রদানে আপত্তি নাই।",
        },
        {
          id: "noc-cl-7",
          textEn: "This No Objection Certificate (NOC) is valid for single use and for 06 (six) months from the date of issue.",
          textBn: "অনাপত্তি সনদ (NOC) একবার ব্যবহারযোগ্য এবং ইস্যুর তারিখ হতে ০৬ (ছয়) মাস পর্যন্ত কার্যকর থাকবে।",
        },
      ],
      showSealBox: true,
      sealLabelEn: "Office Seal",
      sealLabelBn: "কার্যালয়ের সীলমোহর",
      showOfficerSignBlock: true,
      officerSignFields: [
        { id: "os-1", labelEn: "Signature", labelBn: "স্বাক্ষর" },
        { id: "os-2", labelEn: "Name", labelBn: "নাম" },
        { id: "os-3", labelEn: "Designation", labelBn: "পদবি" },
        { id: "os-4", labelEn: "Telephone", labelBn: "টেলিফোন নম্বর" },
        { id: "os-5", labelEn: "Email", labelBn: "ই-মেইল" },
        { id: "os-6", labelEn: "Website", labelBn: "ওয়েবসাইট" },
      ],
      showRecipientBlock: true,
      recipientTitleEn: "To",
      recipientTitleBn: "প্রাপক",
      recipientTextEn: "Director / Deputy Director / Assistant Director\nDivisional / Regional Passport & Visa Office,",
      recipientTextBn: "পরিচালক/উপপরিচালক/সহকারী পরিচালক\nবিভাগীয় পাসপোর্ট ও ভিসা অফিস/আঞ্চলিক পাসপোর্ট অফিস,",
      footerNoteEn: "Note: The No Objection Certificate (NOC) must be uploaded to the respective institution's website.",
      footerNoteBn: "বিঃ দ্রঃ অনাপত্তি সনদ (NOC) স্ব স্ব প্রতিষ্ঠানের ওয়েবসাইটে আপলোড করতে হবে।",
    },
    documentChecklist: [
      { id: "doc-nc-1", nameEn: "Applicant / Organization NID", nameBn: "আবেদনকারীর এনআইডি", required: true, allowedTypes: "PDF/JPG ≤ 2MB", maxSizeMb: 2 },
      { id: "doc-nc-2", nameEn: "Site Layout / Proposal Document", nameBn: "প্রকল্প নকশা / প্রস্তাবনা", required: true, allowedTypes: "PDF ≤ 5MB", maxSizeMb: 5 },
    ],
    charter: {
      serviceId: "srv-noc",
      deliveryMethodEn: "Online Portal + Inspection + Official NOC",
      deliveryMethodBn: "অনলাইন পোর্টাল + পরিদর্শন + সরকারি অনাপত্তিপত্র",
      requiredDocsAndSourceEn: "NID, Project Proposal / Layout Map",
      requiredDocsAndSourceBn: "এনআইডি, প্রকল্প প্রস্তাবনা ও নকশা",
      feeAndPaymentMethodEn: "BDT 1,000 + 15% VAT (ekPay / A-Challan)",
      feeAndPaymentMethodBn: "১,০০০ টাকা + ১৫% ভ্যাট (একপে / এ-চালান)",
      timeLimitTextEn: "7 Working Days (excluding Fri/Sat)",
      timeLimitTextBn: "৭ কার্যদিবস (শুক্র/শনি ব্যতীত)",
      responsibleOfficerName: "Dr. Farhana Rahman",
      designationEn: "Joint Secretary (Clearance)",
      designationBn: "যুগ্মসচিব (অনাপত্তি)",
      phone: "02-9551022",
      email: "noc@gov360.gov.bd",
      grievanceContact: "GRS Focal Point — Additional Secretary, Ext. 101",
    },
    status: "ACTIVE",
    effectiveFrom: "2026-01-01",
  },
];

const CITIZENS: CitizenProfile[] = [
  {
    id: "cit-1",
    mobile: "01711223344",
    fullNameEn: "Md. Rafiqul Islam",
    fullNameBn: "মোঃ রফিকুল ইসলাম",
    nidNumber: "19881234567894821",
    dob: "1988-05-14",
    email: "rafiq@example.com",
    fatherName: "Late Abdul Hamid",
    motherName: "Jahanara Begum",
    gender: "MALE",
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Dhanmondi",
    ward: "Ward-15",
    address: "House 24, Road 7, Dhanmondi, Dhaka",
    occupation: "Business Owner",
    tinNumber: "451236987412",
    nidVerified: true,
    preferredLang: "bn",
    vaultDocuments: [
      { id: "v-1", label: "NID Card", fileName: "rafiq_nid.pdf", mimeType: "application/pdf", sizeBytes: 245000, url: "#mock-pdf", uploadedAt: "2026-10-12", documentNo: "19881234567894821" },
      { id: "v-2", label: "e-TIN Certificate", fileName: "rafiq_tin.pdf", mimeType: "application/pdf", sizeBytes: 185000, url: "#mock-pdf", uploadedAt: "2026-10-12", documentNo: "451236987412" },
    ],
  },
  {
    id: "cit-2",
    mobile: "01819334455",
    fullNameEn: "Nusrat Jahan",
    fullNameBn: "নুসরাত জাহান",
    nidNumber: "19942654321009912",
    dob: "1994-11-22",
    email: "nusrat@example.com",
    gender: "FEMALE",
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Mirpur",
    ward: "Ward-12",
    address: "Flat 4B, Plot 18, Mirpur-10, Dhaka",
    occupation: "Architect",
    nidVerified: true,
    preferredLang: "en",
    vaultDocuments: [],
  },
  {
    id: "cit-3",
    mobile: "01911445566",
    fullNameEn: "Kamal Uddin Ahmed",
    fullNameBn: "কামাল উদ্দিন আহমেদ",
    nidNumber: "19791452369852147",
    dob: "1979-03-08",
    gender: "MALE",
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Uttara",
    ward: "Ward-42",
    address: "Sector-7, Road-11, Uttara, Dhaka",
    occupation: "Entrepreneur",
    nidVerified: false,
    preferredLang: "bn",
    vaultDocuments: [],
  },
  {
    id: "cit-4",
    mobile: "01611556677",
    fullNameEn: "Salma Begum",
    fullNameBn: "সালমা বেগম",
    nidNumber: "19853214569871123",
    dob: "1985-08-19",
    gender: "FEMALE",
    division: "Chattogram",
    district: "Chattogram",
    upazila: "Pahartali",
    ward: "Ward-08",
    address: "CDA Avenue, Pahartali, Chattogram",
    occupation: "Teacher",
    nidVerified: true,
    preferredLang: "bn",
    vaultDocuments: [],
  },
  {
    id: "cit-5",
    mobile: "01511667788",
    fullNameEn: "Tanvir Hossain",
    fullNameBn: "তানভীর হোসেন",
    nidNumber: "19967412589630045",
    dob: "1996-01-30",
    gender: "MALE",
    division: "Rajshahi",
    district: "Rajshahi",
    upazila: "Boalia",
    ward: "Ward-03",
    address: "Saheb Bazar, Boalia, Rajshahi",
    occupation: "Software Engineer",
    nidVerified: true,
    preferredLang: "en",
    vaultDocuments: [],
  },
];

const APP_SPECS: {
  seq: number;
  srvIdx: number;
  citIdx: number;
  status: ApplicationStatus;
  daysAgo: number;
  channel: "ONLINE" | "COUNTER" | "REPRESENTATIVE";
  purpose: string;
  assigned?: string;
  paused?: boolean;
  certStatus?: "VALID" | "REVOKED" | "SUPERSEDED";
}[] = [
  { seq: 401, srvIdx: 0, citIdx: 0, status: "SUBMITTED", daysAgo: 1, channel: "ONLINE", purpose: "New retail electronics trade licence" },
  { seq: 402, srvIdx: 0, citIdx: 1, status: "UNDER_VERIFICATION", daysAgo: 2, channel: "ONLINE", purpose: "Architecture consultancy trade licence", assigned: "post-so-1" },
  { seq: 403, srvIdx: 1, citIdx: 2, status: "QUERY_SENT", daysAgo: 5, channel: "COUNTER", purpose: "New residential water line connection", assigned: "post-da-1", paused: true },
  { seq: 404, srvIdx: 0, citIdx: 3, status: "INSPECTION_PENDING", daysAgo: 4, channel: "ONLINE", purpose: "Bookstore trade licence renewal", assigned: "post-so-1" },
  { seq: 405, srvIdx: 3, citIdx: 4, status: "INSPECTION_DONE", daysAgo: 6, channel: "REPRESENTATIVE", purpose: "Commercial office building NOC", assigned: "post-so-1" },
  { seq: 406, srvIdx: 1, citIdx: 0, status: "DEMAND_NOTE_ISSUED", daysAgo: 8, channel: "ONLINE", purpose: "Additional water meter for 3rd floor", assigned: "post-da-1" },
  { seq: 407, srvIdx: 3, citIdx: 1, status: "AWAITING_APPROVAL", daysAgo: 5, channel: "ONLINE", purpose: "Annual community tech fair event NOC", assigned: "post-js" },
  { seq: 408, srvIdx: 0, citIdx: 2, status: "AWAITING_APPROVAL", daysAgo: 9, channel: "COUNTER", purpose: "Bakery & cafe trade licence", assigned: "post-js" },
  { seq: 409, srvIdx: 2, citIdx: 3, status: "APPROVED", daysAgo: 3, channel: "ONLINE", purpose: "Citizenship certificate for bank account", assigned: "post-so-1" },
  { seq: 410, srvIdx: 2, citIdx: 4, status: "APPROVED", daysAgo: 2, channel: "ONLINE", purpose: "Character certificate for job joining", assigned: "post-so-1" },
  { seq: 411, srvIdx: 0, citIdx: 0, status: "CERTIFICATE_ISSUED", daysAgo: 15, channel: "ONLINE", purpose: "Padma Enterprise trade licence FY2026", assigned: "post-js", certStatus: "VALID" },
  { seq: 412, srvIdx: 2, citIdx: 1, status: "CERTIFICATE_ISSUED", daysAgo: 18, channel: "ONLINE", purpose: "Family certificate for inheritance", assigned: "post-js", certStatus: "VALID" },
  { seq: 413, srvIdx: 3, citIdx: 2, status: "CERTIFICATE_ISSUED", daysAgo: 22, channel: "COUNTER", purpose: "Road cutting NOC for fiber laying", assigned: "post-js", certStatus: "REVOKED" },
  { seq: 414, srvIdx: 0, citIdx: 3, status: "CERTIFICATE_ISSUED", daysAgo: 28, channel: "ONLINE", purpose: "Pharmacy trade licence (corrected)", assigned: "post-js", certStatus: "SUPERSEDED" },
  { seq: 415, srvIdx: 2, citIdx: 0, status: "CERTIFICATE_ISSUED", daysAgo: 12, channel: "COUNTER", purpose: "Citizenship certificate for passport", assigned: "post-js", certStatus: "VALID" },
  { seq: 416, srvIdx: 3, citIdx: 4, status: "CERTIFICATE_ISSUED", daysAgo: 14, channel: "ONLINE", purpose: "Exhibition hall event NOC", assigned: "post-js", certStatus: "VALID" },
  { seq: 417, srvIdx: 1, citIdx: 1, status: "REJECTED", daysAgo: 11, channel: "ONLINE", purpose: "Industrial water line without clearance", assigned: "post-js" },
  { seq: 418, srvIdx: 0, citIdx: 4, status: "PAYMENT_PENDING", daysAgo: 1, channel: "ONLINE", purpose: "Software agency trade licence" },
  { seq: 419, srvIdx: 2, citIdx: 2, status: "CLOSED", daysAgo: 25, channel: "COUNTER", purpose: "Old address verification certificate", assigned: "post-so-1" },
  { seq: 420, srvIdx: 1, citIdx: 3, status: "SUBMITTED", daysAgo: 0, channel: "ONLINE", purpose: "New domestic water connection request" },
];

export function createInitialCspDb(): CspMockDb {
  const applications: ServiceApplication[] = [];
  const certificates: IssuedCertificate[] = [];
  const payments: PaymentRecord[] = [];
  let certSeq = 101;
  let rcpSeq = 501;

  for (const spec of APP_SPECS) {
    const srv = SERVICES[spec.srvIdx];
    const cit = CITIZENS[spec.citIdx];
    const submittedAt = daysAgoIso(spec.daysAgo);
    const trackingNo = `TRK-2026-00${spec.seq}`;
    const appId = `csp-app-${spec.seq}`;
    const certId = spec.certStatus ? `csp-cert-${certSeq}` : undefined;
    const certNo = spec.certStatus ? `CERT-2026-00${certSeq}` : undefined;

    applications.push({
      id: appId,
      trackingNo,
      linkedDakNo: `DAK-2026-00${spec.seq - 250}`,
      serviceId: srv.id,
      channel: spec.channel,
      citizenId: cit.id,
      applicantName: cit.fullNameEn,
      applicantMobile: cit.mobile,
      applicantNid: cit.nidNumber,
      serviceArea: {
        division: cit.division,
        district: cit.district,
        zone: `${cit.upazila} Zone`,
        ward: cit.ward,
      },
      purpose: spec.purpose,
      deliveryMethod: "ONLINE",
      formValues:
        srv.id === "srv-trade-licence"
          ? { businessNameEn: `${cit.fullNameEn.split(" ")[0]} Traders`, ownershipType: "PROPRIETORSHIP", shopSizeSqft: 350, signboardSizeSqft: 20, tinNumber: cit.tinNumber || "451236987412" }
          : srv.id === "srv-water-connection"
            ? { connectionType: "RESIDENTIAL", holdingNo: "42/B", floorsOrFlats: 4, roadCuttingNeeded: true }
            : srv.id === "srv-certificate"
              ? { certificateType: "CITIZENSHIP", guardianName: cit.fatherName || "Md. Abdul Karim", purposeType: "JOB" }
              : { nocPurpose: "EVENT", projectName: spec.purpose, validFrom: submittedAt, validTo: addWorkingDays(submittedAt, 30) },
      documents: srv.documentChecklist.slice(0, 2).map((d, idx) => ({
        checklistItemId: d.id,
        documentName: d.nameEn,
        fileName: `${cit.id}_${idx + 1}.pdf`,
        mimeType: "application/pdf",
        sizeBytes: 220000 + idx * 45000,
        url: "#mock-pdf",
        uploadedAt: submittedAt,
        verificationStatus:
          spec.status === "SUBMITTED" || spec.status === "PAYMENT_PENDING" ? "PENDING" : "VERIFIED",
      })),
      status: spec.status,
      assignedOfficerPostId: spec.assigned,
      submittedAt,
      slaDueDate: addWorkingDays(submittedAt, srv.slaWorkingDays),
      slaPaused: Boolean(spec.paused),
      queries: spec.paused
        ? [
            {
              id: `qry-${spec.seq}`,
              sentByPostId: "post-da-1",
              sentByName: "Dealing Assistant",
              sentAt: daysAgoIso(2),
              deadlineDate: addWorkingDays(daysAgoIso(0), 5),
              queryText: "Please upload a clearer scan of the approved building plan.",
              status: "OPEN",
            },
          ]
        : [],
      inspectionReport:
        spec.status === "INSPECTION_DONE" || spec.status === "AWAITING_APPROVAL"
          ? {
              id: `insp-${spec.seq}`,
              inspectorPostId: "post-so-1",
              inspectorName: "Md. Kamrul Hasan",
              inspectionDateTime: `${daysAgoIso(2)}T11:30`,
              visitedAddress: cit.address,
              findings: "Site verified physically. Boundary and access comply with municipal standards.",
              recommendation: "RECOMMENDED",
              sitePhotos: [],
              submittedAt: daysAgoIso(2),
            }
          : undefined,
      certificateId: certId,
      rejectionReasonCode: spec.status === "REJECTED" ? "INCOMPLETE_DOCS" : undefined,
      rejectionReasonText:
        spec.status === "REJECTED"
          ? "Environmental clearance certificate is missing for industrial water connection."
          : undefined,
      history: [
        {
          id: `h-${spec.seq}-1`,
          timestamp: `${submittedAt}T10:15:00Z`,
          actorName: cit.fullNameEn,
          actorRole: "CITIZEN",
          action: "SUBMITTED",
          toStatus: "SUBMITTED",
          remark: `Application submitted via ${spec.channel}.`,
        },
        ...(spec.status !== "SUBMITTED"
          ? [
              {
                id: `h-${spec.seq}-2`,
                timestamp: `${daysAgoIso(Math.max(spec.daysAgo - 1, 0))}T14:20:00Z`,
                actorName: "Md. Kamrul Hasan",
                actorRole: "SO",
                action: spec.status,
                fromStatus: "SUBMITTED" as ApplicationStatus,
                toStatus: spec.status,
                remark: `Moved to ${spec.status.replace(/_/g, " ")}.`,
              },
            ]
          : []),
      ],
    });

    if (spec.certStatus && certId && certNo) {
      certificates.push({
        id: certId,
        certificateNo: certNo,
        applicationId: appId,
        trackingNo,
        serviceId: srv.id,
        serviceNameEn: srv.nameEn,
        serviceNameBn: srv.nameBn,
        holderName: cit.fullNameEn,
        holderNid: cit.nidNumber,
        issueDateIso: submittedAt,
        issueDateBangla: toBanglaDate(submittedAt),
        expiryDateIso: srv.validityMonths ? addWorkingDays(submittedAt, srv.validityMonths * 20) : undefined,
        signatoryPostId: "post-js",
        signatoryName: "Dr. Farhana Rahman",
        signatoryDesignation: "Joint Secretary",
        deliveryMethod: "ONLINE",
        status: spec.certStatus,
        revokeReason:
          spec.certStatus === "REVOKED"
            ? "Revoked due to violation of road restoration terms."
            : spec.certStatus === "SUPERSEDED"
              ? "Replaced by corrected business address certificate."
              : undefined,
      });
      certSeq += 1;
    }

    if (rcpSeq <= 512) {
      const vat = Math.round((srv.baseFee * srv.vatPercent) / 100);
      const isPending = spec.status === "PAYMENT_PENDING" || spec.status === "DEMAND_NOTE_ISSUED";
      payments.push({
        id: `pay-${rcpSeq}`,
        receiptNo: `RCP-2026-00${rcpSeq}`,
        demandNoteNo: spec.status === "DEMAND_NOTE_ISSUED" ? `DN-2026-00${rcpSeq}` : undefined,
        applicationId: appId,
        trackingNo,
        serviceNameEn: srv.nameEn,
        serviceNameBn: srv.nameBn,
        stage: spec.status === "DEMAND_NOTE_ISSUED" ? "DEMAND_NOTE" : "APPLICATION_FEE",
        baseAmount: srv.baseFee,
        vatAmount: vat,
        otherTaxAmount: 0,
        totalAmount: srv.baseFee + vat,
        method: isPending ? undefined : rcpSeq % 2 === 0 ? "EKPAY" : "A_CHALLAN",
        transactionRef: isPending ? undefined : `TXN-${rcpSeq}8841`,
        challanNo: !isPending && rcpSeq % 2 !== 0 ? `ACH-2026-${rcpSeq}` : undefined,
        status:
          spec.status === "REJECTED"
            ? "REFUND_PENDING"
            : isPending
              ? "PENDING"
              : "PAID",
        paidAt: isPending ? undefined : submittedAt,
        reconciled: !isPending && rcpSeq < 508,
      });
      rcpSeq += 1;
    }
  }

  return {
    categories: CATEGORIES,
    services: SERVICES,
    citizens: CITIZENS,
    applications,
    certificates,
    payments,
    notices: [
      {
        id: "ntc-1",
        titleEn: "Online Trade Licence Renewal Drive FY 2026–27",
        titleBn: "অনলাইন ট্রেড লাইসেন্স নবায়ন ক্যাম্পেইন ২০২৬–২৭",
        bodyEn: "All businesses may renew trade licences online via ekPay before 30 June 2027 without late surcharges.",
        bodyBn: "সকল ব্যবসায়ী আগামী ৩০ জুন ২০২৭ তারিখের মধ্যে জরিমানা ছাড়া একপে-র মাধ্যমে অনলাইনে নবায়ন করতে পারবেন।",
        publishedAt: daysAgoIso(3),
        active: true,
      },
      {
        id: "ntc-2",
        titleEn: "24/7 National Helpline 333 Support Active",
        titleBn: "২৪/৭ জাতীয় হেল্পলাইন ৩৩৩ সেবা চালু রয়েছে",
        bodyEn: "For assistance tracking applications or reporting delays, dial 333 or visit your nearest UDC counter.",
        bodyBn: "আবেদন ট্র্যাকিং বা যেকোনো সহায়তার জন্য ৩৩৩ নম্বরে কল করুন অথবা নিকটস্থ ইউডিসি কাউন্টারে যোগাযোগ করুন।",
        publishedAt: daysAgoIso(7),
        active: true,
      },
    ],
    faqs: [
      {
        id: "faq-1",
        category: "Tracking",
        questionEn: "How can I track my application without logging in?",
        questionBn: "লগইন ছাড়াই কীভাবে আবেদনের অবস্থা জানবো?",
        answerEn: "Visit the Track Application page and enter your Tracking ID (TRK-YYYY-XXXXX) along with your registered mobile number.",
        answerBn: "আবেদনের অবস্থা পেজে গিয়ে ট্র্যাকিং আইডি এবং নিবন্ধিত মোবাইল নম্বর প্রদান করে সাথে সাথে অবস্থা জানতে পারবেন।",
      },
      {
        id: "faq-2",
        category: "Payments",
        questionEn: "Which payment methods are supported?",
        questionBn: "কোন কোন পেমেন্ট মাধ্যম সমর্থিত?",
        answerEn: "You can pay via ekPay (bKash, Nagad, Cards), Treasury A-Challan, or Counter Cash at the Assisted Counter.",
        answerBn: "একপে (বিকাশ, নগদ, কার্ড), ট্রেজারি এ-চালান অথবা সহায়তা কাউন্টারে নগদ অর্থ পরিশোধ করা যায়।",
      },
    ],
    notificationTemplates: [
      {
        id: "nt-1",
        name: "Application Submitted (SMS)",
        event: "SUBMITTED",
        channel: "SMS",
        language: "en",
        body: "Your application {{tracking_no}} for {{service_name}} has been received. Track at portal/track.",
        active: true,
      },
      {
        id: "nt-2",
        name: "Query Requested (BN)",
        event: "QUERY",
        channel: "SMS",
        language: "bn",
        body: "আপনার আবেদন {{tracking_no}}-এ অতিরিক্ত তথ্য চাওয়া হয়েছে। অনুগ্রহ করে পোর্টালে জবাব দিন।",
        active: true,
      },
    ],
    commLogs: [
      {
        id: "cl-1",
        timestamp: `${daysAgoIso(1)}T10:16:00Z`,
        trackingNo: "TRK-2026-00401",
        recipient: "01711223344",
        channel: "SMS",
        event: "SUBMITTED",
        messagePreview: "Application TRK-2026-00401 received.",
        status: "DELIVERED",
      },
      {
        id: "cl-2",
        timestamp: `${daysAgoIso(2)}T11:05:00Z`,
        trackingNo: "TRK-2026-00403",
        recipient: "01911445566",
        channel: "SMS",
        event: "QUERY",
        messagePreview: "Additional document requested for TRK-2026-00403.",
        status: "SENT",
      },
    ],
    auditLogs: [
      {
        id: "csp-aud-1",
        timestamp: `${daysAgoIso(0)}T09:10:00Z`,
        actorName: "Md. Kamrul Hasan",
        actorRole: "SO",
        action: "APPLICATION_VERIFIED",
        entityType: "APPLICATION",
        entityRef: "TRK-2026-00402",
        summary: "Verified submitted documents and routed for review.",
      },
      {
        id: "csp-aud-2",
        timestamp: `${daysAgoIso(2)}T15:30:00Z`,
        actorName: "Dr. Farhana Rahman",
        actorRole: "AUTH",
        action: "CERTIFICATE_ISSUED",
        entityType: "CERTIFICATE",
        entityRef: "CERT-2026-00105",
        summary: "Issued QR-verified Citizenship Certificate.",
      },
    ],
    settings: {
      hideOfficerNameOnCitizenTrack: true,
      defaultCitizenLang: "bn",
      trackingPrefix: "TRK",
      certificatePrefix: "CERT",
      nextTrackingSerial: 421,
      nextCertificateSerial: 107,
      nextReceiptSerial: 513,
      nextDemandSerial: 201,
      escalationWarnPercent: 50,
      escalationOverduePercent: 100,
      escalationHeadPercent: 150,
      integrations: {
        ekPayEnabled: true,
        aChallanEnabled: true,
        porichoyEnabled: true,
        dNothiBridgeEnabled: true,
        smsGatewayEnabled: true,
      },
    },
  };
}
