import { useEffect, useState } from "react";
import { getProcDb, subscribeProcDb } from "../services/mockProcDb";
import type { ProcMockDb } from "../types/vehicle.types";

export function useProcDb() {
  const [db, setDb] = useState<ProcMockDb>(() => getProcDb());

  useEffect(() => {
    const sync = () => setDb(getProcDb());
    const unsub = subscribeProcDb(sync);
    return unsub;
  }, []);

  return { db };
}
