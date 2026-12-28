import type {
  AcquisitionCase,
  ApprovalChainConfig,
  BuildingRecord,
  CorrespondenceItem,
  EncroachmentCase,
  HandoverRecord,
  LandAuditLog,
  LandDocument,
  LandMockDb,
  LandRecord,
  LeaseRecord,
  MaintenanceRecord,
  MouzaEntry,
  MutationProposal,
  OfficeUnit,
  SurveyDemarcation,
  TaxRecord,
  ValuationRecord,
} from "../types/landTypes";

const OFFICES: OfficeUnit[] = [
  { id: "off-hq", name: "Ministry HQ — Segunbagicha, Dhaka", level: "HQ", address: "Building 4, Bangladesh Secretariat, Dhaka", officerInCharge: "Tahmid Afsar Shapno (JS)", status: "ACTIVE" },
  { id: "off-dhk", name: "Dhaka Regional Estate Office", level: "DIVISIONAL", parentOfficeId: "off-hq", address: "Kakrail, Ramna, Dhaka-1000", officerInCharge: "Sharmin Akter", status: "ACTIVE" },
  { id: "off-ctg", name: "Chattogram Regional Estate Office", level: "DIVISIONAL", parentOfficeId: "off-hq", address: "Agrabad C/A, Chattogram-4100", officerInCharge: "Kamrul Hasan", status: "ACTIVE" },
  { id: "off-raj", name: "Rajshahi Regional Estate Office", level: "DISTRICT", parentOfficeId: "off-hq", address: "Saheb Bazar, Rajshahi-6100", officerInCharge: "Farhana Yeasmin", status: "ACTIVE" },
];

const MOUZAS: MouzaEntry[] = [
  { id: "mz-1", division: "Dhaka", district: "Dhaka", upazila: "Ramna", mouzaName: "Segunbagicha", jlNo: "042", latestSurvey: "CITY", mapSheetCount: 4, status: "ACTIVE" },
  { id: "mz-2", division: "Dhaka", district: "Dhaka", upazila: "Tejgaon", mouzaName: "Karwan Bazar", jlNo: "019", latestSurvey: "CITY", mapSheetCount: 3, status: "ACTIVE" },
  { id: "mz-3", division: "Dhaka", district: "Gazipur", upazila: "Sadar", mouzaName: "Joydebpur", jlNo: "078", latestSurvey: "RS", mapSheetCount: 5, status: "ACTIVE" },
  { id: "mz-4", division: "Chattogram", district: "Chattogram", upazila: "Double Mooring", mouzaName: "Agrabad", jlNo: "015", latestSurvey: "BS", mapSheetCount: 6, status: "ACTIVE" },
  { id: "mz-5", division: "Rajshahi", district: "Rajshahi", upazila: "Boalia", mouzaName: "Sapura", jlNo: "064", latestSurvey: "RS", mapSheetCount: 4, status: "ACTIVE" },
  { id: "mz-6", division: "Dhaka", district: "Narayanganj", upazila: "Fatullah", mouzaName: "Fatullah", jlNo: "103", latestSurvey: "BS", mapSheetCount: 3, status: "ACTIVE" },
];

