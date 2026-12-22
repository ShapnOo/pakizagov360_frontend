import { createInitialMockDb, type EOfficeMockDb } from "@/modules/e-office/data/mockSeedData";
import type { AuditLog } from "@/modules/e-office/types/eOfficeTypes";

export const MOCK_DB_STORAGE_KEY = "pakiza_gov360_eoffice_v5";

type Listener = () => void;
const listeners = new Set<Listener>();
let memoryDb: EOfficeMockDb | null = null;

export function getMockDb(): EOfficeMockDb {
  if (memoryDb) return memoryDb;
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(MOCK_DB_STORAGE_KEY);
    if (raw) {
      try {
        memoryDb = JSON.parse(raw) as EOfficeMockDb;
        return memoryDb;
      } catch {
        // Corrupted cache — re-seed cleanly
      }
    }
  }
  memoryDb = createInitialMockDb();
  persistMockDb(memoryDb);
  return memoryDb;
}

export function persistMockDb(db: EOfficeMockDb): void {
  memoryDb = db;
  if (typeof window !== "undefined") {
    localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db));
  }
  listeners.forEach((fn) => fn());
}

export function updateMockDb(updater: (draft: EOfficeMockDb) => EOfficeMockDb): EOfficeMockDb {
  const current = getMockDb();
  const next = updater(current);
  persistMockDb(next);
  return next;
}

export function appendAuditLog(
  db: EOfficeMockDb,
  entry: Omit<AuditLog, "id" | "timestamp" | "ipAddress">,
): EOfficeMockDb {
  const log: AuditLog = {
    ...entry,
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    timestamp: new Date().toISOString(),
    ipAddress: "10.20.4.15",
  };
  return {
    ...db,
    auditLogs: [log, ...db.auditLogs],
  };
}

export function subscribeMockDb(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetMockDb(): void {
  const fresh = createInitialMockDb();
  persistMockDb(fresh);
}
