import type { LucideIcon } from "lucide-react";
import type { EOfficeRole } from "@/stores/useAppStore";

export interface SidebarSubItem {
  id: string;
  labelEn: string;
  labelBn: string;
  to: string;
  badgeKey?: string;
  roles: EOfficeRole[];
}

export interface SidebarMenuItem {
  id: string;
  labelEn: string;
  labelBn: string;
  icon: LucideIcon;
  to?: string;
  badgeKey?: string;
  roles: EOfficeRole[];
  subitems?: SidebarSubItem[];
}

export interface SidebarSectionGroup {
  id: string;
  titleEn: string;
  titleBn: string;
  items: SidebarMenuItem[];
}
