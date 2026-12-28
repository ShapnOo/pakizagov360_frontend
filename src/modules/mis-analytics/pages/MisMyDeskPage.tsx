import { useState } from "react";
import { BellRing, CheckCircle2, Eye, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { CLASSIFICATION_META } from "../constants/misConstants";
import { useMisDb } from "../hooks/useMisDb";
import { appendMisAuditLog, updateMisDb } from "../services/mockMisDb";
import type { AlertEvent } from "../types/governance.types";
import type { FollowUpAction } from "../types/kpi.types";
import type { ReportDefinition } from "../types/report.types";

interface MisMyDeskPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisMyDeskPage({ currentPath, onNavigate }: MisMyDeskPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useMisDb();

  const sub = currentPath.split("/").pop() || "kpis-alerts";

  // Form #8: Alert Acknowledgement modal
  const [ackTarget, setAckTarget] = useState<AlertEvent | null>(null);
  const [ackCause, setAckCause] = useState("");
  const [ackAction, setAckAction] = useState("");
  const [ackEta, setAckEta] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));

  // Form #10: New Follow-Up Action modal
  const [actOpen, setActOpen] = useState(false);
  const [actText, setActText] = useState("");
  const [actUnit, setActUnit] = useState("Administration Wing");
  const [actDue, setActDue] = useState(new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
  const [actSync, setActSync] = useState(true);

  const [viewReport, setViewReport] = useState<ReportDefinition | null>(null);
  const [viewAlert, setViewAlert] = useState<AlertEvent | null>(null);
  const [viewAction, setViewAction] = useState<FollowUpAction | null>(null);

  const alertCols: DataTableColumn<AlertEvent>[] = [
    { key: "sev", label: "Severity", accessor: (a) => a.severity, render: (a) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.severity === "RED" ? "bg-destructive/15 text-destructive" : "bg-amber-500/15 text-amber-800"}`}>{a.severity}</span> },
    { key: "title", label: "Alert", accessor: (a) => a.title, render: (a) => <div><div className="font-bold text-xs">{a.title}</div><div className="text-[10.5px] text-muted-foreground font-mono">{a.targetRef} • {a.triggeredAt.slice(0, 10)}</div></div> },
    { key: "status", label: "Status", accessor: (a) => (a.acknowledged ? "ACK" : "OPEN"), render: (a) => a.acknowledged ? <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Acknowledged</span> : <span className="px-2 py-0.5 rounded-full bg-destructive/12 text-destructive text-[10px] font-bold">Action Needed</span> },
    {
      key: "actions",
      label: "Actions",
      render: (a) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={(e) => { e.stopPropagation(); setViewAlert(a); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <Eye className="size-3" /> View
          </button>
          {canWrite && !a.acknowledged ? (
            <button type="button" onClick={(e) => { e.stopPropagation(); setAckTarget(a); }} className="h-7 px-2 rounded-lg bg-primary text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
              <BellRing className="size-3" /> Ack
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  const actionCols: DataTableColumn<FollowUpAction>[] = [
    { key: "no", label: "Action No", accessor: (a) => a.actionNo, render: (a) => <span className="font-mono font-bold text-primary text-xs">{a.actionNo}</span> },
    { key: "dir", label: "Directive", accessor: (a) => a.directiveText, render: (a) => <span className="font-semibold text-xs">{a.directiveText}</span> },
    { key: "unit", label: "Assigned Unit", accessor: (a) => a.assignedUnit, render: (a) => <span className="text-xs">{a.assignedUnit}</span> },
    { key: "due", label: "Due Date", accessor: (a) => a.dueDate, render: (a) => <span className="tabular-nums text-xs">{a.dueDate}</span> },
    { key: "status", label: "Status", accessor: (a) => a.status, render: (a) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.status === "CLOSED" ? "bg-success/15 text-success" : a.status === "IN_PROGRESS" ? "bg-sky-500/15 text-sky-700" : "bg-amber-500/15 text-amber-800"}`}>{a.status}</span> },
    {
      key: "act",
      label: "Actions",
      render: (a) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={(e) => { e.stopPropagation(); setViewAction(a); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <Eye className="size-3" /> View
          </button>
          {canWrite && a.status !== "CLOSED" && (
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                const ok = await confirm({ title: `Close follow-up action ${a.actionNo}?`, confirmLabel: "Yes, Close" });
                if (!ok) return;
                updateMisDb((curr) =>
                  appendMisAuditLog(
                    { ...curr, actions: curr.actions.map((x) => (x.id === a.id ? { ...x, status: "CLOSED" } : x)) },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "FOLLOWUP_CLOSED", category: "GOVERNANCE", entityRef: a.actionNo, summary: `Closed follow-up action ${a.actionNo}.` },
                  ),
                );
                toast.success(`Closed ${a.actionNo}.`);
              }}
              className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="size-3" /> Close
            </button>
          )}
        </div>
      ),
    },
  ];

  const reportCols: DataTableColumn<ReportDefinition>[] = [
    { key: "code", label: "Code", accessor: (r) => r.reportCode, render: (r) => <span className="font-mono font-bold text-primary text-xs">{r.reportCode}</span> },
    { key: "title", label: "Report Title", accessor: (r) => r.title, render: (r) => <div><div className="font-bold text-xs">{r.title}</div><div className="text-[10.5px] text-muted-foreground">{r.purpose}</div></div> },
    { key: "cls", label: "Classification", accessor: (r) => r.classification, render: (r) => <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${CLASSIFICATION_META[r.classification].className}`}>{r.classification}</span> },
    { key: "chart", label: "Chart / FY", accessor: (r) => `${r.chartType} ${r.fiscalYear}`, render: (r) => <span className="text-xs font-semibold">{r.chartType} • {r.fiscalYear} {r.quarter}</span> },
    { key: "view", label: "View", render: (r) => <button type="button" onClick={(e) => { e.stopPropagation(); setViewReport(r); }} className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"><Eye className="size-3" /> View</button> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "আমার ডেস্ক" : "My Desk" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && (sub === "actions" || sub === "commitments-directives")
            ? { label: "New Follow-Up Action (Form #10)", icon: Plus, onClick: () => setActOpen(true) }
            : undefined
        }
      />

      {sub === "actions" || sub === "commitments-directives" ? (
        <DataTable columns={actionCols} data={db.actions} exportFilename="mis-followup-actions" />
      ) : sub === "reports" || sub === "report-requests" ? (
        <DataTable columns={reportCols} data={db.reports} exportFilename="mis-my-saved-reports" />
      ) : (
        <DataTable columns={alertCols} data={db.alertEvents} exportFilename="mis-my-alerts" />
      )}

      {/* Form #8: Alert Acknowledgement */}
      <ViewModal open={Boolean(ackTarget)} onOpenChange={(o) => !o && setAckTarget(null)} title="Acknowledge Alert (Form #8)">
        <div className="space-y-3 text-xs">
          <FormInput label="Root Cause *" value={ackCause} onChange={(e) => setAckCause(e.target.value)} placeholder="Briefly state why alert triggered..." />
          <FormTextarea label="Action Taken (min 10 chars) *" value={ackAction} onChange={(e) => setAckAction(e.target.value)} />
          <FormInput label="Resolution ETA *" type="date" value={ackEta} onChange={(e) => setAckEta(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAckTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={async () => {
                if (!ackTarget || ackAction.trim().length < 10) { toast.error("Root cause and action taken (min 10 chars) are required."); return; }
                const ok = await confirm({ title: `Acknowledge alert ${ackTarget.targetRef}?`, confirmLabel: "Yes, Acknowledge" });
                if (!ok) return;
                updateMisDb((curr) =>
                  appendMisAuditLog(
                    {
                      ...curr,
                      alertEvents: curr.alertEvents.map((e) =>
                        e.id === ackTarget.id ? { ...e, acknowledged: true, rootCause: ackCause.trim(), actionTaken: ackAction.trim(), resolutionEta: ackEta } : e,
                      ),
                    },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "ALERT_ACKNOWLEDGED", category: "GOVERNANCE", entityRef: ackTarget.targetRef, summary: `Acknowledged alert: ${ackTarget.title}.` },
                  ),
                );
                toast.success("Alert acknowledged.");
                setAckTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Confirm Acknowledgement
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #10: New Follow-Up Action */}
      <ViewModal open={actOpen} onOpenChange={(o) => !o && setActOpen(false)} title="Create Follow-Up Action (Form #10)">
        <div className="space-y-3 text-xs">
          <FormTextarea label="Directive Text (min 15 chars) *" value={actText} onChange={(e) => setActText(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Assigned Unit *" value={actUnit} onChange={(e) => setActUnit(e.target.value)} />
            <FormInput label="Due Date *" type="date" value={actDue} onChange={(e) => setActDue(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={actSync} onChange={(e) => setActSync(e.target.checked)} className="size-4 accent-primary" />
            <span>Sync directive to e-Office official letter</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setActOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (actText.trim().length < 15) { toast.error("Directive text must be at least 15 characters."); return; }
                const actionNo = `ACT-${new Date().getFullYear()}-${String(db.actions.length + 1).padStart(3, "0")}`;
                const next: FollowUpAction = {
                  id: `act-${Date.now()}`,
                  actionNo,
                  directiveText: actText.trim(),
                  assignedUnit: actUnit.trim(),
                  dueDate: actDue,
                  syncToEOfficeLetter: actSync,
                  status: "OPEN",
                  createdAt: new Date().toISOString().slice(0, 10),
                };
                updateMisDb((curr) =>
                  appendMisAuditLog(
                    { ...curr, actions: [next, ...curr.actions] },
                    { actorName: profile.nameEn, actorRole: activeRole, action: "FOLLOWUP_CREATED", category: "GOVERNANCE", entityRef: actionNo, summary: `Created directive for ${actUnit}.` },
                  ),
                );
                toast.success(`Created ${actionNo}.`);
                setActOpen(false);
                setActText("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Directive
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Official Printable Report Definition View */}
      <GovRecordViewModal
        open={Boolean(viewReport)}
        onClose={() => setViewReport(null)}
        title={viewReport ? `${viewReport.reportCode} — Official Report Specification` : "Report Details"}
        formTitle="প্রতিবেদন নির্দেশিকা / Official MIS Report Specification"
        refNo={viewReport?.reportCode || "—"}
        date={viewReport?.createdAt}
        classification={viewReport?.classification || "INTERNAL"}
        sections={
          viewReport
            ? [
                {
                  title: "Report Metadata & Scope",
                  fields: [
                    { label: "Report Title", value: viewReport.title, fullWidth: true },
                    { label: "Fiscal Year / Quarter", value: `FY ${viewReport.fiscalYear} • ${viewReport.quarter}` },
                    { label: "Chart Type", value: viewReport.chartType },
                    { label: "Comparison Mode", value: viewReport.comparisonMode },
                    { label: "Dimensions", value: viewReport.dimensions.join(", ") },
                    { label: "Viewer Roles", value: viewReport.viewerRoles.join(", ") },
                    { label: "Created By", value: viewReport.createdBy },
                    { label: "Included KPIs", value: viewReport.selectedKpiIds.join(", "), fullWidth: true, mono: true },
                  ],
                },
              ]
            : []
        }
        notesTitle="Official Purpose & Intended Audience"
        notes={viewReport?.purpose}
        preparedBy={viewReport?.createdBy || profile.nameEn}
      />

      {/* Official Printable Alert Event View */}
      <GovRecordViewModal
        open={Boolean(viewAlert)}
        onClose={() => setViewAlert(null)}
        title="Official Alert & Escalation Notice"
        formTitle="সতর্কতা বিজ্ঞপ্তি / Threshold Alert Notice (Form #8)"
        refNo={viewAlert?.targetRef || "—"}
        date={viewAlert?.triggeredAt.slice(0, 10)}
        classification="INTERNAL"
        sections={
          viewAlert
            ? [
                {
                  title: "Alert Summary",
                  fields: [
                    { label: "Alert Title", value: viewAlert.title, fullWidth: true },
                    { label: "Severity", value: viewAlert.severity },
                    { label: "Acknowledgement Status", value: viewAlert.acknowledged ? "ACKNOWLEDGED" : "PENDING ACTION" },
                    { label: "Root Cause", value: viewAlert.rootCause || "Pending focal point submission", fullWidth: true },
                    { label: "Resolution ETA", value: viewAlert.resolutionEta || "Not set" },
                  ],
                },
              ]
            : []
        }
        notesTitle="Action Taken"
        notes={viewAlert?.actionTaken}
        preparedBy="Automated MIS Alert Engine"
      />

      {/* Official Printable Follow-Up Action Directive View */}
      <GovRecordViewModal
        open={Boolean(viewAction)}
        onClose={() => setViewAction(null)}
        title={viewAction ? `${viewAction.actionNo} — Official Directive` : "Directive"}
        formTitle="ফলো-আপ নির্দেশনা / Meeting Follow-Up Directive (Form #10)"
        refNo={viewAction?.actionNo || "—"}
        date={viewAction?.createdAt}
        classification="INTERNAL"
        sections={
          viewAction
            ? [
                {
                  title: "Directive Assignment",
                  fields: [
                    { label: "Assigned Unit", value: viewAction.assignedUnit },
                    { label: "Due Date", value: viewAction.dueDate },
                    { label: "Current Status", value: viewAction.status },
                    { label: "e-Office Letter Sync", value: viewAction.syncToEOfficeLetter ? "Enabled (Linked to Dak/Potro)" : "Manual Tracking" },
                    { label: "Linked KPI", value: viewAction.kpiId || "N/A", mono: true },
                    { label: "Progress Update", value: viewAction.progressUpdate || "Pending update" },
                  ],
                },
              ]
            : []
        }
        notesTitle="Official Directive Text"
        notes={viewAction?.directiveText}
        preparedBy={profile.nameEn}
      />
    </div>
  );
}
