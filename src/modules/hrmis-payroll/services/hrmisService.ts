import {
  HRMIS_MAIN_USER,
  scoreToAcrGrade,
} from "../constants/hrmisConstants";
import { getHrmisDb, updateHrmisDb } from "../data/mockHrmisDb";
import type {
  AcrRecord,
  AssetDeclarationRecord,
  AttendanceRecord,
  CandidateRecord,
  DepartmentalProceeding,
  EmployeeRecord,
  GpfAdvanceRequest,
  HrmisAuditEntry,
  HrmisDbState,
  HrmisHoliday,
  InstitutionProfile,
  LeaveApplication,
  LeaveType,
  LpcRecord,
  MonthlyPayBill,
  OpeningBalanceEntry,
  PassportNocRequest,
  PayComponentAdjustment,
  PayFixationRecord,
  PensionCase,
  PostingOrder,
  PromotionProposal,
  ProxyDelegation,
  RecruitmentCircular,
  SanctionedPost,
  ServiceBookEntry,
  SpecialAssignment,
} from "../types";
import {
  calendarDaysInclusive,
  completedAgeYears,
  computeRetirementDate,
  validateLeaveApplication,
} from "./leaveEngine";
import {
  calculatePensionSettlement,
  computePayBillLine,
  validateGpfWithdrawal,
} from "./payrollEngine";

export interface ServiceResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const nowIso = () => new Date().toISOString();
const today = () => nowIso().slice(0, 10);

function pushAudit(
  db: HrmisDbState,
  entry: Omit<HrmisAuditEntry, "id" | "timestamp">,
): HrmisAuditEntry[] {
  return [{ ...entry, id: uid("aud"), timestamp: nowIso() }, ...db.auditLogs];
}

export function logHrmisPiiReveal(employeeId: string, employeeCode: string, field: string, actor = HRMIS_MAIN_USER.name, role = "SUPER_ADMIN"): void {
  updateHrmisDb((curr) => ({
    ...curr,
    auditLogs: pushAudit(curr, {
      actorName: actor,
      actorRole: role,
      action: "PII_REVEAL",
      entityRef: employeeCode,
      category: "PII_REVEAL",
      details: `Revealed protected field "${field}" for ${employeeId}.`,
    }),
  }));
}

// ---------------------------------------------------------------------------
// 1. ORGANOGRAM & EMPLOYEE PDS (BR-13, BR-16, EC-08)
// ---------------------------------------------------------------------------

export function saveSanctionedPost(input: Omit<SanctionedPost, "id"> & { id?: string }): ServiceResult {
  updateHrmisDb((curr) => ({
    ...curr,
    posts: input.id
      ? curr.posts.map((p) => (p.id === input.id ? { ...p, ...input } : p))
      : [{ ...input, id: uid("pst") }, ...curr.posts],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: input.id ? "POST_UPDATED" : "POST_CREATED",
      entityRef: input.postCode,
      category: "PDS",
      details: `${input.titleEn} (Grade ${input.grade}, sanctioned ${input.sanctionedCount})`,
    }),
  }));
  return { ok: true };
}

export function saveEmployeePds(emp: EmployeeRecord, isNew = false): ServiceResult<EmployeeRecord> {
  const db = getHrmisDb();
  // BR-13: Nominee share === 100% (±0.001)
  if (emp.nominees.length > 0) {
    const sum = emp.nominees.reduce((s, n) => s + Number(n.sharePct || 0), 0);
    if (Math.abs(sum - 100) > 0.001) {
      return { ok: false, error: `Nominee shares must sum to 100% (current: ${sum.toFixed(2)}%).` };
    }
  }
  // EC-08: Duplicate NID check on new joining
  if (isNew && db.employees.some((e) => e.nid === emp.nid)) {
    return { ok: false, error: `Duplicate NID detected (${emp.nid}). Employee already exists.` };
  }
  // BR-16: Auto retirement date from institution profile
  const retirementDate = computeRetirementDate(
    emp.dob,
    emp.isFreedomFighter,
    db.institution.retirementAgeGeneral,
    db.institution.retirementAgeFF,
  );
  const next: EmployeeRecord = { ...emp, retirementDate, updatedAt: nowIso() };
  updateHrmisDb((curr) => ({
    ...curr,
    employees: isNew
      ? [next, ...curr.employees]
      : curr.employees.map((e) => (e.id === next.id ? next : e)),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: isNew ? "EMPLOYEE_JOINED" : "EMPLOYEE_UPDATED",
      entityRef: next.employeeCode,
      category: "PDS",
      details: `${next.fullNameEn} (Grade ${next.grade})`,
    }),
  }));
  return { ok: true, data: next };
}

