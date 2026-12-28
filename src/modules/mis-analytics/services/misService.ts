import { CLASSIFICATION_RANK, type DataClassification } from "../constants/misConstants";
import type { ExceptionExplanation, FollowUpAction, KpiDefinition } from "../types/kpi.types";
import type { OpenDataDataset, ReconciliationItem } from "../types/governance.types";
import type { MeetingBriefPack, ReportDefinition } from "../types/report.types";
import type { StrategicPlanItem } from "../types/performance.types";
import { appendMisAuditLog, getMisDb, updateMisDb } from "./mockMisDb";

export interface MisResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
}

/** Computes the highest classification level among selected KPIs (never downgrades). */
export function resolveHighestClassification(
  kpiIds: string[],
  kpis: KpiDefinition[],
): DataClassification {
  let highest: DataClassification = "PUBLIC";
  for (const id of kpiIds) {
    const k = kpis.find((x) => x.id === id);
    if (k && CLASSIFICATION_RANK[k.classification] > CLASSIFICATION_RANK[highest]) {
      highest = k.classification;
    }
  }
  return highest;
}

/** Form #4: Submit mandatory Red-KPI Exception Explanation (optionally spawns Follow-Up Action). */
export function submitRedException(params: {
  kpiId: string;
  period: string;
  rootCauseCategory: ExceptionExplanation["rootCauseCategory"];
  detailedCause: string;
  correctiveAction: string;
  expectedRecoveryDate: string;
  escalationSupportNeeded?: string;
  createFollowUpAction: boolean;
  actorName: string;
  actorRole: string;
}): MisResult<ExceptionExplanation> {
  if (params.detailedCause.trim().length < 15) {
    return { ok: false, error: "Detailed root cause must be at least 15 characters." };
  }
  if (params.correctiveAction.trim().length < 10) {
    return { ok: false, error: "Corrective action must be at least 10 characters." };
  }
  const db = getMisDb();
  const kpi = db.kpis.find((k) => k.id === params.kpiId);
  if (!kpi) return { ok: false, error: "KPI not found." };

  const exp: ExceptionExplanation = {
    id: `exp-${Date.now()}`,
    kpiId: params.kpiId,
    period: params.period,
    rootCauseCategory: params.rootCauseCategory,
    detailedCause: params.detailedCause.trim(),
    correctiveAction: params.correctiveAction.trim(),
    expectedRecoveryDate: params.expectedRecoveryDate,
    escalationSupportNeeded: params.escalationSupportNeeded?.trim() || undefined,
    submittedBy: params.actorName,
    submittedAt: new Date().toISOString().slice(0, 10),
    reviewed: false,
  };

  updateMisDb((curr) => {
    const actions: FollowUpAction[] = params.createFollowUpAction
      ? [
          {
            id: `act-${Date.now()}`,
            actionNo: `ACT-${new Date().getFullYear()}-${String(curr.actions.length + 1).padStart(3, "0")}`,
            kpiId: params.kpiId,
            directiveText: params.correctiveAction.trim(),
            assignedUnit: kpi.ownerUnit,
            dueDate: params.expectedRecoveryDate,
            syncToEOfficeLetter: true,
            status: "OPEN",
            createdAt: new Date().toISOString().slice(0, 10),
          },
          ...curr.actions,
        ]
      : curr.actions;

    return appendMisAuditLog(
      {
        ...curr,
        explanations: [exp, ...curr.explanations],
        actions,
        snapshots: curr.snapshots.map((s) =>
          s.kpiId === params.kpiId ? { ...s, explanationSubmitted: true } : s,
        ),
      },
      {
        actorName: params.actorName,
        actorRole: params.actorRole,
        action: "RED_EXPLANATION_SUBMITTED",
        category: "GOVERNANCE",
        entityRef: kpi.kpiCode,
        summary: `Submitted Red-KPI exception explanation for ${kpi.kpiCode} (${params.rootCauseCategory}).`,
      },
    );
  });

  return { ok: true, data: exp };
}

