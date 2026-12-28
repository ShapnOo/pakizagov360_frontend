import { useState } from "react";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  GitBranch,
  Hash,
  Plug,
  Save,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/DataTable";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { useCspDb } from "../../hooks/useCspDb";
import { appendCspAuditLog, updateCspDb } from "../../services/mockCspDb";
import type { CspAuditLog } from "../../types/cspTypes";

export type CspSettingsMode =
  | "SERVICE_AREA"
  | "USERS_ROLES"
  | "WORKFLOW"
  | "SLA_ESCALATION"
  | "NUMBERING"
  | "NOTIFICATION_TEMPLATES"
  | "INTEGRATIONS"
  | "AUDIT_LOG";

const META: Record<CspSettingsMode, { en: string; bn: string }> = {
  SERVICE_AREA: { en: "Office & Service Area", bn: "অফিস ও সেবা এলাকা" },
  USERS_ROLES: { en: "Users & Roles", bn: "ব্যবহারকারী ও রোল" },
  WORKFLOW: { en: "Workflow & Approval Chain", bn: "ওয়ার্কফ্লো ও অনুমোদন ক্রম" },
  SLA_ESCALATION: { en: "SLA & Escalation", bn: "SLA ও এসকেলেশন" },
  NUMBERING: { en: "Numbering Setup", bn: "নম্বর বিন্যাস সেটআপ" },
  NOTIFICATION_TEMPLATES: {
    en: "Notification Templates",
    bn: "বিজ্ঞপ্তি টেমপ্লেট",
  },
  INTEGRATIONS: {
    en: "Integrations (Mock Console)",
    bn: "ইন্টিগ্রেশন (একপে / এনআইডি)",
  },
  AUDIT_LOG: { en: "Audit Log", bn: "অডিট লগ" },
};

const ROLE_CAPS = [
  { role: "SUPER_ADMIN", caps: "Full admin, settings, workflow, certificates, audit" },
  { role: "ADMIN", caps: "Service catalogue, numbering, integrations, notices" },
  { role: "REG", caps: "Counter intake, payment collection, ack slips" },
  { role: "DA", caps: "Document verification, query drafting, desk processing" },
  { role: "SO", caps: "Inspection assignment, recommendations, queue supervision" },
  { role: "AUTH", caps: "Final approval, rejection, certificate issue & revocation" },
  { role: "AUD", caps: "Read-only inspection of all queues, payments & audit log" },
];

const WORKFLOW_STAGES = [
  "Submitted",
  "Payment Pending",
  "Under Verification",
  "Query Sent (SLA Paused)",
  "Inspection",
  "Demand Note",
  "Awaiting Approval",
  "Approved",
  "Certificate Issued",
];

interface CspSettingsPageProps {
  mode: CspSettingsMode;
  onNavigate: (to: string) => void;
}

