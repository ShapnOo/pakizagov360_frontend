import { useEffect, useMemo, useState } from "react";
import {
  getLandBadgeCounts,
  getLandDb,
  subscribeLandDb,
} from "../services/mockLandDb";

export function useLandDb() {
  const [db, setDb] = useState(() => getLandDb());

  useEffect(() => {
    return subscribeLandDb(() => {
      setDb({ ...getLandDb() });
    });
  }, []);

  const badgeCounts = useMemo(() => getLandBadgeCounts(db), [db]);

  return { db, badgeCounts };
}
