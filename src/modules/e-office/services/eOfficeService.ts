import { toBanglaDate } from "@/lib/formatters/banglaDate";
import type {
  DakItem,
  NothiItem,
  NoteParagraph,
  PostHolder,
  PotroItem,
} from "@/modules/e-office/types/eOfficeTypes";
import {
  formatDiaryNumber,
  formatNothiNumber,
  formatSmarokNumber,
  formatTrackingNumber,
} from "@/modules/e-office/utils/nothiNumberGenerator";
import {
  getActiveDelegatedPostIds,
  getNextChainStep,
  resolveApprovalChain,
} from "@/modules/e-office/utils/delegation";
import { appendAuditLog, getMockDb, updateMockDb } from "./mockDb";

const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

export async function registerDak(
  input: Omit<DakItem, "id" | "diaryNo" | "trackingNo" | "movements">,
  actor: PostHolder,
): Promise<DakItem> {
  await delay();
  const db = getMockDb();
  const serial = db.numbering.nextDakSerial;
  const yearFull = new Date().getFullYear();

  const newDak: DakItem = {
    ...input,
    id: `dak-${Date.now()}`,
    diaryNo: formatDiaryNumber(yearFull, serial),
    trackingNo: input.category === "CITIZEN" ? formatTrackingNumber(yearFull, serial) : undefined,
    movements: [
      {
        id: `mv-${Date.now()}`,
        entityType: "DAK",
        entityId: `dak-${Date.now()}`,
        fromPostId: actor.postId,
        fromName: actor.nameEn,
        fromDesignation: actor.designationEn,
        toPostId: input.assignedPostId || actor.postId,
        toName: input.assignedPostId ? "Assigned Officer" : "Unassigned Queue",
        toDesignation: input.assignedPostId ? "Pending Acceptance" : "Registry",
        action: "REGISTER",
        remark: input.remarks || "Registered in Central Registry.",
        createdAt: new Date().toISOString(),
      },
    ],
  };

  updateMockDb((curr) =>
    appendAuditLog(
      {
        ...curr,
        numbering: { ...curr.numbering, nextDakSerial: serial + 1 },
        daks: [newDak, ...curr.daks],
      },
      {
        actorUserId: actor.userId,
        actorPostId: actor.postId,
        actorName: actor.nameEn,
        actorDesignation: actor.designationEn,
        action: "DAK_REGISTERED",
        entityType: "DAK",
        entityRef: newDak.diaryNo,
        summary: `Registered ${newDak.category} Dak: ${newDak.subject}`,
      },
    ),
  );

  return newDak;
}

export async function forwardDak(
  dakId: string,
  toPost: PostHolder,
  actor: PostHolder,
  instruction: string,
): Promise<{ ok: boolean; error?: string }> {
  await delay();
  const db = getMockDb();
  const target = db.daks.find((d) => d.id === dakId);
  if (!target) return { ok: false, error: "Dak not found." };
  if (target.status === "CLOSED" || target.status === "NO_ACTION") {
    return { ok: false, error: "Cannot forward a closed or no-action Dak." };
  }
  if (target.status === "IN_NOTHI") {
    return { ok: false, error: "Dak is already placed in a Nothi." };
  }
  if (toPost.postId === actor.postId) {
    return { ok: false, error: "Cannot forward a Dak to yourself." };
  }

  updateMockDb((curr) => {
    const updatedDaks = curr.daks.map((d) =>
      d.id === dakId
        ? {
            ...d,
            status: "IN_PROGRESS" as const,
            assignedPostId: toPost.postId,
            sectionId: toPost.sectionId,
            movements: [
              ...d.movements,
              {
                id: `mv-${Date.now()}`,
                entityType: "DAK" as const,
                entityId: dakId,
                fromPostId: actor.postId,
                fromName: actor.nameEn,
                fromDesignation: actor.designationEn,
                toPostId: toPost.postId,
                toName: toPost.nameEn,
                toDesignation: toPost.designationEn,
                action: "FORWARD" as const,
                remark: instruction,
                createdAt: new Date().toISOString(),
              },
            ],
          }
        : d,
    );
    return appendAuditLog(
      { ...curr, daks: updatedDaks },
      {
        actorUserId: actor.userId,
        actorPostId: actor.postId,
        actorName: actor.nameEn,
        actorDesignation: actor.designationEn,
        action: "DAK_FORWARDED",
        entityType: "DAK",
        entityRef: target.diaryNo,
        summary: `Forwarded Dak to ${toPost.designationEn} (${toPost.nameEn}).`,
      },
    );
  });
  return { ok: true };
}

