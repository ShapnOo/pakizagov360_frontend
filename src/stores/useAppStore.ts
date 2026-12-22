import { create } from "zustand";
import { persist } from "zustand/middleware";

export type EOfficeRole = "SUPER_ADMIN" | "ADMIN" | "REG" | "DA" | "SO" | "AUTH" | "AUD";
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
    nameEn: "Md. Tariqul Islam",
    nameBn: "মোঃ তারিকুল ইসলাম",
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