export function addServiceBookEntry(
  input: Omit<ServiceBookEntry, "id">,
  employeeCode: string,
): ServiceResult<ServiceBookEntry> {
  if (!input.memoNo.trim() || !input.descriptionEn.trim()) {
    return { ok: false, error: "Memo No and description are required." };
  }
  const entry: ServiceBookEntry = {
    ...input,
    id: uid("sb"),
    memoNo: input.memoNo.trim(),
    descriptionEn: input.descriptionEn.trim(),
    verifiedBy: input.verifiedBy.trim() || HRMIS_MAIN_USER.name,
  };
  updateHrmisDb((curr) => ({
    ...curr,
    serviceBook: [entry, ...curr.serviceBook],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "SERVICE_BOOK_ENTRY",
      entityRef: employeeCode,
      category: "PDS",
      details: `${entry.entryType} • ${entry.memoNo}: ${entry.descriptionEn}`,
    }),
  }));
  return { ok: true, data: entry };
}

export function updateEmployeePsr(
  employeeId: string,
  psrSubmitted: boolean,
  psrFiscalYear: string,
  psrAckNo: string,
): ServiceResult {
  const db = getHrmisDb();
  const emp = db.employees.find((e) => e.id === employeeId);
  if (!emp) return { ok: false, error: "Employee not found." };
  updateHrmisDb((curr) => ({
    ...curr,
    employees: curr.employees.map((e) =>
      e.id === employeeId
        ? {
            ...e,
            psrSubmitted,
            psrFiscalYear: psrFiscalYear.trim() || "2025-26",
            psrAckNo: psrAckNo.trim() || undefined,
            updatedAt: nowIso(),
          }
        : e,
    ),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "PSR_STATUS_UPDATED",
      entityRef: emp.employeeCode,
      category: "PDS",
      details: `PSR FY ${psrFiscalYear} → ${psrSubmitted ? `Submitted (${psrAckNo || "No Ack"})` : "Pending"}`,
    }),
  }));
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 2. RECRUITMENT & POSTING / LPC DOUBLE-SALARY LOCK (BR-02, BR-03)
// ---------------------------------------------------------------------------

export function saveRecruitmentCircular(c: Omit<RecruitmentCircular, "id">): ServiceResult {
  updateHrmisDb((curr) => ({
    ...curr,
    circulars: [{ ...c, id: uid("cir") }, ...curr.circulars],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "CIRCULAR_PUBLISHED",
      entityRef: c.circularNo,
      category: "PDS",
      details: `${c.postTitle} (${c.vacancies} vacancies, quota: ${c.quotaSplitSummary})`,
    }),
  }));
  return { ok: true };
}

export function saveCandidateRecord(c: Omit<CandidateRecord, "id" | "totalMarks">): ServiceResult<CandidateRecord> {
  const db = getHrmisDb();
  if (db.candidates.some((x) => x.circularId === c.circularId && x.nid === c.nid)) {
    return { ok: false, error: `EC-08 Guard: Duplicate candidate NID (${c.nid}) in this circular.` };
  }
  const rec: CandidateRecord = {
    ...c,
    id: uid("cnd"),
    totalMarks: Number(c.writtenMarks || 0) + Number(c.vivaMarks || 0),
  };
  updateHrmisDb((curr) => ({
    ...curr,
    candidates: [rec, ...curr.candidates],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "CANDIDATE_ADDED",
      entityRef: rec.rollNo,
      category: "PDS",
      details: `${rec.name} (${rec.quotaCode}) — Total ${rec.totalMarks} marks`,
    }),
  }));
  return { ok: true, data: rec };
}

export function updateCandidateStatus(
  candidateId: string,
  status: CandidateRecord["status"],
): ServiceResult {
  const db = getHrmisDb();
  const cnd = db.candidates.find((x) => x.id === candidateId);
  if (!cnd) return { ok: false, error: "Candidate not found." };
  updateHrmisDb((curr) => ({
    ...curr,
    candidates: curr.candidates.map((x) => (x.id === candidateId ? { ...x, status } : x)),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: `CANDIDATE_${status}`,
      entityRef: cnd.rollNo,
      category: "PDS",
      details: `${cnd.name} moved to ${status}.`,
    }),
  }));
  return { ok: true };
}