const LANDS: LandRecord[] = [
  {
    id: "lp-2026-0001", propertyNo: "LP-2026-0001", parcelId: "BD-LP-DHADHA042-101",
    name: "Secretariat Annex Complex Plot", officeId: "off-hq",
    geo: { division: "Dhaka", district: "Dhaka", upazila: "Ramna", unionWard: "Ward 20", mouza: "Segunbagicha", jlNo: "042" },
    surveyType: "CITY", khatianNo: "401", dags: [{ dagNo: "101", areaDecimal: 120, share: 1 }, { dagNo: "102", areaDecimal: 45, share: 1 }],
    totalAreaDecimal: 165, mapAreaDecimal: 165, landClass: "INSTITUTIONAL", acquisitionMode: "ALLOTMENT",
    acquisitionDate: "1984-05-12", deedOrOrderNo: "GO-EST-1984-22", mutationStatus: "COMPLETED", mutatedKhatianNo: "M-401/88",
    possessionStatus: "OWN", taxStatus: "EXEMPT", hasActiveStay: false, currentUse: "Ministry HQ Annex Building",
    boundaries: { north: "Main Road", south: "PWD Staff Quarter", east: "Circuit House", west: "Park Avenue" },
    recordChain: [
      { survey: "CS", khatianNo: "12", recordedOwner: "Province of Bengal", year: "1918" },
      { survey: "SA", khatianNo: "98", recordedOwner: "Govt. of East Pakistan", year: "1958" },
      { survey: "RS", khatianNo: "210", recordedOwner: "People's Republic of Bangladesh", year: "1978" },
      { survey: "CITY", khatianNo: "401", recordedOwner: "Ministry of Public Infrastructure", year: "2006" },
    ],
    neighbors: ["Dag 100", "Dag 103"], mapCoords: "30,30 170,30 170,120 30,120",
  },
  {
    id: "lp-2026-0002", propertyNo: "LP-2026-0002", parcelId: "BD-LP-DHADHA042-104",
    name: "Kakrail Regional Office Land", officeId: "off-dhk",
    geo: { division: "Dhaka", district: "Dhaka", upazila: "Ramna", unionWard: "Ward 19", mouza: "Segunbagicha", jlNo: "042" },
    surveyType: "CITY", khatianNo: "418", dags: [{ dagNo: "104", areaDecimal: 88, share: 1 }],
    totalAreaDecimal: 88, mapAreaDecimal: 84.5, landClass: "COMMERCIAL", acquisitionMode: "PURCHASE",
    acquisitionDate: "1996-11-04", deedOrOrderNo: "DEED-1996-4410", mutationStatus: "COMPLETED", mutatedKhatianNo: "M-512/99",
    possessionStatus: "OWN", taxStatus: "UP_TO_DATE", hasActiveStay: false, currentUse: "Dhaka Regional Office",
    recordChain: [
      { survey: "RS", khatianNo: "225", recordedOwner: "Private Owner (Haque Estate)", year: "1979" },
      { survey: "CITY", khatianNo: "418", recordedOwner: "Ministry of Public Infrastructure", year: "2007" },
    ],
    neighbors: ["Dag 103", "Dag 105"], mapCoords: "185,30 315,30 315,120 185,120",
  },
  {
    id: "lp-2026-0003", propertyNo: "LP-2026-0003", parcelId: "BD-LP-DHADHA019-209",
    name: "Tejgaon Central Warehouse Plot", officeId: "off-dhk",
    geo: { division: "Dhaka", district: "Dhaka", upazila: "Tejgaon", unionWard: "Ward 26", mouza: "Karwan Bazar", jlNo: "019" },
    surveyType: "RS", khatianNo: "312", dags: [{ dagNo: "209", areaDecimal: 150, share: 1 }],
    totalAreaDecimal: 150, mapAreaDecimal: 150, landClass: "INDUSTRIAL", acquisitionMode: "ACQUISITION",
    acquisitionDate: "2018-03-19", deedOrOrderNo: "LA-2018-009", mutationStatus: "IN_PROGRESS",
    possessionStatus: "OWN", taxStatus: "UP_TO_DATE", hasActiveStay: false, currentUse: "Central Logistics Store",
    recordChain: [{ survey: "RS", khatianNo: "312", recordedOwner: "DC Dhaka (Acquired)", year: "2018" }],
    neighbors: ["Dag 208", "Dag 210"], mapCoords: "330,30 470,30 470,120 330,120",
  },
  {
    id: "lp-2026-0004", propertyNo: "LP-2026-0004", parcelId: "BD-LP-DHAGAZ078-305",
    name: "Joydebpur Training Campus Plot", officeId: "off-dhk",
    geo: { division: "Dhaka", district: "Gazipur", upazila: "Sadar", unionWard: "Ward 04", mouza: "Joydebpur", jlNo: "078" },
    surveyType: "RS", khatianNo: "881", dags: [{ dagNo: "305", areaDecimal: 220, share: 1 }],
    totalAreaDecimal: 220, mapAreaDecimal: 212, landClass: "INSTITUTIONAL", acquisitionMode: "ACQUISITION",
    acquisitionDate: "2022-07-01", deedOrOrderNo: "LA-2022-114", mutationStatus: "PENDING",
    possessionStatus: "VACANT", taxStatus: "DUE", hasActiveStay: false, currentUse: "Proposed Training Institute",
    recordChain: [{ survey: "RS", khatianNo: "881", recordedOwner: "Previous Private Holders", year: "1982" }],
    neighbors: ["Dag 304", "Dag 306"], mapCoords: "30,140 190,140 190,245 30,245",
  },
  {
    id: "lp-2026-0005", propertyNo: "LP-2026-0005", parcelId: "BD-LP-CHACHG015-412",
    name: "Agrabad Commercial Lease Plot", officeId: "off-ctg",
    geo: { division: "Chattogram", district: "Chattogram", upazila: "Double Mooring", unionWard: "Ward 24", mouza: "Agrabad", jlNo: "015" },
    surveyType: "BS", khatianNo: "640", dags: [{ dagNo: "412", areaDecimal: 66, share: 1 }],
    totalAreaDecimal: 66, mapAreaDecimal: 66, landClass: "COMMERCIAL", acquisitionMode: "ALLOTMENT",
    acquisitionDate: "2001-02-15", deedOrOrderNo: "GO-CTG-2001-08", mutationStatus: "COMPLETED", mutatedKhatianNo: "M-640/04",
    possessionStatus: "LEASED", taxStatus: "UP_TO_DATE", hasActiveStay: false, currentUse: "Leased Commercial Complex",
    recordChain: [{ survey: "BS", khatianNo: "640", recordedOwner: "Ministry of Public Infrastructure", year: "2004" }],
    neighbors: ["Dag 411", "Dag 413"], mapCoords: "205,140 345,140 345,245 205,245",
  },
  {
    id: "lp-2026-0006", propertyNo: "LP-2026-0006", parcelId: "BD-LP-RAJRAJ064-508",
    name: "Sapura Encroached Strip", officeId: "off-raj",
    geo: { division: "Rajshahi", district: "Rajshahi", upazila: "Boalia", unionWard: "Ward 14", mouza: "Sapura", jlNo: "064" },
    surveyType: "RS", khatianNo: "152", dags: [{ dagNo: "508", areaDecimal: 42, share: 1 }],
    totalAreaDecimal: 42, mapAreaDecimal: 42, landClass: "VITA", acquisitionMode: "TRANSFER",
    acquisitionDate: "1992-08-10", deedOrOrderNo: "TR-1992-51", mutationStatus: "COMPLETED", mutatedKhatianNo: "M-152/95",
    possessionStatus: "ENCROACHED", taxStatus: "DUE", hasActiveStay: true, currentUse: "Unauthorized Shops (Stay Order)",
    recordChain: [{ survey: "RS", khatianNo: "152", recordedOwner: "Ministry of Public Infrastructure", year: "1995" }],
    neighbors: ["Dag 507", "Dag 509"], mapCoords: "360,140 470,140 470,245 360,245",
  },
  ...Array.from({ length: 12 }).map((_, i): LandRecord => {
    const num = i + 7;
    const id = `lp-2026-${String(num).padStart(4, "0")}`;
    const mz = MOUZAS[i % MOUZAS.length];
    const off = OFFICES[i % OFFICES.length];
    const mutStatuses: LandRecord["mutationStatus"][] = ["COMPLETED", "IN_PROGRESS", "PENDING"];
    const possStatuses: LandRecord["possessionStatus"][] = ["OWN", "LEASED", "VACANT", "OTHER_OFFICE", "ENCROACHED"];
    const taxStatuses: LandRecord["taxStatus"][] = ["UP_TO_DATE", "DUE", "EXEMPT"];
    const mut = mutStatuses[i % 3];
    const poss = possStatuses[i % 5];
    const tax = taxStatuses[i % 3];
    const area = 30 + (i * 11) % 140;
    const row = i < 6 ? 265 : 335;
    const col = (i % 6) * 74 + 30;
    return {
      id,
      propertyNo: `LP-2026-${String(num).padStart(4, "0")}`,
      parcelId: `BD-LP-${mz.division.slice(0, 3).toUpperCase()}${mz.district.slice(0, 3).toUpperCase()}${mz.jlNo}-${600 + i}`,
      name: `${mz.mouzaName} Estate Plot #${num}`,
      officeId: off.id,
      geo: { division: mz.division, district: mz.district, upazila: mz.upazila, unionWard: `Ward ${10 + i}`, mouza: mz.mouzaName, jlNo: mz.jlNo },
      surveyType: mz.latestSurvey,
      khatianNo: String(700 + i * 7),
      dags: [{ dagNo: String(600 + i), areaDecimal: area, share: 1 }],
      totalAreaDecimal: area,
      mapAreaDecimal: i % 4 === 0 ? area + 3.5 : area,
      landClass: i % 2 === 0 ? "COMMERCIAL" : "VITA",
      acquisitionMode: i % 3 === 0 ? "ACQUISITION" : "PURCHASE",
      acquisitionDate: `${2005 + (i % 18)}-0${(i % 8) + 1}-15`,
      deedOrOrderNo: `DEED-${2005 + (i % 18)}-${1200 + i}`,
      mutationStatus: mut,
      mutatedKhatianNo: mut === "COMPLETED" ? `M-${700 + i}/22` : undefined,
      possessionStatus: poss,
      taxStatus: tax,
      hasActiveStay: poss === "ENCROACHED" && i % 2 === 0,
      currentUse: poss === "VACANT" ? "Open Reserve Land" : poss === "LEASED" ? "Commercial Stall Lease" : "Regional Facility",
      recordChain: [{ survey: mz.latestSurvey, khatianNo: String(700 + i * 7), recordedOwner: mut === "COMPLETED" ? "Ministry of Public Infrastructure" : "Previous Holder", year: String(2005 + (i % 18)) }],
      mapCoords: `${col},${row} ${col + 66},${row} ${col + 66},${row + 56} ${col},${row + 56}`,
    };
  }),
];

