import { create } from "zustand";
import { persist } from "zustand/middleware";

export type EOfficeRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "REG"
  | "DA"
  | "SO"
  | "AUTH"
  | "AUD"
  // Citizen Services roles
  | "INSP"
  | "UDC"
  // Land & Property roles
  | "RK"
  | "SURV"
  | "LEGAL"
  | "FIN"
  | "FIELD"
  // Grievance & Citizen Support roles
  | "GRO"
  | "CO"
  | "INV"
  | "APP_AUTH";
export type AppLanguage = "en" | "bn";
export type AppTheme = "light" | "dark";

export interface DemoRoleProfile {
  role: EOfficeRole;
  userId: string;
  postId: string;
  labelEn: string;
  labelBn: string;
  nameEn: string;
  nameBn: string;
  designationEn: string;
  designationBn: string;
  sectionEn: string;
  sectionBn: string;
  email: string;
}

export const DEMO_ROLE_PROFILES: Record<EOfficeRole, DemoRoleProfile> = {
  SUPER_ADMIN: {
    role: "SUPER_ADMIN",
    userId: "u-super",
    postId: "post-super",
    labelEn: "Super Admin",
    labelBn: "সুপার অ্যাডমিন",
    nameEn: "Tahmid Afsar Shapno",
    nameBn: "তাহমিদ আফসার স্বপ্ন",
    designationEn: "Cabinet Super Administrator",
    designationBn: "সুপার অ্যাডমিনিস্ট্রেটর (সর্বোচ্চ ক্ষমতা)",
    sectionEn: "Cabinet Oversight & Central IT",
    sectionBn: "মন্ত্রিপরিষদ তদারকি ও কেন্দ্রীয় আইটি",
    email: "superadmin@gov360.gov.bd",
  },
  ADMIN: {
    role: "ADMIN",
    userId: "u-admin",
    postId: "post-admin",
    labelEn: "Office Admin",
    labelBn: "অফিস অ্যাডমিন",
    nameEn: "Tahmid Afsar Shapno",
    nameBn: "তাহমিদ আফসার স্বপ্ন",
    designationEn: "System Administrator",
    designationBn: "সিস্টেম অ্যাডমিনিস্ট্রেটর",
    sectionEn: "ICT & e-Governance Cell",
    sectionBn: "আইসিটি ও ই-গভর্ন্যান্স সেল",
    email: "admin@gov360.gov.bd",
  },
  AUTH: {
    role: "AUTH",
    userId: "u-auth",
    postId: "post-js",
    labelEn: "Approving Authority",
    labelBn: "অনুমোদনকারী কর্তৃপক্ষ",
    nameEn: "Dr. Farhana Rahman",
    nameBn: "ড. ফারহানা রহমান",
    designationEn: "Joint Secretary",
    designationBn: "যুগ্ম সচিব",
    sectionEn: "Administration Wing",
    sectionBn: "প্রশাসন অনুবিভাগ",
    email: "js.admin@gov360.gov.bd",
  },
  SO: {
    role: "SO",
    userId: "u-so",
    postId: "post-so-1",
    labelEn: "Section Officer",
    labelBn: "শাখা কর্মকর্তা",
    nameEn: "Md. Kamrul Hasan",
    nameBn: "মোঃ কামরুল হাসান",
    designationEn: "Senior Assistant Secretary",
    designationBn: "সিনিয়র সহকারী সচিব",
    sectionEn: "Administration-1 Section",
    sectionBn: "প্রশাসন-১ শাখা",
    email: "sas.admin1@gov360.gov.bd",
  },
  DA: {
    role: "DA",
    userId: "u-da",
    postId: "post-da-1",
    labelEn: "Dealing Assistant",
    labelBn: "সহকারী / অফিস সহকারী",
    nameEn: "Nusrat Jahan",
    nameBn: "নুসরাত জাহান",
    designationEn: "Administrative Officer",
    designationBn: "প্রশাসনিক কর্মকর্তা",
    sectionEn: "Administration-1 Section",
    sectionBn: "প্রশাসন-১ শাখা",
    email: "ao.admin1@gov360.gov.bd",
  },
  REG: {
    role: "REG",
    userId: "u-reg",
    postId: "post-reg",
    labelEn: "Dak Receipt / Registry",
    labelBn: "ডাক গ্রহণ ও রেজিস্ট্রি",
    nameEn: "Rafiqul Islam",
    nameBn: "রফিকুল ইসলাম",
    designationEn: "Dispatch & Receipt Officer",
    designationBn: "ডাক গ্রহণ ও প্রেরণ কর্মকর্তা",
    sectionEn: "Central Registry",
    sectionBn: "কেন্দ্রীয় রেজিস্ট্রি শাখা",
    email: "registry@gov360.gov.bd",
  },
  AUD: {
    role: "AUD",
    userId: "u-aud",
    postId: "post-aud",
    labelEn: "Viewer / Auditor",
    labelBn: "পর্যবেক্ষক / নিরীক্ষক",
    nameEn: "Sadia Afrin",
    nameBn: "সাদিয়া আফরিন",
    designationEn: "Audit Officer",
    designationBn: "নিরীক্ষা কর্মকর্তা",
    sectionEn: "Internal Audit Cell",
    sectionBn: "অভ্যন্তরীণ নিরীক্ষা সেল",
    email: "audit@gov360.gov.bd",
  },
  INSP: {
    role: "INSP",
    userId: "u-insp",
    postId: "post-insp-1",
    labelEn: "Field Inspector",
    labelBn: "মাঠ পরিদর্শক",
    nameEn: "Mahmudul Hasan",
    nameBn: "মাহমুদুল হাসান",
    designationEn: "Field Inspection Officer",
    designationBn: "মাঠ পরিদর্শন কর্মকর্তা",
    sectionEn: "Citizen Inspection Unit",
    sectionBn: "নাগরিক সেবা পরিদর্শন ইউনিট",
    email: "inspector@gov360.gov.bd",
  },
  UDC: {
    role: "UDC",
    userId: "u-udc",
    postId: "post-udc-1",
    labelEn: "Counter / UDC Operator",
    labelBn: "কাউন্টার / ইউডিসি অপারেটর",
    nameEn: "Shamim Ahmed",
    nameBn: "শামীম আহমেদ",
    designationEn: "Service Counter Operator",
    designationBn: "সেবা কাউন্টার অপারেটর",
    sectionEn: "One-Stop Service Desk",
    sectionBn: "ওয়ান-স্টপ সার্ভিস ডেস্ক",
    email: "counter@gov360.gov.bd",
  },
  RK: {
    role: "RK",
    userId: "u-rk",
    postId: "post-rk",
    labelEn: "Land Record Keeper",
    labelBn: "ভূমি রেকর্ড রক্ষক",
    nameEn: "Abdul Karim",
    nameBn: "আব্দুল করিম",
    designationEn: "Record Keeper (Khatian/Deed)",
    designationBn: "রেকর্ড রক্ষক (খতিয়ান ও দলিল)",
    sectionEn: "Land Records Cell",
    sectionBn: "ভূমি রেকর্ড শাখা",
    email: "recordkeeper@gov360.gov.bd",
  },
  SURV: {
    role: "SURV",
    userId: "u-surv",
    postId: "post-surv",
    labelEn: "Surveyor / Amin",
    labelBn: "সার্ভেয়ার / আমিন",
    nameEn: "Rezaul Karim",
    nameBn: "রেজাউল করিম",
    designationEn: "Land Surveyor (Amin)",
    designationBn: "ভূমি জরিপকারী (আমিন)",
    sectionEn: "Survey & Demarcation Wing",
    sectionBn: "জরিপ ও সীমানা শাখা",
    email: "surveyor@gov360.gov.bd",
  },
  LEGAL: {
    role: "LEGAL",
    userId: "u-legal",
    postId: "post-legal",
    labelEn: "Legal Officer",
    labelBn: "আইন কর্মকর্তা",
    nameEn: "Adv. Tania Sultana",
    nameBn: "অ্যাড. তানিয়া সুলতানা",
    designationEn: "Legal Affairs Officer",
    designationBn: "আইন বিষয়ক কর্মকর্তা",
    sectionEn: "Legal & Litigation Wing",
    sectionBn: "আইন ও মামলা শাখা",
    email: "legal@gov360.gov.bd",
  },
  FIN: {
    role: "FIN",
    userId: "u-fin",
    postId: "post-fin",
    labelEn: "Finance Officer",
    labelBn: "অর্থ ও হিসাব কর্মকর্তা",
    nameEn: "Nazmul Huda",
    nameBn: "নাজমুল হুদা",
    designationEn: "Accounts & Revenue Officer",
    designationBn: "হিসাব ও রাজস্ব কর্মকর্তা",
    sectionEn: "Finance, Tax & Rent Wing",
    sectionBn: "অর্থ, কর ও ভাড়া শাখা",
    email: "finance@gov360.gov.bd",
  },
  FIELD: {
    role: "FIELD",
    userId: "u-field",
    postId: "post-field-dhk",
    labelEn: "Field Office Officer",
    labelBn: "মাঠ কার্যালয় কর্মকর্তা",
    nameEn: "Sharmin Akter",
    nameBn: "শারমিন আক্তার",
    designationEn: "Regional Estate Officer",
    designationBn: "আঞ্চলিক এস্টেট কর্মকর্তা",
    sectionEn: "Dhaka Regional Field Office",
    sectionBn: "ঢাকা আঞ্চলিক মাঠ কার্যালয়",
    email: "field.dhaka@gov360.gov.bd",
  },
  GRO: {
    role: "GRO",
    userId: "u-gro",
    postId: "post-gro",
    labelEn: "Grievance Redress Officer (GRO)",
    labelBn: "অভিযোগ নিষ্পত্তি কর্মকর্তা (GRO)",
    nameEn: "Farhana Yeasmin",
    nameBn: "ফারহানা ইয়াসমিন",
    designationEn: "Designated GRO & RTI Focal Point",
    designationBn: "মনোনীত জিআরও ও তথ্য অধিকার ফোকাল পয়েন্ট",
    sectionEn: "Grievance Redress Cell",
    sectionBn: "অভিযোগ প্রতিকার সেল",
    email: "gro@gov360.gov.bd",
  },
  CO: {
    role: "CO",
    userId: "u-co",
    postId: "post-co",
    labelEn: "Case Officer",
    labelBn: "কেস অফিসার",
    nameEn: "Tanvir Ahmed",
    nameBn: "তানভীর আহমেদ",
    designationEn: "Grievance Case Officer",
    designationBn: "অভিযোগ কেস অফিসার",
    sectionEn: "Grievance Processing Unit",
    sectionBn: "অভিযোগ প্রক্রিয়াকরণ ইউনিট",
    email: "caseofficer@gov360.gov.bd",
  },
  INV: {
    role: "INV",
    userId: "u-inv",
    postId: "post-inv",
    labelEn: "Inquiry / Investigating Officer",
    labelBn: "তদন্ত কর্মকর্তা",
    nameEn: "Ashraful Alam",
    nameBn: "আশরাফুল আলম",
    designationEn: "Inquiry & Field Verification Officer",
    designationBn: "তদন্ত ও সরেজমিন যাচাই কর্মকর্তা",
    sectionEn: "Investigation Wing",
    sectionBn: "তদন্ত শাখা",
    email: "investigator@gov360.gov.bd",
  },
  APP_AUTH: {
    role: "APP_AUTH",
    userId: "u-app-auth",
    postId: "post-app-auth",
    labelEn: "Appellate Authority",
    labelBn: "আপিল কর্তৃপক্ষ",
    nameEn: "Dr. Mizanur Rahman",
    nameBn: "ড. মিজানুর রহমান",
    designationEn: "Additional Secretary (Appellate)",
    designationBn: "অতিরিক্ত সচিব (আপিল কর্তৃপক্ষ)",
    sectionEn: "Appellate Authority Office",
    sectionBn: "আপিল কর্তৃপক্ষের দপ্তর",
    email: "appellate@gov360.gov.bd",
  },
};