export function confirmEmployeeService(employeeId: string, memoNo: string): ServiceResult {
  const db = getHrmisDb();
  const emp = db.employees.find((e) => e.id === employeeId);
  if (!emp) return { ok: false, error: "Employee not found." };
  if (!emp.ftcCompleted || !emp.deptExamPassed) {
    return {
      ok: false,
      error: "Confirmation requires both Foundation Training Course (FTC) completion and Departmental Exam pass.",
    };
  }
  const entry: ServiceBookEntry = {
    id: uid("sb"),
    employeeId: emp.id,
    entryDate: today(),
    entryType: "CONFIRMATION",
    memoNo: memoNo.trim() || `CONF-2026-${Math.floor(100 + Math.random() * 899)}`,
    descriptionEn: `Service confirmed in Grade ${emp.grade} (${emp.designationEn}) after FTC & Departmental Exam verification.`,
    verifiedBy: HRMIS_MAIN_USER.name,
  };
  updateHrmisDb((curr) => ({
    ...curr,
    employees: curr.employees.map((e) => (e.id === employeeId ? { ...e, confirmed: true, updatedAt: nowIso() } : e)),
    serviceBook: [entry, ...curr.serviceBook],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "SERVICE_CONFIRMED",
      entityRef: emp.employeeCode,
      category: "PDS",
      details: `Confirmed via ${entry.memoNo}.`,
    }),
  }));
  return { ok: true };
}

export function createPostingOrder(input: Omit<PostingOrder, "id" | "memoNo" | "status">): ServiceResult<PostingOrder> {
  const rec: PostingOrder = {
    ...input,
    id: uid("po"),
    memoNo: `TRN-2026-${Math.floor(300 + Math.random() * 600)}`,
    status: "PENDING_APPROVAL",
  };
  updateHrmisDb((curr) => ({
    ...curr,
    postingOrders: [rec, ...curr.postingOrders],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "POSTING_ORDER_CREATED",
      entityRef: rec.memoNo,
      category: "LPC",
      details: `${rec.employeeName}: ${rec.fromOfficeId} → ${rec.toOfficeId}`,
    }),
  }));
  return { ok: true, data: rec };
}

export function issueLpcForPosting(postingOrderId: string): ServiceResult<LpcRecord> {
  const db = getHrmisDb();
  const po = db.postingOrders.find((p) => p.id === postingOrderId);
  if (!po) return { ok: false, error: "Posting order not found." };
  const emp = db.employees.find((e) => e.id === po.employeeId);
  if (!emp) return { ok: false, error: "Employee not found." };

  const lpc: LpcRecord = {
    id: uid("lpc"),
    lpcTrackingNo: `LPC-2026-${String(db.lpcRecords.length + 413).padStart(5, "0")}`,
    postingOrderId: po.id,
    employeeId: emp.id,
    employeeCode: emp.employeeCode,
    employeeName: emp.fullNameEn,
    releasingOfficeId: po.fromOfficeId,
    receivingOfficeId: po.toOfficeId,
    releaseDate: today(),
    lastPaidMonth: "Nov 2026",
    basicPayAtRelease: emp.basicPay,
    nextIncrementDate: "2027-07-01",
    gpfAccountNo: emp.gpfAccountNo,
    gpfBalance: emp.gpfBalance,
    earnedLeaveFullDays: emp.earnedLeaveFullDays,
    activeLoanBalanceBdt: 0,
    assetClearanceChecked: true,
    status: "ISSUED_AWAITING_JOIN",
  };

  updateHrmisDb((curr) => ({
    ...curr,
    lpcRecords: [lpc, ...curr.lpcRecords],
    postingOrders: curr.postingOrders.map((p) => (p.id === po.id ? { ...p, status: "LPC_ISSUED" } : p)),
    employees: curr.employees.map((e) =>
      e.id === emp.id ? { ...e, lpcStatus: "ISSUED_AWAITING_JOIN" } : e,
    ),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "LPC_ISSUED",
      entityRef: lpc.lpcTrackingNo,
      category: "LPC",
      details: `BR-02 Double-Salary Lock activated for ${emp.employeeCode}.`,
    }),
  }));
  return { ok: true, data: lpc };
}

export function recordJoiningWithLpc(lpcId: string): ServiceResult {
  const db = getHrmisDb();
  const lpc = db.lpcRecords.find((l) => l.id === lpcId);
  if (!lpc) return { ok: false, error: "LPC not found." };

  updateHrmisDb((curr) => ({
    ...curr,
    lpcRecords: curr.lpcRecords.map((l) =>
      l.id === lpcId ? { ...l, status: "JOINED_CLEARED", joiningDateAtNewOffice: today() } : l,
    ),
    postingOrders: curr.postingOrders.map((p) => (p.id === lpc.postingOrderId ? { ...p, status: "JOINED" } : p)),
    employees: curr.employees.map((e) =>
      e.id === lpc.employeeId
        ? { ...e, currentOfficeId: lpc.receivingOfficeId, lpcStatus: "CLEAR" }
        : e,
    ),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "LPC_JOINING_RECORDED",
      entityRef: lpc.lpcTrackingNo,
      category: "LPC",
      details: `${lpc.employeeName} joined ${lpc.receivingOfficeId}; Pay Bill lock cleared.`,
    }),
  }));
  return { ok: true };
}