const BUILDINGS: BuildingRecord[] = [
  { id: "bld-1", buildingNo: "BLD-2026-001", buildingName: "Main Secretariat Annex", address: "Segunbagicha, Dhaka", landId: "lp-2026-0001", buildingType: "OFFICE", floors: 8, floorAreaSqft: 64000, constructionYear: 2012, holdingNo: "H-12/A", usageAndWing: "HQ Administration & Estate", condition: "GOOD" },
  { id: "bld-2", buildingNo: "BLD-2026-002", buildingName: "Kakrail Regional Office", address: "Kakrail, Dhaka", landId: "lp-2026-0002", buildingType: "OFFICE", floors: 5, floorAreaSqft: 28000, constructionYear: 2004, holdingNo: "H-44/B", usageAndWing: "Dhaka Division Office", condition: "NEEDS_REPAIR" },
  { id: "bld-3", buildingNo: "BLD-2026-003", buildingName: "Tejgaon Logistics Warehouse", address: "Tejgaon I/A, Dhaka", landId: "lp-2026-0003", buildingType: "WAREHOUSE", floors: 2, floorAreaSqft: 32000, constructionYear: 2019, holdingNo: "H-88", usageAndWing: "Central Equipment Store", condition: "GOOD" },
  { id: "bld-4", buildingNo: "BLD-2026-004", buildingName: "Agrabad Commercial Arcade", address: "Agrabad, Chattogram", landId: "lp-2026-0005", buildingType: "SHOP", floors: 4, floorAreaSqft: 19500, constructionYear: 2008, holdingNo: "C-109", usageAndWing: "Leased Retail Spaces", condition: "GOOD" },
  { id: "bld-5", buildingNo: "BLD-2026-005", buildingName: "Officers Rest House", address: "Sapura, Rajshahi", landId: "lp-2026-0008", buildingType: "RESIDENTIAL", floors: 3, floorAreaSqft: 12000, constructionYear: 1998, holdingNo: "R-22", usageAndWing: "Transit Quarters", condition: "RISKY" },
  { id: "bld-6", buildingNo: "BLD-2026-006", buildingName: "Fatullah Record Annex", address: "Fatullah, Narayanganj", landId: "lp-2026-0010", buildingType: "OFFICE", floors: 2, floorAreaSqft: 8500, constructionYear: 2015, holdingNo: "N-14", usageAndWing: "Archive & Records", condition: "GOOD" },
];

