export type CadreType = "CADRE" | "NON_CADRE" | "DEPARTMENTAL" | "PROJECT";

interface GradeBadgeProps {
  grade: number;
  cadreType?: CadreType;
  showClass?: boolean;
  compact?: boolean;
  className?: string;
}

export function getGradeClassLabel(grade: number): string {
  if (grade <= 9) return "Class I";
  if (grade === 10) return "Class II";
  if (grade <= 16) return "Class III";
  return "Class IV";
}

function getGradeTone(grade: number): string {
  if (grade <= 5) return "bg-indigo-500/12 text-indigo-800 border-indigo-500/30 dark:text-indigo-200";
  if (grade <= 9) return "bg-blue-500/12 text-blue-800 border-blue-500/30 dark:text-blue-200";
  if (grade === 10) return "bg-teal-500/12 text-teal-800 border-teal-500/30 dark:text-teal-200";
  if (grade <= 16) return "bg-amber-500/12 text-amber-800 border-amber-500/30 dark:text-amber-200";
  return "bg-slate-500/12 text-slate-700 border-slate-400/35 dark:text-slate-200";
}

const CADRE_SHORT: Record<CadreType, string> = {
  CADRE: "Cadre",
  NON_CADRE: "Non-Cadre",
  DEPARTMENTAL: "Dept",
  PROJECT: "Project",
};

/**
 * Shared Bangladesh Government Grade Badge (Grades 1–20 + Class I–IV + Cadre type).
 */
export function GradeBadge({
  grade,
  cadreType,
  showClass = false,
  compact = false,
  className = "",
}: GradeBadgeProps) {
  const safeGrade = Math.min(20, Math.max(1, Math.round(grade)));
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-bold whitespace-nowrap ${
        compact ? "px-1.5 py-0.5 text-[9.5px]" : "px-2 py-0.5 text-[10.5px]"
      } ${getGradeTone(safeGrade)} ${className}`}
    >
      <span>G-{safeGrade}</span>
      {showClass && <span className="opacity-75">({getGradeClassLabel(safeGrade)})</span>}
      {cadreType && <span className="opacity-80">• {CADRE_SHORT[cadreType]}</span>}
    </span>
  );
}