/** Invariant: Blocks marking a Red KPI review closed unless an explanation exists. */
export function markExplanationReviewed(
  kpiId: string,
  actorName: string,
  actorRole: string,
): MisResult {
  const db = getMisDb();
  const hasExp = db.explanations.some((e) => e.kpiId === kpiId);
  if (!hasExp) {
    return {
      ok: false,
      error: "Cannot close review: Red KPI requires a written Root-Cause Explanation first.",
    };
  }
  updateMisDb((curr) =>
    appendMisAuditLog(
      {
        ...curr,
        explanations: curr.explanations.map((e) =>
          e.kpiId === kpiId ? { ...e, reviewed: true } : e,
        ),
      },
      {
        actorName,
        actorRole,
        action: "RED_REVIEW_CLOSED",
        category: "GOVERNANCE",
        entityRef: kpiId,
        summary: `Marked Red-KPI exception reviewed for ${kpiId}.`,
      },
    ),
  );
  return { ok: true };
}

/** Form #2: Save GPMS/APA plan item with strict 100% total weight validation. */
export function savePlanItem(
  item: Omit<StrategicPlanItem, "id">,
  actorName: string,
  actorRole: string,
): MisResult<StrategicPlanItem> {
  const db = getMisDb();
  const currentWeight = db.plans
    .filter((p) => p.fiscalYear === item.fiscalYear && p.frameworkType === item.frameworkType)
    .reduce((sum, p) => sum + p.weight, 0);
  if (currentWeight + item.weight > 100) {
    return {
      ok: false,
      error: `Total plan weight would reach ${currentWeight + item.weight}% (max allowed is 100%).`,
    };
  }
  const created: StrategicPlanItem = { ...item, id: `pl-${Date.now()}` };
  updateMisDb((curr) =>
    appendMisAuditLog(
      { ...curr, plans: [...curr.plans, created] },
      {
        actorName,
        actorRole,
        action: "PLAN_ACTIVITY_ADDED",
        category: "GOVERNANCE",
        entityRef: item.kpiId,
        summary: `Added GPMS/APA activity (${item.weight}% weight) for FY ${item.fiscalYear}.`,
      },
    ),
  );
  return { ok: true, data: created };
}

