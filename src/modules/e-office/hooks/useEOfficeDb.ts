import { useEffect, useMemo, useState } from "react";
import { getMockDb, subscribeMockDb } from "@/modules/e-office/services/mockDb";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

export function useEOfficeDb() {
  const { activeRole } = useAppStore();
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const [tick, setTick] = useState(0);

  useEffect(() => subscribeMockDb(() => setTick((t) => t + 1)), []);

  const db = useMemo(() => {
    void tick;
    return getMockDb();
  }, [tick]);

  const badgeCounts = useMemo<Record<string, number>>(() => {
    const myPostId = profile.postId;
    return {
      deskInbox:
        db.daks.filter((d) => d.assignedPostId === myPostId && d.status === "IN_PROGRESS").length +
        db.nothis.filter((n) => n.currentHolderPostId === myPostId && n.status === "RUNNING").length,
      deskApproval: db.nothis.filter((n) => n.status === "AWAITING_APPROVAL").length,
      deskReturned: db.nothis.filter((n) => n.status === "RETURNED").length,
      deskDrafts: db.potros.filter((p) => p.status === "DRAFT").length,
      deskParked: db.nothis.filter((n) => n.status === "PARKED").length,
      deskDelegated: db.delegations.filter((d) => d.active).length,
      dakUnassigned: db.daks.filter((d) => d.status === "UNASSIGNED").length,
      dakCitizen: db.daks.filter((d) => d.category === "CITIZEN").length,
      nothiRunning: db.nothis.filter((n) => n.status !== "CLOSED" && n.status !== "ARCHIVED").length,
      notesPending: db.nothis.filter((n) => n.status === "AWAITING_APPROVAL").length,
      notesReturned: db.nothis.filter((n) => n.status === "RETURNED").length,
      uoPending: db.uoNotes.filter((u) => u.status === "PENDING").length,
      potroDrafts: db.potros.filter((p) => p.status === "DRAFT").length,
      potroApproval: db.potros.filter((p) => p.status === "AWAITING_APPROVAL").length,
      potroJari: db.potros.filter((p) => p.status === "APPROVED_AWAITING_JARI").length,
      potroFollowup: db.potros.filter((p) => p.status === "ISSUED" && Boolean(p.expectedReplyDate)).length,
      meetingsUp: db.meetings.filter((m) => m.status !== "APPROVED_MINUTES").length,
      actionPoints: db.actionPoints.filter((a) => a.status !== "COMPLETED").length,
      archiveQueue: db.nothis.filter((n) => n.status === "CLOSED").length,
      archiveDue: db.archives.filter((a) => a.status === "DUE_FOR_REVIEW").length,
    };
  }, [db, profile.postId]);

  return { db, badgeCounts };
}
