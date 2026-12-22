import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface PrintMetaFooterProps {
  classification?: string;
}

export function PrintMetaFooter({ classification = "OFFICIAL" }: PrintMetaFooterProps) {
  const { activeRole, language } = useAppStore();
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const printedAt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date())
    .replace(",", "") + " BST";

  return (
    <div className="hidden print:flex items-center justify-between gap-4 border-t border-slate-300 pt-2.5 mt-6 text-[9.5px] text-slate-600">
      <span>
        {language === "bn" ? "প্রিন্ট করেছেন:" : "Printed by:"}{" "}
        <strong className="text-slate-800">{profile.nameEn}</strong> ({profile.designationEn})
      </span>
      <span className="tabular-nums">
        {language === "bn" ? "সময়:" : "Timestamp:"} {printedAt}
      </span>
      <span className="uppercase font-bold tracking-wider">
        {classification.replace(/_/g, " ")}
      </span>
    </div>
  );
}
