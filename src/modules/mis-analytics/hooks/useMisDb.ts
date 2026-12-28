import { useSyncExternalStore } from "react";
import { getMisDb, subscribeMisDb } from "../services/mockMisDb";
import type { MisMockDb } from "../types/governance.types";

export function useMisDb(): { db: MisMockDb } {
  const db = useSyncExternalStore(subscribeMisDb, getMisDb, getMisDb);
  return { db };
}
