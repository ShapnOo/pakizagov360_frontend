import { useEffect, useState, type ReactNode } from "react";
import {
  Accessibility,
  Award,
  CheckCircle2,
  CreditCard,
  FileSearch,
  FileText,
  HelpCircle,
  Home,
  LayoutGrid,
  Menu,
  PhoneCall,
  User,
  X,
} from "lucide-react";
import { useAppStore } from "@/stores/useAppStore";

interface CitizenPortalShellProps {
  currentPath: string;
  onNavigate: (to: string) => void;
  portalLang?: "bn" | "en";
  onTogglePortalLang?: () => void;
  children: ReactNode;
}

const NAV_LINKS = [
  { to: "/portal", en: "Home", bn: "প্রথম পাতা", icon: Home },
  { to: "/portal/services", en: "Services", bn: "সব সেবা", icon: LayoutGrid },
  { to: "/portal/track", en: "Track", bn: "অবস্থা জানুন", icon: FileSearch },
  { to: "/portal/verify", en: "Verify QR", bn: "সনদ যাচাই", icon: CheckCircle2 },
  { to: "/portal/my-applications", en: "My Apps", bn: "আমার আবেদন", icon: FileText },
  { to: "/portal/payments", en: "Payments", bn: "পেমেন্ট", icon: CreditCard },
  { to: "/portal/my-certificates", en: "Certificates", bn: "আমার সনদ", icon: Award },
  { to: "/portal/help", en: "Help", bn: "সাহায্য", icon: HelpCircle },
  { to: "/portal/profile", en: "Profile", bn: "প্রোফাইল", icon: User },
];

export function CitizenPortalShell({
  currentPath,
  onNavigate,
  portalLang,
  onTogglePortalLang,
  children,
}: CitizenPortalShellProps) {
  const { language, toggleLanguage } = useAppStore();
  const isBn = (portalLang ?? language) === "bn";
  const handleToggleLang = onTogglePortalLang ?? toggleLanguage;
  const [a11yOpen, setA11yOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [fontScale, setFontScale] = useState<number>(100);
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "s") onNavigate("/portal/services");
      if (k === "t") onNavigate("/portal/track");
      if (k === "p") onNavigate("/portal/profile");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onNavigate]);

  return (
    <div
      className={`min-h-screen flex flex-col bg-background text-foreground ${
        highContrast ? "grayscale contrast-125" : ""
      }`}
      style={{ fontSize: `${fontScale}%` }}
    >
      {/* Top Sticky Citizen Nav */}
      <header className="sticky top-0 z-40 h-14 bg-card/95 backdrop-blur border-b border-border/80">
        <div className="max-w-7xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate("/portal")}
            className="flex items-center gap-2.5 cursor-pointer shrink-0"
          >
            <img
              src="/images/bangladesh-gov-logo.png"
              alt="Bangladesh Government"
              className="size-8.5 object-contain"
            />
            <div className="text-left leading-tight">
              <div className="text-xs font-extrabold text-foreground">
                {isBn ? "নাগরিক সেবা পোর্টাল" : "Citizen Services Portal"}
              </div>
              <div className="text-[9.5px] font-semibold text-muted-foreground">
                {isBn ? "পাকিজা গভ৩৬০ • সেবা বাতায়ন" : "Pakiza Gov360 • Public Portal"}
              </div>
            </div>
          </button>

          <nav aria-label="Citizen navigation" className="hidden md:flex items-center gap-0.5 overflow-x-auto max-w-[68vw]">
            {NAV_LINKS.map((item) => {
              const active = currentPath === item.to;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => onNavigate(item.to)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-foreground/75 hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {isBn ? item.bn : item.en}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 relative">
            <button
              type="button"
              onClick={() => setA11yOpen((v) => !v)}
              aria-label="Accessibility options"
              className="size-8.5 rounded-lg border border-border bg-card hover:bg-muted grid place-items-center cursor-pointer"
              title={isBn ? "অ্যাক্সেসিবিলিটি" : "Accessibility"}
            >
              <Accessibility className="size-4 text-primary" />
            </button>
            <button
              type="button"
              onClick={handleToggleLang}
              className="h-8.5 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "EN" : "বাং"}
            </button>

            {a11yOpen && (
              <div className="absolute right-0 top-11 w-64 rounded-xl bg-popover border border-border shadow-xl p-3.5 space-y-3 z-50 text-xs">
                <div className="font-extrabold text-foreground">
                  {isBn ? "অ্যাক্সেসিবিলিটি টুলবার" : "Accessibility Controls"}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{isBn ? "ফন্ট সাইজ" : "Font Size"}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setFontScale((s) => Math.max(85, s - 10))}
                      className="px-2 py-1 rounded border border-border font-bold cursor-pointer"
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontScale(100)}
                      className="px-2 py-1 rounded border border-border font-bold cursor-pointer"
                    >
                      A
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontScale((s) => Math.min(130, s + 10))}
                      className="px-2 py-1 rounded border border-border font-bold cursor-pointer"
                    >
                      A+
                    </button>
                  </div>
                </div>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-muted-foreground">{isBn ? "হাই কন্ট্রাস্ট / মনোক্রোম" : "High Contrast / Mono"}</span>
                  <input
                    type="checkbox"
                    checked={highContrast}
                    onChange={(e) => setHighContrast(e.target.checked)}
                    className="size-4 accent-primary"
                  />
                </label>
                <div className="pt-2 border-t border-border text-[10px] text-muted-foreground">
                  Shortcuts: <kbd className="font-bold">Alt+S</kbd> Services •{" "}
                  <kbd className="font-bold">Alt+T</kbd> Track •{" "}
                  <kbd className="font-bold">Alt+P</kbd> Profile
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 pb-20 md:pb-8">
        {children}
      </main>

      {/* Official Footer with 333 Helpline */}
      <footer className="border-t border-border/80 bg-card text-xs mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-muted-foreground">
            <strong className="text-foreground">Pakiza Gov360</strong> •{" "}
            {isBn
              ? "নাগরিক সেবা প্রদান প্রতিশ্রুতি (Citizen Charter) অনুযায়ী পরিচালিত।"
              : "Operating under Cabinet Division Citizen Charter standards."}
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 font-extrabold">
            <PhoneCall className="size-3.5" />
            <span>{isBn ? "জাতীয় হেল্পলাইন: ৩৩৩" : "National Helpline: 333"}</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom 5-Icon Navigation Bar + More Drawer */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/40 flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl bg-card border-t border-border p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-xs font-extrabold text-foreground">
                {isBn ? "আরও মেনু" : "More Links"}
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="p-1 rounded-lg hover:bg-muted cursor-pointer"
                aria-label="Close menu"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.slice(4).map((item) => {
                const Icon = item.icon;
                const active = currentPath === item.to;
                return (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      onNavigate(item.to);
                      setMobileMoreOpen(false);
                    }}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-foreground"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{isBn ? item.bn : item.en}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile citizen navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-card border-t border-border grid grid-cols-5"
      >
        {NAV_LINKS.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = currentPath === item.to;
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => onNavigate(item.to)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <Icon className="size-4" />
              <span className="truncate max-w-[64px]">{isBn ? item.bn : item.en}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
            NAV_LINKS.slice(4).some((l) => l.to === currentPath)
              ? "text-primary"
              : "text-muted-foreground"
          }`}
        >
          <Menu className="size-4" />
          <span>{isBn ? "আরও" : "More"}</span>
        </button>
      </nav>
    </div>
  );
}
