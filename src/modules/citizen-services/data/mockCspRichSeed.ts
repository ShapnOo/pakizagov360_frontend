import { toBanglaDate } from "@/lib/formatters/banglaDate";
import type {
  CitizenProfile,
  CspAuditLog,
  CspMockDb,
  FaqItem,
  IssuedCertificate,
  NoticeItem,
  PaymentMethod,
  PaymentRecord,
  SmsEmailLog,
} from "../types/cspTypes";

function daysAgo(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  return dt.toISOString().slice(0, 10);
}

const EXTRA_CITIZENS: Array<{
  en: string;
  bn: string;
  mobile: string;
  nid: string;
  district: string;
  division: string;
  upazila: string;
  ward: string;
  address: string;
  gender: "MALE" | "FEMALE";
  occ: string;
}> = [
  { en: "Md. Arifur Rahman", bn: "মোঃ আরিফুর রহমান", mobile: "01712345601", nid: "1989269123401", district: "Dhaka", division: "Dhaka", upazila: "Dhanmondi", ward: "Ward-15", address: "House 14, Road 6, Dhanmondi, Dhaka", gender: "MALE", occ: "Business Owner" },
  { en: "Nusrat Jahan Mim", bn: "নুসরাত জাহান মিম", mobile: "01812345602", nid: "1994269123402", district: "Dhaka", division: "Dhaka", upazila: "Mirpur", ward: "Ward-12", address: "Block C, Section 10, Mirpur, Dhaka", gender: "FEMALE", occ: "Architect" },
  { en: "Mahmudul Hasan", bn: "মাহমুদুল হাসান", mobile: "01912345603", nid: "1985269123403", district: "Chattogram", division: "Chattogram", upazila: "Kotwali", ward: "Ward-14", address: "Station Road, Kotwali, Chattogram", gender: "MALE", occ: "Importer" },
  { en: "Farjana Akter", bn: "ফারজানা আক্তার", mobile: "01612345604", nid: "1992269123404", district: "Rajshahi", division: "Rajshahi", upazila: "Boalia", ward: "Ward-09", address: "Shaheb Bazar, Boalia, Rajshahi", gender: "FEMALE", occ: "Teacher" },
  { en: "Tanvir Ahmed", bn: "তানভীর আহমেদ", mobile: "01712345605", nid: "1991269123405", district: "Sylhet", division: "Sylhet", upazila: "Sylhet Sadar", ward: "Ward-03", address: "Zindabazar, Sylhet", gender: "MALE", occ: "Software Engineer" },
  { en: "Shamima Nasrin", bn: "শামীমা নাসরিন", mobile: "01812345606", nid: "1987269123406", district: "Khulna", division: "Khulna", upazila: "Khulna Sadar", ward: "Ward-22", address: "KDA Avenue, Khulna", gender: "FEMALE", occ: "Doctor" },
  { en: "Kamrul Islam", bn: "কামরুল ইসলাম", mobile: "01912345607", nid: "1983269123407", district: "Dhaka", division: "Dhaka", upazila: "Uttara", ward: "Ward-01", address: "Sector 7, Uttara, Dhaka", gender: "MALE", occ: "Exporter" },
  { en: "Tasnim Ferdous", bn: "তাসনিম ফেরদৌস", mobile: "01512345608", nid: "1996269123408", district: "Barishal", division: "Barishal", upazila: "Barishal Sadar", ward: "Ward-06", address: "Sadar Road, Barishal", gender: "FEMALE", occ: "Journalist" },
  { en: "Rakibul Alam", bn: "রকিবুল আলম", mobile: "01712345609", nid: "1990269123409", district: "Gazipur", division: "Dhaka", upazila: "Tongi", ward: "Ward-05", address: "College Gate, Tongi, Gazipur", gender: "MALE", occ: "Factory Manager" },
  { en: "Sadia Sultana", bn: "সাদিয়া সুলতানা", mobile: "01812345610", nid: "1995269123410", district: "Dhaka", division: "Dhaka", upazila: "Mohammadpur", ward: "Ward-31", address: "Lalmatia Block D, Dhaka", gender: "FEMALE", occ: "Banker" },
  { en: "Jahangir Kabir", bn: "জাহাঙ্গীর কবির", mobile: "01912345611", nid: "1979269123411", district: "Cumilla", division: "Chattogram", upazila: "Cumilla Sadar", ward: "Ward-04", address: "Kandirpar, Cumilla", gender: "MALE", occ: "Contractor" },
  { en: "Sharmin Akter", bn: "শারমিন আক্তার", mobile: "01612345612", nid: "1993269123412", district: "Mymensingh", division: "Mymensingh", upazila: "Sadar", ward: "Ward-08", address: "Ganginarpar, Mymensingh", gender: "FEMALE", occ: "Entrepreneur" },
  { en: "Sajid Hossain", bn: "সাজিদ হোসেন", mobile: "01712345613", nid: "1988269123413", district: "Dhaka", division: "Dhaka", upazila: "Banani", ward: "Ward-19", address: "Road 11, Banani, Dhaka", gender: "MALE", occ: "Consultant" },
  { en: "Rumana Yasmin", bn: "রুমানা ইয়াসমিন", mobile: "01812345614", nid: "1991269123414", district: "Bogura", division: "Rajshahi", upazila: "Bogura Sadar", ward: "Ward-07", address: "Satmatha, Bogura", gender: "FEMALE", occ: "Pharmacist" },
  { en: "Ashraful Haque", bn: "আশরাফুল হক", mobile: "01912345615", nid: "1982269123415", district: "Rangpur", division: "Rangpur", upazila: "Rangpur Sadar", ward: "Ward-11", address: "Jahaj Company More, Rangpur", gender: "MALE", occ: "Agro Trader" },
  { en: "Meherun Nesa", bn: "মেহেরুন নেসা", mobile: "01712345616", nid: "1986269123416", district: "Narayanganj", division: "Dhaka", upazila: "Sadar", ward: "Ward-13", address: "Chashara, Narayanganj", gender: "FEMALE", occ: "Garment Owner" },
  { en: "Imran Chowdhury", bn: "ইমরান চৌধুরী", mobile: "01812345617", nid: "1990269123417", district: "Chattogram", division: "Chattogram", upazila: "Panchlaish", ward: "Ward-08", address: "Nasirabad Housing, Chattogram", gender: "MALE", occ: "Logistics Lead" },
  { en: "Faria Islam", bn: "ফারিয়া ইসলাম", mobile: "01512345618", nid: "1997269123418", district: "Dhaka", division: "Dhaka", upazila: "Gulshan", ward: "Ward-19", address: "Gulshan-1, Dhaka", gender: "FEMALE", occ: "Designer" },
];

