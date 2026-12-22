import { ExternalLink, Globe, LifeBuoy, LogOut, Settings } from "lucide-react";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface SidebarFooterProps {
  onNavigate: (to: string) => void;
}

export function SidebarFooter({ onNavigate }: SidebarFooterProps) {
  const { activeRole, language } = useAppStore();
  const profile = DEMO_ROLE_PROFILES[activeRole];

  const initials = profile.nameEn
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <div className="border-t border-sidebar-border/80 bg-sidebar">
      <div className="px-3 py-2 space-y-0.5">
        <button
          type="button"
          onClick={() => onNavigate("/portal")}
          className="w-full flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-lg text-[12px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors cursor-pointer group mb-1"
        >
          <span className="flex items-center gap-2.5">
            <Globe className="size-3.5 shrink-0" />
            <span>{language === "bn" ? "নাগরিক পোর্টাল" : "Citizen Portal"}</span>
          </span>
          <ExternalLink className="size-3 opacity-70 group-hover:translate-x-0.5 transition-transform" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/e-office/settings/organogram")}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-sidebar-foreground/75 hover:text-sidebar-foreground hover:bg-sidebar-accent/60 transition-colors cursor-pointer group"
        >
          <Settings className="size-3.5 text-sidebar-foreground/60 transition-transform duration-300 group-hover:rotate-45 group-hover:text-primary" />
          <span>{language === "bn" ? "সেটিংস" : "Settings"}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/e-office/library/circulars")}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-sidebar-foreground/75 hover:text-sidebar-foreground hover:bg-sidebar-accent/60 transition-colors cursor-pointer group"
        >
          <LifeBuoy className="size-3.5 text-sidebar-foreground/60 transition-transform duration-300 group-hover:scale-110 group-hover:text-primary" />
          <span>{language === "bn" ? "সহায়তা ও নির্দেশিকা" : "Help & Support"}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate("/login")}
          className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-sidebar-foreground/75 hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer group"
        >
          <LogOut className="size-3.5 text-destructive/80 transition-transform duration-200 group-hover:translate-x-0.5" />
          <span>{language === "bn" ? "লগ আউট" : "Log Out"}</span>
        </button>
      </div>

      {/* Bottom User Profile Card */}
      <div className="p-3 pt-2 border-t border-sidebar-border/60">
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-muted/50 border border-border/60">
          <div className="size-8 rounded-lg bg-gradient-to-br from-primary to-primary-glow text-primary-foreground font-extrabold text-[11px] flex items-center justify-center shrink-0 shadow-xs">
            {initials}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[11px] font-bold text-foreground truncate">
              {language === "bn" ? profile.nameBn : profile.nameEn}
            </div>
            <div className="text-[9.5px] font-medium text-muted-foreground truncate mt-0.5">
              {language === "bn" ? profile.designationBn : profile.designationEn}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
