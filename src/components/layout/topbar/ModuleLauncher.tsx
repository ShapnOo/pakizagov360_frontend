import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Banknote,
  Building2,
  Calculator,
  FileText,
  FolderArchive,
  Landmark,
  MessageSquareWarning,
  Package,
  ShieldCheck,
  ShoppingCart,
  Users,
} from "lucide-react";
import { useAppStore } from "@/stores/useAppStore";

interface GovModuleItem {
  id: string;
  nameEn: string;
  nameBn: string;
  icon: typeof FileText;
  gradient: string;
  active?: boolean;
  path: string;
}

const GOV_MODULES: GovModuleItem[] = [
  {
    id: "e-office",
    nameEn: "e-Office",
    nameBn: "ই-অফিস",
    icon: FileText,
    gradient: "from-blue-600 to-indigo-600",
    active: true,
    path: "/e-office/dashboard",
  },
  {
    id: "hris",
    nameEn: "Citizen Services",
    nameBn: "নাগরিক সেবা",
    icon: Users,
    gradient: "from-emerald-500 to-teal-600",
    active: true,
    path: "/citizen-services/dashboard",
  },
  {
    id: "budget",
    nameEn: "Budget",
    nameBn: "বাজেট",
    icon: Calculator,
    gradient: "from-emerald-500 to-teal-600",
    path: "/e-office/dashboard",
  },
  {
    id: "hrmis-payroll",
    nameEn: "HRMIS & Payroll",
    nameBn: "এইচআরএমআইএস ও পে-রোল",
    icon: Banknote,
    gradient: "from-green-500 to-emerald-600",
    active: true,
    path: "/hrmis/dashboard",
  },
  {
    id: "procurement-asset",
    nameEn: "Procurement & Asset",
    nameBn: "ক্রয় ও সম্পদ",
    icon: ShoppingCart,
    gradient: "from-amber-500 to-orange-600",
    active: true,
    path: "/procurement/dashboard",
  },
  {
    id: "inventory",
    nameEn: "Store & Inv.",
    nameBn: "ভাণ্ডার ও মজুদ",
    icon: Package,
    gradient: "from-purple-500 to-fuchsia-600",
    path: "/e-office/dashboard",
  },
  {
    id: "asset",
    nameEn: "Land & Property",
    nameBn: "ভূমি ও সম্পত্তি",
    icon: Landmark,
    gradient: "from-orange-500 to-amber-600",
    active: true,
    path: "/land-property/dashboard",
  },
  {
    id: "grievance",
    nameEn: "Grievance",
    nameBn: "অভিযোগ ও সহায়তা",
    icon: MessageSquareWarning,
    gradient: "from-rose-500 to-pink-600",
    active: true,
    path: "/grievance/dashboard",
  },
  {
    id: "mis-analytics",
    nameEn: "MIS & Analytics",
    nameBn: "এমআইএস ও অ্যানালিটিক্স",
    icon: BarChart3,
    gradient: "from-slate-600 to-blue-700",
    active: true,
    path: "/mis/executive/overview",
  },
  {
    id: "audit",
    nameEn: "Audit",
    nameBn: "নিরীক্ষা",
    icon: ShieldCheck,
    gradient: "from-slate-600 to-slate-800",
    path: "/e-office/settings/audit-log",
  },
  {
    id: "archive",
    nameEn: "Archive",
    nameBn: "আর্কাইভ",
    icon: FolderArchive,
    gradient: "from-teal-500 to-cyan-600",
    path: "/e-office/archive/register",
  },
  {
    id: "org",
    nameEn: "Organogram",
    nameBn: "অর্গানোগ্রাম",
    icon: Building2,
    gradient: "from-indigo-500 to-violet-600",
    path: "/e-office/settings/organogram",
  },
];

interface ModuleLauncherProps {
  onNavigate: (to: string) => void;
}

export function ModuleLauncher({ onNavigate }: ModuleLauncherProps) {
  const { language } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={`relative size-9 grid place-items-center rounded-lg transition-colors duration-200 cursor-pointer ${
          isOpen
            ? "bg-muted text-primary"
            : "hover:bg-muted text-foreground/80 hover:text-foreground"
        }`}
        title={language === "bn" ? "মডিউল লঞ্চার" : "Gov360 Modules Launcher"}
      >
        <svg viewBox="0 0 24 24" className="size-4.5 fill-current">
          <path d="M6 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm6-12a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm6-12a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 6a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-11.5 w-[320px] bg-popover/95 backdrop-blur-xl border border-border rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-4 py-3 bg-muted/40 border-b border-border/70 flex items-center justify-between text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest">
            <span>{language === "bn" ? "গভ৩৬০ মডিউলসমূহ" : "Gov360 ERP Modules"}</span>
            <span className="text-primary font-bold lowercase tracking-normal">
              {language === "bn" ? "ই-অফিস সক্রিয়" : "e-office active"}
            </span>
          </div>

          <div className="max-h-[340px] overflow-y-auto p-3 grid grid-cols-3 gap-2">
            {GOV_MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onNavigate(m.path);
                    setIsOpen(false);
                  }}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all duration-200 group text-center cursor-pointer ${
                    m.active
                      ? "border-primary/25 bg-primary/5"
                      : "border-transparent hover:border-border hover:bg-muted/60"
                  }`}
                >
                  <div
                    className={`size-10 rounded-xl bg-gradient-to-br ${m.gradient} flex items-center justify-center text-white shadow-sm transition-transform duration-200 group-hover:scale-105`}
                  >
                    <Icon className="size-4.5" />
                  </div>
                  <span className="text-[10px] font-bold text-foreground/85 truncate w-full group-hover:text-primary transition-colors">
                    {language === "bn" ? m.nameBn : m.nameEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