const PAYMENT_METHODS: PaymentMethod[] = [
  "EKPAY",
  "A_CHALLAN",
  "MFS",
  "CARD",
  "BANK",
  "COUNTER",
];

/**
 * Expands every Citizen Services collection to 20–25 realistic Bangladesh demo records.
 */
export function enrichCspSeedDb(base: CspMockDb): CspMockDb {
  const existingCitIds = new Set(base.citizens.map((c) => c.id));
  const extraCitizens: CitizenProfile[] = EXTRA_CITIZENS.map((c, idx) => ({
    id: `cit-ext-${idx + 1}`,
    mobile: c.mobile,
    fullNameBn: c.bn,
    fullNameEn: c.en,
    nidNumber: c.nid,
    dob: `${1980 + (idx % 16)}-${String((idx % 12) + 1).padStart(2, "0")}-${String((idx % 25) + 1).padStart(2, "0")}`,
    email: `${c.en.toLowerCase().replace(/[^a-z]/g, ".")}@example.com`,
    gender: c.gender,
    division: c.division,
    district: c.district,
    upazila: c.upazila,
    ward: c.ward,
    address: c.address,
    occupation: c.occ,
    nidVerified: idx % 5 !== 0,
    preferredLang: (idx % 2 === 0 ? "bn" : "en") as "bn" | "en",
    vaultDocuments: [
      {
        id: `vd-ext-${idx + 1}`,
        label: "National ID (NID) Scan",
        fileName: `nid_${idx + 1}.pdf`,
        mimeType: "application/pdf",
        sizeBytes: 215040 + idx * 1024,
        url: "#demo-sample",
        uploadedAt: daysAgo(15 + idx),
        documentNo: c.nid,
      },
    ],
  })).filter((c) => !existingCitIds.has(c.id));

  const citizens = [...base.citizens, ...extraCitizens];

  const extraCerts: IssuedCertificate[] = [];
  for (let i = base.certificates.length; i < 22; i += 1) {
    const srv = base.services[i % base.services.length];
    const cit = citizens[i % citizens.length];
    const issueIso = daysAgo(i * 2 + 1);
    const serial = 107 + i;
    extraCerts.push({
      id: `csp-cert-ext-${i}`,
      certificateNo: `CERT-2026-00${serial}`,
      applicationId: base.applications[i % base.applications.length]?.id || `csp-app-${i}`,
      trackingNo: base.applications[i % base.applications.length]?.trackingNo || `TRK-2026-004${10 + (i % 10)}`,
      serviceId: srv.id,
      serviceNameEn: srv.nameEn,
      serviceNameBn: srv.nameBn,
      holderName: cit.fullNameEn,
      holderNid: cit.nidNumber,
      issueDateIso: issueIso,
      issueDateBangla: toBanglaDate(issueIso),
      signatoryPostId: "post-js",
      signatoryName: "Dr. Farhana Rahman",
      signatoryDesignation: "Joint Secretary",
      deliveryMethod: i % 3 === 0 ? "ONLINE" : i % 3 === 1 ? "COUNTER" : "POST",
      status: i === 18 ? "REVOKED" : i === 20 ? "SUPERSEDED" : "VALID",
      revokeReason: i === 18 ? "Address mismatch identified during post-audit." : undefined,
      replacedByCertNo: i === 20 ? `CERT-2026-00${serial + 1}` : undefined,
    });
  }

  const extraPayments: PaymentRecord[] = [];
  for (let i = base.payments.length; i < 24; i += 1) {
    const app = base.applications[i % base.applications.length];
    const srv = base.services.find((s) => s.id === app?.serviceId) || base.services[i % base.services.length];
    const baseAmt = srv.baseFee > 0 ? srv.baseFee : 500;
    const vat = Math.round((baseAmt * srv.vatPercent) / 100);
    const st = i % 5 === 0 ? "PENDING" : i % 7 === 0 ? "REFUND_PENDING" : i % 9 === 0 ? "REFUNDED" : "PAID";
    extraPayments.push({
      id: `pay-ext-${i}`,
      receiptNo: `RCP-2026-00${513 + i}`,
      demandNoteNo: i % 4 === 0 ? `DN-2026-00${201 + i}` : undefined,
      applicationId: app?.id || `csp-app-${i}`,
      trackingNo: app?.trackingNo || `TRK-2026-004${10 + (i % 10)}`,
      serviceNameEn: srv.nameEn,
      serviceNameBn: srv.nameBn,
      stage: i % 4 === 0 ? "DEMAND_NOTE" : "APPLICATION_FEE",
      baseAmount: baseAmt,
      vatAmount: vat,
      otherTaxAmount: i % 3 === 0 ? 150 : 0,
      totalAmount: baseAmt + vat + (i % 3 === 0 ? 150 : 0),
      method: st === "PENDING" ? undefined : PAYMENT_METHODS[i % PAYMENT_METHODS.length],
      transactionRef: st === "PENDING" ? undefined : `TXN-2026-${840000 + i * 17}`,
      status: st,
      paidAt: st === "PAID" || st === "REFUNDED" ? daysAgo(i % 14) : undefined,
      refundReason: st === "REFUNDED" || st === "REFUND_PENDING" ? "Duplicate fee payment submitted via MFS." : undefined,
      reconciled: st === "PAID" && i % 2 === 0,
    });
  }

  const extraCommLogs: SmsEmailLog[] = [];
  const commEvents = ["SUBMITTED", "QUERY", "INSPECTION_SCHEDULED", "DEMAND_NOTE", "APPROVED", "CERT_ISSUED"];
  for (let i = base.commLogs.length; i < 22; i += 1) {
    const cit = citizens[i % citizens.length];
    const evt = commEvents[i % commEvents.length];
    const trk = `TRK-2026-004${String((i % 20) + 1).padStart(2, "0")}`;
    extraCommLogs.push({
      id: `cl-ext-${i}`,
      timestamp: `${daysAgo(i % 15)}T${String(9 + (i % 9)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00Z`,
      trackingNo: trk,
      recipient: i % 3 === 0 ? cit.email || cit.mobile : cit.mobile,
      channel: i % 3 === 0 ? "EMAIL" : i % 4 === 0 ? "PORTAL" : "SMS",
      event: evt,
      messagePreview: `[${evt}] Update for ${trk}: Please check the Citizen Portal for details.`,
      status: i % 11 === 0 ? "FAILED" : i % 2 === 0 ? "DELIVERED" : "SENT",
    });
  }

  const extraAuditLogs: CspAuditLog[] = [];
  const auditActions = [
    "APPLICATION_SUBMITTED",
    "DOC_VERIFIED",
    "INSPECTION_ASSIGNED",
    "INSPECTION_SUBMITTED",
    "PAYMENT_PAID",
    "OFFICER_ASSIGNED",
    "CERTIFICATE_ISSUED",
    "SETTINGS_UPDATED",
  ];
  for (let i = base.auditLogs.length; i < 24; i += 1) {
    const action = auditActions[i % auditActions.length];
    const trk = `TRK-2026-004${String((i % 20) + 1).padStart(2, "0")}`;
    extraAuditLogs.push({
      id: `csp-aud-ext-${i}`,
      timestamp: `${daysAgo(i % 12)}T${String(8 + (i % 10)).padStart(2, "0")}:${String((i * 11) % 60).padStart(2, "0")}:00Z`,
      actorName: i % 3 === 0 ? "Dr. Farhana Rahman" : i % 2 === 0 ? "Sadia Afrin" : "Md. Kamrul Hasan",
      actorRole: i % 3 === 0 ? "AUTH" : i % 2 === 0 ? "SO" : "DA",
      action,
      entityType: action.includes("CERT") ? "CERTIFICATE" : action.includes("PAY") ? "PAYMENT" : "APPLICATION",
      entityRef: trk,
      summary: `Performed ${action.replace(/_/g, " ").toLowerCase()} on ${trk}.`,
    });
  }

  const extraNotices: NoticeItem[] = [...base.notices];
  const sampleNotices: Array<[string, string, string, string]> = [
    ["Online Trade Licence Renewal Open", "অনলাইন ট্রেড লাইসেন্স নবায়ন শুরু", "Business owners may renew FY2026-27 licences online via ekPay without visiting the counter.", "FY2026-27 অর্থবছরের ট্রেড লাইসেন্স একপে-র মাধ্যমে অনলাইনে নবায়ন করা যাচ্ছে।"],
    ["ekPay Maintenance Window", "একপে রক্ষণাবেক্ষণ সময়সূচি", "Online payment gateway will undergo scheduled maintenance this Friday from 2:00 AM to 4:00 AM.", "আগামী শুক্রবার রাত ২টা থেকে ৪টা পর্যন্ত অনলাইন পেমেন্ট গেটওয়ে রক্ষণাবেক্ষণ চলবে।"],
    ["National Helpline 333 Active 24/7", "জাতীয় হেল্পলাইন ৩৩৩ সার্বক্ষণিক চালু", "Citizens can call 333 anytime for application status, Charter info, or grievance support.", "আবেদনের অবস্থা বা অভিযোগের জন্য যেকোনো সময় ৩৩৩ নম্বরে কল করুন।"],
    ["Mandatory QR Verification for Certificates", "সনদে QR যাচাইকরণ বাধ্যতামূলক", "All newly issued certificates include scannable QR codes linked to /portal/verify.", "নতুন ইস্যুকৃত সকল সনদে স্ক্যানযোগ্য QR কোড সংযুক্ত থাকবে।"],
  ];
  for (let i = 0; i < sampleNotices.length && extraNotices.length < 20; i += 1) {
    const [te, tb, be, bb] = sampleNotices[i];
    extraNotices.push({
      id: `ntc-ext-${i + 1}`,
      titleEn: te,
      titleBn: tb,
      bodyEn: be,
      bodyBn: bb,
      publishedAt: daysAgo(i * 3 + 1),
      active: i !== 1,
    });
  }

  const extraFaqs: FaqItem[] = [...base.faqs];
  const sampleFaqs: Array<[string, string, string, string, string]> = [
    ["How do I track my application securely?", "কিভাবে নিরাপদে আবেদন ট্র্যাক করবো?", "Enter your Tracking Number and the last 4 digits of your registered mobile number.", "ট্র্যাকিং নম্বর এবং নিবন্ধিত মোবাইলের শেষ ৪ সংখ্যা দিন।", "Tracking"],
    ["What happens when an officer sends a Query?", "কর্মকর্তা তথ্য চাইলে কী করবো?", "Your SLA clock pauses automatically. Submit your reply from My Applications to resume.", "আপনার SLA সাময়িকভাবে স্থগিত থাকে। আমার আবেদন থেকে উত্তর দিলে আবার চালু হয়।", "Process"],
    ["How can I pay a Demand Note?", "ডিমান্ড নোট কিভাবে পরিশোধ করবো?", "Go to Payments or My Applications and click Pay Demand Note via ekPay/MFS/A-Challan.", "পেমেন্ট বা আমার আবেদন পাতায় গিয়ে অনলাইনে পরিশোধ করুন।", "Payments"],
    ["Can someone else apply on my behalf?", "আমার পক্ষে কি অন্য কেউ আবেদন করতে পারে?", "Yes, via Assisted Counter / UDC Representative mode with authorization and Rep NID.", "হ্যাঁ, ইউডিসি কাউন্টারের প্রতিনিধি মোডে অনুমোদনসহ আবেদন করা যাবে।", "Counter"],
  ];
  for (let i = 0; i < sampleFaqs.length; i += 1) {
    const [qe, qb, ae, ab, cat] = sampleFaqs[i];
    extraFaqs.push({
      id: `faq-ext-${i + 1}`,
      questionEn: qe,
      questionBn: qb,
      answerEn: ae,
      answerBn: ab,
      category: cat,
    });
  }

  const enrichedServices = base.services.map((srv) => {
    const existingKeys = new Set(srv.customFields.map((f) => f.key));
    const addMissing = (defs: typeof srv.customFields) => [
      ...srv.customFields,
      ...defs.filter((d) => !existingKeys.has(d.key)),
    ];
    const idOrCode = `${srv.id} ${srv.code}`.toLowerCase();
    if (idOrCode.includes("trade")) {
      return {
        ...srv,
        customFields: addMissing([
          { id: "cf-trd-btype", key: "businessType", labelEn: "Business Type", labelBn: "ব্যবসার ধরন", type: "select", required: true, options: [{ value: "PROPRIETORSHIP", labelEn: "Proprietorship", labelBn: "একক মালিকানা" }, { value: "PARTNERSHIP", labelEn: "Partnership", labelBn: "অংশীদারি" }, { value: "LIMITED", labelEn: "Limited Company", labelBn: "লিমিটেড কোম্পানি" }] },
          { id: "cf-trd-baddr", key: "businessAddress", labelEn: "Business Address", labelBn: "ব্যবসা প্রতিষ্ঠানের ঠিকানা", type: "textarea", required: true },
          { id: "cf-trd-bin", key: "binNumber", labelEn: "BIN / TIN Number", labelBn: "বিআইএন / টিআইএন নম্বর", type: "text", required: false },
          { id: "cf-trd-prev", key: "prevLicenceNo", labelEn: "Previous Licence No (if renewal)", labelBn: "পূর্ববর্তী লাইসেন্স নম্বর (নবায়নের ক্ষেত্রে)", type: "text", required: false },
          { id: "cf-trd-cap", key: "capitalAmount", labelEn: "Paid-up Capital (BDT)", labelBn: "বিনিয়োগকৃত মূলধন (টাকা)", type: "number", required: true },
          { id: "cf-trd-sign", key: "signboardSqft", labelEn: "Signboard Size (sq ft)", labelBn: "সাইনবোর্ডের আয়তন (বর্গফুট)", type: "number", required: false },
        ]),
      };
    }
    if (idOrCode.includes("water")) {
      return {
        ...srv,
        customFields: addMissing([
          { id: "cf-wtr-ctype", key: "connectionType", labelEn: "Connection Type", labelBn: "সংযোগের ধরন", type: "select", required: true, options: [{ value: "NEW", labelEn: "New Connection", labelBn: "নতুন সংযোগ" }, { value: "TRANSFER", labelEn: "Ownership Transfer", labelBn: "মালিকানা পরিবর্তন" }] },
          { id: "cf-wtr-owner", key: "ownerName", labelEn: "Property Owner Name", labelBn: "বাড়ির মালিকের নাম", type: "text", required: true },
          { id: "cf-wtr-sew", key: "sewerageIncluded", labelEn: "Include Sewerage Line", labelBn: "পয়োনিষ্কাশন লাইন সংযুক্ত", type: "checkbox", required: false },
          { id: "cf-wtr-pipe", key: "pipeSize", labelEn: "Pipe Diameter", labelBn: "পাইপের ব্যাস", type: "select", required: true, options: [{ value: "0.75", labelEn: '0.75 inch', labelBn: '০.৭৫ ইঞ্চি' }, { value: "1", labelEn: '1.0 inch', labelBn: '১.০ ইঞ্চি' }, { value: "1.5", labelEn: '1.5 inch', labelBn: '১.৫ ইঞ্চি' }] },
          { id: "cf-wtr-hold", key: "holdingNo", labelEn: "Holding Number", labelBn: "হোল্ডিং নম্বর", type: "text", required: true },
          { id: "cf-wtr-floor", key: "floorCount", labelEn: "Number of Floors", labelBn: "ভবনের তলা সংখ্যা", type: "number", required: true },
        ]),
      };
    }
    if (idOrCode.includes("cert")) {
      return {
        ...srv,
        customFields: addMissing([
          { id: "cf-crt-subj", key: "subjectName", labelEn: "Subject / Person Name", labelBn: "ব্যক্তির পূর্ণ নাম", type: "text", required: true },
          { id: "cf-crt-dob", key: "subjectDob", labelEn: "Date of Birth", labelBn: "জন্ম তারিখ", type: "date", required: true },
          { id: "cf-crt-father", key: "fatherName", labelEn: "Father's Name", labelBn: "পিতার নাম", type: "text", required: true },
          { id: "cf-crt-mother", key: "motherName", labelEn: "Mother's Name", labelBn: "মাতার নাম", type: "text", required: true },
          { id: "cf-crt-paddr", key: "permanentAddress", labelEn: "Permanent Address", labelBn: "স্থায়ী ঠিকানা", type: "textarea", required: true },
          { id: "cf-crt-fam", key: "familyMembers", labelEn: "Family Member List", labelBn: "পরিবারের সদস্যদের তালিকা", type: "textarea", required: false },
        ]),
      };
    }
    if (idOrCode.includes("noc")) {
      return {
        ...srv,
        customFields: addMissing([
          { id: "cf-noc-loc", key: "exactLocation", labelEn: "Exact Location / Plot", labelBn: "সঠিক অবস্থান / প্লট নম্বর", type: "text", required: true },
          { id: "cf-noc-desc", key: "detailedDescription", labelEn: "Detailed Description", labelBn: "বিস্তারিত বিবরণ", type: "textarea", required: true },
          { id: "cf-noc-area", key: "areaSize", labelEn: "Land / Premises Area", labelBn: "জমি বা স্থাপনার আয়তন", type: "text", required: false },
          { id: "cf-noc-land", key: "adjacentLandmark", labelEn: "Adjacent Landmark", labelBn: "নিকটস্থ পরিচিত স্থান", type: "text", required: false },
        ]),
      };
    }
    return srv;
  });

  return {
    ...base,
    services: enrichedServices,
    citizens,
    certificates: [...base.certificates, ...extraCerts],
    payments: [...base.payments, ...extraPayments],
    commLogs: [...base.commLogs, ...extraCommLogs],
    auditLogs: [...base.auditLogs, ...extraAuditLogs],
    notices: extraNotices,
    faqs: extraFaqs,
    settings: {
      ...base.settings,
      nextCertificateSerial: 140,
      nextReceiptSerial: 550,
      nextDemandSerial: 240,
    },
  };
}