export interface AppState {
  activeRole: EOfficeRole;
  language: AppLanguage;
  theme: AppTheme;
  mobileSidebarOpen: boolean;
  setActiveRole: (role: EOfficeRole) => void;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  resetDemoData: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeRole: "SUPER_ADMIN",
      language: "en",
      theme: "light",
      mobileSidebarOpen: false,
      setActiveRole: (activeRole) => set({ activeRole }),
      setLanguage: (language) => set({ language }),
      toggleLanguage: () =>
        set((state) => ({ language: state.language === "en" ? "bn" : "en" })),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === "light" ? "dark" : "light" })),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      resetDemoData: () => {
        if (typeof window !== "undefined") {
          localStorage.removeItem("pakiza_gov360_eoffice_v1");
          localStorage.removeItem("pakiza_gov360_eoffice_v2");
          localStorage.removeItem("pakiza_gov360_eoffice_v3");
          localStorage.removeItem("pakiza_gov360_eoffice_v4");
          localStorage.removeItem("pakiza_gov360_eoffice_v5");
          sessionStorage.clear();
          window.location.reload();
        }
      },
    }),
    {
      name: "pakiza_gov360_app_state_v1",
      partialize: (state) => ({
        activeRole: state.activeRole,
        language: state.language,
        theme: state.theme,
      }),
    },
  ),
);