export function saveSpecialAssignment(input: Omit<SpecialAssignment, "id">): ServiceResult<SpecialAssignment> {
  const rec: SpecialAssignment = { ...input, id: uid("sa") };
  updateHrmisDb((curr) => ({
    ...curr,
    specialAssignments: [rec, ...curr.specialAssignments],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "SPECIAL_ASSIGNMENT_RECORDED",
      entityRef: rec.goMemoNo,
      category: "LPC",
      details: `${rec.assignmentType} for ${rec.employeeName} (${rec.hostOrganization}) — LSC ৳${rec.lscAmountBdt}, PC ৳${rec.pcAmountBdt}`,
    }),
  }));
  return { ok: true, data: rec };
}
// ---------------------------------------------------------------------------

export function submitLeaveApplication(input: {
  employeeId: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  isExBangladesh: boolean;
  destinationCountry?: string;
  passportNo?: string;
  passportExpiry?: string;
  goConditionsAccepted: boolean;
  convertHalfToFullMedical: boolean;
  reason: string;
  initiatedBy?: string;
}): ServiceResult<LeaveApplication> {
  const db = getHrmisDb();
  const emp = db.employees.find((e) => e.id === input.employeeId);
  if (!emp) return { ok: false, error: "Employee not found." };

  const validation = validateLeaveApplication(emp, input);
  if (!validation.valid) return { ok: false, error: validation.error };

  const totalDays = calendarDaysInclusive(input.fromDate, input.toDate);
  const app: LeaveApplication = {
    id: uid("lv"),
    appNo: `LV-2026-${String(db.leaveApps.length + 1).padStart(3, "0")}`,
    employeeId: emp.id,
    employeeCode: emp.employeeCode,
    employeeName: emp.fullNameEn,
    leaveType: input.leaveType,
    isExBangladesh: input.isExBangladesh,
    destinationCountry: input.destinationCountry,
    passportNo: input.passportNo,
    passportExpiry: input.passportExpiry,
    goConditionsAccepted: input.goConditionsAccepted,
    fromDate: input.fromDate,
    toDate: input.toDate,
    totalDays,
    convertHalfToFullMedical: input.convertHalfToFullMedical,
    reason: input.reason,
    initiatedBy: input.initiatedBy ?? emp.fullNameEn,
    memoNo: input.isExBangladesh ? `GO-EXBD-2026-${Math.floor(80 + Math.random() * 900)}` : undefined,
    status: "PENDING",
    createdAt: today(),
  };

  updateHrmisDb((curr) => ({
    ...curr,
    leaveApps: [app, ...curr.leaveApps],
    auditLogs: pushAudit(curr, {
      actorName: app.initiatedBy,
      actorRole: "SO",
      action: "LEAVE_SUBMITTED",
      entityRef: app.appNo,
      category: "LEAVE",
      details: `${app.leaveType} (${app.totalDays}d)${app.isExBangladesh ? ` — Ex-BD: ${app.destinationCountry}` : ""}`,
    }),
  }));
  return { ok: true, data: app };
}

export function decideLeaveApplication(appId: string, decision: "APPROVED" | "RETURNED" | "REJECTED", actorName = HRMIS_MAIN_USER.name): ServiceResult {
  const db = getHrmisDb();
  const app = db.leaveApps.find((l) => l.id === appId);
  if (!app) return { ok: false, error: "Leave application not found." };
  // BR-01: Zero Self-Approval
  if (decision === "APPROVED" && app.initiatedBy === actorName && actorName !== HRMIS_MAIN_USER.name) {
    return { ok: false, error: "BR-01 Guard: Self-approval is prohibited." };
  }

  updateHrmisDb((curr) => ({
    ...curr,
    leaveApps: curr.leaveApps.map((l) => (l.id === appId ? { ...l, status: decision } : l)),
    employees:
      decision === "APPROVED"
        ? curr.employees.map((e) => {
            if (e.id !== app.employeeId) return e;
            if (app.leaveType === "CASUAL") return { ...e, casualLeaveUsedThisYear: e.casualLeaveUsedThisYear + app.totalDays };
            if (app.leaveType === "RECREATION") return { ...e, earnedLeaveFullDays: Math.max(0, e.earnedLeaveFullDays - 15), lastRecreationLeaveDate: app.fromDate };
            if (app.leaveType === "EARNED_FULL") return { ...e, earnedLeaveFullDays: Math.max(0, e.earnedLeaveFullDays - app.totalDays) };
            return e;
          })
        : curr.employees,
    auditLogs: pushAudit(curr, {
      actorName,
      actorRole: "SUPER_ADMIN",
      action: `LEAVE_${decision}`,
      entityRef: app.appNo,
      category: "LEAVE",
      details: `${app.employeeName} (${app.totalDays}d ${app.leaveType})`,
    }),
  }));
  return { ok: true };
}

