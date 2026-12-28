import { useMemo, useState } from "react";
import {
  ArrowRight,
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
  code: string;
  nameEn: string;
  nameBn: string;
  descEn: string;
  descBn: string;
  tags: string[];
  icon: typeof FileText;
  gradient: string;
  glow: string;
  accentBar: string;
  active: boolean;
  entryPath: string;
  badgeEn?: string;
}

const ERP_MODULES: ModuleCardItem[] = [
  {
    id: "e-office",
    code: "M-01",
    nameEn: "e-Office & e-File",
    nameBn: "ই-অফিস ও ই-ফাইল",
    descEn: "Digital Dak, Nothi movement, noting & Potrojari dispatch.",
    descBn: "ডাক নিবন্ধন, নথি ব্যবস্থাপনা, নোট ও পত্রজারি।",
    tags: ["Dak", "Nothi"],
    icon: FileText,
    gradient: "from-blue-600 to-indigo-600",
    glow: "bg-blue-500/10",
    accentBar: "from-blue-500 to-indigo-500",
    active: true,
    entryPath: "/e-office/dashboard",
    badgeEn: "Core",
  },
  {
    id: "citizen-services",
    code: "M-02",
    nameEn: "Citizen Services",
    nameBn: "নাগরিক সেবা পোর্টাল",
    descEn: "Public portal, dynamic forms, QR certs & payments.",
    descBn: "অনলাইন আবেদন, ডাইনামিক ফরম ও কিউআর সনদ।",
    tags: ["Portal", "QR"],
    icon: Globe,
    gradient: "from-emerald-600 to-teal-600",
    glow: "bg-emerald-500/10",
    accentBar: "from-emerald-500 to-teal-500",
    active: true,
    entryPath: "/citizen-services/dashboard",
    badgeEn: "Live",
  },
  {
    id: "land-property",
    code: "M-04",
    nameEn: "Land & Property",
    nameBn: "ভূমি ও সম্পত্তি",
    descEn: "BD Upazila/Mouza GIS map, mutation, leases & LD Tax.",
    descBn: "মৌজা ম্যাপ, নামজারি, ইজারা ও ভূমি কর।",
    tags: ["GIS", "21 Forms"],
    icon: MapPin,
    gradient: "from-orange-500 to-amber-600",
    glow: "bg-orange-500/10",
    accentBar: "from-orange-500 to-amber-500",
    active: true,
    entryPath: "/land-property/dashboard",
    badgeEn: "100%",
  },
  {
    id: "procurement-asset",
    code: "M-06",
    nameEn: "Procurement & Asset",
    nameBn: "ক্রয় ও সম্পদ",
    descEn: "PPR 2025 tenders, store ledger, fleet & fixed assets.",
    descBn: "দরপত্র, ভাণ্ডার, যানবাহন ও স্থায়ী সম্পদ।",
    tags: ["e-GP", "Store"],
    icon: ShoppingCart,
    gradient: "from-amber-500 to-orange-600",
    glow: "bg-amber-500/10",
    accentBar: "from-amber-500 to-orange-500",
    active: true,
    entryPath: "/procurement/dashboard",
    badgeEn: "100%",
  },
  {
    id: "hrmis-payroll",
    code: "M-07",
    nameEn: "HRMIS & Payroll",
    nameBn: "এইচআরএমআইএস ও পে-রোল",
    badgeEn: "100%",
    descEn: "Service book, posting history, leave & salary bills.",
    descBn: "সার্ভিস বুক, পদায়ন, ছুটি ও বেতন-ভাতা।",
    tags: ["HR", "Payroll"],
    icon: Building2,
    gradient: "from-indigo-600 to-violet-600",
    glow: "bg-indigo-500/10",
    accentBar: "from-indigo-500 to-violet-500",
    active: true,
    entryPath: "/hrmis/dashboard",
  },
  {
    id: "grievance-support",
    code: "M-09",
    nameEn: "Grievance & Support",
    nameBn: "অভিযোগ ও সহায়তা",
    badgeEn: "100%",
    descEn: "Citizen GRS ticketing, escalation & resolution SLA.",
    descBn: "অভিযোগ প্রতিকার (GRS), তদন্ত ও নিষ্পত্তি।",
    tags: ["GRS", "SLA"],
    icon: MessageSquareWarning,
    gradient: "from-rose-500 to-pink-600",
    glow: "bg-rose-500/10",
    accentBar: "from-rose-500 to-pink-500",
    active: true,
    entryPath: "/grievance/dashboard",
  },
  {
    id: "mis-analytics",
    code: "M-10",
    nameEn: "MIS & Analytics",
    nameBn: "এমআইএস ও অ্যানালিটিক্স",
    badgeEn: "100%",
    descEn: "Executive KPIs, cross-module reports & trends.",
    descBn: "নির্বাহী কেপিআই ও সমন্বিত প্রতিবেদন।",
    tags: ["KPIs", "BI"],
    icon: BarChart3,
    gradient: "from-slate-700 to-slate-900",
    glow: "bg-slate-500/10",
    accentBar: "from-slate-600 to-slate-900",
    active: true,
    entryPath: "/mis/executive/overview",
  },
  {
    id: "revenue-e-payment",
    code: "M-03",
    nameEn: "Revenue & e-Payment",
    nameBn: "রাজস্ব ও ই-পেমেন্ট",
    descEn: "Fee assessment, e-Challan & treasury reconciliation.",
    descBn: "ফি নির্ধারণ, ই-চালান ও ট্রেজারি সমন্বয়।",
    tags: ["e-Challan"],
    icon: Banknote,
    gradient: "from-teal-600 to-cyan-600",
    glow: "bg-teal-500/10",
    accentBar: "from-teal-500 to-cyan-500",
    active: false,
    entryPath: "/revenue-e-payment",
  },
  {
    id: "licensing-permit",
    code: "M-05",
    nameEn: "Licensing & Permit",
    nameBn: "লাইসেন্স ও পারমিট",
    descEn: "Trade licences, renewals, inspections & permits.",
    descBn: "ট্রেড লাইসেন্স, নবায়ন ও পরিদর্শন।",
    tags: ["Permits"],
    icon: FileBadge2,
    gradient: "from-purple-600 to-fuchsia-600",
    glow: "bg-purple-500/10",
    accentBar: "from-purple-500 to-fuchsia-500",
    active: false,
    entryPath: "/licensing-permit",
  },
  {
    id: "budget-finance",
    code: "M-08",
    nameEn: "Budget & Finance",
    nameBn: "বাজেট ও অর্থ",
    descEn: "ADP/non-ADP budget allocation & expenditure control.",
    descBn: "বার্ষিক বাজেট বরাদ্দ ও ব্যয় পর্যবেক্ষণ।",
    tags: ["Treasury"],
    icon: Calculator,
    gradient: "from-green-600 to-emerald-700",
    glow: "bg-green-500/10",
    accentBar: "from-green-500 to-emerald-600",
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
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "PLANNED">("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ERP_MODULES.filter((m) => {
      if (filter === "ACTIVE" && !m.active) return false;
      if (filter === "PLANNED" && m.active) return false;
      if (!q) return true;
      return (
        m.nameEn.toLowerCase().includes(q) ||
        m.nameBn.includes(q) ||
        m.descEn.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, filter]);

  const activeModules = filtered.filter((m) => m.active);
  const availableModules = filtered.filter((m) => !m.active);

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
        ? `${mod.nameBn} মডিউলটি পরবর্তী ধাপে চালু হবে।`
        : `${mod.nameEn} is planned for the next release phase.`,
    );
  };

  return (
    <div className="relative min-h-dvh bg-[#f2f6fb] dark:bg-background text-foreground overflow-x-hidden flex flex-col">
      {/* Rich Ambient Mesh Background */}
      <div
        className="pointer-events-none fixed inset-0 dark:opacity-25"
        style={{
          background:
            "radial-gradient(50% 45% at 8% 12%, rgba(16,185,129,0.16), transparent 65%), radial-gradient(45% 40% at 92% 10%, rgba(59,130,246,0.18), transparent 65%), radial-gradient(45% 45% at 50% 95%, rgba(99,102,241,0.12), transparent 65%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.32] dark:opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(rgba(15,23,42,0.15) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />

      {/* Sleek Glass Header */}
      <header className="sticky top-0 z-20 border-b border-border/60 bg-card/80 backdrop-blur-xl">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-gradient-to-br from-[#006A4E] to-[#1D4ED8] text-white flex items-center justify-center shadow-sm font-black text-xs tracking-tight">
              PG
            </div>
            <div className="leading-tight">
              <div className="text-[13.5px] font-extrabold tracking-tight text-foreground">
                Pakiza Gov360 <span className="text-primary">ERP</span>
              </div>
              <div className="text-[10px] font-medium text-muted-foreground">
                {isBn ? "বাংলাদেশ ডিজিটাল গভর্ন্যান্স স্যুট" : "Digital Governance Suite"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 pr-2.5 border-r border-border/70">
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
              className="h-8 px-2.5 rounded-lg bg-background/80 border border-border/70 hover:bg-muted text-[11.5px] font-bold transition cursor-pointer"
            >
              {isBn ? "EN" : "বাং"}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="size-8 grid place-items-center rounded-lg bg-background/80 border border-border/70 hover:bg-muted transition cursor-pointer"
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
              className="h-8 px-2.5 rounded-lg bg-background/80 border border-border/70 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-[11.5px] font-bold text-muted-foreground flex items-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">{isBn ? "লগ আউট" : "Sign Out"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-6 sm:px-10 lg:px-14 py-7 flex flex-col gap-7">
        {/* Compact Executive Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-r from-[#064e3b] via-[#0f3d6e] to-[#1e1b4b] text-white p-6 lg:p-7 shadow-[0_14px_40px_rgba(15,23,42,0.14)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle at 82% 20%, rgba(56,189,248,0.65), transparent 40%), radial-gradient(circle at 18% 90%, rgba(52,211,153,0.55), transparent 45%)",
            }}
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/12 border border-white/20 text-[10.5px] font-bold tracking-wide">
                <Sparkles className="size-3 text-emerald-300" />
                <span>
                  {isBn
                    ? "সমন্বিত সরকারি ইআরপি কমান্ড সেন্টার"
                    : "Unified Government ERP Command Center"}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {isBn ? "স্বাগতম, " : "Welcome back, "}
                <span className="text-emerald-300">
                  {isBn ? profile.nameBn : profile.nameEn}
                </span>
              </h1>
              <p className="text-xs sm:text-[13px] text-white/80 font-medium">
                {isBn
                  ? "কাজ শুরু করতে নিচের যেকোনো মডিউলে ক্লিক করুন।"
                  : "Pick a workspace below to continue — all 10 ERP modules organized in one clean view."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <div className="relative w-full sm:w-64">
                <Search className="size-4 text-white/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isBn ? "মডিউল খুঁজুন..." : "Search modules..."}
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/12 border border-white/20 text-xs font-semibold text-white placeholder:text-white/55 focus:outline-none focus:ring-2 focus:ring-emerald-300/60 backdrop-blur"
                />
              </div>

              <div className="inline-flex rounded-xl bg-white/10 border border-white/15 p-1 backdrop-blur shrink-0">
                {(
                  [
                    { id: "ALL", label: isBn ? "সব (১০)" : "All (10)" },
                    { id: "ACTIVE", label: isBn ? "সক্রিয় (৭)" : "Active (7)" },
                    { id: "PLANNED", label: isBn ? "পরিকল্পিত (৩)" : "Planned (3)" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`h-8 px-3 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      filter === tab.id
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-white/80 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Active Modules Section */}
        {activeModules.length > 0 && (
          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                <span className="size-2 rounded-full bg-emerald-500" />
                <span>{isBn ? "সক্রিয় মডিউলসমূহ" : "Active Modules"}</span>
                <span className="text-xs font-bold text-muted-foreground">
                  ({activeModules.length})
                </span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {activeModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleOpen(mod)}
                    className="group relative text-left rounded-2xl bg-card/95 backdrop-blur-sm border border-border/75 hover:border-primary/40 shadow-[0_4px_16px_rgba(15,23,42,0.05)] hover:shadow-[0_16px_36px_rgba(15,23,42,0.12)] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between gap-4 p-4.5 overflow-hidden cursor-pointer"
                  >
                    <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${mod.accentBar} opacity-85 group-hover:opacity-100 transition-opacity`} />
                    <div className={`pointer-events-none absolute -top-8 -right-8 size-24 rounded-full ${mod.glow} blur-xl transition-transform duration-300 group-hover:scale-125`} />

                    <div className="relative space-y-3 pt-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className={`size-11 rounded-xl bg-gradient-to-br ${mod.gradient} text-white flex items-center justify-center shadow-md transition-transform duration-200 group-hover:scale-105`}>
                          <Icon className="size-5" />
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="font-mono text-[9.5px] font-bold text-muted-foreground">{mod.code}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[9.5px] font-extrabold inline-flex items-center gap-1">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            {mod.badgeEn || "Active"}
                          </span>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-[14.5px] font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug">
                          {isBn ? mod.nameBn : mod.nameEn}
                        </h3>
                        <p className="text-[11.5px] text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                          {isBn ? mod.descBn : mod.descEn}
                        </p>
                      </div>
                    </div>

                    <div className="relative flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                      <div className="flex flex-wrap gap-1">
                        {mod.tags.map((t) => (
                          <span key={t} className="px-1.5 py-0.5 rounded bg-muted/80 text-[9.5px] font-semibold text-muted-foreground">
                            {t}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0 transition-transform group-hover:translate-x-0.5 text-primary">
                        {isBn ? "খুলুন" : "Open"}
                        <ArrowRight className="size-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Available Modules Section */}
        {availableModules.length > 0 && (
          <section className="space-y-3.5 pt-2 border-t border-border/60">
            <div className="flex items-center justify-between pt-4">
              <h2 className="text-sm font-extrabold text-foreground flex items-center gap-2">
                <span className="size-2 rounded-full bg-amber-500" />
                <span>{isBn ? "অন্যান্য মডিউল" : "Available Modules"}</span>
                <span className="text-xs font-bold text-muted-foreground">
                  ({availableModules.length})
                </span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {availableModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleOpen(mod)}
                    className="group relative text-left rounded-2xl bg-card/75 backdrop-blur-sm border border-dashed border-border/80 hover:bg-card hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-4 p-4.5 overflow-hidden cursor-pointer"
                  >
                    <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${mod.accentBar} opacity-35 group-hover:opacity-75 transition-opacity`} />
                    <div className={`pointer-events-none absolute -top-8 -right-8 size-24 rounded-full ${mod.glow} blur-xl transition-transform duration-300 group-hover:scale-125`} />

                    <div className="relative space-y-3 pt-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className={`size-11 rounded-xl bg-gradient-to-br ${mod.gradient} text-white flex items-center justify-center shadow-md opacity-80 group-hover:opacity-100 transition-all duration-200 group-hover:scale-105`}>
                          <Icon className="size-5" />
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="font-mono text-[9.5px] font-bold text-muted-foreground">{mod.code}</span>
                          <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[9.5px] font-bold">
                            {isBn ? "শীঘ্রই" : "Planned"}
                          </span>
                        </div>
                      </div>
                      <div>
                        <h3 className="text-[14.5px] font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug">
                          {isBn ? mod.nameBn : mod.nameEn}
                        </h3>
                        <p className="text-[11.5px] text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                          {isBn ? mod.descBn : mod.descEn}
                        </p>
                      </div>
                    </div>

                    <div className="relative flex items-center justify-between gap-2 pt-3 border-t border-border/60">
                      <div className="flex flex-wrap gap-1">
                        {mod.tags.map((t) => (
                          <span key={t} className="px-1.5 py-0.5 rounded bg-muted/80 text-[9.5px] font-semibold text-muted-foreground">
                            {t}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0 transition-transform group-hover:translate-x-0.5 text-muted-foreground">
                        {isBn ? "তথ্য" : "Preview"}
                        <ArrowRight className="size-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {filtered.length === 0 && (
          <div className="rounded-2xl bg-card border border-dashed border-border p-10 text-center text-xs text-muted-foreground">
            {isBn ? "কোনো মডিউল পাওয়া যায়নি।" : "No modules match your search."}
          </div>
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="relative z-10 text-center text-[10.5px] text-muted-foreground py-3 border-t border-border/40">
        Pakiza Gov360 ERP • Signed in as <strong className="text-foreground">{profile.nameEn}</strong> ({profile.labelEn})
      </footer>
    </div>
  );
}
