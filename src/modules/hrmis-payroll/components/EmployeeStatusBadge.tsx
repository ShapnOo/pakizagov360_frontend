import type { EmployeeStatus, LpcStatus } from "../types";

const STATUS_STYLE: Record<EmployeeStatus, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-800 border-emerald-300",
  ON_LEAVE: "bg-sky-50 text-sky-800 border-sky-300",
  ON_DEPUTATION: "bg-indigo-50 text-indigo-800 border-indigo-300",
  SUSPENDED: "bg-rose-50 text-rose-800 border-rose-300",
  PRL: "bg-amber-50 text-amber-800 border-amber-300",
  RETIRED: "bg-slate-100 text-slate-600 border-slate-300",
  SEPARATED: "bg-slate-100 text-slate-600 border-slate-300",
};

export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${STATUS_STYLE[status] ?? STATUS_STYLE.ACTIVE}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function LpcLockBadge({ status }: { status: LpcStatus }) {
  if (status === "CLEAR") {
    return (
      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 whitespace-nowrap">
        LPC Clear
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 whitespace-nowrap">
      {status === "ISSUED_AWAITING_JOIN" ? "LPC Lock (Awaiting Join)" : "LPC Pending Receipt"}
    </span>
  );
}