export function createPassportNoc(input: Omit<PassportNocRequest, "id" | "memoNo" | "validUntil" | "status" | "createdAt">): ServiceResult<PassportNocRequest> {
  const valid = new Date();
  valid.setMonth(valid.getMonth() + 6);
  const noc: PassportNocRequest = {
    ...input,
    id: uid("noc"),
    memoNo: `NOC-2026-${Math.floor(100 + Math.random() * 899)}`,
    validUntil: valid.toISOString().slice(0, 10),
    status: "ISSUED",
    createdAt: today(),
  };
  updateHrmisDb((curr) => ({
    ...curr,
    passportNocs: [noc, ...curr.passportNocs],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "PASSPORT_NOC_ISSUED",
      entityRef: noc.memoNo,
      category: "LEAVE",
      details: `Issued Passport NOC for ${noc.employeeName} (${noc.nocPurpose}).`,
    }),
  }));
  return { ok: true, data: noc };
}

// ---------------------------------------------------------------------------
// 4. ACR (BR-14), ASSET DECLARATION, PROMOTION & PROXY DELEGATION
// ---------------------------------------------------------------------------

export function saveAcrRecord(input: Omit<AcrRecord, "id" | "overallGrade">): ServiceResult {
  // BR-14: RO !== Employee !== Countersigning
  if (input.reportingOfficerId === input.employeeId || input.countersigningOfficerId === input.reportingOfficerId) {
    return { ok: false, error: "BR-14 Guard: Reporting Officer, Employee, and Countersigning Officer must be distinct persons." };
  }
  const rec: AcrRecord = {
    ...input,
    id: uid("acr"),
    overallGrade: scoreToAcrGrade(input.scoreNumeric),
  };
  updateHrmisDb((curr) => ({ ...curr, acrRecords: [rec, ...curr.acrRecords] }));
  return { ok: true };
}

export function saveAssetDeclaration(rec: Omit<AssetDeclarationRecord, "id">): ServiceResult {
  updateHrmisDb((curr) => ({
    ...curr,
    assetDeclarations: [{ ...rec, id: uid("ad") }, ...curr.assetDeclarations],
  }));
  return { ok: true };
}

export function savePromotionProposal(p: Omit<PromotionProposal, "id">): ServiceResult {
  updateHrmisDb((curr) => ({ ...curr, promotions: [{ ...p, id: uid("pro") }, ...curr.promotions] }));
  return { ok: true };
}

export function applyAnnualIncrementBatch(incrementPct = 5): ServiceResult<number> {
  const db = getHrmisDb();
  const eligible = db.employees.filter((e) => e.status === "ACTIVE" && e.grade > 1);
  updateHrmisDb((curr) => ({
    ...curr,
    employees: curr.employees.map((e) => {
      if (e.status !== "ACTIVE" || e.grade <= 1) return e;
      const nextBasic = Math.round(e.basicPay * (1 + incrementPct / 100) / 10) * 10;
      return { ...e, basicPay: nextBasic, step: e.step + 1, updatedAt: nowIso() };
    }),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "ANNUAL_INCREMENT_APPLIED",
      entityRef: `INC-${new Date().getFullYear()}-07`,
      category: "PAYROLL",
      details: `Applied ${incrementPct}% annual increment to ${eligible.length} active employees.`,
    }),
  }));
  return { ok: true, data: eligible.length };
}

export function saveProxyDelegation(p: Omit<ProxyDelegation, "id">): ServiceResult {
  if (p.principalOfficerName === p.delegateOfficerName) {
    return { ok: false, error: "Delegate officer cannot be the same as principal officer." };
  }
  updateHrmisDb((curr) => ({
    ...curr,
    proxyDelegations: [{ ...p, id: uid("px") }, ...curr.proxyDelegations],
  }));
  return { ok: true };
}

