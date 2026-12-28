import { GRIEVANCE_STORAGE_KEY } from "../constants/grievanceConstants";
import type { GrievanceDbState } from "../types";
import { createInitialGrievanceSeed } from "./mockGrievanceSeed";

type Listener = () => void;

const listeners = new Set<Listener>();
let memoryDb: GrievanceDbState | null = null;

function readFromStorage(): GrievanceDbState {
  if (typeof window === "undefined") return createInitialGrievanceSeed();
  try {
    const raw = window.localStorage.getItem(GRIEVANCE_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialGrievanceSeed();
      window.localStorage.setItem(GRIEVANCE_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as GrievanceDbState;
    if (!parsed || !Array.isArray(parsed.complaints)) {
      const seed = createInitialGrievanceSeed();
      window.localStorage.setItem(GRIEVANCE_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createInitialGrievanceSeed();
  }
}

export function getGrievanceDb(): GrievanceDbState {
  if (!memoryDb) {
    memoryDb = readFromStorage();
  }
  return memoryDb;
}

export function saveGrievanceDb(next: GrievanceDbState): GrievanceDbState {
  const stamped: GrievanceDbState = {
    ...next,
    lastUpdated: new Date().toISOString(),
  };
  memoryDb = stamped;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(GRIEVANCE_STORAGE_KEY, JSON.stringify(stamped));
    } catch {
      // Ignore quota errors in demo mode
    }
  }
  listeners.forEach((fn) => fn());
  return stamped;
}

export function updateGrievanceDb(
  updater: (current: GrievanceDbState) => GrievanceDbState,
): GrievanceDbState {
  return saveGrievanceDb(updater(getGrievanceDb()));
}

export function resetGrievanceDb(): GrievanceDbState {
  return saveGrievanceDb(createInitialGrievanceSeed());
}

export function subscribeGrievanceDb(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