export async function createNothi(
  input: Pick<
    NothiItem,
    "nothiType" | "parentNothiId" | "subject" | "sectionId" | "subjectCode" | "priority" | "securityLevel" | "linkedDakIds" | "guardFileIds"
  >,
  sectionCodeSegment: string,
  actor: PostHolder,
): Promise<NothiItem> {
  await delay();
  const db = getMockDb();
  const serial = db.numbering.nextNothiSerial;
  let nothiNo = formatNothiNumber(db.numbering, sectionCodeSegment, input.subjectCode, serial);

  if (input.nothiType === "PART" && input.parentNothiId) {
    const parent = db.nothis.find((n) => n.id === input.parentNothiId);
    if (parent) {
      const existingParts = db.nothis.filter((n) => n.parentNothiId === parent.id).length;
      nothiNo = `${parent.nothiNo}(Part-${existingParts + 1})`;
    }
  }

  const matchedChain = resolveApprovalChain(db.approvalChains, "NOTHI", input.priority);
  const now = new Date().toISOString();
  const newNothi: NothiItem = {
    id: `nothi-${Date.now()}`,
    nothiNo,
    nothiType: input.nothiType,
    parentNothiId: input.parentNothiId,
    linkedNothiIds: input.parentNothiId ? [input.parentNothiId] : [],
    subject: input.subject,
    sectionId: input.sectionId,
    subjectCode: input.subjectCode,
    priority: input.priority,
    securityLevel: input.securityLevel,
    status: "RUNNING",
    currentHolderPostId: actor.postId,
    createdByPostId: actor.postId,
    createdAt: now,
    lastMovedAt: now,
    notes: [],
    linkedDakIds: input.linkedDakIds,
    potroIds: [],
    guardFileIds: input.guardFileIds,
    flags: [],
    movements: [],
    chainSnapshot: matchedChain?.steps.map((s) => ({ ...s })),
  };

  updateMockDb((curr) =>
    appendAuditLog(
      {
        ...curr,
        numbering: { ...curr.numbering, nextNothiSerial: serial + 1 },
        nothis: [newNothi, ...curr.nothis],
        daks: curr.daks.map((d) =>
          input.linkedDakIds.includes(d.id)
            ? { ...d, status: "IN_NOTHI" as const, linkedNothiId: newNothi.id }
            : d,
        ),
      },
      {
        actorUserId: actor.userId,
        actorPostId: actor.postId,
        actorName: actor.nameEn,
        actorDesignation: actor.designationEn,
        action: "NOTHI_CREATED",
        entityType: "NOTHI",
        entityRef: newNothi.nothiNo,
        summary: `Created ${newNothi.nothiType} Nothi: ${newNothi.subject}`,
      },
    ),
  );

  return newNothi;
}

