import { useEffect, useRef, useState } from "react";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import type { SidebarSectionGroup } from "@/config/menu/types";
import { useAppStore } from "@/stores/useAppStore";
import { SidebarNavGroup } from "./SidebarNavGroup";
import { SidebarFooter } from "./SidebarFooter";

export interface AppSidebarProps {
  moduleTitle: string;
  moduleSubtitle?: string;
  moduleBadge?: string;
  menuGroups: SidebarSectionGroup[];
  badgeCounts: Record<string, number>;
  currentPath: string;
  onNavigate: (to: string) => void;
  storageKey?: string;
}

export function SidebarContent({
  moduleTitle,
  moduleSubtitle = "e-Office & e-File",
  moduleBadge = "GOV360",
  menuGroups,
  badgeCounts,
  currentPath,
  onNavigate,
  storageKey = "gov360_eoffice_sidebar",
}: AppSidebarProps) {
  const { activeRole, language } = useAppStore();
  const scrollRef = useRef<HTMLElement>(null);
  const isTransitioning = useRef(false);

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const group of menuGroups) {
      for (const item of group.items) {
        if (item.subitems?.some((sub) => currentPath === sub.to || currentPath.startsWith(`${sub.to}/`))) {
          initial[item.id] = true;
        }
      }
    }
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem(`${storageKey}_menus`);
      if (saved) {
        try {
          return { ...JSON.parse(saved), ...initial };
        } catch {
          return initial;
        }
      }
    }
    return initial;
  });

  useEffect(() => {
    sessionStorage.setItem(`${storageKey}_menus`, JSON.stringify(openMenus));
  }, [openMenus, storageKey]);

  useEffect(() => {
    if (scrollRef.current) {
      const savedScroll = sessionStorage.getItem(storageKey);
      if (savedScroll) {
        const target = parseInt(savedScroll, 10);
        if (!Number.isNaN(target)) scrollRef.current.scrollTop = target;
      }
    }
  }, [storageKey]);

  const handleToggleMenu = (menuId: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menuId]: !prev[menuId],
    }));
  };

  const handleScroll = (e: React.UIEvent<HTMLElement>) => {
    if (isTransitioning.current) return;
    sessionStorage.setItem(storageKey, String(e.currentTarget.scrollTop));
  };

  const handleNavigate = (to: string) => {
    isTransitioning.current = true;
    onNavigate(to);
    window.setTimeout(() => {
      isTransitioning.current = false;
    }, 300);
  };

  return (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      {/* Brand Header with 3D Flip Hover Logo (from criptonhris reference) */}
      <button
        type="button"
        onClick={() => handleNavigate("/modules")}
        className="w-full px-5 py-4 flex items-center gap-2.5 border-b border-sidebar-border/80 group transition-all duration-300 hover:bg-sidebar-accent/40 cursor-pointer relative text-left"
      >
        <div className="relative size-8.5 rounded-xl shrink-0 [perspective:1000px]">
          <div className="relative w-full h-full transition-transform duration-500 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)]">
            <div className="absolute inset-0 bg-white border border-border/80 p-1 shadow-[0_4px_12px_oklch(0.48_0.19_255/0.15)] flex items-center justify-center rounded-xl [backface-visibility:hidden]">
              <img
                src="/images/bangladesh-gov-logo.png"
                alt="Bangladesh Government Logo"
                className="size-full object-contain"
              />
            </div>
            <div className="absolute inset-0 bg-sidebar-primary text-primary-foreground flex items-center justify-center rounded-xl [transform:rotateY(180deg)] [backface-visibility:hidden] shadow-md border-2 border-primary/20">
              <ArrowLeft className="size-4" />
            </div>
          </div>
        </div>

        <div className="leading-tight min-w-0 flex-1">
          <div className="font-extrabold tracking-tight text-[13px] text-sidebar-foreground group-hover:text-primary transition-colors truncate">
            {moduleTitle}
          </div>
          <div className="text-[9px] uppercase tracking-[0.18em] font-bold text-primary flex items-center gap-1 mt-0.5">
            <LayoutDashboard className="size-2.5" />
            <span className="truncate">{moduleSubtitle}</span>
            <span className="opacity-40">•</span>
            <span className="text-amber-500 font-extrabold">{moduleBadge}</span>
          </div>
        </div>
      </button>

      {/* Scrollable Navigation */}
      <nav
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 px-3 py-3 space-y-2 overflow-y-auto scrollbar-none"
      >
        {menuGroups.map((group) => (
          <SidebarNavGroup
            key={group.id}
            group={group}
            currentPath={currentPath}
            openMenus={openMenus}
            onToggleMenu={handleToggleMenu}
            onNavigate={handleNavigate}
            badgeCounts={badgeCounts}
            language={language}
            activeRole={activeRole}
          />
        ))}
      </nav>

      {/* Vertical Footer + User Card */}
      <SidebarFooter onNavigate={handleNavigate} />
    </div>
  );
}

export function AppSidebar(props: AppSidebarProps) {
  return (
    <aside className="hidden lg:flex w-[260px] h-screen sticky top-0 shrink-0 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-colors duration-300">
      <SidebarContent {...props} />
    </aside>
  );
}