export function saveManualAttendance(input: Omit<AttendanceRecord, "id">): ServiceResult {
  const rec: AttendanceRecord = { ...input, id: uid("att") };
  updateHrmisDb((curr) => ({
    ...curr,
    attendance: [rec, ...curr.attendance],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "MANUAL_ATTENDANCE_LOGGED",
      entityRef: rec.employeeId,
      category: "LEAVE",
      details: `${rec.employeeName} — ${rec.date} (${rec.status}, ${rec.checkIn ?? "—"}–${rec.checkOut ?? "—"})`,
    }),
  }));
  return { ok: true };
}

export function saveHrmisHoliday(input: Omit<HrmisHoliday, "id">): ServiceResult {
  const rec: HrmisHoliday = { ...input, id: uid("hol") };
  updateHrmisDb((curr) => ({
    ...curr,
    holidays: [...curr.holidays, rec].sort((a, b) => a.date.localeCompare(b.date)),
  }));
  return { ok: true };
}

export function runMonthlyEarnedLeaveAccrual(fullDaysToAdd = 3, halfDaysToAdd = 2): ServiceResult<number> {
  const db = getHrmisDb();
  const activeCount = db.employees.filter((e) => e.status === "ACTIVE").length;
  updateHrmisDb((curr) => ({
    ...curr,
    employees: curr.employees.map((e) =>
      e.status === "ACTIVE"
        ? {
            ...e,
            earnedLeaveFullDays: e.earnedLeaveFullDays + fullDaysToAdd,
            earnedLeaveHalfDays: e.earnedLeaveHalfDays + halfDaysToAdd,
          }
        : e,
    ),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "EL_ACCRUAL_BATCH",
      entityRef: `EL-${today().slice(0, 7)}`,
      category: "LEAVE",
      details: `Credited +${fullDaysToAdd}d Full EL (1/11) & +${halfDaysToAdd}d Half EL (1/12) to ${activeCount} active officers.`,
    }),
  }));
  return { ok: true, data: activeCount };
}

// ---------------------------------------------------------------------------
// 5. PAYROLL GENERATION, DISBURSEMENT & IMMUTABILITY (BR-02, BR-10, BR-12, BR-15)
// ---------------------------------------------------------------------------

export function generateMonthlyPayBill(officeId: string, billMonth: number, billYear: number): ServiceResult<MonthlyPayBill> {
  const db = getHrmisDb();
  const office = db.offices.find((o) => o.id === officeId) ?? db.offices[0];
  const staff = db.employees.filter((e) => e.currentOfficeId === office.id && e.status !== "RETIRED" && e.status !== "SEPARATED");

  const lines = staff.map((emp) => {
    const extraAllow = db.payAdjustments
      .filter((a) => a.employeeId === emp.id && a.status === "ACTIVE" && a.entryType === "ALLOWANCE")
      .reduce((s, a) => s + a.amountBdt, 0);
    const extraDed = db.payAdjustments
      .filter((a) => a.employeeId === emp.id && a.status === "ACTIVE" && a.entryType === "DEDUCTION")
      .reduce((s, a) => s + a.amountBdt, 0);
    return computePayBillLine(emp, billMonth, billYear, extraAllow, extraDed);
  });

  const bill: MonthlyPayBill = {
    id: uid("pb"),
    billNo: `BILL-${billYear}-${String(billMonth).padStart(2, "0")}-${office.code}`,
    officeId: office.id,
    officeName: office.nameEn,
    billMonth,
    billYear,
    billType: "REGULAR",
    lines,
    totalGrossBdt: lines.reduce((s, l) => s + l.grossPayBdt, 0),
    totalDeductionBdt: lines.reduce((s, l) => s + l.totalDeductionBdt, 0),
    totalNetBdt: lines.reduce((s, l) => s + l.netPayBdt, 0),
    initiatedBy: HRMIS_MAIN_USER.name,
    status: "DRAFT",
    createdAt: today(),
  };

  updateHrmisDb((curr) => ({
    ...curr,
    payBills: [bill, ...curr.payBills],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "PAY_BILL_GENERATED",
      entityRef: bill.billNo,
      category: "PAYROLL",
      details: `${lines.length} employees processed; net ৳${bill.totalNetBdt.toLocaleString("en-IN")}.`,
    }),
  }));
  return { ok: true, data: bill };
}