const DOCUMENTS: LandDocument[] = LANDS.slice(0, 12).flatMap((l, idx): LandDocument[] => [
  {
    id: `ldoc-${idx}-a`, entityType: "LAND", entityId: l.id, docType: "KHATIAN", docNo: `KH-${l.khatianNo}`,
    docDate: l.acquisitionDate, issuingAuthority: "AC Land Office", fileName: `${l.propertyNo}-khatian.pdf`, fileSizeKb: 420 + idx * 18,
    custodyOffice: "HQ Record Room", almirahNo: `ALM-${(idx % 4) + 1}`, physicalFileNo: `PF-${100 + idx}`,
    securityLevel: "SENSITIVE",
    checkoutLog: idx === 1 ? [{ id: `co-${idx}`, checkedOutBy: "Adv. Tania Sultana (LEGAL)", checkedOutAt: "2026-12-01", dueReturnDate: "2026-12-15", purpose: "Court hearing reference" }] : [],
  },
  {
    id: `ldoc-${idx}-b`, entityType: "LAND", entityId: l.id, docType: idx % 3 === 0 ? "DEED" : "MOUZA_MAP",
    docNo: l.deedOrOrderNo, docDate: l.acquisitionDate, issuingAuthority: "Sub-Registry / DLRS",
    fileName: `${l.propertyNo}-${idx % 3 === 0 ? "deed" : "map"}.pdf`, fileSizeKb: 890 + idx * 25,
    custodyOffice: "HQ Record Room", almirahNo: `ALM-${(idx % 4) + 1}`, physicalFileNo: `PF-${100 + idx}`,
    securityLevel: idx % 2 === 0 ? "CONFIDENTIAL" : "GENERAL",
  },
]);

