import { useState } from "react";
import { Eye, Globe2, Pencil, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { OPEN_DATA_TOPICS, type DataClassification } from "../constants/misConstants";
import { useMisDb } from "../hooks/useMisDb";
import { publishOpenDataDataset } from "../services/misService";
import { appendMisAuditLog, resetMisDb, updateMisDb } from "../services/mockMisDb";
import type { AlertRule, HierarchyNode, MisRolePolicy, OpenDataDataset } from "../types/governance.types";

interface MisSettingsPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function MisSettingsPage({ currentPath, onNavigate }: MisSettingsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canAdmin = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
  const { db } = useMisDb();
  const sub = currentPath.split("/").pop() || "alerts";

  // Form #7: Alert Rule modal
  const [arOpen, setArOpen] = useState(false);
  const [arName, setArName] = useState("");
  const [arTarget, setArTarget] = useState(db.kpis[0]?.id || "");
  const [arThresh, setArThresh] = useState("85");
  const [arDays, setArDays] = useState("3");

  // Form #14: Open Data Publishing modal
  const [odOpen, setOdOpen] = useState(false);
  const [odTitle, setOdTitle] = useState("");
  const [odTopic, setOdTopic] = useState<string>(OPEN_DATA_TOPICS[0]);
  const [odDesc, setOdDesc] = useState("");
  const [odKpiId, setOdKpiId] = useState(db.kpis.find((k) => k.classification === "PUBLIC")?.id || db.kpis[0]?.id || "");
  const [odVerified, setOdVerified] = useState(false);

  // Form #17: Hierarchy Node modal
  const [hnOpen, setHnOpen] = useState(false);
  const [hnName, setHnName] = useState("");
  const [hnLevel, setHnLevel] = useState<HierarchyNode["level"]>("DISTRICT");
  const [hnGeo, setHnGeo] = useState("");

  // Form #18: Edit Analytics Role & Classification Policy modal
  const [editingRole, setEditingRole] = useState<MisRolePolicy | null>(null);
  const [rScope, setRScope] = useState<MisRolePolicy["allowedOfficeScope"]>("ALL");
  const [rMaxCls, setRMaxCls] = useState<DataClassification>("INTERNAL");
  const [rCanExport, setRCanExport] = useState(true);
  const [rCanEditKpi, setRCanEditKpi] = useState(false);
  const [rCanOpenData, setRCanOpenData] = useState(false);
  const [viewingDataset, setViewingDataset] = useState<OpenDataDataset | null>(null);
  const [viewingRule, setViewingRule] = useState<AlertRule | null>(null);

  const openEditRole = (rp: MisRolePolicy) => {
    setEditingRole(rp);
    setRScope(rp.allowedOfficeScope);
    setRMaxCls(rp.maxClassification);
    setRCanExport(rp.canExport);
    setRCanEditKpi(rp.canEditKpiDefinition);
    setRCanOpenData(rp.canApproveOpenData);
  };

  const alertCols: DataTableColumn<AlertRule>[] = [
    { key: "name", label: "Rule Name", accessor: (r) => r.ruleName, render: (r) => <div><div className="font-bold text-xs">{r.ruleName}</div><div className="text-[10.5px] text-muted-foreground font-mono">{r.targetRef} {r.operator} {r.thresholdValue}</div></div> },
    { key: "esc", label: "Escalation", accessor: (r) => r.escalationRole, render: (r) => <span className="text-xs">{r.escalationRole} after {r.escalateAfterWorkingDays}d</span> },
    { key: "active", label: "Status", accessor: (r) => (r.isActive ? "ACTIVE" : "OFF"), render: (r) => (
      <div className="inline-flex items-center gap-1.5">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.isActive ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>{r.isActive ? "Active" : "Paused"}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewingRule(r); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
        {canAdmin && (
          <button
            type="button"
            onClick={async (e) => {
              e.stopPropagation();
              const ok = await confirm({ title: `${r.isActive ? "Pause" : "Activate"} alert rule "${r.ruleName}"?`, confirmLabel: "Yes, Confirm" });
              if (!ok) return;
              updateMisDb((curr) =>
                appendMisAuditLog(
                  { ...curr, alertRules: curr.alertRules.map((x) => (x.id === r.id ? { ...x, isActive: !x.isActive } : x)) },
                  { actorName: profile.nameEn, actorRole: activeRole, action: "ALERT_RULE_TOGGLED", category: "GOVERNANCE", entityRef: r.ruleName, summary: `Set alert rule ${!r.isActive ? "ACTIVE" : "PAUSED"}.` },
                ),
              );
              toast.success(`Alert rule ${!r.isActive ? "activated" : "paused"}.`);
            }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold cursor-pointer"
          >
            {r.isActive ? "Pause" : "Activate"}
          </button>
        )}
      </div>
    ) },
  ];

  const odCols: DataTableColumn<OpenDataDataset>[] = [
    { key: "code", label: "Dataset", accessor: (d) => `${d.datasetCode} ${d.title}`, render: (d) => <div><div className="font-mono font-bold text-primary text-xs">{d.datasetCode}</div><div className="font-bold text-xs">{d.title}</div></div> },
    { key: "topic", label: "Topic / Granularity", accessor: (d) => d.topic, render: (d) => <span className="text-xs">{d.topic} • {d.granularity}</span> },
    { key: "dl", label: "Downloads", accessor: (d) => d.downloadsCount, render: (d) => <span className="tabular-nums font-bold text-xs">{d.downloadsCount}</span> },
    { key: "pub", label: "Status / Action", accessor: (d) => (d.published ? "LIVE" : "DRAFT"), render: (d) => (
      <div className="inline-flex items-center gap-1.5">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${d.published ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-800"}`}>{d.published ? "Published" : "Draft"}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewingDataset(d); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
        {canAdmin && (
          <button
            type="button"
            onClick={async (e) => {
              e.stopPropagation();
              const ok = await confirm({ title: `${d.published ? "Unpublish" : "Publish"} dataset ${d.datasetCode}?`, confirmLabel: d.published ? "Yes, Unpublish" : "Yes, Publish" });
              if (!ok) return;
              updateMisDb((curr) =>
                appendMisAuditLog(
                  { ...curr, openDataDatasets: curr.openDataDatasets.map((x) => (x.id === d.id ? { ...x, published: !x.published } : x)) },
                  { actorName: profile.nameEn, actorRole: activeRole, action: d.published ? "OPEN_DATA_UNPUBLISHED" : "OPEN_DATA_PUBLISHED", category: "OPEN_DATA", entityRef: d.datasetCode, summary: `${d.published ? "Unpublished" : "Published"} ${d.datasetCode}.` },
                ),
              );
              toast.success(`${d.datasetCode} ${d.published ? "moved to Draft" : "published to /public/mis/open-data"}!`);
            }}
            className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold cursor-pointer"
          >
            {d.published ? "Unpublish" : "Publish"}
          </button>
        )}
      </div>
    ) },
  ];

  const roleCols: DataTableColumn<MisRolePolicy>[] = [
    { key: "role", label: "Role", accessor: (r) => r.roleLabel, render: (r) => <div><div className="font-bold text-xs">{r.roleLabel}</div><div className="text-[10px] font-mono text-primary">{r.roleCode}</div></div> },
    { key: "scope", label: "Office Scope", accessor: (r) => r.allowedOfficeScope, render: (r) => <span className="text-xs font-semibold">{r.allowedOfficeScope}</span> },
    { key: "cls", label: "Max Classification", accessor: (r) => r.maxClassification, render: (r) => <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold">{r.maxClassification}</span> },
    { key: "perms", label: "Permissions / Edit", accessor: (r) => r.id, render: (r) => (
      <div className="inline-flex items-center gap-2">
        <span className="text-[10.5px]">{r.canExport ? "Export ✓" : "No Export"} • {r.canEditKpiDefinition ? "Edit KPI ✓" : "Read KPI"} • {r.canApproveOpenData ? "Open Data ✓" : "—"}</span>
        {canAdmin && (
          <button type="button" onClick={(e) => { e.stopPropagation(); openEditRole(r); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <Pencil className="size-3" /> Edit
          </button>
        )}
      </div>
    ) },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "এমআইএস ও বিশ্লেষণ" : "MIS & Analytics", onClick: () => onNavigate("/mis/executive/overview") },
          { label: isBn ? "সতর্কতা, উন্মুক্ত ডেটা ও সেটিংস" : "Alerts, Open Data & Settings" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canAdmin && sub === "alerts"
            ? { label: "Add Alert Rule (Form #7)", icon: Plus, onClick: () => setArOpen(true) }
            : canAdmin && sub === "open-data"
              ? { label: "Publish Open Data (Form #14)", icon: Globe2, onClick: () => setOdOpen(true) }
              : canAdmin && sub === "layout-hierarchy"
                ? { label: "Add Hierarchy Node (Form #17)", icon: Plus, onClick: () => setHnOpen(true) }
                : undefined
        }
      />

      {sub === "open-data" ? (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button type="button" onClick={() => onNavigate("/public/mis/open-data")} className="h-8 px-3 rounded-lg bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Globe2 className="size-3.5" /> View Live Public Open Data Portal
            </button>
          </div>
          <DataTable columns={odCols} data={db.openDataDatasets} exportFilename="mis-open-data-datasets" />
        </div>
      ) : sub === "layout-hierarchy" ? (
        <div className="space-y-3">
          <DataTable
            columns={[
              { key: "name", label: "Office / Node", accessor: (h) => h.name, render: (h) => <span className="font-bold text-xs">{h.name}</span> },
              { key: "lvl", label: "Level", accessor: (h) => h.level, render: (h) => <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">{h.level}</span> },
              { key: "geo", label: "BBS Geo Code", accessor: (h) => h.bbsGeoCode, render: (h) => <span className="font-mono text-xs">{h.bbsGeoCode}</span> },
              { key: "eff", label: "Effective From", accessor: (h) => h.effectiveFrom, render: (h) => <span className="tabular-nums text-xs">{h.effectiveFrom}</span> },
            ]}
            data={db.hierarchy}
            exportFilename="mis-hierarchy"
          />
          {canAdmin && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    title: "Reset ALL MIS & Analytics demo data to seed?",
                    description: "This will erase all local changes made in MIS & Analytics.",
                    confirmLabel: "Yes, Reset Data",
                    variant: "destructive",
                  });
                  if (!ok) return;
                  resetMisDb();
                  toast.success("MIS & Analytics demo data reset to seed.");
                }}
                className="h-8 px-3 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="size-3.5" /> Reset MIS Demo Data
              </button>
            </div>
          )}
        </div>
      ) : sub === "roles" ? (
        <DataTable columns={roleCols} data={db.rolePolicies} exportFilename="mis-role-policies" />
      ) : (
        <DataTable columns={alertCols} data={db.alertRules} exportFilename="mis-alert-rules" />
      )}

      {/* Form #7: Alert Rule */}
      <ViewModal open={arOpen} onOpenChange={(o) => !o && setArOpen(false)} title="Create Alert Rule & Escalation (Form #7)">
        <div className="space-y-3 text-xs">
          <FormInput label="Rule Name *" value={arName} onChange={(e) => setArName(e.target.value)} />
          <FormSelect label="Target KPI" value={arTarget} onChange={(e) => setArTarget(e.target.value)} options={db.kpis.map((k) => ({ value: k.id, label: `${k.kpiCode} — ${k.nameEn}` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Threshold Value" type="number" value={arThresh} onChange={(e) => setArThresh(e.target.value)} />
            <FormInput label="Escalate After (Working Days)" type="number" value={arDays} onChange={(e) => setArDays(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setArOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!arName.trim()) { toast.error("Rule name is required."); return; }
                const rule: AlertRule = { id: `ar-${Date.now()}`, ruleName: arName.trim(), targetType: "KPI_THRESHOLD", targetRef: arTarget, operator: "<", thresholdValue: Number(arThresh) || 0, notifyRoles: ["EXEC", "PLAN"], escalationRole: "EXEC", escalateAfterWorkingDays: Math.max(1, Number(arDays) || 3), messageTemplate: "{{kpi}} crossed threshold at {{value}}.", isActive: true };
                updateMisDb((curr) => appendMisAuditLog({ ...curr, alertRules: [rule, ...curr.alertRules] }, { actorName: profile.nameEn, actorRole: activeRole, action: "ALERT_RULE_CREATED", category: "GOVERNANCE", entityRef: arName.trim(), summary: `Created alert rule "${arName.trim()}".` }));
                toast.success("Alert rule created.");
                setArOpen(false);
                setArName("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Rule
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #14: Open Data Publishing */}
      <ViewModal open={odOpen} onOpenChange={(o) => !o && setOdOpen(false)} title="Publish Open Data Dataset (data.gov.bd — Form #14)" subtitle="Strictly PUBLIC KPIs only • Mandatory PII & <5 small-cell check">
        <div className="space-y-3 text-xs">
          <FormInput label="Dataset Title *" value={odTitle} onChange={(e) => setOdTitle(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Topic" value={odTopic} onChange={(e) => setOdTopic(e.target.value)} options={OPEN_DATA_TOPICS.map((t) => ({ value: t, label: t }))} />
            <FormSelect label="Source KPI (PUBLIC only)" value={odKpiId} onChange={(e) => setOdKpiId(e.target.value)} options={db.kpis.map((k) => ({ value: k.id, label: `${k.kpiCode} (${k.classification})` }))} />
          </div>
          <FormTextarea label="Description & Methodology *" value={odDesc} onChange={(e) => setOdDesc(e.target.value)} />
          <label className="flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={odVerified} onChange={(e) => setOdVerified(e.target.checked)} className="size-4 accent-emerald-600" />
            <span>I verify PII scan passed and Small-Cell (&lt;5) suppression is applied.</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOdOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!odTitle.trim() || !odDesc.trim()) { toast.error("Title and description are required."); return; }
                const res = publishOpenDataDataset(
                  { title: odTitle.trim(), topic: odTopic, description: odDesc.trim(), kpiIds: [odKpiId], granularity: "DIVISION", updateFrequency: "Quarterly", methodologyNote: odDesc.trim(), license: "Open Govt Licence (BD)", piiAndSmallCellVerified: odVerified, publishDate: new Date().toISOString().slice(0, 10) },
                  profile.nameEn,
                  activeRole,
                );
                if (!res.ok || !res.data) { toast.error(res.error); return; }
                toast.success(`Published ${res.data.datasetCode} to /public/mis/open-data!`);
                setOdOpen(false);
                setOdTitle("");
                setOdDesc("");
              }}
              className="h-9 px-4 rounded-lg bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              Publish Now
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #17: Hierarchy Node */}
      <ViewModal open={hnOpen} onOpenChange={(o) => !o && setHnOpen(false)} title="Add Office Hierarchy Node (Form #17)">
        <div className="space-y-3 text-xs">
          <FormInput label="Node / Office Name *" value={hnName} onChange={(e) => setHnName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Level" value={hnLevel} onChange={(e) => setHnLevel(e.target.value as HierarchyNode["level"])} options={[{ value: "MINISTRY", label: "Ministry" }, { value: "DIRECTORATE", label: "Directorate" }, { value: "DIVISION", label: "Division" }, { value: "DISTRICT", label: "District" }, { value: "UPAZILA", label: "Upazila" }, { value: "OFFICE", label: "Office" }]} />
            <FormInput label="BBS Geo Code *" value={hnGeo} onChange={(e) => setHnGeo(e.target.value)} placeholder="e.g. 5081" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHnOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!hnName.trim() || !hnGeo.trim()) { toast.error("Name and BBS Geo Code are required."); return; }
                const node: HierarchyNode = { id: `h-${Date.now()}`, name: hnName.trim(), level: hnLevel, bbsGeoCode: hnGeo.trim(), effectiveFrom: new Date().toISOString().slice(0, 10) };
                updateMisDb((curr) => appendMisAuditLog({ ...curr, hierarchy: [...curr.hierarchy, node] }, { actorName: profile.nameEn, actorRole: activeRole, action: "HIERARCHY_NODE_ADDED", category: "GOVERNANCE", entityRef: hnGeo.trim(), summary: `Added hierarchy node ${hnName.trim()}.` }));
                toast.success("Hierarchy node added.");
                setHnOpen(false);
                setHnName("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Node
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #18: Edit Analytics Role & Classification Policy */}
      <ViewModal open={Boolean(editingRole)} onOpenChange={(o) => !o && setEditingRole(null)} title={editingRole ? `Edit Role Policy — ${editingRole.roleCode} (Form #18)` : "Edit Role Policy"}>
        {editingRole && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <FormSelect
                label="Allowed Office Scope"
                value={rScope}
                onChange={(e) => setRScope(e.target.value as MisRolePolicy["allowedOfficeScope"])}
                options={[
                  { value: "ALL", label: "All Offices" },
                  { value: "OWN_DIRECTORATE", label: "Own Directorate" },
                  { value: "OWN_DISTRICT", label: "Own District" },
                  { value: "OWN_OFFICE", label: "Own Office" },
                ]}
              />
              <FormSelect
                label="Max Classification"
                value={rMaxCls}
                onChange={(e) => setRMaxCls(e.target.value as DataClassification)}
                options={[
                  { value: "PUBLIC", label: "PUBLIC" },
                  { value: "INTERNAL", label: "INTERNAL" },
                  { value: "CONFIDENTIAL", label: "CONFIDENTIAL" },
                ]}
              />
            </div>
            <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={rCanExport} onChange={(e) => setRCanExport(e.target.checked)} className="size-4 accent-primary" />
                <span>Can Export CSV / Print Reports</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={rCanEditKpi} onChange={(e) => setRCanEditKpi(e.target.checked)} className="size-4 accent-primary" />
                <span>Can Edit KPI Dictionary Definitions</span>
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={rCanOpenData} onChange={(e) => setRCanOpenData(e.target.checked)} className="size-4 accent-emerald-600" />
                <span>Can Approve Open Data Publishing (data.gov.bd)</span>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingRole(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  updateMisDb((curr) =>
                    appendMisAuditLog(
                      {
                        ...curr,
                        rolePolicies: curr.rolePolicies.map((rp) =>
                          rp.id === editingRole.id
                            ? { ...rp, allowedOfficeScope: rScope, maxClassification: rMaxCls, canExport: rCanExport, canEditKpiDefinition: rCanEditKpi, canApproveOpenData: rCanOpenData }
                            : rp,
                        ),
                      },
                      { actorName: profile.nameEn, actorRole: activeRole, action: "ROLE_POLICY_UPDATED", category: "GOVERNANCE", entityRef: editingRole.roleCode, summary: `Updated policy for ${editingRole.roleCode} (${rScope}, max ${rMaxCls}).` },
                    ),
                  );
                  toast.success(`Updated policy for ${editingRole.roleCode}.`);
                  setEditingRole(null);
                }}
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                Save Policy
              </button>
            </div>
          </div>
        )}
      </ViewModal>

      {/* Official Open Data Metadata View */}
      <GovRecordViewModal
        open={Boolean(viewingDataset)}
        onClose={() => setViewingDataset(null)}
        title={viewingDataset ? `${viewingDataset.datasetCode} — Open Data Metadata` : "Dataset"}
        formTitle="উন্মুক্ত ডেটা মেটাডেটা / data.gov.bd Publishing Sheet (Form #14)"
        refNo={viewingDataset?.datasetCode || "—"}
        date={viewingDataset?.publishDate}
        classification="PUBLIC"
        sections={
          viewingDataset
            ? [
                {
                  title: "Dataset Metadata",
                  fields: [
                    { label: "Dataset Title", value: viewingDataset.title, fullWidth: true },
                    { label: "Topic", value: viewingDataset.topic },
                    { label: "Granularity", value: viewingDataset.granularity },
                    { label: "Update Frequency", value: viewingDataset.updateFrequency },
                    { label: "License", value: viewingDataset.license },
                    { label: "PII & <5 Verified", value: viewingDataset.piiAndSmallCellVerified ? "Yes (Passed)" : "Pending" },
                    { label: "Downloads / Status", value: `${viewingDataset.downloadsCount} • ${viewingDataset.published ? "LIVE" : "DRAFT"}` },
                    { label: "Source KPIs", value: viewingDataset.kpiIds.join(", "), fullWidth: true, mono: true },
                  ],
                },
              ]
            : []
        }
        notesTitle="Plain-Language Methodology Note"
        notes={viewingDataset?.methodologyNote}
      />

      {/* Official Alert Rule Sheet */}
      <GovRecordViewModal
        open={Boolean(viewingRule)}
        onClose={() => setViewingRule(null)}
        title="Official Alert Rule & Escalation Policy"
        formTitle="সতর্কতা বিধি ও এসকেলেশন / Alert Rule Sheet (Form #7)"
        refNo={viewingRule?.id.toUpperCase() || "—"}
        classification="INTERNAL"
        sections={
          viewingRule
            ? [
                {
                  title: "Rule Configuration",
                  fields: [
                    { label: "Rule Name", value: viewingRule.ruleName, fullWidth: true },
                    { label: "Target Type", value: viewingRule.targetType },
                    { label: "Target Ref", value: viewingRule.targetRef, mono: true },
                    { label: "Condition", value: `${viewingRule.operator} ${viewingRule.thresholdValue}`, mono: true },
                    { label: "Escalation", value: `${viewingRule.escalationRole} after ${viewingRule.escalateAfterWorkingDays} working days` },
                    { label: "Notify Roles", value: viewingRule.notifyRoles.join(", ") },
                    { label: "Status", value: viewingRule.isActive ? "ACTIVE" : "PAUSED" },
                  ],
                },
              ]
            : []
        }
        notesTitle="Notification Message Template"
        notes={viewingRule?.messageTemplate}
      />
    </div>
  );
}
