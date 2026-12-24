import { useEffect, type ReactNode } from "react";
import { useAppStore } from "@/stores/useAppStore";
import { moduleMenus } from "@/config/menu/menuRegistry";
import { AppSidebar } from "./sidebar/AppSidebar";
import { MobileSidebarDrawer } from "./sidebar/MobileSidebarDrawer";
import { AppTopbar } from "./topbar/AppTopbar";

interface AppShellProps {
  children: ReactNode;
  activeModule?: string;
  moduleTitle?: string;
  moduleSubtitle?: string;
  moduleBadge?: string;
  badgeCounts?: Record<string, number>;
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function AppShell({
  children,
  activeModule = "e-office",
  moduleTitle = "Pakiza Gov360",
  moduleSubtitle = "e-Office & e-File",
  moduleBadge = "V1",
  badgeCounts = {},
  currentPath,
  onNavigate,
}: AppShellProps) {
  const { theme } = useAppStore();
  const menuGroups = moduleMenus[activeModule] || [];

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  const sidebarProps = {
    moduleTitle,
    moduleSubtitle,
    moduleBadge,
    menuGroups,
    badgeCounts,
    currentPath,
    onNavigate,
  };

  return (
    <div className="min-h-screen flex w-full bg-background text-foreground">
      <AppSidebar {...sidebarProps} />
      <MobileSidebarDrawer {...sidebarProps} />
      <div className="flex-1 min-w-0 flex flex-col">
        <AppTopbar activeModule={activeModule} moduleSubtitle={moduleSubtitle} onNavigate={onNavigate} />
        <main className="flex-1 min-w-0 p-4 md:p-5 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
