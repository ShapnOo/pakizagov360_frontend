import { useSyncExternalStore } from "react";
import { getGrievanceDb, subscribeGrievanceDb } from "../data/mockGrievanceDb";
import type { GrievanceDbState } from "../types";

export function useGrievanceDb(): GrievanceDbState {
  return useSyncExternalStore(subscribeGrievanceDb, getGrievanceDb, getGrievanceDb);
}