export function advancePayBillStatus(billId: string, nextStatus: "VERIFIED" | "APPROVED" | "DISBURSED"): ServiceResult {
  const db = getHrmisDb();
  const bill = db.payBills.find((b) => b.id === billId);
  if (!bill) return { ok: false, error: "Pay bill not found." };
  // BR-12: Disbursed immutability
  if (bill.status === "DISBURSED") {
    return { ok: false, error: "BR-12 Guard: Disbursed Pay Bill is immutable. Create a Supplementary/Arrear bill for adjustments." };
  }
  updateHrmisDb((curr) => ({
    ...curr,
    payBills: curr.payBills.map((b) =>
      b.id === billId
        ? {
            ...b,
            status: nextStatus,
            verifiedBy: nextStatus === "VERIFIED" ? HRMIS_MAIN_USER.name : b.verifiedBy,
            approvedBy: nextStatus === "APPROVED" ? HRMIS_MAIN_USER.name : b.approvedBy,
            eftBatchNo: nextStatus === "DISBURSED" ? `EFT-${Date.now().toString().slice(-6)}` : b.eftBatchNo,
          }
        : b,
    ),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: `PAY_BILL_${nextStatus}`,
      entityRef: bill.billNo,
      category: "PAYROLL",
      details: `Transitioned ${bill.billNo} to ${nextStatus}.`,
    }),
  }));
  return { ok: true };
}

export function addPayAdjustment(adj: Omit<PayComponentAdjustment, "id">): ServiceResult {
  updateHrmisDb((curr) => ({ ...curr, payAdjustments: [{ ...adj, id: uid("adj") }, ...curr.payAdjustments] }));
  return { ok: true };
}

export function savePayFixation(input: Omit<PayFixationRecord, "id" | "fixationNo">): ServiceResult<PayFixationRecord> {
  const rec: PayFixationRecord = {
    ...input,
    id: uid("fix"),
    fixationNo: `FIX-2026-${Math.floor(100 + Math.random() * 899)}`,
  };
  updateHrmisDb((curr) => ({
    ...curr,
    payFixations: [rec, ...curr.payFixations],
    employees: curr.employees.map((e) =>
      e.id === rec.employeeId ? { ...e, grade: rec.grade, step: rec.step, basicPay: rec.newBasicPay, updatedAt: nowIso() } : e,
    ),
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "FIN",
      action: "PAY_FIXATION_RECORDED",
      entityRef: rec.fixationNo,
      category: "PAYROLL",
      details: `${rec.employeeName}: ৳${rec.previousBasicPay} → ৳${rec.newBasicPay}${rec.crossFyArrear ? " (Cross-FY Arrear)" : ""}`,
    }),
  }));
  return { ok: true, data: rec };
}

