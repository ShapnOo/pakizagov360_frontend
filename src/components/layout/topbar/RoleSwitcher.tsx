import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Shield } from "lucide-react";
import { DEMO_ROLE_PROFILES, useAppStore, type EOfficeRole } from "@/stores/useAppStore";

const ROLE_ORDER: EOfficeRole[] = ["SUPER_ADMIN", "ADMIN", "AUTH", "SO", "DA", "REG", "AUD"];

export function RoleSwitcher() {
  const { activeRole, setActiveRole, language } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const current = DEMO_ROLE_PROFILES[activeRole];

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
    <div ref={containerRef} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="h-9 px-2.5 rounded-lg border border-border/80 bg-muted/40 hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-1.5 transition-colors cursor-pointer"
        title={language === "bn" ? "রোল পরিবর্তন করুন" : "Switch Demo Role"}
      >
        <Shield className="size-3.5 text-primary shrink-0" />
        <span className="max-w-[120px] truncate text-[11px] font-bold">
          {language === "bn" ? current.labelBn : current.labelEn}
        </span>
        <ChevronDown className="size-3 text-muted-foreground shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-11 w-64 bg-popover/95 backdrop-blur-xl border border-border rounded-xl shadow-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-2.5 py-1.5 text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground border-b border-border/60 mb-1">
            {language === "bn" ? "রোল ও পদবি নির্বাচন (ডেমো)" : "Switch Role / Post (Demo)"}
          </div>
          {ROLE_ORDER.map((roleKey) => {
            const profile = DEMO_ROLE_PROFILES[roleKey];
            const isActive = roleKey === activeRole;
            return (
              <button
                key={roleKey}
                type="button"
                onClick={() => {
                  setActiveRole(roleKey);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "hover:bg-muted/70 text-foreground"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate">
                    {language === "bn" ? profile.labelBn : profile.labelEn}
                  </div>
                  <div className="text-[9.5px] text-muted-foreground truncate">
                    {language === "bn" ? profile.designationBn : profile.designationEn}
                  </div>
                </div>
                {isActive && <Check className="size-3.5 text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