const MUTATIONS: MutationProposal[] = [
  {
    id: "mut-1", proposalNo: "MUT-2026-0001", landId: "lp-2026-0003", reason: "ACQUISITION",
    currentRecordedOwner: "DC Dhaka (Acquired)", proposedOwnerName: "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, পক্ষে গৃহায়ন ও সম্পত্তি মন্ত্রণালয়",
    acLandOffice: "AC Land Tejgaon", urgency: "TOP_PRIORITY", proposalSummary: "Update RS Khatian 312 to Ministry name post-acquisition gazette.",
    status: "APPROVED_AWAITING_DCR", createdAt: "2026-11-12", slaDueDate: "2026-12-20", acLandMemoRef: "ACL/TEJ/2026/402",
    submittedByPostId: "post-rk", linkedDakNo: "DAK-2026-00142",
    chain: [
      { stepOrder: 1, titleEn: "Section Officer", roleCode: "SO", actorName: "Md. Kamrul Hasan", status: "COMPLETED", actedAt: "2026-11-15", slaDays: 5 },
      { stepOrder: 2, titleEn: "Deputy Secretary", roleCode: "DS", actorName: "Dr. Farhana Rahman", status: "COMPLETED", actedAt: "2026-11-19", slaDays: 5 },
      { stepOrder: 3, titleEn: "Joint Secretary", roleCode: "AUTH", actorName: "Dr. Farhana Rahman", status: "COMPLETED", actedAt: "2026-11-24", slaDays: 7 },
      { stepOrder: 4, titleEn: "DCR & New Khatian", roleCode: "RK", status: "CURRENT", slaDays: 11 },
    ],
  },
  {
    id: "mut-2", proposalNo: "MUT-2026-0002", landId: "lp-2026-0004", reason: "ACQUISITION",
    currentRecordedOwner: "Private Holders", proposedOwnerName: "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, পক্ষে গৃহায়ন ও সম্পত্তি মন্ত্রণালয়",
    acLandOffice: "AC Land Gazipur Sadar", urgency: "URGENT", proposalSummary: "Mutation proposal for Joydebpur Training Campus (220 dec).",
    status: "AWAITING_APPROVAL", createdAt: "2026-12-01", slaDueDate: "2027-01-08",
    submittedByPostId: "post-rk",
    chain: [
      { stepOrder: 1, titleEn: "Section Officer", roleCode: "SO", actorName: "Md. Kamrul Hasan", status: "COMPLETED", actedAt: "2026-12-05", slaDays: 5 },
      { stepOrder: 2, titleEn: "Joint Secretary", roleCode: "AUTH", status: "CURRENT", slaDays: 7 },
      { stepOrder: 3, titleEn: "DCR & New Khatian", roleCode: "RK", status: "PENDING", slaDays: 16 },
    ],
  },
  {
    id: "mut-3", proposalNo: "MUT-2026-0003", landId: "lp-2026-0008", reason: "PURCHASE",
    currentRecordedOwner: "Previous Owner", proposedOwnerName: "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, পক্ষে গৃহায়ন ও সম্পত্তি মন্ত্রণালয়",
    acLandOffice: "AC Land Boalia", urgency: "ORDINARY", proposalSummary: "Regularize mutation after purchase deed registration.",
    status: "UNDER_VERIFICATION", createdAt: "2026-12-10", slaDueDate: "2027-01-18",
    submittedByPostId: "post-field-dhk",
    chain: [
      { stepOrder: 1, titleEn: "Record Verification", roleCode: "RK", status: "CURRENT", slaDays: 7 },
      { stepOrder: 2, titleEn: "Joint Secretary", roleCode: "AUTH", status: "PENDING", slaDays: 7 },
      { stepOrder: 3, titleEn: "DCR & New Khatian", roleCode: "RK", status: "PENDING", slaDays: 14 },
    ],
  },
  {
    id: "mut-4", proposalNo: "MUT-2026-0004", landId: "lp-2026-0011", reason: "TRANSFER",
    currentRecordedOwner: "Sister Dept.", proposedOwnerName: "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, পক্ষে গৃহায়ন ও সম্পত্তি মন্ত্রণালয়",
    acLandOffice: "AC Land Fatullah", urgency: "ORDINARY", proposalSummary: "Inter-office transfer mutation pending objection hearing.",
    status: "HEARING_OBJECTION", createdAt: "2026-11-28", slaDueDate: "2027-01-05", hearingDate: "2027-01-03",
    submittedByPostId: "post-rk",
    chain: [
      { stepOrder: 1, titleEn: "Section Officer", roleCode: "SO", status: "COMPLETED", slaDays: 5 },
      { stepOrder: 2, titleEn: "Hearing & Objection", roleCode: "LEGAL", status: "CURRENT", slaDays: 10 },
      { stepOrder: 3, titleEn: "Joint Secretary", roleCode: "AUTH", status: "PENDING", slaDays: 7 },
    ],
  },
  {
    id: "mut-5", proposalNo: "MUT-2026-0005", landId: "lp-2026-0014", reason: "ALLOTMENT",
    currentRecordedOwner: "Khas Land", proposedOwnerName: "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, পক্ষে গৃহায়ন ও সম্পত্তি মন্ত্রণালয়",
    acLandOffice: "AC Land Ramna", urgency: "ORDINARY", proposalSummary: "Returned due to missing CS-to-RS chain copy.",
    status: "RETURNED", createdAt: "2026-11-20", slaDueDate: "2026-12-28",
    submittedByPostId: "post-rk",
    chain: [
      { stepOrder: 1, titleEn: "Record Verification", roleCode: "RK", status: "RETURNED", remark: "Attach certified RS Khatian.", slaDays: 7 },
      { stepOrder: 2, titleEn: "Joint Secretary", roleCode: "AUTH", status: "PENDING", slaDays: 7 },
    ],
  },
  {
    id: "mut-6", proposalNo: "MUT-2026-0006", landId: "lp-2026-0001", reason: "ALLOTMENT",
    currentRecordedOwner: "Govt. Allotment", proposedOwnerName: "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার, পক্ষে গৃহায়ন ও সম্পত্তি মন্ত্রণালয়",
    acLandOffice: "AC Land Ramna", urgency: "ORDINARY", proposalSummary: "Completed mutation for Secretariat Annex Plot.",
    status: "COMPLETED", createdAt: "2026-02-10", slaDueDate: "2026-03-20", dcrReceiptNo: "DCR-2026-0881", dcrFeeBdt: 1170, newKhatianNo: "M-401/88",
    submittedByPostId: "post-rk",
    chain: [
      { stepOrder: 1, titleEn: "Section Officer", roleCode: "SO", status: "COMPLETED", slaDays: 5 },
      { stepOrder: 2, titleEn: "Joint Secretary", roleCode: "AUTH", status: "COMPLETED", slaDays: 7 },
      { stepOrder: 3, titleEn: "DCR & New Khatian", roleCode: "RK", status: "COMPLETED", slaDays: 14 },
    ],
  },
];

const CORRESPONDENCE: CorrespondenceItem[] = [
  { id: "cor-1", smarokNo: "SMR-LP-2026-001", kind: "NOTICE", noticeType: "LEASE_CALL", landOrCaseId: "lp-2026-0005", subject: "Public Notice for Commercial Lease Renewal (Agrabad)", body: "Applications are invited for commercial space renewal under standard govt terms.", counterparty: "General Public / Lessees", issuedAt: "2026-12-10", expectedReplyDate: "2027-01-09", replyReceived: false, publishToPortal: true, priority: "ORDINARY", reminderCount: 0 },
  { id: "cor-2", smarokNo: "SMR-LP-2026-002", kind: "NOTICE", noticeType: "EVICTION_1970", landOrCaseId: "lp-2026-0006", subject: "Statutory 30-Day Notice under Ordinance XXIV of 1970", body: "Unauthorized occupants must vacate Dag 508, Mouza Sapura within 30 days.", counterparty: "Unauthorized Occupants", issuedAt: "2026-12-01", expectedReplyDate: "2026-12-31", replyReceived: false, publishToPortal: true, priority: "URGENT", reminderCount: 1 },
  { id: "cor-3", smarokNo: "SMR-LP-2026-003", kind: "INTER_MINISTRY", landOrCaseId: "lp-2026-0003", subject: "Request for Certified Acquisition Gazette & Handover Map", body: "Requested DC Dhaka Land Acquisition Branch for certified copy.", counterparty: "DC Office, Dhaka", issuedAt: "2026-11-25", expectedReplyDate: "2026-12-20", replyReceived: false, priority: "URGENT", reminderCount: 2, linkedDakNo: "DAK-2026-00161" },
  { id: "cor-4", smarokNo: "SMR-LP-2026-004", kind: "APPLICATION", landOrCaseId: "lp-2026-0005", subject: "Renewal Request for Commercial Plot Lease", body: "Submitted via Citizen Portal.", counterparty: "Meghna Traders Ltd.", issuedAt: "2026-12-14", expectedReplyDate: "2026-12-29", replyReceived: true, priority: "ORDINARY", reminderCount: 0 },
  { id: "cor-5", smarokNo: "SMR-LP-2026-005", kind: "NOTICE", noticeType: "TAX", landOrCaseId: "lp-2026-0004", subject: "LD Tax Arrears & Exemption Verification Notice", body: "Submit exemption order or pay dues for FY 2026-2027.", counterparty: "Gazipur Field Office", issuedAt: "2026-12-05", expectedReplyDate: "2026-12-25", replyReceived: false, publishToPortal: false, priority: "ORDINARY", reminderCount: 0 },
];