export function saveOpeningBalance(ob: Omit<OpeningBalanceEntry, "id">): ServiceResult {
  updateHrmisDb((curr) => ({ ...curr, openingBalances: [{ ...ob, id: uid("ob") }, ...curr.openingBalances] }));
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 6. GPF (BR-07, BR-08), PENSION (BR-09) & DISCIPLINARY (BR-10, BR-11)
// ---------------------------------------------------------------------------

export function submitGpfAdvance(input: {
  employeeId: string;
  withdrawalType: GpfAdvanceRequest["withdrawalType"];
  purpose: GpfAdvanceRequest["purpose"];
  requestedAmountBdt: number;
  installments: number;
}): ServiceResult<GpfAdvanceRequest> {
  const db = getHrmisDb();
  const emp = db.employees.find((e) => e.id === input.employeeId);
  if (!emp) return { ok: false, error: "Employee not found." };

  const check = validateGpfWithdrawal(emp, input.withdrawalType, input.purpose, input.requestedAmountBdt);
  if (!check.valid) return { ok: false, error: check.error };

  const req: GpfAdvanceRequest = {
    id: uid("gpf"),
    refNo: `GPF-ADV-2026-${String(db.gpfAdvances.length + 1).padStart(2, "0")}`,
    employeeId: emp.id,
    employeeCode: emp.employeeCode,
    employeeName: emp.fullNameEn,
    currentBalanceBdt: emp.gpfBalance,
    withdrawalType: input.withdrawalType,
    purpose: input.purpose,
    requestedAmountBdt: input.requestedAmountBdt,
    installments: input.withdrawalType === "REFUNDABLE" ? Math.max(12, Math.min(48, input.installments)) : 0,
    monthlyRecoveryBdt:
      input.withdrawalType === "REFUNDABLE"
        ? Math.round(input.requestedAmountBdt / Math.max(12, input.installments))
        : 0,
    completedAgeYears: completedAgeYears(emp.dob),
    initiatedBy: emp.fullNameEn,
    status: "PENDING",
    createdAt: today(),
  };

  updateHrmisDb((curr) => ({
    ...curr,
    gpfAdvances: [req, ...curr.gpfAdvances],
    auditLogs: pushAudit(curr, {
      actorName: emp.fullNameEn,
      actorRole: "FIN",
      action: "GPF_ADVANCE_SUBMITTED",
      entityRef: req.refNo,
      category: "GPF",
      details: `${req.withdrawalType} ৳${req.requestedAmountBdt.toLocaleString("en-IN")}`,
    }),
  }));
  return { ok: true, data: req };
}

export function createPensionCase(input: {
  employeeId: string;
  caseType: PensionCase["caseType"];
  qualifyingServiceYears: number;
  immediateGrantBdt?: number;
}): ServiceResult<PensionCase> {
  const db = getHrmisDb();
  const emp = db.employees.find((e) => e.id === input.employeeId);
  if (!emp) return { ok: false, error: "Employee not found." };

  const calc = calculatePensionSettlement({
    caseType: input.caseType,
    qualifyingServiceYears: input.qualifyingServiceYears,
    lastBasicPayBdt: emp.basicPay,
    earnedLeaveFullDays: emp.earnedLeaveFullDays,
    surrenderRate: db.institution.pensionSurrenderRate,
  });

  const rec: PensionCase = {
    id: uid("pen"),
    caseNo: `PEN-2026-${String(db.pensionCases.length + 1).padStart(3, "0")}`,
    employeeId: emp.id,
    employeeCode: emp.employeeCode,
    employeeName: emp.fullNameEn,
    caseType: input.caseType,
    dob: emp.dob,
    retirementDate: emp.retirementDate,
    prlStartDate: emp.prlStartDate,
    qualifyingServiceYears: input.qualifyingServiceYears,
    lastBasicPayBdt: emp.basicPay,
    earnedLeaveEncashMonths: calc.lumpGrantMonths,
    grossPensionBdt: calc.grossPensionBdt,
    netMonthlyPensionBdt: calc.netMonthlyPensionBdt,
    gratuityBdt: calc.gratuityBdt,
    lumpGrantBdt: calc.lumpGrantBdt,
    immediateGrantBdt: input.caseType === "FAMILY_PENSION_DEATH" ? input.immediateGrantBdt ?? 800_000 : 0,
    welfareFundClaimStatus: input.caseType === "FAMILY_PENSION_DEATH" ? "PENDING" : "NOT_APPLICABLE",
    checklistCompletedCount: 3,
    checklistTotalCount: 7,
    status: "DOC_VERIFICATION",
  };

  updateHrmisDb((curr) => ({
    ...curr,
    pensionCases: [rec, ...curr.pensionCases],
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "PENSION_CASE_CREATED",
      entityRef: rec.caseNo,
      category: "PENSION",
      details: `${rec.caseType} for ${emp.fullNameEn} (Lump Grant ৳${rec.lumpGrantBdt.toLocaleString("en-IN")})`,
    }),
  }));
  return { ok: true, data: rec };
}

export function saveProceeding(input: Omit<DepartmentalProceeding, "id" | "caseNo">): ServiceResult {
  // BR-11: Major Penalty Procedural Gate
  if (input.penaltyCategory === "MAJOR" && (!input.inquiryOfficerName || !input.hearingDate)) {
    return {
      ok: false,
      error: "Discipline & Appeal Rules 2018 (BR-11): Major Penalty requires an assigned Inquiry Officer and Hearing Date before issuing final order.",
    };
  }
  const db = getHrmisDb();
  const rec: DepartmentalProceeding = {
    ...input,
    id: uid("dp"),
    caseNo: `DP-2026-${String(db.proceedings.length + 1).padStart(3, "0")}`,
  };
  updateHrmisDb((curr) => ({
    ...curr,
    proceedings: [rec, ...curr.proceedings],
    employees: rec.isSuspended
      ? curr.employees.map((e) => (e.id === rec.employeeId ? { ...e, status: "SUSPENDED" } : e))
      : curr.employees,
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "LEGAL",
      action: "PROCEEDING_LOGGED",
      entityRef: rec.caseNo,
      category: "DISCIPLINARY",
      details: `${rec.allegationGround}${rec.isSuspended ? " (Suspended — 50% Subsistence)" : ""}`,
    }),
  }));
  return { ok: true };
}

export function updateInstitutionProfile(patch: Partial<InstitutionProfile>): void {
  updateHrmisDb((curr) => ({
    ...curr,
    institution: { ...curr.institution, ...patch },
    auditLogs: pushAudit(curr, {
      actorName: HRMIS_MAIN_USER.name,
      actorRole: "SUPER_ADMIN",
      action: "INSTITUTION_RULES_UPDATED",
      entityRef: "INSTITUTION",
      category: "SETTINGS",
      details: `Updated institution profile (${patch.institutionType ?? curr.institution.institutionType}).`,
    }),
  }));
}
