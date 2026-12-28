import { useSyncExternalStore } from "react";
import { getHrmisDb, subscribeHrmisDb } from "../data/mockHrmisDb";
import type { HrmisDbState } from "../types";

export function useHrmisDb(): HrmisDbState {
  return useSyncExternalStore(subscribeHrmisDb, getHrmisDb, getHrmisDb);
}