const LEASES: LeaseRecord[] = [
  { id: "lse-1", leaseNo: "LSE-2026-0001", landId: "lp-2026-0005", lesseeName: "Meghna Traders Ltd.", lesseeNidOrReg: "TRAD-CTG-99102", lesseeMobile: "01711009988", lesseeAddress: "Agrabad, Chattogram", purpose: "Commercial Arcade Floor", startDate: "2022-01-01", endDate: "2027-02-28", salamiBdt: 500000, annualRentBdt: 240000, duesBdt: 0, paymentSchedule: "ANNUAL", status: "EXPIRING_SOON" },
  { id: "lse-2", leaseNo: "LSE-2026-0002", landId: "lp-2026-0008", lesseeName: "Padma Agro Logistics", lesseeNidOrReg: "19902611223344556", lesseeMobile: "01811223344", lesseeAddress: "Sapura, Rajshahi", purpose: "Cold Storage Annex", startDate: "2024-07-01", endDate: "2029-06-30", salamiBdt: 300000, annualRentBdt: 180000, duesBdt: 90000, paymentSchedule: "HALF_YEARLY", status: "ACTIVE" },
  { id: "lse-3", leaseNo: "LSE-2026-0003", landId: "lp-2026-0012", lesseeName: "Uttara Civic Trust", lesseeNidOrReg: "NGO-2019-441", lesseeMobile: "01911445566", lesseeAddress: "Dhaka", purpose: "Community Library Allotment", startDate: "2021-01-01", endDate: "2031-12-31", salamiBdt: 0, annualRentBdt: 12000, duesBdt: 0, paymentSchedule: "ANNUAL", status: "ACTIVE", isAllotment: true },
  { id: "lse-4", leaseNo: "LSE-2026-0004", landId: "lp-2026-0016", lesseeName: "Karnaphuli Motors", lesseeNidOrReg: "TRAD-CTG-44210", lesseeMobile: "01611778899", lesseeAddress: "Chattogram", purpose: "Service Yard", startDate: "2026-12-01", endDate: "2031-11-30", salamiBdt: 250000, annualRentBdt: 150000, duesBdt: 0, paymentSchedule: "QUARTERLY", status: "APPLICATION" },
];

const ENCROACHMENTS: EncroachmentCase[] = [
  { id: "enc-1", caseNo: "ENC-2026-0001", landId: "lp-2026-0006", encroacherName: "M/s Local Market Syndicate", encroachedAreaDecimal: 12.5, affectedDagNos: "508 (East)", encroachmentType: "COMMERCIAL", detectedDate: "2026-10-14", source: "FIELD_OFFICE", status: "COURT_STAY", evictionNoticeDate: "2026-11-01", evictionVacateDays: 30, appealDeadline: "2026-12-31", courtCaseNo: "WRIT-4412/2026", hasBoundaryDispute: true, remarks: "High Court status-quo stay active." },
  { id: "enc-2", caseNo: "ENC-2026-0002", landId: "lp-2026-0011", encroacherName: "Unknown Occupants", encroachedAreaDecimal: 5.2, affectedDagNos: "604", encroachmentType: "STRUCTURE", detectedDate: "2026-11-20", source: "INSPECTION", status: "NOTICE_ISSUED", evictionNoticeDate: "2026-12-05", evictionVacateDays: 30, appealDeadline: "2027-01-04", remarks: "30-day Ordinance XXIV notice pasted on site." },
  { id: "enc-3", caseNo: "ENC-2026-0003", landId: "lp-2026-0016", encroacherName: "Adjacent Plot Holder", encroachedAreaDecimal: 3.1, affectedDagNos: "609", encroachmentType: "CULTIVATION", detectedDate: "2026-12-02", source: "CITIZEN_COMPLAINT", status: "OPEN", hasBoundaryDispute: true, remarks: "Demarcation requested from Surveyor." },
];

