import { MIS_STORAGE_KEY } from "../constants/misConstants";
import { INITIAL_MIS_SEED } from "../data/mockMisSeed";
import type { MisAuditLog, MisMockDb } from "../types/governance.types";

type Listener = () => void;
const listeners = new Set<Listener>();
let cache: MisMockDb | null = null;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getMisDb(): MisMockDb {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(MIS_STORAGE_KEY);
    if (raw) {
      cache = JSON.parse(raw) as MisMockDb;
      return cache;
    }
  } catch {
    // ignore corrupted local storage and reseed
  }
  cache = clone(INITIAL_MIS_SEED);
  try {
    localStorage.setItem(MIS_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // ignore quota error
  }
  return cache;
}

export function updateMisDb(updater: (current: MisMockDb) => MisMockDb): MisMockDb {
  const next = updater(getMisDb());
  cache = next;
  try {
    localStorage.setItem(MIS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota error
  }
  listeners.forEach((fn) => fn());
  return next;
}

export function resetMisDb(): MisMockDb {
  cache = clone(INITIAL_MIS_SEED);
  try {
    localStorage.setItem(MIS_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // ignore quota error
  }
  listeners.forEach((fn) => fn());
  return cache;
}

export function subscribeMisDb(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function appendMisAuditLog(
  db: MisMockDb,
  entry: Omit<MisAuditLog, "id" | "timestamp">,
): MisMockDb {
  const log: MisAuditLog = {
    id: `mau-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  return {
    ...db,
    auditLogs: [log, ...db.auditLogs],
  };
}
