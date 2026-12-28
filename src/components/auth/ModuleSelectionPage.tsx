import { useMemo, useState } from "react";
import {
  ArrowRight,
  Banknote,
  BarChart3,
  Building2,
  Calculator,
  Clock,
  FileBadge2,
  FileText,
  Globe,
  LogOut,
  MapPin,
  MessageSquareWarning,
  Moon,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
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
  tags: string[];
  icon: typeof FileText;
  gradient: string;
  accentBorder: string;
  active: boolean;
  entryPath: string;
  badgeEn?: string;
}

const ERP_MODULES: ModuleCardItem[] = [
  {
    id: "e-office",
    nameEn: "e-Office & e-File",
    nameBn: "ই-অফিস ও ই-ফাইল",
    descEn: "Digital Dak receipt, Nothi movement, noting, and official Potrojari dispatch.",
    descBn: "ডাক নিবন্ধন, নথি ব্যবস্থাপনা, নোট ও দাপ্তরিক পত্রজারি।",
    tags: ["Dak", "Nothi", "Potrojari"],
    icon: FileText,
    gradient: "from-blue-600 to-indigo-600",
    accentBorder: "hover:border-blue-500/40",
    active: true,
    entryPath: "/e-office/dashboard",
    badgeEn: "Core",
  },
  {
    id: "citizen-services",
    nameEn: "Citizen Services Portal",
    nameBn: "নাগরিক সেবা পোর্টাল",
    descEn: "Online public applications, dynamic forms, QR certificates & assisted counter.",
    descBn: "অনলাইন আবেদন, ডাইনামিক ফরম, কিউআর সনদ ও কাউন্টার সেবা।",
    tags: ["Forms", "QR Verify", "Payments"],
    icon: Globe,
    gradient: "from-emerald-600 to-teal-600",
    accentBorder: "hover:border-emerald-500/40",
    active: true,
    entryPath: "/citizen-services/dashboard",
    badgeEn: "Live Portal",
  },
  {
    id: "land-property",
    nameEn: "Land & Property",
    nameBn: "ভূমি ও সম্পত্তি",
    descEn: "Interactive BD Upazila/Mouza map, mutation, leases, legal stay & LD Tax.",
    descBn: "বাংলাদেশ ম্যাপ, নামজারি, ইজারা, মামলা ও ভূমি উন্নয়ন কর।",
    tags: ["GIS Map", "Mutation", "21 Forms"],
    icon: MapPin,
    gradient: "from-orange-500 to-amber-600",
    accentBorder: "hover:border-orange-500/40",
    active: true,
    entryPath: "/land-property/dashboard",
    badgeEn: "New • 100%",
  },
  {
    id: "procurement-asset",
    nameEn: "Procurement & Asset",
    nameBn: "ক্রয় ও সম্পদ",
    descEn: "Tenders, vendor bids, store inventory, and fixed asset lifecycle register.",
    descBn: "দরপত্র, সরবরাহকারী, ভাণ্ডার ও স্থায়ী সম্পদ রেজিস্টার।",
    tags: ["e-GP", "Store", "Assets"],
    icon: ShoppingCart,
    gradient: "from-amber-500 to-yellow-600",
    accentBorder: "hover:border-amber-500/40",
    active: true,
    entryPath: "/procurement/dashboard",
  },
  {
    id: "hrmis-payroll",
    nameEn: "HRMIS & Payroll",
    nameBn: "এইচআরএমআইএস ও পে-রোল",
    descEn: "Employee service book, posting history, leave management & monthly payroll.",
    descBn: "কর্মচারী সার্ভিস বুক, পদায়ন, ছুটি ও মাসিক বেতন-ভাতা।",
    tags: ["Service Book", "Leave", "Payroll"],
    icon: Building2,
    gradient: "from-indigo-600 to-violet-600",
    accentBorder: "hover:border-indigo-500/40",
    active: true,
    entryPath: "/hrmis/dashboard",
  },
  {
    id: "grievance-support",
    nameEn: "Grievance & Support",
    nameBn: "অভিযোগ ও সহায়তা",
    descEn: "Citizen GRS ticketing, escalation workflows, investigation & resolution.",
    descBn: "অভিযোগ প্রতিকার (GRS), তদন্ত, আপিল ও নিষ্পত্তি।",
    tags: ["GRS", "Escalation", "SLA"],
    icon: MessageSquareWarning,
    gradient: "from-rose-500 to-pink-600",
    accentBorder: "hover:border-rose-500/40",
    active: true,
    entryPath: "/grievance/dashboard",
  },
  {
    id: "mis-analytics",
    nameEn: "MIS & Analytics",
    nameBn: "এমআইএস ও অ্যানালিটিক্স",
    descEn: "Executive KPI command center, cross-module reports & performance trends.",
    descBn: "নির্বাহী কেপিআই, সমন্বিত প্রতিবেদন ও পারফরম্যান্স বিশ্লেষণ।",
    tags: ["KPIs", "Reports", "Executive"],
    icon: BarChart3,
    gradient: "from-slate-700 to-slate-900",
    accentBorder: "hover:border-slate-500/40",
    active: true,
    entryPath: "/mis/executive/overview",
  },
  {
    id: "revenue-e-payment",
    nameEn: "Revenue & e-Payment",
    nameBn: "রাজস্ব ও ই-পেমেন্ট",
    descEn: "Automated fee assessment, Sonali e-Challan & treasury reconciliation.",
    descBn: "স্বয়ংক্রিয় ফি নির্ধারণ, ই-চালান ও ট্রেজারি সমন্বয়।",
    tags: ["e-Challan", "Billing"],
    icon: Banknote,
    gradient: "from-teal-600 to-cyan-600",
    accentBorder: "hover:border-teal-500/30",
    active: false,
    entryPath: "/revenue-e-payment",
  },
  {
    id: "licensing-permit",
    nameEn: "Licensing & Permit",
    nameBn: "লাইসেন্স ও পারমিট",
    descEn: "Trade licences, digital renewals, inspections & QR-verified permits.",
    descBn: "ট্রেড লাইসেন্স, ডিজিটাল নবায়ন ও পরিদর্শন ব্যবস্থাপনা।",
    tags: ["Licences", "Permits"],
    icon: FileBadge2,
    gradient: "from-purple-600 to-fuchsia-600",
    accentBorder: "hover:border-purple-500/30",
    active: false,
    entryPath: "/licensing-permit",
  },
  {
    id: "budget-finance",
    nameEn: "Budget & Finance",
    nameBn: "বাজেট ও অর্থ",
    descEn: "Annual ADP/non-ADP budget allocation, expenditure tracking & treasury.",
    descBn: "বার্ষিক বাজেট বরাদ্দ, ব্যয় পর্যবেক্ষণ ও ট্রেজারি।",
    tags: ["Budget", "Treasury"],
    icon: Calculator,
    gradient: "from-green-600 to-emerald-700",
    accentBorder: "hover:border-green-500/30",
    active: false,
    entryPath: "/budget-finance",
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
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return ERP_MODULES;
    return ERP_MODULES.filter(
      (m) =>
        m.nameEn.toLowerCase().includes(q) ||
        m.nameBn.includes(q) ||
        m.descEn.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [q]);

  const activeModules = filtered.filter((m) => m.active);
  const upcomingModules = filtered.filter((m) => !m.active);

  const initials = profile.nameEn
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const handleOpen = (mod: ModuleCardItem) => {
    if (mod.active) {
      onSelectModule(mod.entryPath);
      return;
    }
    toast.info(
      isBn
        ? `${mod.nameBn} মডিউলটির ফোল্ডার প্রস্তুত — পরবর্তী ধাপে চালু হবে।`
        : `${mod.nameEn} is scaffolded and scheduled for the next phase.`,
    );
  };

  return (
    <div className="relative min-h-dvh bg-[#f4f7fb] dark:bg-background text-foreground overflow-x-hidden">
      {/* Premium Ambient Mesh Background */}
      <div
        className="pointer-events-none fixed inset-0 dark:opacity-25"
        style={{
          background:
            "radial-gradient(55% 45% at 10% 10%, rgba(16,185,129,0.14), transparent 65%), radial-gradient(50% 45% at 90% 8%, rgba(59,130,246,0.16), transparent 65%), radial-gradient(45% 45% at 75% 90%, rgba(99,102,241,0.13), transparent 65%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.35] dark:opacity-[0.08]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(15,23,42,0.14) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Floating Glass Header */}
      <header className="sticky top-0 z-20 border-b border-border/60 bg-card/75 backdrop-blur-xl">
        <div className="w-full px-5 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-gradient-to-br from-[#006A4E] to-[#1D4ED8] text-white flex items-center justify-center shadow-sm font-black text-sm tracking-tight">
              PG
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-tight text-foreground">
                Pakiza Gov360 <span className="text-primary">ERP</span>
              </div>
              <div className="text-[10.5px] font-medium text-muted-foreground">
                {isBn ? "ডিজিটাল গভর্ন্যান্স স্যুট" : "Digital Governance Suite"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2.5 pr-2 border-r border-border/70">
              <div className="text-right leading-tight">
                <div className="text-xs font-bold text-foreground">
                  {isBn ? profile.nameBn : profile.nameEn}
                </div>
                <div className="text-[10px] font-semibold text-muted-foreground inline-flex items-center gap-1">
                  <ShieldCheck className="size-3 text-emerald-600" />
                  {isBn ? profile.labelBn : profile.labelEn}
                </div>
              </div>
              <div className="size-8 rounded-full bg-gradient-to-br from-primary to-indigo-600 text-white text-[11px] font-extrabold flex items-center justify-center shadow-xs">
                {initials}
              </div>
            </div>

            <button
              type="button"
              onClick={toggleLanguage}
              className="h-9 px-3 rounded-lg bg-background/80 border border-border/70 hover:bg-muted text-xs font-bold text-foreground transition cursor-pointer"
            >
              {isBn ? "EN" : "বাং"}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="size-9 grid place-items-center rounded-lg bg-background/80 border border-border/70 hover:bg-muted text-foreground/80 transition cursor-pointer"
              title="Toggle Theme"
            >
              {theme === "dark" ? (
                <Sun className="size-4 text-amber-400" />
              ) : (
                <Moon className="size-4 text-primary" />
              )}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="h-9 px-3 rounded-lg bg-background/80 border border-border/70 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-xs font-bold text-muted-foreground flex items-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">{isBn ? "লগ আউট" : "Sign Out"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 w-full px-5 sm:px-8 lg:px-10 pt-8 pb-14 space-y-9">
        {/* Executive Hero Card */}
        <section className="rounded-3xl bg-card/85 backdrop-blur-md border border-border/70 p-6 sm:p-8 shadow-[0_8px_40px_rgba(15,23,42,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold border border-primary/20">
              <Sparkles className="size-3.5" />
              <span>
                {isBn
                  ? "সমন্বিত সরকারি ইআরপি ওয়ার্কস্পেস"
                  : "Unified Government ERP Command Center"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              {isBn ? "স্বাগতম, " : "Welcome back, "}
              <span className="bg-gradient-to-r from-[#006A4E] via-[#1D4ED8] to-[#6366F1] bg-clip-text text-transparent">
                {isBn ? profile.nameBn : profile.nameEn}
              </span>
            </h1>
            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
              {isBn
                ? "কাজ শুরু করতে আপনার পছন্দের মডিউলটি নির্বাচন করুন অথবা নিচে সার্চ করুন।"
                : "Select a module to launch your workspace, or search across services below."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-80 shrink-0">
            <div className="relative">
              <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isBn ? "মডিউল খুঁজুন..." : "Search modules..."}
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-background border border-border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 py-2 px-1">
                <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">7</div>
                <div className="text-[10px] font-bold text-muted-foreground">Active</div>
              </div>
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 py-2 px-1">
                <div className="text-sm font-extrabold text-amber-700 dark:text-amber-400">3</div>
                <div className="text-[10px] font-bold text-muted-foreground">Roadmap</div>
              </div>
              <div className="rounded-xl bg-primary/10 border border-primary/20 py-2 px-1">
                <div className="text-sm font-extrabold text-primary">18</div>
                <div className="text-[10px] font-bold text-muted-foreground">Roles</div>
              </div>
            </div>
          </div>
        </section>

        {/* Active Modules */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
              <span className="size-2 rounded-full bg-emerald-500" />
              <span>{isBn ? "সক্রিয় মডিউলসমূহ" : "Active Modules"}</span>
              <span className="text-xs font-bold text-muted-foreground">
                ({activeModules.length})
              </span>
            </h2>
            <span className="text-[11px] font-semibold text-muted-foreground hidden sm:inline">
              {isBn ? "ক্লিক করে ওয়ার্কস্পেস খুলুন" : "Click any card to open workspace"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {activeModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleOpen(mod)}
                  className={`group relative text-left rounded-2xl bg-card/95 backdrop-blur-sm p-5 border border-border/70 ${mod.accentBorder} shadow-[0_2px_14px_rgba(15,23,42,0.04)] hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)] transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between gap-4 cursor-pointer overflow-hidden`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`size-12 rounded-2xl bg-gradient-to-br ${mod.gradient} text-white flex items-center justify-center shadow-md transition-transform duration-200 group-hover:scale-105`}
                      >
                        <Icon className="size-5.5" />
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-extrabold inline-flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        {mod.badgeEn || "Active"}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[15.5px] font-extrabold text-foreground group-hover:text-primary transition-colors">
                        {isBn ? mod.nameBn : mod.nameEn}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {isBn ? mod.descBn : mod.descEn}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                    <div className="flex flex-wrap gap-1">
                      {mod.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-muted/70 text-[10px] font-semibold text-muted-foreground"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-primary shrink-0 group-hover:translate-x-0.5 transition-transform">
                      {isBn ? "খুলুন" : "Open"}
                      <ArrowRight className="size-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Upcoming / Roadmap Modules (3-col balanced!) */}
        {upcomingModules.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-t border-border/60 pt-8">
              <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Clock className="size-4 text-amber-600" />
                <span>{isBn ? "পরবর্তী ধাপের মডিউল" : "Available & Upcoming Modules"}</span>
                <span className="text-xs font-bold text-muted-foreground">
                  ({upcomingModules.length})
                </span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {upcomingModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleOpen(mod)}
                    className={`group text-left rounded-2xl bg-card/75 backdrop-blur-sm p-5 border border-dashed border-border ${mod.accentBorder} hover:bg-card hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-3 cursor-pointer`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`size-11 rounded-xl bg-gradient-to-br ${mod.gradient} text-white flex items-center justify-center shadow-sm opacity-90 group-hover:opacity-100 transition-opacity`}
                      >
                        <Icon className="size-5" />
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-bold">
                        {isBn ? "শীঘ্রই আসছে" : "Planned"}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-foreground group-hover:text-primary transition-colors">
                        {isBn ? mod.nameBn : mod.nameEn}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {isBn ? mod.descBn : mod.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="text-center text-[11px] text-muted-foreground pt-4">
          Pakiza Gov360 ERP • Prototype Environment • Signed in as{" "}
          <strong className="text-foreground">{profile.nameEn}</strong>
        </footer>
      </main>
    </div>
  );
}
