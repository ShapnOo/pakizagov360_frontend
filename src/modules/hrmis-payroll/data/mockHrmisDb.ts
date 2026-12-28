import { HRMIS_STORAGE_KEY } from "../constants/hrmisConstants";
import type { HrmisDbState } from "../types";
import { createInitialHrmisSeed } from "./mockHrmisSeed";

type Listener = () => void;
const listeners = new Set<Listener>();
let memoryDb: HrmisDbState | null = null;

function readFromStorage(): HrmisDbState {
  if (typeof window === "undefined") return createInitialHrmisSeed();
  try {
    const raw = window.localStorage.getItem(HRMIS_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialHrmisSeed();
      window.localStorage.setItem(HRMIS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as HrmisDbState;
    if (!parsed || !Array.isArray(parsed.employees)) {
      const seed = createInitialHrmisSeed();
      window.localStorage.setItem(HRMIS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createInitialHrmisSeed();
  }
}

export function getHrmisDb(): HrmisDbState {
  if (!memoryDb) {
    memoryDb = readFromStorage();
  }
  return memoryDb;
}

export function saveHrmisDb(next: HrmisDbState): HrmisDbState {
  const stamped: HrmisDbState = { ...next, lastUpdated: new Date().toISOString() };
  memoryDb = stamped;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HRMIS_STORAGE_KEY, JSON.stringify(stamped));
    } catch {
      // Ignore demo storage quota errors
    }
  }
  listeners.forEach((fn) => fn());
  return stamped;
}

export function updateHrmisDb(updater: (current: HrmisDbState) => HrmisDbState): HrmisDbState {
  return saveHrmisDb(updater(getHrmisDb()));
}

export function resetHrmisDb(): HrmisDbState {
  return saveHrmisDb(createInitialHrmisSeed());
}

export function subscribeHrmisDb(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
