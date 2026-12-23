import type { EOfficeRole } from "@/stores/useAppStore";

export type EOfficePermission =
  | "dak.register"
  | "dak.assign_forward"
  | "dak.view_sealed"
  | "nothi.create"
  | "nothi.note_sign_forward"
  | "nothi.approve_reject"
  | "nothi.close_reopen"
  | "potro.draft"
  | "potro.jari_issue"
  | "archive.classify_destroy"
  | "reports.view_export"
  | "settings.manage_audit";

export type PermissionAccess = "FULL" | "LIMITED" | "READ" | "NONE";

export interface PermissionMeta {
  key: EOfficePermission;
  labelEn: string;
  labelBn: string;
}

export const E_OFFICE_PERMISSION_LIST: PermissionMeta[] = [
  { key: "dak.register", labelEn: "Register Dak", labelBn: "ডাক নিবন্ধন" },
  { key: "dak.assign_forward", labelEn: "Assign / Forward Dak", labelBn: "ডাক বণ্টন ও প্রেরণ" },
  { key: "dak.view_sealed", labelEn: "View Sealed / Confidential Dak", labelBn: "গোপনীয় / বন্ধ খাম ডাক দেখা" },
  { key: "nothi.create", labelEn: "Create Nothi", labelBn: "নথি তৈরি" },
  { key: "nothi.note_sign_forward", labelEn: "Write, Sign & Forward Note", labelBn: "নোট লিখন, স্বাক্ষর ও প্রেরণ" },
  { key: "nothi.approve_reject", labelEn: "Approve / Reject Note", labelBn: "নোট অনুমোদন / নামঞ্জুর" },
  { key: "nothi.close_reopen", labelEn: "Close / Reopen Nothi", labelBn: "নথি বন্ধ / পুনঃখোলা" },
  { key: "potro.draft", labelEn: "Draft Potro", labelBn: "খসড়া পত্র তৈরি" },
  { key: "potro.jari_issue", labelEn: "Issue Potro (Jari)", labelBn: "পত্রজারি" },
  { key: "archive.classify_destroy", labelEn: "Classify & Destroy Archive", labelBn: "আর্কাইভ শ্রেণিবিন্যাস ও বিনষ্টকরণ" },
  { key: "reports.view_export", labelEn: "View & Export Reports", labelBn: "প্রতিবেদন দেখা ও এক্সপোর্ট" },
  { key: "settings.manage_audit", labelEn: "Manage Settings & Audit Log", labelBn: "সেটিংস ও অডিট লগ" },
];

export const ROLE_PERMISSION_MATRIX: Record<
  EOfficeRole,
  Record<EOfficePermission, PermissionAccess>
