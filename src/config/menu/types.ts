import type { LucideIcon } from "lucide-react";
import type { EOfficeRole } from "@/stores/useAppStore";

export interface SidebarSubItem {
  id: string;
  labelEn: string;
  labelBn: string;
  /** Omit when this entry is an expandable parent with `children`. */
  to?: string;
  icon?: LucideIcon;
  groupEn?: string;
  groupBn?: string;
  badgeKey?: string;
  roles: EOfficeRole[];
  /** Nested dot-style subitems, e.g. Attendance > My Attendance. */
  children?: SidebarSubItem[];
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