export function CspSettingsPage({ mode, onNavigate }: CspSettingsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const isAdmin = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
  const canViewAudit =
    isAdmin || activeRole === "AUTH" || activeRole === "AUD";
  const { db } = useCspDb();
  const meta = META[mode];

  // Controlled editable copies
  const [defaultLang, setDefaultLang] = useState<"en" | "bn">(
    db.settings.defaultCitizenLang,
  );
  const [hideOfficer, setHideOfficer] = useState(
    db.settings.hideOfficerNameOnCitizenTrack,
  );
  const [trackingPrefix, setTrackingPrefix] = useState(
    db.settings.trackingPrefix,
  );
  const [certPrefix, setCertPrefix] = useState(db.settings.certificatePrefix);
  const [warnPct, setWarnPct] = useState(db.settings.escalationWarnPercent);
  const [overduePct, setOverduePct] = useState(
    db.settings.escalationOverduePercent,
  );
  const [headPct, setHeadPct] = useState(db.settings.escalationHeadPercent);
  const [editTplId, setEditTplId] = useState<string | null>(null);
  const [editTplBody, setEditTplBody] = useState("");

  if (mode === "AUDIT_LOG" && !canViewAudit) {
    return (
      <div className="rounded-xl bg-card border border-destructive/30 p-8 max-w-xl mx-auto mt-10 text-center space-y-3 shadow-xs">
        <ShieldCheck className="size-8 text-destructive mx-auto" />
        <h2 className="text-base font-extrabold">Access Restricted</h2>
        <p className="text-xs text-muted-foreground">
          Audit Log is restricted to Super Admin, Admin, Approving Authority, and Auditor roles.
        </p>
        <button
          type="button"
          onClick={() => onNavigate("/citizen-services/dashboard")}
          className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (mode !== "AUDIT_LOG" && !isAdmin) {
    return (
      <div className="rounded-xl bg-card border border-destructive/30 p-8 max-w-xl mx-auto mt-10 text-center space-y-3 shadow-xs">
        <ShieldCheck className="size-8 text-destructive mx-auto" />
        <h2 className="text-base font-extrabold">Access Restricted</h2>
        <p className="text-xs text-muted-foreground">
          Citizen Services Settings are restricted to Super Admin and Office Admin roles. Current role: {profile.labelEn}.
        </p>
        <button
          type="button"
          onClick={() => onNavigate("/citizen-services/dashboard")}
          className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const handleSaveServiceArea = async () => {
    const ok = await confirm({ title: "Save service area & portal preferences?", confirmLabel: "Yes, Save" });
    if (!ok) return;
    updateCspDb((curr) =>
      appendCspAuditLog(
        {
          ...curr,
          settings: {
            ...curr.settings,
            defaultCitizenLang: defaultLang,
            hideOfficerNameOnCitizenTrack: hideOfficer,
          },
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "SETTINGS_UPDATED",
          entityType: "SETTINGS",
          entityRef: "SERVICE_AREA",
          summary: `Updated portal default language (${defaultLang}) & privacy flag.`,
        },
      ),
    );
    toast.success("Service area & portal preferences saved.");
  };

  const handleSaveSla = async () => {
    const ok = await confirm({ title: "Save SLA escalation thresholds?", confirmLabel: "Yes, Save" });
    if (!ok) return;
    updateCspDb((curr) =>
      appendCspAuditLog(
        {
          ...curr,
          settings: {
            ...curr.settings,
            escalationWarnPercent: Number(warnPct),
            escalationOverduePercent: Number(overduePct),
            escalationHeadPercent: Number(headPct),
          },
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "SLA_UPDATED",
          entityType: "SETTINGS",
          entityRef: "SLA",
          summary: `Updated escalation thresholds (${warnPct}/${overduePct}/${headPct}%).`,
        },
      ),
    );
    toast.success("SLA escalation thresholds saved.");
  };

  const handleSaveNumbering = () => {
    if (!trackingPrefix.trim() || !certPrefix.trim()) {
      toast.error("Prefixes cannot be empty.");
      return;
    }
    updateCspDb((curr) =>
      appendCspAuditLog(
        {
          ...curr,
          settings: {
            ...curr.settings,
            trackingPrefix: trackingPrefix.trim().toUpperCase(),
            certificatePrefix: certPrefix.trim().toUpperCase(),
          },
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "NUMBERING_UPDATED",
          entityType: "SETTINGS",
          entityRef: "NUMBERING",
          summary: `Updated prefixes (${trackingPrefix.trim()} / ${certPrefix.trim()}).`,
        },
      ),
    );
    toast.success("Numbering configuration saved.");
  };

  const toggleIntegration = (key: keyof typeof db.settings.integrations) => {
    updateCspDb((curr) =>
      appendCspAuditLog(
        {
          ...curr,
          settings: {
            ...curr.settings,
            integrations: {
              ...curr.settings.integrations,
              [key]: !curr.settings.integrations[key],
            },
          },
        },
        {
          actorName: profile.nameEn,
          actorRole: activeRole,
          action: "INTEGRATION_TOGGLED",
          entityType: "INTEGRATION",
          entityRef: key,
          summary: `Toggled mock integration ${key}.`,
        },
      ),
    );
    toast.success(`Updated ${key} mock connector.`);
  };

  const auditCols: DataTableColumn<CspAuditLog>[] = [
    {
      key: "time",
      label: "Timestamp",
      accessor: (l) => l.timestamp,
      render: (l) => (
        <span className="tabular-nums text-[11px] text-muted-foreground">
          {l.timestamp.slice(0, 16).replace("T", " ")}
        </span>
      ),
    },
    {
      key: "actor",
      label: "Actor",
      accessor: (l) => `${l.actorName} ${l.actorRole}`,
      render: (l) => (
        <div>
          <div className="font-semibold text-xs">{l.actorName}</div>
          <div className="text-[10.5px] text-muted-foreground">{l.actorRole}</div>
        </div>
      ),
    },
    {
      key: "action",
      label: "Action",
      accessor: (l) => l.action,
      render: (l) => (
        <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[10px] font-bold">
          {l.action}
        </span>
      ),
    },
    {
      key: "ref",
      label: "Reference",
      accessor: (l) => l.entityRef,
      render: (l) => <span className="font-mono text-xs">{l.entityRef}</span>,
    },
    {
      key: "summary",
      label: "Summary",
      accessor: (l) => l.summary,
      render: (l) => <span className="text-xs text-muted-foreground">{l.summary}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "নাগরিক সেবা" : "Citizen Services" },
          { label: isBn ? "সেটিংস ও অ্যাডমিন" : "Settings & Admin" },
          { label: isBn ? meta.bn : meta.en },
        ]}
      />

      {mode === "SERVICE_AREA" && (
        <div className="max-w-2xl rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
          <FormSelect
            label="Default Citizen Portal Language"
            value={defaultLang}
            onChange={(e) => setDefaultLang(e.target.value as "en" | "bn")}
            options={[
              { value: "en", label: "English (Default)" },
              { value: "bn", label: "বাংলা (Bangla)" },
            ]}
          />
          <label className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer p-3 rounded-lg border border-border bg-muted/20">
            <input
              type="checkbox"
              checked={hideOfficer}
              onChange={(e) => setHideOfficer(e.target.checked)}
              className="size-4 accent-primary"
            />
            <span>Hide handling officer names on public Citizen Track screen</span>
          </label>
          <button
            type="button"
            onClick={handleSaveServiceArea}
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="size-3.5" />
            Save Preferences
          </button>
        </div>
      )}

      {mode === "USERS_ROLES" && (
        <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <Users className="size-4 text-primary" />
            Citizen Services Role Capabilities
          </div>
          <div className="divide-y divide-border">
            {ROLE_CAPS.map((r) => (
              <div
                key={r.role}
                className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-mono font-bold">
                  {r.role}
                </span>
                <span className="text-muted-foreground">{r.caps}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === "WORKFLOW" && (
        <div className="rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <GitBranch className="size-4 text-primary" />
            Standard Application Lifecycle & e-Office Bridge
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {WORKFLOW_STAGES.map((stage, i) => (
              <div key={stage} className="flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-lg border border-border bg-muted/30 text-xs font-bold text-foreground">
                  {i + 1}. {stage}
                </span>
                {i < WORKFLOW_STAGES.length - 1 && (
                  <ArrowRight className="size-3.5 text-muted-foreground" />
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground pt-2 border-t border-border">
            Every submitted citizen application automatically bridges into Module 01 (<code className="text-primary">e-Office</code>) as a linked <code className="text-primary">CITIZEN</code> Dak entry inside localStorage mock DB.
          </p>
        </div>
      )}

      {mode === "SLA_ESCALATION" && (
        <div className="max-w-2xl rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormInput
              label="Warning Threshold (%)"
              type="number"
              value={String(warnPct)}
              onChange={(e) => setWarnPct(Number(e.target.value))}
            />
            <FormInput
              label="Overdue Alert (%)"
              type="number"
              value={String(overduePct)}
              onChange={(e) => setOverduePct(Number(e.target.value))}
            />
            <FormInput
              label="Office Head Escalation (%)"
              type="number"
              value={String(headPct)}
              onChange={(e) => setHeadPct(Number(e.target.value))}
            />
          </div>
          <button
            type="button"
            onClick={handleSaveSla}
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="size-3.5" />
            Save SLA Thresholds
          </button>
        </div>
      )}

      {mode === "NUMBERING" && (
        <div className="max-w-2xl rounded-xl bg-card border border-border/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <Hash className="size-4 text-primary" />
            Tracking & Certificate Number Prefixes
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormInput
              label="Tracking Prefix"
              value={trackingPrefix}
              onChange={(e) => setTrackingPrefix(e.target.value)}
            />
            <FormInput
              label="Certificate Prefix"
              value={certPrefix}
              onChange={(e) => setCertPrefix(e.target.value)}
            />
          </div>
          <div className="rounded-lg bg-muted/30 border border-border p-3 text-xs space-y-1">
            <div>
              Next Tracking Preview:{" "}
              <strong className="font-mono text-primary">
                {trackingPrefix.toUpperCase()}-2026-
                {String(db.settings.nextTrackingSerial).padStart(5, "0")}
              </strong>
            </div>
            <div>
              Next Certificate Preview:{" "}
              <strong className="font-mono text-primary">
                {certPrefix.toUpperCase()}-2026-
                {String(db.settings.nextCertificateSerial).padStart(5, "0")}
              </strong>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveNumbering}
            className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="size-3.5" />
            Save Prefixes
          </button>
        </div>
      )}

      {mode === "NOTIFICATION_TEMPLATES" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.notificationTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-xl bg-card border border-border/80 p-4 shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <Bell className="size-3.5 text-primary" />
                  {tpl.name}
                </div>
                <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold">
                  {tpl.channel} • {tpl.language.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {tpl.body}
              </p>
              <div className="pt-2 border-t border-border flex items-center justify-between text-[11px]">
                <span className="font-mono text-muted-foreground">{tpl.event}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditTplId(tpl.id);
                      setEditTplBody(tpl.body);
                    }}
                    className="font-bold text-primary hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCspDb((curr) => ({
                        ...curr,
                        notificationTemplates: curr.notificationTemplates.map((x) =>
                          x.id === tpl.id ? { ...x, active: !x.active } : x,
                        ),
                      }))
                    }
                    className={`font-bold cursor-pointer ${
                      tpl.active ? "text-success" : "text-muted-foreground"
                    }`}
                  >
                    {tpl.active ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {mode === "INTEGRATIONS" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-info/30 bg-info/10 px-4 py-2.5 text-xs font-semibold text-foreground">
            Demo Mode: These toggles simulate external government gateway adapters locally (no live API calls).
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                ["ekPayEnabled", "ekPay Payment Gateway", "Online MFS, card & bank payments"],
                ["aChallanEnabled", "A-Challan (Treasury)", "Automated treasury challan validation"],
                ["porichoyEnabled", "Porichoy NID Verification", "Citizen identity check adapter"],
                ["dNothiBridgeEnabled", "e-Office / D-Nothi Bridge", "Auto-register submitted apps as Dak"],
                ["smsGatewayEnabled", "SMS / Email Gateway", "Automated status alerts & OTPs"],
              ] as const
            ).map(([key, title, desc]) => {
              const enabled = db.settings.integrations[key];
              return (
                <div
                  key={key}
                  className="rounded-xl bg-card border border-border/80 p-4 shadow-xs flex items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <Plug className="size-4 text-primary mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-foreground">
                        {title}
                      </div>
                      <div className="text-[11px] text-muted-foreground">{desc}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleIntegration(key)}
                    className={`h-8 px-3 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      enabled
                        ? "bg-success/15 text-success border border-success/25"
                        : "border border-border bg-card text-muted-foreground"
                    }`}
                  >
                    <CheckCircle2 className="size-3.5" />
                    {enabled ? "Connected (Mock)" : "Disabled"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {mode === "AUDIT_LOG" && (
        <DataTable
          data={db.auditLogs}
          columns={auditCols}
          searchPlaceholder="Search audit logs by actor, action, ref, or summary..."
          exportFilename="csp-audit-log"
        />
      )}

      <ViewModal
        open={Boolean(editTplId)}
        onOpenChange={(open) => !open && setEditTplId(null)}
        title="Edit Notification Template"
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditTplId(null)}
              className="h-9 px-4 rounded-lg border border-border text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!editTplId || editTplBody.trim().length < 5) {
                  toast.error("Template body must be at least 5 characters.");
                  return;
                }
                updateCspDb((curr) =>
                  appendCspAuditLog(
                    {
                      ...curr,
                      notificationTemplates: curr.notificationTemplates.map((t) =>
                        t.id === editTplId ? { ...t, body: editTplBody.trim() } : t,
                      ),
                    },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "TEMPLATE_UPDATED",
                      entityType: "TEMPLATE",
                      entityRef: editTplId,
                      summary: "Updated notification template text.",
                    },
                  ),
                );
                toast.success("Notification template saved.");
                setEditTplId(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Template
            </button>
          </div>
        }
      >
        <div className="space-y-2 text-xs">
          <FormTextarea
            label="Message Body"
            required
            value={editTplBody}
            onChange={(e) => setEditTplBody(e.target.value)}
            placeholder="Use placeholders like {{tracking_no}} or {{service_name}}"
          />
          <p className="text-[11px] text-muted-foreground">
            Available placeholders: <code>{"{{tracking_no}}"}</code>, <code>{"{{service_name}}"}</code>
          </p>
        </div>
      </ViewModal>
    </div>
  );
}
