import type { SidebarSectionGroup } from "@/config/menu/types";
import { eOfficeMenuGroups } from "@/modules/e-office/menu";
import { citizenServicesMenuGroups } from "@/modules/citizen-services/menu";
import { landPropertyMenuGroups } from "@/modules/land-property/menu";
import { grievanceSupportMenuGroups } from "@/modules/grievance-support/menu";
import { hrmisPayrollMenuGroups } from "@/modules/hrmis-payroll/menu";
import { misAnalyticsMenuGroups } from "@/modules/mis-analytics/menu";
import { procurementAssetMenuGroups } from "@/modules/procurement-asset/menu";

export const moduleMenus: Record<string, SidebarSectionGroup[]> = {
  "e-office": eOfficeMenuGroups,
  "citizen-services": citizenServicesMenuGroups,
  "land-property": landPropertyMenuGroups,
  "grievance-support": grievanceSupportMenuGroups,
  "hrmis-payroll": hrmisPayrollMenuGroups,
  "mis-analytics": misAnalyticsMenuGroups,
  "procurement-asset": procurementAssetMenuGroups,
};

export interface FlattenedMenuItem {
  labelEn: string;
  labelBn: string;
  parentEn: string;
  parentBn: string;
  to: string;
}

export function getFlattenedMenuItems(moduleId: string): FlattenedMenuItem[] {
  const groups = moduleMenus[moduleId] || [];
  const items: FlattenedMenuItem[] = [];

  for (const group of groups) {
    for (const item of group.items) {
      if (item.to && !item.subitems) {
        items.push({
          labelEn: item.labelEn,
          labelBn: item.labelBn,
          parentEn: group.titleEn,
          parentBn: group.titleBn,
          to: item.to,
        });
      }
      if (item.subitems) {
        for (const sub of item.subitems) {
          if (sub.to) {
            items.push({
              labelEn: sub.labelEn,
              labelBn: sub.labelBn,
              parentEn: item.labelEn,
              parentBn: item.labelBn,
              to: sub.to,
            });
          }
          if (sub.children) {
            for (const child of sub.children) {
              if (child.to) {
                items.push({
                  labelEn: child.labelEn,
                  labelBn: child.labelBn,
                  parentEn: `${item.labelEn} > ${sub.labelEn}`,
                  parentBn: `${item.labelBn} > ${sub.labelBn}`,
                  to: child.to,
                });
              }
            }
          }
        }
      }
    }
  }

  return items;
}
