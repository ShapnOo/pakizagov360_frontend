import { Menu, Moon, Sun } from "lucide-react";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { GlobalSearchInput } from "./GlobalSearchInput";
import { ModuleLauncher } from "./ModuleLauncher";
import { RoleSwitcher } from "./RoleSwitcher";
import { NotificationMenu } from "./NotificationMenu";
import { UserProfileMenu } from "./UserProfileMenu";

interface AppTopbarProps {
  title?: string;
  subtitle?: string;
  activeModule?: string;
  moduleSubtitle?: string;
  onNavigate: (to: string) => void;
}

export function AppTopbar({
  title,
  subtitle,
  activeModule = "e-office",
  moduleSubtitle,
  onNavigate,
}: AppTopbarProps) {
  const { activeRole, language, theme, toggleLanguage, toggleTheme, setMobileSidebarOpen } =
    useAppStore();
  const profile = DEMO_ROLE_PROFILES[activeRole];

  const defaultGreeting =
    language === "bn"
      ? `স্বাগতম, ${profile.nameBn}`
      : `Welcome, ${profile.nameEn.split(" ")[0]}`;
  const defaultSubtitle =
    language === "bn"
      ? `${profile.sectionBn} • ${moduleSubtitle || "ই-অফিস ও ই-ফাইল"}`
      : `${profile.sectionEn} • ${moduleSubtitle || "e-Office & e-File"}`;

  return (
    <header className="h-14 px-4 lg:px-5 flex items-center gap-3 border-b border-border/60 bg-card/90 backdrop-blur-md sticky top-0 z-20 transition-colors duration-300 shadow-2xs">
      {/* Mobile Hamburger Trigger (< 1024px) */}
      <button
        type="button"
        onClick={() => setMobileSidebarOpen(true)}
        className="lg:hidden size-9 grid place-items-center rounded-lg hover:bg-muted text-foreground/80 hover:text-foreground transition-colors shrink-0 cursor-pointer"
        aria-label="Open navigation menu"
      >
        <Menu className="size-4.5" />
      </button>

      {/* Left: Greeting / Module Title */}
      <div className="min-w-0">
        <h1 className="text-sm font-bold tracking-tight text-foreground truncate">
          {title || defaultGreeting}
        </h1>
        <p className="text-[11px] text-muted-foreground font-medium truncate">
          {subtitle || defaultSubtitle}
        </p>
      </div>

      {/* Right Controls */}
      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <GlobalSearchInput moduleId={activeModule} onNavigate={onNavigate} />

        {/* Live EN / বাং Language Toggle */}
        <button
          type="button"
          onClick={toggleLanguage}
          className="h-9 px-2.5 rounded-lg border border-border/80 bg-muted/40 hover:bg-muted text-[11px] font-extrabold text-foreground transition-colors cursor-pointer shrink-0"
          title="Toggle Language (English / বাংলা)"
        >
          {language === "en" ? "বাং" : "EN"}
        </button>

        <RoleSwitcher />

        <ModuleLauncher onNavigate={onNavigate} />

        <button
          type="button"
          onClick={toggleTheme}
          className="relative size-9 grid place-items-center rounded-lg hover:bg-muted text-foreground/80 hover:text-foreground transition-colors duration-200 cursor-pointer shrink-0"
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {theme === "dark" ? (
            <Sun className="size-4.5 text-amber-400" />
          ) : (
            <Moon className="size-4.5 text-primary" />
          )}
        </button>

        <NotificationMenu onNavigate={onNavigate} />

        <UserProfileMenu onNavigate={onNavigate} />
      </div>
    </header>
  );
}