const ACQUISITIONS: AcquisitionCase[] = [
  { id: "acq-1", caseNo: "ACQ-2026-0001", projectName: "Joydebpur Regional Training Hub", requestingOffice: "off-dhk", acquiringEntityType: "GOVT_200_PREMIUM", mouza: "Joydebpur", khatianDagSummary: "KH-881 / Dag 305", areaDecimal: 220, dcOffice: "DC Gazipur", stage: "GAZETTE", baseMarketValueBdt: 40000000, structuresValueBdt: 2500000, treesCropsValueBdt: 350000, severanceDamagesBdt: 0, premiumBdt: 80000000, totalAwardBdt: 122850000, sec28ArbitratorDeadline: "2027-01-15", gazetteDate: "2026-11-28" },
  { id: "acq-2", caseNo: "ACQ-2026-0002", projectName: "Tejgaon Logistics Expansion", requestingOffice: "off-hq", acquiringEntityType: "GOVT_200_PREMIUM", mouza: "Karwan Bazar", khatianDagSummary: "KH-315 / Dag 211", areaDecimal: 45, dcOffice: "DC Dhaka", stage: "AWARD", baseMarketValueBdt: 18000000, structuresValueBdt: 1200000, treesCropsValueBdt: 0, severanceDamagesBdt: 500000, premiumBdt: 36000000, totalAwardBdt: 55700000, sec28ArbitratorDeadline: "2027-01-25" },
  { id: "acq-3", caseNo: "ACQ-2026-0003", projectName: "Utility Corridor Access Road", requestingOffice: "off-ctg", acquiringEntityType: "PRIVATE_300_PREMIUM", mouza: "Agrabad", khatianDagSummary: "KH-649 / Dag 419", areaDecimal: 18, dcOffice: "DC Chattogram", stage: "SEC4_NOTICE", baseMarketValueBdt: 6000000, structuresValueBdt: 0, treesCropsValueBdt: 100000, severanceDamagesBdt: 0, premiumBdt: 18000000, totalAwardBdt: 24100000 },
];

const HANDOVERS: HandoverRecord[] = [
  { id: "hnd-1", orderNo: "HO-2026-001", landId: "lp-2026-0003", direction: "TAKEOVER", counterpartyOffice: "DC Office, Dhaka (LA Branch)", orderDate: "2026-09-10", jointInspectionDate: "2026-09-18", partyASignatory: "ADC (LA), Dhaka", partyBSignatory: "Sharmin Akter", status: "COMPLETED" },
  { id: "hnd-2", orderNo: "HO-2026-002", landId: "lp-2026-0009", direction: "INTER_OFFICE", counterpartyOffice: "Rajshahi Field Office", orderDate: "2026-12-01", jointInspectionDate: "2027-01-05", partyASignatory: "Dhaka Estate Officer", partyBSignatory: "Rajshahi Estate Officer", status: "PENDING" },
];

const TAXES: TaxRecord[] = LANDS.slice(0, 12).map((l, idx): TaxRecord => {
  const isExempt = l.taxStatus === "EXEMPT";
  const isDue = l.taxStatus === "DUE";
  const years = isDue ? (idx % 2 === 0 ? 3 : 1) : 1;
  const base = isExempt ? 0 : Math.round(l.totalAreaDecimal * 120 * years);
  const penalty = isDue && years >= 3 ? Math.round((base * 6.25 * years) / 100) : 0;
  return {
    id: `tax-${idx + 1}`,
    landId: l.id,
    taxType: idx % 3 === 0 ? "HOLDING_TAX" : "LD_TAX",
    fiscalYear: "2026-2027",
    isExempt,
    exemptionOrderRef: isExempt ? "MOF-EXEMPT-2024-11" : undefined,
    ratePerDecimal: 120,
    baseDemandBdt: base,
    arrearsYears: isDue ? years : 0,
    penaltyBdt: penalty,
    totalDemandBdt: base + penalty,
    status: isExempt ? "EXEMPT" : isDue ? "DUE" : "PAID",
    dakhilaNo: !isExempt && !isDue ? `DKL-2026-${1000 + idx}` : undefined,
    paidDate: !isExempt && !isDue ? "2026-08-19" : undefined,
  };
});

const VALUATIONS: ValuationRecord[] = [
  { id: "val-1", landId: "lp-2026-0001", purpose: "ACCOUNTING", valuerOrg: "PWD Valuation Cell", landValueBdt: 330000000, buildingValueBdt: 145000000, totalValueBdt: 475000000, valuationDate: "2026-01-15", validUntil: "2028-01-14" },
  { id: "val-2", landId: "lp-2026-0005", purpose: "LEASE", valuerOrg: "Chattogram DC Valuation Board", landValueBdt: 132000000, buildingValueBdt: 48000000, totalValueBdt: 180000000, valuationDate: "2025-06-01", validUntil: "2027-05-31" },
];

const MAINTENANCE: MaintenanceRecord[] = [
  { id: "mnt-1", landOrBuildingId: "bld-2", inspectionDate: "2026-11-10", inspectorName: "Rezaul Karim", condition: "NEEDS_REPAIR", workDescription: "Boundary wall plaster & roof waterproofing", estimatedCostBdt: 420000, nextInspectionDate: "2027-02-10", status: "OPEN" },
  { id: "mnt-2", landOrBuildingId: "bld-5", inspectionDate: "2026-10-20", inspectorName: "Rezaul Karim", condition: "RISKY", workDescription: "Structural retrofit assessment required", estimatedCostBdt: 1850000, nextInspectionDate: "2027-01-10", status: "OPEN" },
];

