import { createProcSeedDb } from "../data/mockProcSeed";
import type { ProcAuditLog, ProcMockDb } from "../types/vehicle.types";

export const PROC_DB_STORAGE_KEY = "pakiza_gov360_procurement_v1";

type Listener = () => void;
const listeners = new Set<Listener>();
let memoryDb: ProcMockDb | null = null;

function notify() {
  listeners.forEach((fn) => fn());
}

export function subscribeProcDb(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function persist(next: ProcMockDb) {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PROC_DB_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors in prototype
    }
  }
}

export function getProcDb(): ProcMockDb {
  if (memoryDb) return memoryDb;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(PROC_DB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ProcMockDb;
        if (parsed && Array.isArray(parsed.packages)) {
          memoryDb = parsed;
          return memoryDb;
        }
      }
    } catch {
      // Fall back to fresh seed
    }
  }
  memoryDb = createProcSeedDb();
  persist(memoryDb);
  return memoryDb;
}

export function updateProcDb(updater: (curr: ProcMockDb) => ProcMockDb): ProcMockDb {
  const next = updater(getProcDb());
  memoryDb = next;
  persist(next);
  notify();
  return next;
}

export function resetProcDb(): ProcMockDb {
  memoryDb = createProcSeedDb();
  persist(memoryDb);
  notify();
  return memoryDb;
}

export function appendProcAuditLog(
  db: ProcMockDb,
  entry: Omit<ProcAuditLog, "id" | "timestamp">,
): ProcMockDb {
  return {
    ...db,
    auditLogs: [
      {
        id: `pa-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        timestamp: new Date().toISOString(),
        ...entry,
      },
      ...db.auditLogs,
    ].slice(0, 250),
  };
}