> = {
  SUPER_ADMIN: {
    "dak.register": "FULL",
    "dak.assign_forward": "FULL",
    "dak.view_sealed": "FULL",
    "nothi.create": "FULL",
    "nothi.note_sign_forward": "FULL",
    "nothi.approve_reject": "FULL",
    "nothi.close_reopen": "FULL",
    "potro.draft": "FULL",
    "potro.jari_issue": "FULL",
    "archive.classify_destroy": "FULL",
    "reports.view_export": "FULL",
    "settings.manage_audit": "FULL",
  },
  ADMIN: {
    "dak.register": "FULL",
    "dak.assign_forward": "FULL",
    "dak.view_sealed": "NONE",
    "nothi.create": "FULL",
    "nothi.note_sign_forward": "NONE",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "LIMITED",
    "potro.draft": "NONE",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "FULL",
    "reports.view_export": "FULL",
    "settings.manage_audit": "FULL",
  },
  AUTH: {
    "dak.register": "NONE",
    "dak.assign_forward": "FULL",
    "dak.view_sealed": "LIMITED",
    "nothi.create": "NONE",
    "nothi.note_sign_forward": "FULL",
    "nothi.approve_reject": "FULL",
    "nothi.close_reopen": "FULL",
    "potro.draft": "FULL",
    "potro.jari_issue": "FULL",
    "archive.classify_destroy": "FULL",
    "reports.view_export": "FULL",
    "settings.manage_audit": "READ",
  },
  SO: {
    "dak.register": "NONE",
    "dak.assign_forward": "FULL",
    "dak.view_sealed": "LIMITED",
    "nothi.create": "FULL",
    "nothi.note_sign_forward": "FULL",
    "nothi.approve_reject": "LIMITED",
    "nothi.close_reopen": "LIMITED",
    "potro.draft": "FULL",
    "potro.jari_issue": "FULL",
    "archive.classify_destroy": "LIMITED",
    "reports.view_export": "FULL",
    "settings.manage_audit": "NONE",
  },
  DA: {
    "dak.register": "FULL",
    "dak.assign_forward": "FULL",
    "dak.view_sealed": "NONE",
    "nothi.create": "FULL",
    "nothi.note_sign_forward": "FULL",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "FULL",
    "potro.jari_issue": "LIMITED",
    "archive.classify_destroy": "LIMITED",
    "reports.view_export": "NONE",
    "settings.manage_audit": "NONE",
  },
  REG: {
    "dak.register": "FULL",
    "dak.assign_forward": "FULL",
    "dak.view_sealed": "NONE",
    "nothi.create": "NONE",
    "nothi.note_sign_forward": "NONE",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "NONE",
    "potro.jari_issue": "FULL",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "LIMITED",
    "settings.manage_audit": "NONE",
  },
  AUD: {
    "dak.register": "NONE",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "NONE",
    "nothi.create": "NONE",
    "nothi.note_sign_forward": "NONE",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "NONE",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "FULL",
    "settings.manage_audit": "READ",
  },
  INSP: {
    "dak.register": "NONE",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "NONE",
    "nothi.create": "NONE",
    "nothi.note_sign_forward": "LIMITED",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "NONE",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "LIMITED",
    "settings.manage_audit": "NONE",
  },
  UDC: {
    "dak.register": "LIMITED",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "NONE",
    "nothi.create": "NONE",
    "nothi.note_sign_forward": "NONE",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "NONE",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "LIMITED",
    "settings.manage_audit": "NONE",
  },
  RK: {
    "dak.register": "NONE",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "NONE",
    "nothi.create": "LIMITED",
    "nothi.note_sign_forward": "LIMITED",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "LIMITED",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "LIMITED",
    "reports.view_export": "LIMITED",
    "settings.manage_audit": "NONE",
  },
  SURV: {
    "dak.register": "NONE",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "NONE",
    "nothi.create": "NONE",
    "nothi.note_sign_forward": "LIMITED",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "LIMITED",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "LIMITED",
    "settings.manage_audit": "NONE",
  },
  LEGAL: {
    "dak.register": "NONE",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "LIMITED",
    "nothi.create": "LIMITED",
    "nothi.note_sign_forward": "FULL",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "FULL",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "FULL",
    "settings.manage_audit": "READ",
  },
  FIN: {
    "dak.register": "NONE",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "NONE",
    "nothi.create": "NONE",
    "nothi.note_sign_forward": "LIMITED",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "LIMITED",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "FULL",
    "settings.manage_audit": "READ",
  },
  FIELD: {
    "dak.register": "LIMITED",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "NONE",
    "nothi.create": "LIMITED",
    "nothi.note_sign_forward": "LIMITED",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "LIMITED",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "LIMITED",
    "settings.manage_audit": "NONE",
  },
  LO: {
    "dak.register": "NONE",
    "dak.assign_forward": "LIMITED",
    "dak.view_sealed": "NONE",
    "nothi.create": "LIMITED",
    "nothi.note_sign_forward": "LIMITED",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "LIMITED",
    "potro.jari_issue": "LIMITED",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "FULL",
    "settings.manage_audit": "NONE",
  },
  VER: {
    "dak.register": "NONE",
    "dak.assign_forward": "NONE",
    "dak.view_sealed": "NONE",
    "nothi.create": "NONE",
    "nothi.note_sign_forward": "LIMITED",
    "nothi.approve_reject": "NONE",
    "nothi.close_reopen": "NONE",
    "potro.draft": "NONE",
    "potro.jari_issue": "NONE",
    "archive.classify_destroy": "NONE",
    "reports.view_export": "LIMITED",
    "settings.manage_audit": "NONE",
  },
};

export function canPerform(
  role: EOfficeRole,
  permission: EOfficePermission,
): boolean {
  return ROLE_PERMISSION_MATRIX[role][permission] !== "NONE";
}

export function getPermissionAccess(
  role: EOfficeRole,
  permission: EOfficePermission,
): PermissionAccess {
  return ROLE_PERMISSION_MATRIX[role][permission];
}
