import { Building2 } from "lucide-react";
import type { OfficeUnit, SanctionedPost } from "../types";

export function OrganogramTreeView({
  offices,
  posts,
}: {
  offices: OfficeUnit[];
  posts: SanctionedPost[];
}) {
  const renderBranch = (parentId?: string, depth = 0) => {
    const children = offices.filter((o) => (parentId ? o.parentOfficeId === parentId : !o.parentOfficeId));
    return children.map((office) => {
      const officePosts = posts.filter((p) => p.officeId === office.id);
      const sanctioned = officePosts.reduce((s, p) => s + p.sanctionedCount, 0);
      const filled = officePosts.reduce((s, p) => s + p.filledCount, 0);
      const vacant = Math.max(0, sanctioned - filled);

      return (
        <div key={office.id} className={depth > 0 ? "ml-6 border-l-2 border-primary/20 pl-4 mt-3" : "mt-3"}>
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building2 className="size-4" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-foreground">{office.nameEn}</p>
                <p className="text-[11px] text-muted-foreground">
                  {office.code} • {office.division} • Head: {office.headOfficerName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">Sanctioned: {sanctioned}</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">Filled: {filled}</span>
              <span className={`rounded-full px-2.5 py-0.5 ${vacant > 0 ? "bg-amber-50 text-amber-800" : "bg-slate-50 text-slate-500"}`}>
                Vacant: {vacant}
              </span>
            </div>
          </div>
          {renderBranch(office.id, depth + 1)}
        </div>
      );
    });
  };

  return <div className="space-y-1">{renderBranch(undefined, 0)}</div>;
}
