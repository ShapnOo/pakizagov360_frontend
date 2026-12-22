import type {
  ApprovalChainConfig,
  ApprovalChainStep,
  DakItem,
  DelegationRecord,
  NothiItem,
} from "@/modules/e-office/types/eOfficeTypes";
import type { PriorityLevel } from "@/components/shared/feedback/PriorityBadge";
import type { EOfficeRole } from "@/stores/useAppStore";

export type DelegationActionNeed = "ANY" | "NOTE" | "APPROVE";

/**
 * Single source of truth for sealed / confidential Dak visibility.
 * Only SUPER_ADMIN, ADMIN, or the designated recipient (assignedPostId)
 * can view sealed Dak subject, sender, and attachments.
 * CC officers, Registry, Auditor, and other desks always see masked metadata.
 */
export function isDakMaskedForUser(
  dak: Pick<DakItem, "isSealed" | "assignedPostId"> & { securityLevel?: DakItem["securityLevel"] },
  role: EOfficeRole,
  postId: string,
): boolean {
  const isRestrictedLevel =
    dak.securityLevel === "CONFIDENTIAL" ||
    dak.securityLevel === "SECRET" ||
    dak.securityLevel === "TOP_SECRET";
  if (!dak.isSealed && !isRestrictedLevel) return false;
  if (role === "SUPER_ADMIN" || role === "ADMIN") return false;
  return dak.assignedPostId !== postId;
}

/**
 * Checks whether a Nothi (or Potro linked to a Nothi) should have its
 * subject masked because it is TOP_SECRET or links to a sealed Dak
 * restricted from the current user.
 */
export function isNothiMaskedForUser(
  nothi: Pick<NothiItem, "securityLevel" | "currentHolderPostId" | "linkedDakIds"> | undefined,
  daks: DakItem[],
  role: EOfficeRole,
  postId: string,
): boolean {
  if (!nothi) return false;
  if (role === "SUPER_ADMIN" || role === "ADMIN") return false;
  if (nothi.currentHolderPostId === postId) return false;
  if (
    nothi.securityLevel === "TOP_SECRET" ||
    nothi.securityLevel === "SECRET" ||
    nothi.securityLevel === "CONFIDENTIAL"
  ) {
    return true;
  }
  if (!nothi.linkedDakIds || nothi.linkedDakIds.length === 0) return false;
  return nothi.linkedDakIds.some((id) => {
    const linked = daks.find((d) => d.id === id);
    return linked ? isDakMaskedForUser(linked, role, postId) : false;
  });
}

/**
 * Single source of truth for active delegation / additional-charge enforcement.
 * - "ANY": view/list queues (any active delegation within valid date range)
 * - "NOTE": draft/reply/forward actions (all scopes allow viewing/noting)
 * - "APPROVE": approve/reject/return/jari/close decisions (requires scope === "FULL")
 */
export function getActiveDelegatedPostIds(
  delegations: DelegationRecord[],
  userId: string,
  need: DelegationActionNeed = "ANY",
  todayIso = new Date().toISOString().slice(0, 10),
): string[] {
  return delegations
    .filter((d) => {
      if (!d.active) return false;
      if (d.toUserId !== userId) return false;
      if (d.startDate > todayIso || d.endDate < todayIso) return false;
      if (need === "APPROVE") return d.scope === "FULL";
      return true;
    })
    .map((d) => d.fromPostId);
}

/**
 * Resolves the matching configured approval chain for a Nothi or Potro.
 * Falls back to the default chain, then the first configured chain.
 */
export function resolveApprovalChain(
  chains: ApprovalChainConfig[] | undefined,
  entity: "NOTHI" | "POTRO",
  priority?: PriorityLevel,
): ApprovalChainConfig | undefined {
  if (!chains || chains.length === 0) return undefined;
  const isUrgent =
    priority === "URGENT" || priority === "IMMEDIATE" || priority === "TOP_PRIORITY";
  if (isUrgent) {
    const urgentChain = chains.find((c) => c.appliesTo === "URGENT");
    if (urgentChain) return urgentChain;
  }
  const entityChain = chains.find((c) => c.appliesTo === entity);
  if (entityChain) return entityChain;
  return chains.find((c) => c.isDefault) || chains[0];
}

export function getNextChainStep(
  steps: ApprovalChainStep[] | undefined,
  currentPostId: string,
): ApprovalChainStep | undefined {
  if (!steps || steps.length === 0) return undefined;
  const idx = steps.findIndex((s) => s.postId === currentPostId);
  if (idx === -1) return steps[0];
  return steps[idx + 1];
}

export function getApproverChainStep(
  steps: ApprovalChainStep[] | undefined,
): ApprovalChainStep | undefined {
  if (!steps || steps.length === 0) return undefined;
  return [...steps].reverse().find((s) => s.canApprove) || steps[steps.length - 1];
}