const SURVEYS: SurveyDemarcation[] = [
  { id: "srv-1", workOrderNo: "WO-SV-2026-001", landId: "lp-2026-0002", inspectionDate: "2026-12-08", mapSheetNo: "SH-042/2", measuredAreaDecimal: 84.5, recordAreaDecimal: 88, varianceDecimal: -3.5, pillarsInstalled: 6, boundariesMatch: false, reconciled: false, surveyorName: "Rezaul Karim", remarks: "West roadside widening shifted boundary." },
  { id: "srv-2", workOrderNo: "WO-SV-2026-002", landId: "lp-2026-0004", inspectionDate: "2026-11-30", mapSheetNo: "SH-078/1", measuredAreaDecimal: 212, recordAreaDecimal: 220, varianceDecimal: -8, pillarsInstalled: 10, boundariesMatch: false, reconciled: false, surveyorName: "Rezaul Karim", remarks: "Canal embankment overlap verified." },
  { id: "srv-3", workOrderNo: "WO-SV-2026-003", landId: "lp-2026-0001", inspectionDate: "2026-10-12", mapSheetNo: "SH-042/1", measuredAreaDecimal: 165, recordAreaDecimal: 165, varianceDecimal: 0, pillarsInstalled: 8, boundariesMatch: true, reconciled: true, surveyorName: "Rezaul Karim" },
];

const APPROVAL_CHAINS: ApprovalChainConfig[] = [
  { id: "ch-mut", workType: "MUTATION", thresholdNote: "All mutation proposals", effectiveFrom: "2026-01-01", steps: [{ order: 1, title: "Record Verification", roleCode: "RK", slaDays: 7 }, { order: 2, title: "Section Officer", roleCode: "SO", slaDays: 5 }, { order: 3, title: "Joint Secretary", roleCode: "AUTH", slaDays: 7 }, { order: 4, title: "DCR & New Khatian", roleCode: "RK", slaDays: 9 }] },
  { id: "ch-lse", workType: "LEASE", thresholdNote: "≤ 5 yrs: JS | > 5 yrs: Secretary", effectiveFrom: "2026-01-01", steps: [{ order: 1, title: "Legal Clearance", roleCode: "LEGAL", slaDays: 5 }, { order: 2, title: "Finance Rent Review", roleCode: "FIN", slaDays: 5 }, { order: 3, title: "Approving Authority", roleCode: "AUTH", slaDays: 7 }] },
  { id: "ch-evc", workType: "EVICTION", thresholdNote: "Ordinance XXIV 1970 (30d notice)", effectiveFrom: "2026-01-01", steps: [{ order: 1, title: "Survey Confirmation", roleCode: "SURV", slaDays: 5 }, { order: 2, title: "Legal Notice Approval", roleCode: "LEGAL", slaDays: 7 }, { order: 3, title: "Eviction Order", roleCode: "AUTH", slaDays: 7 }] },
  { id: "ch-dsp", workType: "DISPOSAL", thresholdNote: "Requires Finance Consent + Secretary", effectiveFrom: "2026-01-01", steps: [{ order: 1, title: "Valuation Check", roleCode: "FIN", slaDays: 5 }, { order: 2, title: "Legal Check", roleCode: "LEGAL", slaDays: 5 }, { order: 3, title: "Secretary Approval", roleCode: "AUTH", slaDays: 10 }] },
];

const AUDIT_LOGS: LandAuditLog[] = [
  { id: "la-1", timestamp: "2026-12-20T10:15:00+06:00", actorName: "Tahmid Afsar Shapno", actorRole: "SUPER_ADMIN", action: "PORTFOLIO_SEEDED", entityType: "SYSTEM", entityRef: "LAND-V1", summary: "Initialized Land & Property demo portfolio (18 plots, 6 buildings)." },
  { id: "la-2", timestamp: "2026-12-18T14:22:00+06:00", actorName: "Dr. Farhana Rahman", actorRole: "AUTH", action: "MUTATION_APPROVED", entityType: "MUTATION", entityRef: "MUT-2026-0001", summary: "Approved mutation proposal MUT-2026-0001; awaiting DCR fee." },
  { id: "la-3", timestamp: "2026-12-08T16:40:00+06:00", actorName: "Rezaul Karim", actorRole: "SURV", action: "MISMATCH_FLAGGED", entityType: "SURVEY", entityRef: "WO-SV-2026-001", summary: "Flagged -3.5 dec variance on LP-2026-0002 (Kakrail Regional Office)." },
  { id: "la-4", timestamp: "2026-12-01T11:05:00+06:00", actorName: "Adv. Tania Sultana", actorRole: "LEGAL", action: "EVICTION_NOTICE", entityType: "ENCROACHMENT", entityRef: "ENC-2026-0001", summary: "Issued 30-day Ordinance XXIV notice on Sapura plot (Dag 508)." },
];

export function createLandSeedDb(): LandMockDb {
  return {
    offices: OFFICES,
    mouzas: MOUZAS,
    lands: LANDS,
    buildings: BUILDINGS,
    documents: DOCUMENTS,
    mutations: MUTATIONS,
    correspondence: CORRESPONDENCE,
    leases: LEASES,
    encroachments: ENCROACHMENTS,
    acquisitions: ACQUISITIONS,
    handovers: HANDOVERS,
    taxes: TAXES,
    valuations: VALUATIONS,
    maintenance: MAINTENANCE,
    surveys: SURVEYS,
    approvalChains: APPROVAL_CHAINS,
    auditLogs: AUDIT_LOGS,
    settings: {
      ministryNameEn: "Ministry of Public Infrastructure & Estates (Sample)",
      ministryNameBn: "জনঅবকাঠামো ও সম্পত্তি মন্ত্রণালয় (নমুনা)",
      mutationAppFeeBdt: 70,
      mutationDcrFeeBdt: 1100,
      mutationSlaDays: 28,
      nextPropertySerial: 19,
      nextProposalSerial: 7,
      nextLeaseSerial: 5,
      nextCaseSerial: 4,
      nextSmarokSerial: 6,
    },
  };
}
