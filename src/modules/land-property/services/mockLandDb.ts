import { createLandSeedDb } from "../data/mockLandSeed";
import type { LandAuditLog, LandMockDb } from "../types/landTypes";

export const LAND_DB_STORAGE_KEY = "pakiza_gov360_land_v1";

type Listener = () => void;
const listeners = new Set<Listener>();
let memoryDb: LandMockDb | null = null;

function notify() {
  listeners.forEach((fn) => fn());
}

export function subscribeLandDb(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLandDb(): LandMockDb {
  if (memoryDb) return memoryDb;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LAND_DB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LandMockDb;
        if (parsed && Array.isArray(parsed.lands)) {
          memoryDb = parsed;
          return memoryDb;
        }
      }
    } catch {
      // Fallback to fresh seed
    }
  }
  memoryDb = createLandSeedDb();
  persist(memoryDb);
  return memoryDb;
}

function persist(next: LandMockDb) {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(LAND_DB_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors in prototype
    }
  }
}

export function updateLandDb(updater: (curr: LandMockDb) => LandMockDb): LandMockDb {
  const next = updater(getLandDb());
  memoryDb = next;
  persist(next);
  notify();
  return next;
}

export function resetLandDb(): LandMockDb {
  memoryDb = createLandSeedDb();
  persist(memoryDb);
  notify();
  return memoryDb;
}

export function appendLandAuditLog(
  db: LandMockDb,
  entry: Omit<LandAuditLog, "id" | "timestamp">,
): LandMockDb {
  return {
    ...db,
    auditLogs: [
      {
        id: `la-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        timestamp: new Date().toISOString(),
        ...entry,
      },
      ...db.auditLogs,
    ].slice(0, 200),
  };
}

export function getLandBadgeCounts(db: LandMockDb): Record<string, number> {
  const mutVerify = db.mutations.filter((m) => m.status === "UNDER_VERIFICATION").length;
  const mutHearing = db.mutations.filter((m) => m.status === "HEARING_OBJECTION").length;
  const mutDcr = db.mutations.filter((m) => m.status === "APPROVED_AWAITING_DCR").length;
  const deskApproval = db.mutations.filter((m) => m.status === "AWAITING_APPROVAL").length;
  const deskReturned = db.mutations.filter((m) => m.status === "RETURNED").length;
  const deskParked = db.mutations.filter((m) => m.isParked).length;
  const mutPendingLand = db.lands.filter((l) => l.mutationStatus !== "COMPLETED").length;
  const vacantLand = db.lands.filter((l) => l.possessionStatus === "VACANT").length;
  const overdueCustody = db.documents.filter((d) =>
    (d.checkoutLog || []).some((c) => !c.returnedAt),
  ).length;
  const repliesAwaited = db.correspondence.filter((c) => c.expectedReplyDate && !c.replyReceived).length;
  const newApps = db.correspondence.filter((c) => c.kind === "APPLICATION" && !c.replyReceived).length;
  const leaseApps = db.leases.filter((l) => l.status === "APPLICATION").length;
  const rentDues = db.leases.filter((l) => l.duesBdt > 0).length;
  const leaseExpiring = db.leases.filter((l) => l.status === "EXPIRING_SOON").length;
  const encroachOpen = db.encroachments.filter((e) => e.status !== "RECOVERED").length;
  const activeStays = db.lands.filter((l) => l.hasActiveStay).length;
  const acqActive = db.acquisitions.filter((a) => a.stage !== "ADDED_TO_REGISTER").length;
  const taxDues = db.taxes.filter((t) => t.status === "DUE").length;
  const maintDue = db.maintenance.filter((m) => m.status === "OPEN").length;
  const mapMismatch = db.surveys.filter((s) => Math.abs(s.varianceDecimal) > 0.01 && !s.reconciled).length;

  return {
    deskInbox: mutVerify + deskApproval + deskReturned,
    deskApproval,
    deskReturned,
    deskField: encroachOpen + maintDue,
    deskParked,
    mutPendingLand,
    vacantLand,
    missingDocs: db.lands.filter((l) => !db.documents.some((d) => d.entityId === l.id)).length,
    overdueCustody,
    mutVerify,
    mutHearing,
    mutDcr,
    repliesAwaited,
    newApps,
    leaseApps,
    rentDues,
    leaseExpiring,
    encroachOpen,
    activeStays,
    acqActive,
    taxDues,
    maintDue,
    mapMismatch,
  };
}
