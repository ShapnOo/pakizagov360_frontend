import { useEffect, useMemo, useState } from "react";
import { getCspDb, subscribeCspDb } from "../services/mockCspDb";
import type { CspMockDb } from "../types/cspTypes";

export function useCspDb() {
  const [db, setDb] = useState<CspMockDb>(() => getCspDb());

  useEffect(() => {
    return subscribeCspDb(() => setDb(getCspDb()));
  }, []);

  const badgeCounts = useMemo<Record<string, number>>(() => {
    const appUnassigned = db.applications.filter((a) => a.status === "SUBMITTED").length;
    const appVerify = db.applications.filter((a) => a.status === "UNDER_VERIFICATION").length;
    const appQuery = db.applications.filter((a) => a.status === "QUERY_SENT").length;
    const appInsp = db.applications.filter((a) => a.status === "INSPECTION_PENDING").length;
    const appApproval = db.applications.filter((a) => a.status === "AWAITING_APPROVAL").length;
    const appApproved = db.applications.filter((a) => a.status === "APPROVED").length;
    const deskCounter = db.applications.filter(
      (a) => a.channel === "COUNTER" && a.status === "DRAFT",
    ).length;
    const deskParked = db.applications.filter((a) => Boolean(a.isParked)).length;
    const payPending = db.payments.filter((p) => p.status === "PENDING").length;
    const payRefunds = db.payments.filter((p) => p.status === "REFUND_PENDING").length;

    return {
      deskInbox: appUnassigned + appVerify + appApproval,
      deskAction: appVerify + appApproval,
      deskInsp: appInsp,
      deskQuery: appQuery,
      deskCounter,
      deskParked,
      appUnassigned,
      appVerify,
      appQuery,
      appInsp,
      appApproval,
      appApproved,
      counterDrafts: deskCounter,
      certToIssue: appApproved,
      payPending,
      payRefunds,
    };
  }, [db]);

  return { db, badgeCounts };
}
