import type { OrganogramNode, PostHolder } from "@/modules/e-office/types/eOfficeTypes";

export const MOCK_ORGANOGRAM: OrganogramNode[] = [
  { id: "min-1", level: "MINISTRY", codeSegment: "05", nameBn: "জনপ্রশাসন মন্ত্রণালয়", nameEn: "Ministry of Public Administration" },
  { id: "wing-admin", parentId: "min-1", level: "WING", codeSegment: "130", nameBn: "প্রশাসন অনুবিভাগ", nameEn: "Administration Wing" },
  { id: "sec-admin-1", parentId: "wing-admin", level: "SECTION", codeSegment: "08", nameBn: "প্রশাসন-১ শাখা", nameEn: "Administration-1 Section" },
  { id: "sec-estab", parentId: "wing-admin", level: "SECTION", codeSegment: "13", nameBn: "সংস্থাপন শাখা", nameEn: "Establishment Section" },
  { id: "sec-budget", parentId: "wing-admin", level: "SECTION", codeSegment: "20", nameBn: "বাজেট ও নিরীক্ষা শাখা", nameEn: "Budget & Audit Section" },
  { id: "sec-proc", parentId: "wing-admin", level: "SECTION", codeSegment: "07", nameBn: "ক্রয় শাখা", nameEn: "Procurement Section" },
  { id: "sec-ict", parentId: "wing-admin", level: "SECTION", codeSegment: "25", nameBn: "আইসিটি ও ই-গভর্ন্যান্স সেল", nameEn: "ICT & e-Governance Cell" },
  { id: "sec-legal", parentId: "wing-admin", level: "SECTION", codeSegment: "04", nameBn: "আইন শাখা", nameEn: "Legal Affairs Section" },
  { id: "sec-reg", parentId: "wing-admin", level: "SECTION", codeSegment: "01", nameBn: "কেন্দ্রীয় রেজিস্ট্রি শাখা", nameEn: "Central Registry" },
];

export const MOCK_POST_HOLDERS: PostHolder[] = [
  {
    userId: "u-super",
    postId: "post-super",
    nameBn: "তাহমিদ আফসার স্বপ্ন",
    nameEn: "Tahmid Afsar Shapno",
    designationBn: "সুপার অ্যাডমিনিস্ট্রেটর (সর্বোচ্চ ক্ষমতা)",
    designationEn: "Cabinet Super Administrator",
    sectionId: "sec-ict",
    sectionNameEn: "ICT & e-Governance Cell",
    sectionNameBn: "আইসিটি ও ই-গভর্ন্যান্স সেল",
    role: "SUPER_ADMIN",
    email: "superadmin@gov360.gov.bd",
  },
  {
    userId: "u-admin",
    postId: "post-admin",
    nameBn: "তাহমিদ আফসার স্বপ্ন",
    nameEn: "Tahmid Afsar Shapno",
    designationBn: "সিস্টেম অ্যাডমিনিস্ট্রেটর",
    designationEn: "System Administrator",
    sectionId: "sec-ict",
    sectionNameEn: "ICT & e-Governance Cell",
    sectionNameBn: "আইসিটি ও ই-গভর্ন্যান্স সেল",
    role: "ADMIN",
    email: "admin@gov360.gov.bd",
  },
  {
    userId: "u-auth",
    postId: "post-js",
    nameBn: "ড. ফারহানা রহমান",
    nameEn: "Dr. Farhana Rahman",
    designationBn: "যুগ্ম সচিব",
    designationEn: "Joint Secretary",
    sectionId: "sec-admin-1",
    sectionNameEn: "Administration-1 Section",
    sectionNameBn: "প্রশাসন-১ শাখা",
    role: "AUTH",
    email: "js.admin@gov360.gov.bd",
  },
  {
    userId: "u-so",
    postId: "post-so-1",
    nameBn: "মোঃ কামরুল হাসান",
    nameEn: "Md. Kamrul Hasan",
    designationBn: "সিনিয়র সহকারী সচিব",
    designationEn: "Senior Assistant Secretary",
    sectionId: "sec-admin-1",
    sectionNameEn: "Administration-1 Section",
    sectionNameBn: "প্রশাসন-১ শাখা",
    role: "SO",
    email: "sas.admin1@gov360.gov.bd",
  },
  {
    userId: "u-da",
    postId: "post-da-1",
    nameBn: "নুসরাত জাহান",
    nameEn: "Nusrat Jahan",
    designationBn: "প্রশাসনিক কর্মকর্তা",
    designationEn: "Administrative Officer",
    sectionId: "sec-admin-1",
    sectionNameEn: "Administration-1 Section",
    sectionNameBn: "প্রশাসন-১ শাখা",
    role: "DA",
    email: "ao.admin1@gov360.gov.bd",
  },
  {
    userId: "u-reg",
    postId: "post-reg",
    nameBn: "রফিকুল ইসলাম",
    nameEn: "Rafiqul Islam",
    designationBn: "ডাক গ্রহণ ও প্রেরণ কর্মকর্তা",
    designationEn: "Dispatch & Receipt Officer",
    sectionId: "sec-reg",
    sectionNameEn: "Central Registry",
    sectionNameBn: "কেন্দ্রীয় রেজিস্ট্রি শাখা",
    role: "REG",
    email: "registry@gov360.gov.bd",
  },
  {
    userId: "u-aud",
    postId: "post-aud",
    nameBn: "সাদিয়া আফরিন",
    nameEn: "Sadia Afrin",
    designationBn: "নিরীক্ষা কর্মকর্তা",
    designationEn: "Audit Officer",
    sectionId: "sec-budget",
    sectionNameEn: "Budget & Audit Section",
    sectionNameBn: "বাজেট ও নিরীক্ষা শাখা",
    role: "AUD",
    email: "audit@gov360.gov.bd",
  },
];

export function findPostHolder(postId?: string): PostHolder | undefined {
  if (!postId) return undefined;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("pakiza_gov360_eoffice_v5");
      if (raw) {
        const parsed = JSON.parse(raw) as { postHolders?: PostHolder[] };
        const dynamicMatch = parsed.postHolders?.find((p) => p.postId === postId);
        if (dynamicMatch) return dynamicMatch;
      }
    } catch {
      // Fallback to static seed
    }
  }
  return MOCK_POST_HOLDERS.find((p) => p.postId === postId);
}
