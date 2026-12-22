import { useEffect, useRef, useState } from "react";
import { Languages, RefreshCw, Shield, User } from "lucide-react";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface UserProfileMenuProps {
  onNavigate: (to: string) => void;
}

export function UserProfileMenu({ onNavigate }: UserProfileMenuProps) {
  const { activeRole, language, toggleLanguage, resetDemoData } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const profile = DEMO_ROLE_PROFILES[activeRole];

  const initials = profile.nameEn
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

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
    <div ref={containerRef} className="relative pl-3 border-l border-border/60">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center gap-2.5 hover:opacity-85 transition-opacity text-left cursor-pointer focus:outline-none"
      >
        <div className="text-right hidden xl:block leading-tight">
          <div className="text-xs font-bold text-foreground">
            {language === "bn" ? profile.nameBn : profile.nameEn}
          </div>
          <div className="text-[9.5px] font-semibold text-muted-foreground mt-0.5">
            {language === "bn" ? profile.designationBn : profile.designationEn}
          </div>
        </div>
        <div className="size-8.5 rounded-full bg-gradient-to-br from-primary to-primary-glow text-primary-foreground text-[11px] font-extrabold flex items-center justify-center border border-primary/20 shadow-2xs shrink-0">
          {initials}
        </div>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-popover/95 backdrop-blur-xl shadow-xl z-50 p-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-2 border-b border-border/60 mb-1">
            <p className="text-xs font-extrabold text-foreground truncate">
              {language === "bn" ? profile.nameBn : profile.nameEn}
            </p>
            <p className="text-[10px] text-muted-foreground font-medium truncate">
              {profile.email}
            </p>
            <p className="text-[9.5px] text-primary font-bold mt-1 flex items-center gap-1">
              <Shield className="size-2.5" />
              <span>{language === "bn" ? profile.sectionBn : profile.sectionEn}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onNavigate("/e-office/settings/users");
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-muted transition-colors text-left cursor-pointer"
          >
            <User className="size-3.5 text-primary" />
            <span>{language === "bn" ? "আমার প্রোফাইল ও পদবি" : "My Profile & Post"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              toggleLanguage();
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold hover:bg-muted transition-colors text-left cursor-pointer"
          >
            <Languages className="size-3.5 text-muted-foreground" />
            <span>
              {language === "bn" ? "Switch to English (EN)" : "বাংলায় পরিবর্তন করুন (বাং)"}
            </span>
          </button>

          <div className="my-1 border-t border-border/60" />

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  language === "bn"
                    ? "সব ডেমো ডেটা প্রাথমিক অবস্থায় রিসেট করবেন?"
                    : "Reset all demo data to initial defaults?",
                )
              ) {
                resetDemoData();
              }
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors text-left cursor-pointer"
          >
            <RefreshCw className="size-3.5" />
            <span>{language === "bn" ? "ডেমো ডেটা রিসেট" : "Reset Demo Data"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
