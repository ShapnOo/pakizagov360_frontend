import { useEffect, useMemo, useState } from "react";
import { getMockDb, subscribeMockDb } from "@/modules/e-office/services/mockDb";
import { getActiveDelegatedPostIds } from "@/modules/e-office/utils/delegation";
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
    const isAdmin = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
    const todayIso = new Date().toISOString().slice(0, 10);
    const delegated = getActiveDelegatedPostIds(db.delegations, profile.userId, "ANY", todayIso);
    const visiblePosts = new Set([myPostId, ...delegated]);

    const inboxDak = db.daks.filter(
      (d) => d.status === "IN_PROGRESS" && (isAdmin || (d.assignedPostId ? visiblePosts.has(d.assignedPostId) : false)),
    ).length;
    const inboxCc = db.daks.filter(
      (d) =>
        d.status !== "CLOSED" &&
        d.status !== "NO_ACTION" &&
        d.ccPostIds.includes(myPostId) &&
        d.assignedPostId !== myPostId,
    ).length;
    const inboxNothi = db.nothis.filter(
      (n) => n.status === "RUNNING" && (isAdmin || visiblePosts.has(n.currentHolderPostId)),
    ).length;
    const inboxUo = db.uoNotes.filter(
      (u) => u.status === "PENDING" && (isAdmin || visiblePosts.has(u.toPostId)),
    ).length;
    const inboxMeetings = db.meetings.filter(
      (m) =>
        (m.status === "UPCOMING" || m.status === "NOTICE_ISSUED") &&
        (isAdmin || visiblePosts.has(m.chairPostId) || m.attendeePostIds.some((pid) => visiblePosts.has(pid))),
    ).length;
    const inboxActions = db.actionPoints.filter(
      (a) => a.status !== "COMPLETED" && (isAdmin || visiblePosts.has(a.responsiblePostId)),
    ).length;

    const approvalNothi = db.nothis.filter(
      (n) => n.status === "AWAITING_APPROVAL" && (isAdmin || visiblePosts.has(n.currentHolderPostId)),
    ).length;
    const approvalPotro = db.potros.filter(
      (p) => p.status === "AWAITING_APPROVAL" && (isAdmin || visiblePosts.has(p.approverPostId || p.signatoryPostId)),
    ).length;

    const draftPotros = db.potros.filter(
      (p) => p.status === "DRAFT" && (isAdmin || p.createdByPostId === myPostId),
    ).length;
    const draftNotes = db.nothis.reduce(
      (sum, n) =>
        sum +
        n.notes.filter((nt) => nt.status === "DRAFT" && (isAdmin || nt.authorPostId === myPostId)).length,
      0,
    );

    return {
      deskInbox: inboxDak + inboxCc + inboxNothi + inboxUo + inboxMeetings + inboxActions,
      deskApproval: approvalNothi + approvalPotro,
      deskReturned: db.nothis.filter(
        (n) => n.status === "RETURNED" && (isAdmin || visiblePosts.has(n.currentHolderPostId)),
      ).length,
      deskDrafts: draftPotros + draftNotes,
      deskParked: db.nothis.filter((n) => n.status === "PARKED").length,
      deskDelegated: db.delegations.filter((d) => d.active).length,
      dakUnassigned: db.daks.filter((d) => d.status === "UNASSIGNED").length,
      dakCitizen: db.daks.filter((d) => d.category === "CITIZEN").length,
      nothiRunning: db.nothis.filter((n) => n.status !== "CLOSED" && n.status !== "ARCHIVED").length,
      notesPending: approvalNothi,
      notesReturned: db.nothis.filter((n) => n.status === "RETURNED").length,
      uoPending: db.uoNotes.filter((u) => u.status === "PENDING").length,
      potroDrafts: db.potros.filter((p) => p.status === "DRAFT").length,
      potroApproval: db.potros.filter((p) => p.status === "AWAITING_APPROVAL").length,
      potroJari: db.potros.filter((p) => p.status === "APPROVED_AWAITING_JARI").length,
      potroFollowup: db.potros.filter((p) => p.status === "ISSUED" && Boolean(p.expectedReplyDate)).length,
      meetingsUp: db.meetings.filter((m) => m.status !== "APPROVED_MINUTES").length,
      actionPoints: db.actionPoints.filter((a) => a.status !== "COMPLETED").length,
      archiveQueue: db.nothis.filter((n) => n.status === "CLOSED").length,
      archiveDue: db.archives.filter(
        (a) =>
          a.status === "DUE_FOR_REVIEW" ||
          (a.status === "ARCHIVED" && Boolean(a.disposalReviewDate && a.disposalReviewDate <= todayIso)),
      ).length,
    };
  }, [activeRole, db, profile.postId, profile.userId]);

  return { db, badgeCounts };
}
