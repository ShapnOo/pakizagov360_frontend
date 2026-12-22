import { ChevronDown, ChevronRight, FileText } from "lucide-react";
import type { SidebarSectionGroup } from "@/config/menu/types";
import type { AppLanguage, EOfficeRole } from "@/stores/useAppStore";
import { cn } from "@/lib/utils";

interface SidebarNavGroupProps {
  group: SidebarSectionGroup;
  currentPath: string;
  openMenus: Record<string, boolean>;
  onToggleMenu: (menuId: string) => void;
  onNavigate: (to: string) => void;
  badgeCounts: Record<string, number>;
  language: AppLanguage;
  activeRole: EOfficeRole;
}

export function SidebarNavGroup({
  group,
  currentPath,
  openMenus,
  onToggleMenu,
  onNavigate,
  badgeCounts,
  language,
  activeRole,
}: SidebarNavGroupProps) {
  const visibleItems = group.items.filter(
    (item) => activeRole === "SUPER_ADMIN" || item.roles.includes(activeRole),
  );
  if (visibleItems.length === 0) return null;

  return (
    <div className="space-y-1">
      <div className="px-2.5 pt-2 pb-1 text-[9px] font-extrabold uppercase tracking-widest text-sidebar-foreground/45">
        {language === "bn" ? group.titleBn : group.titleEn}
      </div>

      {visibleItems.map((item) => {
        const Icon = item.icon;
        const visibleSubs = item.subitems?.filter(
          (sub) => activeRole === "SUPER_ADMIN" || sub.roles.includes(activeRole),
        );
        const hasSubs = Boolean(visibleSubs && visibleSubs.length > 0);
        const isDirectActive = Boolean(item.to && currentPath === item.to);
        const isChildActive = Boolean(
          visibleSubs && visibleSubs.some((sub) => currentPath === sub.to || currentPath.startsWith(`${sub.to}/`)),
        );
        const isParentActive = isDirectActive || isChildActive;
        const badgeCount = item.badgeKey ? badgeCounts[item.badgeKey] : undefined;

        if (!hasSubs && item.to) {
          return (
            <div key={item.id} className="border-b border-sidebar-border/30 last:border-0 pb-1">
              <button
                type="button"
                onClick={() => onNavigate(item.to!)}
                className={cn(
                  "group w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[12px] font-semibold transition-all duration-200 cursor-pointer text-left",
                  isParentActive
                    ? "bg-primary/10 text-primary font-bold"
                    : "text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "size-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110",
                    isParentActive ? "text-primary" : "text-sidebar-foreground/70 group-hover:text-primary",
                  )}
                />
                <span className="truncate flex-1">
                  {language === "bn" ? item.labelBn : item.labelEn}
                </span>
                {isParentActive && (
                  <span className="ml-auto size-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
                )}
              </button>
            </div>
          );
        }

        const isOpen = Boolean(openMenus[item.id] ?? isChildActive);

        return (
          <div key={item.id} className="border-b border-sidebar-border/30 last:border-0 pb-1">
            <button
              type="button"
              onClick={() => onToggleMenu(item.id)}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[12px] font-semibold transition-all duration-200 cursor-pointer",
                isParentActive
                  ? "bg-sidebar-accent/60 text-sidebar-foreground font-bold"
                  : "text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-3.5 shrink-0 transition-colors duration-200",
                  isParentActive ? "text-primary" : "text-sidebar-foreground/70",
                )}
              />
              <span className="flex-1 truncate text-left">
                {language === "bn" ? item.labelBn : item.labelEn}
              </span>
              {badgeCount !== undefined && badgeCount > 0 && (
                <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[9px] font-bold px-1.5 py-0.5 rounded-md mr-0.5 leading-none border border-amber-500/20">
                  {badgeCount}
                </span>
              )}
              {isOpen ? (
                <ChevronDown className="size-3.5 shrink-0 text-sidebar-foreground/45 transition-transform duration-200" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0 text-sidebar-foreground/45 transition-transform duration-200" />
              )}
            </button>

            <div
              aria-hidden={!isOpen}
              className={cn(
                "overflow-hidden transition-all duration-300 space-y-0.5 pl-3.5 bg-sidebar-accent/25 rounded-xl",
                isOpen ? "max-h-[900px] opacity-100 py-1.5 mt-0.5" : "max-h-0 opacity-0",
              )}
            >
              {visibleSubs?.map((sub) => {
                const isSubActive = currentPath === sub.to || currentPath.startsWith(`${sub.to}/`);
                const subCount = sub.badgeKey ? badgeCounts[sub.badgeKey] : undefined;

                return (
                  <button
                    key={sub.id}
                    type="button"
                    tabIndex={isOpen ? 0 : -1}
                    onClick={() => onNavigate(sub.to)}
                    className={cn(
                      "group w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-[11px] transition-all duration-150 cursor-pointer text-left",
                      isSubActive
                        ? "bg-primary/10 text-primary font-bold"
                        : "font-medium text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText
                        className={cn(
                          "size-3 shrink-0",
                          isSubActive ? "text-primary" : "text-sidebar-foreground/45 group-hover:text-primary/80",
                        )}
                      />
                      <span className="truncate">
                        {language === "bn" ? sub.labelBn : sub.labelEn}
                      </span>
                    </div>
                    {subCount !== undefined && subCount > 0 && (
                      <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[9px] font-bold px-1.5 py-0.5 rounded-md leading-none border border-amber-500/20 shrink-0">
                        {subCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
