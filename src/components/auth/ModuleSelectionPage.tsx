import {
  Banknote,
  BarChart3,
  Building2,
  Calculator,
  FileBadge2,
  FileText,
  Globe,
  LogOut,
  MapPin,
  MessageSquareWarning,
  Moon,
  ShoppingCart,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface ModuleCardItem {
  id: string;
  nameEn: string;
  nameBn: string;
  descEn: string;
  descBn: string;
  icon: typeof FileText;
  iconBg: string;
  active: boolean;
  entryPath: string;
}

const ERP_MODULES: ModuleCardItem[] = [
  {
    id: "e-office",
    nameEn: "e-Office & e-File",
    nameBn: "ই-অফিস ও ই-ফাইল",
    descEn: "Dak, Nothi, Note & Potrojari",
    descBn: "ডাক, নথি, নোট ও পত্রজারি",
    icon: FileText,
    iconBg: "bg-blue-600",
    active: true,
    entryPath: "/e-office/dashboard",
  },
  {
    id: "citizen-services",
    nameEn: "Citizen Services Portal",
    nameBn: "নাগরিক সেবা পোর্টাল",
    descEn: "Online applications & tracking",
    descBn: "অনলাইন আবেদন ও ট্র্যাকিং",
    icon: Globe,
    iconBg: "bg-emerald-600",
    active: true,
    entryPath: "/citizen-services/dashboard",
  },
  {
    id: "revenue-e-payment",
    nameEn: "Revenue & e-Payment",
    nameBn: "রাজস্ব ও ই-পেমেন্ট",
    descEn: "Fees, challans & billing",
    descBn: "ফি, চালান ও বিলিং",
    icon: Banknote,
    iconBg: "bg-teal-600",
    active: false,
    entryPath: "/revenue-e-payment",
  },
  {
    id: "land-property",
    nameEn: "Land & Property",
    nameBn: "ভূমি ও সম্পত্তি",
    descEn: "Lease registry & mutation records",
    descBn: "ইজারা রেজিস্টার ও নামজারি",
    icon: MapPin,
    iconBg: "bg-orange-500",
    active: true,
    entryPath: "/land-property/dashboard",
  },
  {
    id: "licensing-permit",
    nameEn: "Licensing & Permit",
    nameBn: "লাইসেন্স ও পারমিট",
    descEn: "Trade licenses & digital permits",
    descBn: "ট্রেড লাইসেন্স ও ডিজিটাল পারমিট",
    icon: FileBadge2,
    iconBg: "bg-purple-600",
    active: false,
    entryPath: "/licensing-permit",
  },
  {
    id: "procurement-asset",
    nameEn: "Procurement & Asset",
    nameBn: "ক্রয় ও সম্পদ",
    descEn: "Tenders, store & fixed assets",
    descBn: "দরপত্র, ভাণ্ডার ও স্থায়ী সম্পদ",
    icon: ShoppingCart,
    iconBg: "bg-amber-500",
    active: true,
    entryPath: "/procurement/dashboard",
  },
  {
    id: "hrmis-payroll",
    nameEn: "HRMIS & Payroll",
    nameBn: "এইচআরএমআইএস ও পে-রোল",
    descEn: "Service book, leave & salary",
    descBn: "সার্ভিস বুক, ছুটি ও বেতন",
    icon: Building2,
    iconBg: "bg-indigo-600",
    active: true,
    entryPath: "/hrmis/dashboard",
  },
  {
    id: "budget-finance",
    nameEn: "Budget & Finance",
    nameBn: "বাজেট ও অর্থ",
    descEn: "Budget allocation & treasury",
    descBn: "বাজেট বরাদ্দ ও ট্রেজারি",
    icon: Calculator,
    iconBg: "bg-green-600",
    active: false,
    entryPath: "/budget-finance",
  },
  {
    id: "grievance-support",
    nameEn: "Grievance & Support",
    nameBn: "অভিযোগ ও সহায়তা",
    descEn: "GRS ticketing & resolution",
    descBn: "অভিযোগ প্রতিকার ও নিষ্পত্তি",
    icon: MessageSquareWarning,
    iconBg: "bg-rose-500",
    active: true,
    entryPath: "/grievance/dashboard",
  },
  {
    id: "mis-analytics",
    nameEn: "MIS & Analytics",
    nameBn: "এমআইএস ও অ্যানালিটিক্স",
    descEn: "Executive KPIs & reports",
    descBn: "নির্বাহী কেপিআই ও প্রতিবেদন",
    icon: BarChart3,
    iconBg: "bg-slate-600",
    active: true,
    entryPath: "/mis/executive/overview",
  },
];

interface ModuleSelectionPageProps {
  onSelectModule: (entryPath: string) => void;
  onLogout: () => void;
}

export function ModuleSelectionPage({ onSelectModule, onLogout }: ModuleSelectionPageProps) {
  const { activeRole, language, theme, toggleLanguage, toggleTheme } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];

  const activeModules = ERP_MODULES.filter((m) => m.active);
  const availableModules = ERP_MODULES.filter((m) => !m.active);

  const handleOpen = (mod: ModuleCardItem) => {
    if (mod.active) {
      onSelectModule(mod.entryPath);
      return;
    }
    toast.info(
      isBn
        ? `${mod.nameBn} মডিউলটির ফোল্ডার প্রস্তুত — পরবর্তী ধাপে চালু হবে।`
        : `${mod.nameEn} is scaffolded and ready for implementation.`,
    );
  };

  return (
    <div className="relative min-h-dvh bg-[#f5f7fb] dark:bg-background text-foreground overflow-x-hidden">
      {/* Fresh Soft Ambient Gradient Wash */}
      <div
        className="pointer-events-none fixed inset-0 dark:opacity-20"
        style={{
          background:
            "radial-gradient(60% 50% at 15% 15%, rgba(224,231,255,0.65), transparent 70%), radial-gradient(50% 45% at 88% 20%, rgba(209,250,229,0.55), transparent 70%), radial-gradient(55% 45% at 75% 85%, rgba(219,234,254,0.6), transparent 70%)",
        }}
      />

      {/* Minimal Floating Top-Right Controls */}
      <div className="relative z-10 max-w-5xl mx-auto px-5 pt-5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={toggleLanguage}
          className="h-9 px-3 rounded-lg bg-card/80 backdrop-blur border border-border/70 hover:bg-card text-[12.5px] font-bold text-foreground transition cursor-pointer shadow-2xs"
        >
          {isBn ? "EN" : "বাং"}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="size-9 grid place-items-center rounded-lg bg-card/80 backdrop-blur border border-border/70 hover:bg-card text-foreground/80 transition cursor-pointer shadow-2xs"
          title="Toggle Theme"
        >
          {theme === "dark" ? (
            <Sun className="size-4.5 text-amber-400" />
          ) : (
            <Moon className="size-4.5 text-primary" />
          )}
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="h-9 px-3.5 rounded-lg bg-card/80 backdrop-blur border border-border/70 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-[12.5px] font-bold text-muted-foreground flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
        >
          <LogOut className="size-4" />
          <span>{isBn ? "লগ আউট" : "Sign Out"}</span>
        </button>
      </div>

      {/* Main Content */}
      <main className="relative z-10 max-w-5xl mx-auto px-5 pt-6 pb-14 space-y-10">
        {/* Centered Fresh Greeting */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-[38px] font-extrabold tracking-tight text-foreground">
            {isBn ? "স্বাগতম, " : "Welcome back, "}
            <span className="bg-gradient-to-r from-[#006A4E] via-[#1D4ED8] to-[#6366F1] bg-clip-text text-transparent">
              {isBn ? profile.nameBn : profile.nameEn.split(" ").slice(0, 2).join(" ")}
            </span>
          </h1>
          <p className="text-[15.5px] text-muted-foreground font-medium">
            {isBn
              ? "কাজ শুরু করতে আপনার পছন্দের মডিউলটি নির্বাচন করুন।"
              : "Select a module to continue to your workspace."}
          </p>
        </div>

        {/* Active Modules */}
        <section className="space-y-4">
          <h2 className="text-[17px] font-extrabold text-foreground">
            {isBn ? "সক্রিয় মডিউল" : "Active Modules"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleOpen(mod)}
                  className="group text-left rounded-2xl bg-card p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] border border-border/50 hover:border-primary/25 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div
                    className={`size-12 rounded-xl ${mod.iconBg} text-white flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105`}
                  >
                    <Icon className="size-5.5" />
                  </div>
                  <div className="mt-4">
                    <div className="text-[16px] font-extrabold text-foreground group-hover:text-primary transition-colors">
                      {isBn ? mod.nameBn : mod.nameEn}
                    </div>
                    <div className="text-[13px] text-muted-foreground mt-1 leading-snug">
                      {isBn ? mod.descBn : mod.descEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Subtle Divider */}
        <div className="border-t border-border/50" />

        {/* Available Modules */}
        <section className="space-y-4">
          <h2 className="text-[17px] font-extrabold text-foreground">
            {isBn ? "অন্যান্য মডিউল" : "Available Modules"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {availableModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleOpen(mod)}
                  className="group text-left rounded-2xl bg-card p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] border border-border/50 hover:border-border transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div
                    className={`size-12 rounded-xl ${mod.iconBg} text-white flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105`}
                  >
                    <Icon className="size-5.5" />
                  </div>
                  <div className="mt-4">
                    <div className="text-[16px] font-extrabold text-foreground group-hover:text-primary transition-colors">
                      {isBn ? mod.nameBn : mod.nameEn}
                    </div>
                    <div className="text-[13px] text-muted-foreground mt-1 leading-snug">
                      {isBn ? mod.descBn : mod.descEn}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
