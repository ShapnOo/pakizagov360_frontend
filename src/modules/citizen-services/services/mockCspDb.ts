import { createInitialCspDb } from "../data/mockCspSeedData";
import { enrichCspSeedDb } from "../data/mockCspRichSeed";
import type { CspAuditLog, CspMockDb } from "../types/cspTypes";

export const CSP_DB_STORAGE_KEY = "pakiza_gov360_citizen_v2";
const EOFFICE_BRIDGE_KEY = "pakiza_gov360_eoffice_v5";

type Listener = () => void;
const listeners = new Set<Listener>();
let memoryDb: CspMockDb | null = null;

export function getCspDb(): CspMockDb {
  if (memoryDb) return memoryDb;
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(CSP_DB_STORAGE_KEY);
    if (raw) {
      try {
        memoryDb = JSON.parse(raw) as CspMockDb;
        return memoryDb;
      } catch {
        // Re-seed if corrupted
      }
    }
  }
  memoryDb = enrichCspSeedDb(createInitialCspDb());
  persistCspDb(memoryDb);
  return memoryDb;
}

export function persistCspDb(db: CspMockDb): void {
  memoryDb = db;
  if (typeof window !== "undefined") {
    localStorage.setItem(CSP_DB_STORAGE_KEY, JSON.stringify(db));
  }
  listeners.forEach((fn) => fn());
}

export function updateCspDb(updater: (curr: CspMockDb) => CspMockDb): CspMockDb {
  const next = updater(getCspDb());
  persistCspDb(next);
  return next;
}

export function appendCspAuditLog(
  db: CspMockDb,
  entry: Omit<CspAuditLog, "id" | "timestamp">,
): CspMockDb {
  const log: CspAuditLog = {
    ...entry,
    id: `csp-aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    timestamp: new Date().toISOString(),
  };
  return {
    ...db,
    auditLogs: [log, ...db.auditLogs],
  };
}

export function subscribeCspDb(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetCspDb(): void {
  persistCspDb(enrichCspSeedDb(createInitialCspDb()));
}

/**
 * Cross-module mock bridge: creates a linked Citizen Dak in e-Office localStorage
 * without creating any cross-module TypeScript imports.
 */
export function bridgeApplicationToEOfficedak(params: {
  trackingNo: string;
  applicantName: string;
  applicantMobile: string;
  serviceNameEn: string;
  purpose: string;
  dueDate: string;
}): string {
  const fallbackDiary = `DAK-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 89999))}`;
  if (typeof window === "undefined") return fallbackDiary;
  try {
    const raw = localStorage.getItem(EOFFICE_BRIDGE_KEY);
    if (!raw) return fallbackDiary;
    const eOfficeDb = JSON.parse(raw) as {
      numbering?: { nextDakSerial: number };
      daks?: Array<Record<string, unknown>>;
    };
    const serial = eOfficeDb.numbering?.nextDakSerial ?? 500;
    const diaryNo = `DAK-${new Date().getFullYear()}-${String(serial).padStart(5, "0")}`;
    const dakRecord = {
      id: `dak-csp-${Date.now()}`,
      diaryNo,
      trackingNo: params.trackingNo,
      category: "CITIZEN",
      dakType: "APPLICATION",
      receiptMode: "PORTAL",
      receivedDate: new Date().toISOString().slice(0, 10),
      senderName: params.applicantName,
      senderOrg: "Citizen Services Portal",
      senderContact: params.applicantMobile,
      subject: `[${params.serviceNameEn}] ${params.purpose}`,
      priority: "ORDINARY",
      securityLevel: "ORDINARY",
      isSealed: false,
      status: "UNASSIGNED",
      ccPostIds: [],
      dueDate: params.dueDate,
      attachments: [],
      movements: [],
    };
    if (Array.isArray(eOfficeDb.daks)) {
      eOfficeDb.daks.unshift(dakRecord);
    }
    if (eOfficeDb.numbering) {
      eOfficeDb.numbering.nextDakSerial = serial + 1;
    }
    localStorage.setItem(EOFFICE_BRIDGE_KEY, JSON.stringify(eOfficeDb));
    return diaryNo;
  } catch {
    return fallbackDiary;
  }
}