export async function addNoteAndActOnNothi(params: {
  nothiId: string;
  contentHtml: string;
  flagRefs: string[];
  action: "FORWARD" | "APPROVE" | "REJECT" | "RETURN";
  actor: PostHolder;
  toPost?: PostHolder;
  decisionReason?: string;
  attachments?: DakItem["attachments"];
}): Promise<{ ok: boolean; error?: string; nextHolderName?: string; nextHolderDesignation?: string }> {
  await delay();
  const db = getMockDb();
  const nothi = db.nothis.find((n) => n.id === params.nothiId);
  if (!nothi) return { ok: false, error: "Nothi not found." };

  const delegatedFromIds = getActiveDelegatedPostIds(
    db.delegations,
    params.actor.userId,
    params.action === "FORWARD" ? "NOTE" : "APPROVE",
  );

  const isAuthorizedHolder =
    params.actor.role === "SUPER_ADMIN" ||
    params.actor.role === "ADMIN" ||
    nothi.currentHolderPostId === params.actor.postId ||
    delegatedFromIds.includes(nothi.currentHolderPostId);

  if (!isAuthorizedHolder) {
    return {
      ok: false,
      error: "Permission denied: only the current holder (or active FULL-scope delegate) can act on this Nothi.",
    };
  }

  const lastNote = nothi.notes[nothi.notes.length - 1];
  if (
    (params.action === "APPROVE" || params.action === "REJECT" || params.action === "RETURN") &&
    lastNote &&
    lastNote.authorPostId === params.actor.postId
  ) {
    return { ok: false, error: "Self-action blocked: you cannot approve, return, or reject your own latest note." };
  }

  const chainSteps =
    nothi.chainSnapshot ||
    resolveApprovalChain(db.approvalChains, "NOTHI", nothi.priority)?.steps;
  const expectedNext = getNextChainStep(chainSteps, nothi.currentHolderPostId);
  const isOffChain =
    params.action === "FORWARD" &&
    Boolean(params.toPost && expectedNext && params.toPost.postId !== expectedNext.postId);

  const nextNo = nothi.notes.length + 1;
  const now = new Date().toISOString();
  const newParagraph: NoteParagraph = {
    id: `note-${Date.now()}`,
    paragraphNo: nextNo,
    contentHtml: params.contentHtml,
    flagRefs: params.flagRefs,
    authorPostId: params.actor.postId,
    authorName: params.actor.nameEn,
    authorDesignation: params.actor.designationEn,
    createdAt: now,
    status: "SIGNED",
    decision:
      params.action === "APPROVE"
        ? "APPROVED"
        : params.action === "REJECT"
          ? "REJECTED"
          : params.action === "RETURN"
            ? "RETURNED"
            : "FORWARDED",
    decisionReason: params.decisionReason,
    attachments: params.attachments && params.attachments.length > 0 ? params.attachments : undefined,
  };

  const nextHolder = params.toPost?.postId || nothi.previousSenderPostId || nothi.currentHolderPostId;
  const nextStatus: NothiItem["status"] =
    params.action === "APPROVE"
      ? "RUNNING"
      : params.action === "RETURN" || params.action === "REJECT"
        ? "RETURNED"
        : params.toPost?.role === "AUTH"
          ? "AWAITING_APPROVAL"
          : "RUNNING";

  updateMockDb((curr) =>
    appendAuditLog(
      {
        ...curr,
        nothis: curr.nothis.map((n) =>
          n.id === params.nothiId
            ? {
                ...n,
                status: nextStatus,
                previousSenderPostId: params.actor.postId,
                currentHolderPostId: nextHolder,
                lastMovedAt: now,
                notes: [...n.notes, newParagraph],
                movements: [
                  ...n.movements,
                  {
                    id: `mv-${Date.now()}`,
                    entityType: "NOTHI",
                    entityId: params.nothiId,
                    fromPostId: params.actor.postId,
                    fromName: params.actor.nameEn,
                    fromDesignation: params.actor.designationEn,
                    toPostId: nextHolder,
                    toName: params.toPost?.nameEn || "Previous Officer",
                    toDesignation: params.toPost?.designationEn || "Desk",
                    action: params.action,
                    remark: params.decisionReason || `Signed Note #${nextNo}`,
                    createdAt: now,
                  },
                ],
              }
            : n,
        ),
      },
      {
        actorUserId: params.actor.userId,
        actorPostId: params.actor.postId,
        actorName: params.actor.nameEn,
        actorDesignation: params.actor.designationEn,
        action: isOffChain ? "CHAIN_OVERRIDE" : `NOTHI_${params.action}`,
        entityType: "NOTHI",
        entityRef: nothi.nothiNo,
        summary: isOffChain
          ? `Off-chain forward Note #${nextNo} to ${params.toPost?.nameEn || nextHolder}: ${params.decisionReason || "Override"}`
          : `${params.action} Note #${nextNo}.`,
      },
    ),
  );

  const nextHolderObj = db.postHolders.find((p) => p.postId === nextHolder);
  return {
    ok: true,
    nextHolderName: nextHolderObj?.nameEn,
    nextHolderDesignation: nextHolderObj?.designationEn,
  };
}