/** Form #5: Save Custom Report enforcing classification auto-elevation guard. */
export function saveCustomReport(
  params: Omit<ReportDefinition, "id" | "reportCode" | "createdAt" | "classification"> & {
    requestedClassification: DataClassification;
  },
  actorName: string,
  actorRole: string,
): MisResult<ReportDefinition> {
  const db = getMisDb();
  if (params.selectedKpiIds.length === 0) {
    return { ok: false, error: "Select at least one KPI from the dictionary." };
  }
  const highest = resolveHighestClassification(params.selectedKpiIds, db.kpis);
  if (CLASSIFICATION_RANK[params.requestedClassification] < CLASSIFICATION_RANK[highest]) {
    return {
      ok: false,
      error: `Classification Guard: Selected KPIs require at least "${highest}" classification (cannot downgrade to "${params.requestedClassification}").`,
    };
  }
  const report: ReportDefinition = {
    id: `rp-${Date.now()}`,
    reportCode: `RPT-USR-${String(db.reports.length + 1).padStart(3, "0")}`,
    title: params.title.trim(),
    purpose: params.purpose.trim(),
    selectedKpiIds: params.selectedKpiIds,
    dimensions: params.dimensions,
    fiscalYear: params.fiscalYear,
    quarter: params.quarter,
    chartType: params.chartType,
    comparisonMode: params.comparisonMode,
    viewerRoles: params.viewerRoles,
    classification: highest,
    createdBy: actorName,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  updateMisDb((curr) =>
    appendMisAuditLog(
      { ...curr, reports: [report, ...curr.reports] },
      {
        actorName,
        actorRole,
        action: "CUSTOM_REPORT_SAVED",
        category: "EXPORT",
        entityRef: report.reportCode,
        summary: `Saved custom report "${report.title}" (${report.classification}).`,
      },
    ),
  );
  return { ok: true, data: report };
}

/** Form #9: Generate Executive Brief & Meeting Pack. */
export function generateBriefPack(
  params: Omit<MeetingBriefPack, "id" | "packNo" | "generatedBy" | "generatedAt">,
  actorName: string,
  actorRole: string,
): MisResult<MeetingBriefPack> {
  const db = getMisDb();
  const pack: MeetingBriefPack = {
    id: `bp-${Date.now()}`,
    packNo: `BRIEF-${new Date().getFullYear()}-${String(db.briefPacks.length + 1).padStart(2, "0")}`,
    ...params,
    generatedBy: actorName,
    generatedAt: new Date().toISOString().slice(0, 10),
  };
  updateMisDb((curr) =>
    appendMisAuditLog(
      { ...curr, briefPacks: [pack, ...curr.briefPacks] },
      {
        actorName,
        actorRole,
        action: "BRIEF_PACK_GENERATED",
        category: "EXPORT",
        entityRef: pack.packNo,
        summary: `Generated ${pack.meetingType} brief pack (${pack.period}).`,
      },
    ),
  );
  return { ok: true, data: pack };
}

/** Form #14: Publish Open Data Dataset (strictly blocks non-PUBLIC KPIs + requires PII check). */
export function publishOpenDataDataset(
  params: Omit<OpenDataDataset, "id" | "datasetCode" | "downloadsCount" | "published">,
  actorName: string,
  actorRole: string,
): MisResult<OpenDataDataset> {
  if (!params.piiAndSmallCellVerified) {
    return {
      ok: false,
      error: "Mandatory Gate: Verify PII scan and Small-Cell (<5) suppression before publishing.",
    };
  }
  const db = getMisDb();
  const nonPublic = params.kpiIds
    .map((id) => db.kpis.find((k) => k.id === id))
    .filter((k) => k && k.classification !== "PUBLIC");
  if (nonPublic.length > 0) {
    return {
      ok: false,
      error: `Blocked: Only PUBLIC KPIs may be published to data.gov.bd (found ${nonPublic.map((k) => k?.kpiCode).join(", ")}).`,
    };
  }
  const dataset: OpenDataDataset = {
    id: `od-${Date.now()}`,
    datasetCode: `OGD-BD-${String(db.openDataDatasets.length + 1).padStart(3, "0")}`,
    ...params,
    published: true,
    downloadsCount: 0,
  };
  updateMisDb((curr) =>
    appendMisAuditLog(
      { ...curr, openDataDatasets: [dataset, ...curr.openDataDatasets] },
      {
        actorName,
        actorRole,
        action: "OPEN_DATA_PUBLISHED",
        category: "OPEN_DATA",
        entityRef: dataset.datasetCode,
        summary: `Published "${dataset.title}" to /public/mis/open-data.`,
      },
    ),
  );
  return { ok: true, data: dataset };
}

/** Form #13: Save Cross-System Reconciliation (requires explanation if variance != 0). */
export function saveReconciliation(
  params: Omit<ReconciliationItem, "id" | "variance" | "variancePct" | "status">,
  actorName: string,
  actorRole: string,
): MisResult<ReconciliationItem> {
  const variance = Number((params.gov360Value - params.externalValue).toFixed(2));
  const variancePct =
    params.externalValue !== 0
      ? Number(((variance / params.externalValue) * 100).toFixed(2))
      : 0;
  if (variance !== 0 && !params.varianceExplanation?.trim()) {
    return { ok: false, error: "Written explanation is required when variance is non-zero." };
  }
  const rec: ReconciliationItem = {
    id: `rec-${Date.now()}`,
    ...params,
    variance,
    variancePct,
    status: variance === 0 ? "MATCHED" : "VARIANCE_EXPLAINED",
  };
  updateMisDb((curr) =>
    appendMisAuditLog(
      { ...curr, reconciliations: [rec, ...curr.reconciliations] },
      {
        actorName,
        actorRole,
        action: "RECONCILIATION_SAVED",
        category: "GOVERNANCE",
        entityRef: rec.externalSystem,
        summary: `Reconciled ${rec.metricName} vs ${rec.externalSystem} (var ${variance}).`,
      },
    ),
  );
  return { ok: true, data: rec };
}

/** Records any CSV/JSON/Print export event into the immutable audit trail. */
export function recordExportAudit(
  entityRef: string,
  format: string,
  actorName: string,
  actorRole: string,
): void {
  updateMisDb((curr) =>
    appendMisAuditLog(curr, {
      actorName,
      actorRole,
      action: "DATA_EXPORTED",
      category: "EXPORT",
      entityRef,
      summary: `Exported ${entityRef} in ${format} format.`,
    }),
  );
}