export async function closeNothi(
  nothiId: string,
  actor: PostHolder,
  reason?: string,
): Promise<{ ok: boolean; error?: string }> {
  await delay();
  const db = getMockDb();
  const nothi = db.nothis.find((n) => n.id === nothiId);
  if (!nothi) return { ok: false, error: "Nothi not found." };

  if (
    actor.role !== "SUPER_ADMIN" &&
    actor.role !== "ADMIN" &&
    nothi.currentHolderPostId !== actor.postId
  ) {
    return { ok: false, error: "Permission denied: only the current holder can close this Nothi." };
  }

  const hasDraftNote = nothi.notes.some((nt) => nt.status === "DRAFT");
  if (hasDraftNote) {
    return { ok: false, error: "Cannot close Nothi: an unsigned DRAFT note exists." };
  }
  const hasPendingPotro = db.potros.some(
    (p) => p.nothiId === nothiId && (p.status === "DRAFT" || p.status === "AWAITING_APPROVAL"),
  );
  if (hasPendingPotro) {
    return { ok: false, error: "Cannot close Nothi: a pending Draft/Approval Potro exists." };
  }

  const nowIso = new Date().toISOString();
  const trimmedReason = reason?.trim() || "Closed after completion of action.";
  updateMockDb((curr) =>
    appendAuditLog(
      {
        ...curr,
        nothis: curr.nothis.map((n) =>
          n.id === nothiId
            ? {
                ...n,
                status: "CLOSED",
                lastMovedAt: nowIso,
                closeReason: trimmedReason,
                closedByName: actor.nameEn,
                closedAt: nowIso,
              }
            : n,
        ),
      },
      {
        actorUserId: actor.userId,
        actorPostId: actor.postId,
        actorName: actor.nameEn,
        actorDesignation: actor.designationEn,
        action: "NOTHI_CLOSED",
        entityType: "NOTHI",
        entityRef: nothi.nothiNo,
        summary: `Closed Nothi ${nothi.nothiNo}: ${trimmedReason}`,
      },
    ),
  );
  return { ok: true };
}

export async function issuePotroJari(
  potroId: string,
  actor: PostHolder,
): Promise<PotroItem | null> {
  await delay();
  const db = getMockDb();
  const target = db.potros.find((p) => p.id === potroId);
  if (!target) return null;
  if (target.status !== "APPROVED_AWAITING_JARI") return null;
  if (target.smarokNo) return null;

  const serial = db.numbering.nextSmarokSerial;
  const issueDateIso = new Date().toISOString().slice(0, 10);
  const issued: PotroItem = {
    ...target,
    smarokNo: formatSmarokNumber(target.nothiNo, serial),
    status: "ISSUED",
    issueDateIso,
    issueDateBangla: toBanglaDate(issueDateIso),
    updatedAt: new Date().toISOString(),
    dispatchLogs: [...target.recipientsTo, ...target.recipientsCc].map((r, i) => ({
      id: `disp-${Date.now()}-${i}`,
      potroId: target.id,
      recipientId: r.id,
      recipientName: `${r.name}${r.type === "CC" ? " (CC)" : ""}`,
      channel: "POST",
      dispatchDate: issueDateIso,
      status: "PENDING",
    })),
  };

  updateMockDb((curr) =>
    appendAuditLog(
      {
        ...curr,
        numbering: { ...curr.numbering, nextSmarokSerial: serial + 1 },
        potros: curr.potros.map((p) => {
          if (p.id === potroId) return issued;
          if (target.reminderSourcePotroId && p.id === target.reminderSourcePotroId) {
            return { ...p, remindersSent: p.remindersSent + 1 };
          }
          return p;
        }),
      },
      {
        actorUserId: actor.userId,
        actorPostId: actor.postId,
        actorName: actor.nameEn,
        actorDesignation: actor.designationEn,
        action: "POTRO_ISSUED",
        entityType: "POTRO",
        entityRef: issued.smarokNo || issued.nothiNo,
        summary: `Issued Potro (${issued.potroType}) with Smarok No ${issued.smarokNo}.`,
      },
    ),
  );

  return issued;
}
