import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { AdvancedFilterCard } from "@/components/shared/filter-card/AdvancedFilterCard";
import { DataTable } from "@/components/shared/data-table/DataTable";
import { DataTableRowActions } from "@/components/shared/data-table/DataTableRowActions";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import {
  E_OFFICE_PERMISSION_LIST,
  ROLE_PERMISSION_MATRIX,
} from "@/lib/permissions/roleMatrix";
import { PRIORITY_SLA_DAYS } from "@/modules/e-office/constants/eOfficeConstants";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { appendAuditLog, updateMockDb } from "@/modules/e-office/services/mockDb";
import { formatNothiNumber } from "@/modules/e-office/utils/nothiNumberGenerator";
import type { AuditLog, OrganogramNode, PostHolder } from "@/modules/e-office/types/eOfficeTypes";
import { DEMO_ROLE_PROFILES, useAppStore, type EOfficeRole } from "@/stores/useAppStore";

export type SettingsMode =
  | "ORGANOGRAM"
  | "USERS"
  | "ROLES"
  | "WORKFLOW"
  | "NUMBERING"
  | "LETTERHEAD"
  | "D_NOTHI"
  | "AUDIT_LOG";

const MODE_META: Record<SettingsMode, { en: string; bn: string }> = {
  ORGANOGRAM: { en: "Office & Organogram", bn: "অফিস ও অর্গানোগ্রাম" },
  USERS: { en: "Users & Designations", bn: "ব্যবহারকারী ও পদবি" },
  ROLES: { en: "Roles & Permissions", bn: "রোল ও অনুমতি" },
  WORKFLOW: { en: "Workflow & Remarks Setup", bn: "ওয়ার্কফ্লো ও সিদ্ধান্তবাক্য" },
  NUMBERING: { en: "22-Digit Numbering Setup", bn: "২২-ডিজিট নথি ও স্মারক নম্বর" },
  LETTERHEAD: { en: "Letterhead, Seal & Signature", bn: "প্যাড, সিল ও স্বাক্ষর" },
  D_NOTHI: { en: "D-Nothi Integration", bn: "ডি-নথি ইন্টিগ্রেশন" },
  AUDIT_LOG: { en: "Audit Log", bn: "অডিট লগ" },
};

const ROLE_COLS: EOfficeRole[] = ["SUPER_ADMIN", "ADMIN", "AUTH", "SO", "DA", "REG", "AUD"];

interface SettingsPageProps {
  mode: SettingsMode;
  onNavigate: (to: string) => void;
}

export function SettingsPage({ mode, onNavigate }: SettingsPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();

  const [viewingUser, setViewingUser] = useState<PostHolder | null>(null);
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<PostHolder | null>(null);
  const [uNameEn, setUNameEn] = useState("");
  const [uNameBn, setUNameBn] = useState("");
  const [uDesigEn, setUDesigEn] = useState("");
  const [uDesigBn, setUDesigBn] = useState("");
  const [uSectionId, setUSectionId] = useState("");
  const [uRole, setURole] = useState<EOfficeRole>("SO");
  const [uEmail, setUEmail] = useState("");
  const [uEmpId, setUEmpId] = useState("");
  const [uGrade, setUGrade] = useState("");
  const [uSupervisorId, setUSupervisorId] = useState("");
  const [transferUser, setTransferUser] = useState<PostHolder | null>(null);
  const [transferSectionId, setTransferSectionId] = useState("");
  const [transferOrderNo, setTransferOrderNo] = useState("");
  const [transferEffectiveDate, setTransferEffectiveDate] = useState("");
  const [handoverToPostId, setHandoverToPostId] = useState("");
  const [viewingAudit, setViewingAudit] = useState<AuditLog | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [addOrgOpen, setAddOrgOpen] = useState(false);
  const [orgNameEn, setOrgNameEn] = useState("");
  const [orgCode, setOrgCode] = useState("29");

  const [newRemarkEn, setNewRemarkEn] = useState("");
  const [newRemarkBn, setNewRemarkBn] = useState("");

  const [numCfg, setNumCfg] = useState(db.numbering);
  const [retYears, setRetYears] = useState(
    db.retentionYears || { CLASS_A: null, CLASS_B: 12, CLASS_C: 5, CLASS_D: 3 },
  );
  const [chains, setChains] = useState(
    db.approvalChains || [
      {
        id: "chain-std",
        nameEn: "Standard Channel of Submission",
        nameBn: "সাধারণ উপস্থাপন ক্রম",
        isDefault: true,
        steps: [
          { order: 1, postId: "post-da-1", roleLabel: "Initiator / Dealing Assistant", canApprove: false },
          { order: 2, postId: "post-so-1", roleLabel: "Reviewer / Section Officer", canApprove: false },
          { order: 3, postId: "post-js", roleLabel: "Approving Authority (JS)", canApprove: true },
        ],
      },
    ],
  );
  const [newStepPostId, setNewStepPostId] = useState("");
  const [newStepCanApprove, setNewStepCanApprove] = useState(false);
  const [dNothiMode, setDNothiMode] = useState<"INTEGRATE" | "STANDALONE">(db.dNothiConfig.mode);
  const [dNothiEndpoint, setDNothiEndpoint] = useState(db.dNothiConfig.endpoint);
  const [testingConn, setTestingConn] = useState(false);
  const [sealPreview, setSealPreview] = useState<string | null>(null);
  const [sigPreview, setSigPreview] = useState<string | null>(null);
  const [lhMinistryEn, setLhMinistryEn] = useState(
    db.letterhead?.ministryEn || "Ministry of Public Administration",
  );
  const [lhWingEn, setLhWingEn] = useState(db.letterhead?.wingEn || "Administration Wing");
  const [lhMinistryBn, setLhMinistryBn] = useState(
    db.letterhead?.ministryBn || "জনপ্রশাসন মন্ত্রণালয়",
  );
  const [lhWingBn, setLhWingBn] = useState(db.letterhead?.wingBn || "প্রশাসন অনুবিভাগ");

  const meta = MODE_META[mode];

  const handleAddOrg = () => {
    if (activeRole !== "SUPER_ADMIN" && activeRole !== "ADMIN") {
      toast.error(isBn ? "শুধুমাত্র অ্যাডমিন শাখা যোগ করতে পারবেন।" : "Permission denied: only Admin can add sections.");
      return;
    }
    if (!orgNameEn.trim()) return;
    const node: OrganogramNode = {
      id: `sec-${Date.now()}`,
      parentId: "wing-admin",
      level: "SECTION",
      codeSegment: orgCode.padStart(2, "0").slice(0, 2),
      nameEn: orgNameEn.trim(),
      nameBn: orgNameEn.trim(),
    };
    updateMockDb((curr) =>
      appendAuditLog(
        { ...curr, organogram: [...curr.organogram, node] },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "ORGANOGRAM_UPDATED",
          entityType: "SETTINGS",
          entityRef: node.codeSegment,
          summary: `Added section ${node.nameEn} (${node.codeSegment}).`,
        },
      ),
    );
    toast.success(isBn ? "নতুন শাখা যোগ হয়েছে।" : "Section added to organogram.");
    setOrgNameEn("");
    setAddOrgOpen(false);
  };

  const handleAddRemark = () => {
    if (activeRole !== "SUPER_ADMIN" && activeRole !== "ADMIN") {
      toast.error(isBn ? "শুধুমাত্র অ্যাডমিন সিদ্ধান্তবাক্য যোগ করতে পারবেন।" : "Permission denied: only Admin can modify canned remarks.");
      return;
    }
    if (!newRemarkEn.trim()) return;
    const item = {
      id: `r-${Date.now()}`,
      en: newRemarkEn.trim(),
      bn: newRemarkBn.trim() || newRemarkEn.trim(),
    };
    updateMockDb((curr) => ({ ...curr, cannedRemarks: [...curr.cannedRemarks, item] }));
    setNewRemarkEn("");
    setNewRemarkBn("");
    toast.success(isBn ? "সিদ্ধান্তবাক্য যোগ হয়েছে।" : "Canned remark added.");
  };

  const handleRemoveRemark = async (id: string) => {
    if (activeRole !== "SUPER_ADMIN" && activeRole !== "ADMIN") {
      toast.error(isBn ? "শুধুমাত্র অ্যাডমিন সিদ্ধান্তবাক্য মুছতে পারবেন।" : "Permission denied: only Admin can modify canned remarks.");
      return;
    }
    const ok = await confirm({ title: "Delete this canned remark?", confirmLabel: "Yes, Delete", variant: "destructive" });
    if (!ok) return;
    updateMockDb((curr) => ({
      ...curr,
      cannedRemarks: curr.cannedRemarks.filter((r) => r.id !== id),
    }));
  };

  const handleSaveNumbering = async () => {
    if (activeRole !== "SUPER_ADMIN" && activeRole !== "ADMIN") {
      toast.error(isBn ? "শুধুমাত্র অ্যাডমিন নম্বর সেটআপ পরিবর্তন করতে পারবেন।" : "Permission denied: only Admin can update numbering configuration.");
      return;
    }
    if (!/^\d{2}$/.test(numCfg.ministryCode.trim())) {
      toast.error(isBn ? "মন্ত্রণালয় কোড অবশ্যই ২ সংখ্যার হতে হবে।" : "Ministry Code must be exactly 2 digits.");
      return;
    }
    if (!/^\d{2}$/.test(numCfg.directorateCode.trim())) {
      toast.error(isBn ? "অধিদপ্তর কোড অবশ্যই ২ সংখ্যার হতে হবে।" : "Directorate Code must be exactly 2 digits.");
      return;
    }
    if (!/^\d{4}$/.test(numCfg.geoCode.trim())) {
      toast.error(isBn ? "জিও কোড অবশ্যই ৪ সংখ্যার হতে হবে।" : "GEO Code must be exactly 4 digits.");
      return;
    }
    const ok = await confirm({ title: "Save numbering configuration?", confirmLabel: "Yes, Save" });
    if (!ok) return;
    if (!/^\d{3}$/.test(numCfg.subOfficeCode.trim())) {
      toast.error(isBn ? "দপ্তর কোড অবশ্যই ৩ সংখ্যার হতে হবে।" : "Sub-Office Code must be exactly 3 digits.");
      return;
    }
    updateMockDb((curr) =>
      appendAuditLog(
        { ...curr, numbering: numCfg },
        {
          actorUserId: profile.userId,
          actorPostId: profile.postId,
          actorName: profile.nameEn,
          actorDesignation: profile.designationEn,
          action: "NUMBERING_UPDATED",
          entityType: "SETTINGS",
          entityRef: "22-DIGIT",
          summary: `Updated numbering prefix ${numCfg.ministryCode}.${numCfg.directorateCode}.${numCfg.geoCode}.${numCfg.subOfficeCode}.`,
        },
      ),
    );
    toast.success(isBn ? "নম্বর সেটআপ সংরক্ষিত হয়েছে।" : "22-digit numbering configuration saved.");
  };

  const handleTestDNothi = () => {
    if (activeRole !== "SUPER_ADMIN" && activeRole !== "ADMIN") {
      toast.error(
        isBn
          ? "শুধুমাত্র অ্যাডমিন ডি-নথি সেটিংস পরিবর্তন করতে পারবেন।"
          : "Permission denied: only Admin can update D-Nothi settings.",
      );
      return;
    }
    const trimmedUrl = dNothiEndpoint.trim();
    if (dNothiMode === "INTEGRATE" && !/^https?:\/\/\S+$/i.test(trimmedUrl)) {
      toast.error(
        isBn
          ? "সঠিক HTTP/HTTPS API গেটওয়ে URL দিন।"
          : "Please enter a valid http:// or https:// API gateway URL.",
      );
      return;
    }
    setTestingConn(true);
    window.setTimeout(() => {
      setTestingConn(false);
      updateMockDb((curr) => ({
        ...curr,
        dNothiConfig: {
          ...curr.dNothiConfig,
          mode: dNothiMode,
          endpoint: trimmedUrl,
        },
      }));
      toast.success(
        isBn
          ? "ডি-নথি কনফিগারেশন যাচাই হয়েছে (মক — কোনো লাইভ সিঙ্ক হয়নি)।"
          : "D-Nothi configuration checked (mock only — no live sync performed).",
      );
    }, 450);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ই-অফিস" : "e-Office", onClick: () => onNavigate("/e-office/dashboard") },
          { label: isBn ? "সেটিংস" : "Settings & Admin" },
          { label: isBn ? meta.bn : meta.en },
        ]}
        primaryAction={
          mode === "ORGANOGRAM" && (activeRole === "SUPER_ADMIN" || activeRole === "ADMIN")
            ? { label: isBn ? "নতুন শাখা" : "Add Section", icon: Plus, onClick: () => setAddOrgOpen(true) }
            : mode === "USERS" && (activeRole === "SUPER_ADMIN" || activeRole === "ADMIN")
              ? {
                  label: isBn ? "নতুন কর্মকর্তা" : "Add Officer",
                  icon: Plus,
                  onClick: () => {
                    setEditingUser(null);
                    setUNameEn("");
                    setUNameBn("");
                    setUDesigEn("");
                    setUDesigBn("");
                    setUSectionId("");
                    setURole("SO");
                    setUEmail("");
                    setUEmpId("");
                    setUGrade("");
                    setUSupervisorId("");
                    setUserFormOpen(true);
                  },
                }
              : undefined
        }
      />

      {mode === "ORGANOGRAM" && (
        <DataTable
          columns={[
            { key: "code", label: "Code", accessor: (o) => o.codeSegment, render: (o) => <span className="font-extrabold text-primary tabular-nums">{o.codeSegment}</span> },
            { key: "level", label: "Level", accessor: (o) => o.level, render: (o) => <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">{o.level}</span> },
            { key: "name", label: isBn ? "নাম" : "Office / Section Name", accessor: (o) => o.nameEn, render: (o) => <span className="font-bold text-foreground">{isBn ? o.nameBn : o.nameEn}</span> },
          ]}
          data={db.organogram}
          exportFilename="organogram"
        />
      )}

      {mode === "USERS" && (() => {
        const filteredUsers = db.postHolders
          .filter((u) => {
            if (filters.role && u.role !== filters.role) return false;
            if (filters.sectionId && u.sectionId !== filters.sectionId) return false;
            return true;
          })
          .map((p) => ({ ...p, id: p.postId }));

        return (
        <>
          <AdvancedFilterCard
            title={isBn ? "ফিল্টার" : "Filter Officers"}
            allLabel={isBn ? "সকল" : "All"}
            resetLabel={isBn ? "রিসেট" : "Clear all"}
            values={filters}
            totalCount={db.postHolders.length}
            filteredCount={filteredUsers.length}
            onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => setFilters({})}
            defaultOpen={false}
            fields={[
              {
                key: "role",
                label: "Role",
                type: "select",
                options: ROLE_COLS.map((r) => ({ value: r, label: r })),
              },
              {
                key: "sectionId",
                label: isBn ? "শাখা" : "Section",
                type: "select",
                options: db.organogram
                  .filter((o) => o.level === "SECTION")
                  .map((o) => ({ value: o.id, label: isBn ? o.nameBn : o.nameEn })),
              },
            ]}
          />
          <DataTable
            columns={[
              { key: "name", label: isBn ? "নাম" : "Officer Name", accessor: (u) => u.nameEn, render: (u) => <span className="font-bold text-foreground">{isBn ? u.nameBn : u.nameEn}</span> },
              { key: "designation", label: isBn ? "পদবি" : "Designation", accessor: (u) => u.designationEn, render: (u) => <span>{isBn ? u.designationBn : u.designationEn}</span> },
              { key: "section", label: isBn ? "শাখা" : "Section", accessor: (u) => u.sectionNameEn, render: (u) => <span className="text-muted-foreground">{isBn ? u.sectionNameBn : u.sectionNameEn}</span> },
              { key: "role", label: "Role", accessor: (u) => u.role, render: (u) => <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold">{u.role}</span> },
              { key: "email", label: "Email", accessor: (u) => u.email, render: (u) => <span className="text-muted-foreground">{u.email}</span> },
            ]}
            data={filteredUsers}
            exportFilename="users-designations"
            onRowClick={(u) => setViewingUser(u)}
            rowActions={(u) => (
              <DataTableRowActions
                primary={{ label: "View", icon: Eye, onClick: () => setViewingUser(u) }}
              />
            )}
          />
          <ViewModal
            open={Boolean(viewingUser)}
            onOpenChange={(o) => !o && setViewingUser(null)}
            title={viewingUser ? (isBn ? viewingUser.nameBn : viewingUser.nameEn) : ""}
            subtitle={viewingUser ? (isBn ? viewingUser.designationBn : viewingUser.designationEn) : undefined}
            size="lg"
            footer={
              viewingUser && (activeRole === "SUPER_ADMIN" || activeRole === "ADMIN") ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setTransferUser(viewingUser);
                      setTransferSectionId(viewingUser.sectionId);
                      setHandoverToPostId("");
                      setViewingUser(null);
                    }}
                    className="h-9 px-3.5 rounded-lg border border-amber-500/35 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 text-xs font-bold cursor-pointer"
                  >
                    {isBn ? "বদলি / দায়িত্ব হস্তান্তর" : "Transfer / Handover"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUser(viewingUser);
                      setUNameEn(viewingUser.nameEn);
                      setUNameBn(viewingUser.nameBn);
                      setUDesigEn(viewingUser.designationEn);
                      setUDesigBn(viewingUser.designationBn);
                      setUSectionId(viewingUser.sectionId);
                      setURole(viewingUser.role);
                      setUEmail(viewingUser.email);
                      setUEmpId(viewingUser.employeeId || "");
                      setUGrade(viewingUser.grade || "");
                      setUSupervisorId(viewingUser.supervisorPostId || "");
                      setViewingUser(null);
                      setUserFormOpen(true);
                    }}
                    className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
                  >
                    {isBn ? "সম্পাদনা করুন" : "Edit Officer"}
                  </button>
                </>
              ) : undefined
            }
          >
            {viewingUser && (() => {
              const openNothis = db.nothis.filter((n) => n.currentHolderPostId === viewingUser.postId && n.status !== "CLOSED" && n.status !== "ARCHIVED").length;
              const openDaks = db.daks.filter((d) => d.assignedPostId === viewingUser.postId && d.status !== "CLOSED" && d.status !== "NO_ACTION").length;
              const pendingTasks = db.actionPoints.filter((a) => a.responsiblePostId === viewingUser.postId && a.status !== "COMPLETED").length;
              const delegations = db.delegations.filter((d) => d.active && (d.fromPostId === viewingUser.postId || d.toUserId === viewingUser.userId)).length;
              const permCount = E_OFFICE_PERMISSION_LIST.filter((pm) => ROLE_PERMISSION_MATRIX[viewingUser.role][pm.key] !== "NONE").length;
              return (
                <div className="space-y-4 text-xs">
                  <div className="rounded-lg bg-muted/30 border border-border/75 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Post ID</span><strong className="tabular-nums">{viewingUser.postId}</strong></div>
                    <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Role</span><strong className="text-primary">{viewingUser.role}</strong></div>
                    <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Permissions</span><strong className="tabular-nums">{permCount} / {E_OFFICE_PERMISSION_LIST.length}</strong></div>
                    <div className="col-span-2"><span className="text-[10px] uppercase font-bold text-muted-foreground block">Section</span><strong>{isBn ? viewingUser.sectionNameBn : viewingUser.sectionNameEn}</strong></div>
                    <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Active Delegations</span><strong className="tabular-nums">{delegations}</strong></div>
                    <div className="col-span-full"><span className="text-[10px] uppercase font-bold text-muted-foreground block">Official Email</span><strong>{viewingUser.email}</strong></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-primary tabular-nums">{openNothis}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Open Nothis</div></div>
                    <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-amber-600 tabular-nums">{openDaks}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Open Daks</div></div>
                    <div className="rounded-lg bg-card border border-border/75 p-3"><div className="text-base font-extrabold text-rose-600 tabular-nums">{pendingTasks}</div><div className="text-[10px] uppercase font-bold text-muted-foreground">Pending Tasks</div></div>
                  </div>
                </div>
              );
            })()}
          </ViewModal>
        </>
        );
      })()}

      {mode === "ROLES" && (
        <div className="space-y-4">
        <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/45 border-b border-border/70 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">{isBn ? "অনুমতি (Permission)" : "Feature Permission"}</th>
                {ROLE_COLS.map((r) => (
                  <th key={r} className="px-3 py-3 text-center">{r}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {E_OFFICE_PERMISSION_LIST.map((perm) => (
                <tr key={perm.key} className="even:bg-muted/20">
                  <td className="px-4 py-2.5 font-semibold text-foreground">
                    {isBn ? perm.labelBn : perm.labelEn}
                    <span className="block text-[9.5px] text-muted-foreground font-mono">{perm.key}</span>
                  </td>
                  {ROLE_COLS.map((r) => {
                    const key = `${r}:${perm.key}`;
                    const override = db.rolePermissions?.[r]?.find((x) => x.startsWith(`${perm.key}:`))?.split(":")[1];
                    const access = override || ROLE_PERMISSION_MATRIX[r][perm.key];
                    const cls =
                      access === "FULL"
                        ? "bg-success/15 text-success"
                        : access === "LIMITED"
                          ? "bg-warning/15 text-amber-700 dark:text-warning"
                          : access === "READ"
                            ? "bg-info/15 text-info"
                            : "bg-muted text-muted-foreground";
                    const canToggle = activeRole === "SUPER_ADMIN" || activeRole === "ADMIN";
                    return (
                      <td key={key} className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          disabled={!canToggle}
                          title={canToggle ? "Click to cycle access level" : "Read-only"}
                          onClick={() => {
                            const order = ["FULL", "LIMITED", "READ", "NONE"];
                            const next = order[(order.indexOf(access) + 1) % order.length];
                            updateMockDb((curr) => {
                              const prevList = (curr.rolePermissions?.[r] || []).filter(
                                (x) => !x.startsWith(`${perm.key}:`),
                              );
                              return appendAuditLog(
                                {
                                  ...curr,
                                  rolePermissions: {
                                    ...curr.rolePermissions,
                                    [r]: [...prevList, `${perm.key}:${next}`],
                                  },
                                },
                                {
                                  actorUserId: profile.userId,
                                  actorPostId: profile.postId,
                                  actorName: profile.nameEn,
                                  actorDesignation: profile.designationEn,
                                  action: "ROLE_MATRIX_UPDATED",
                                  entityType: "SETTINGS",
                                  entityRef: `${r}.${perm.key}`,
                                  summary: `Changed ${r} permission ${perm.key} from ${access} to ${next}.`,
                                },
                              );
                            });
                            toast.success(`${r} • ${perm.key} → ${next}`);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold transition-opacity ${canToggle ? "cursor-pointer hover:opacity-80" : "cursor-default"} ${cls}`}
                        >
                          {access}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Editable Priority SLA Days */}
        <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                {isBn ? "অগ্রাধিকারভিত্তিক SLA সময়সীমা (দিন)" : "Configurable Priority SLA Days"}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {isBn
                  ? "ডাক ও নথির সময়সীমা গণনায় ব্যবহৃত কার্যদিবস।"
                  : "Default working-day targets used across Dak & Nothi SLA indicators."}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {(["TOP_PRIORITY", "IMMEDIATE", "URGENT", "ORDINARY"] as const).map((level) => {
              const fallback =
                level === "TOP_PRIORITY" ? 1 : level === "IMMEDIATE" ? 2 : level === "URGENT" ? 3 : 7;
              const val = db.prioritySlaDays?.[level] ?? fallback;
              return (
                <label key={level} className="rounded-lg bg-muted/25 border border-border/75 p-3 space-y-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    {level.replace(/_/g, " ")}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    disabled={activeRole !== "SUPER_ADMIN" && activeRole !== "ADMIN"}
                    value={val}
                    onChange={(e) => {
                      const days = Math.max(1, Math.min(60, Number(e.target.value) || fallback));
                      updateMockDb((curr) => ({
                        ...curr,
                        prioritySlaDays: {
                          TOP_PRIORITY: curr.prioritySlaDays?.TOP_PRIORITY ?? 1,
                          IMMEDIATE: curr.prioritySlaDays?.IMMEDIATE ?? 2,
                          URGENT: curr.prioritySlaDays?.URGENT ?? 3,
                          ORDINARY: curr.prioritySlaDays?.ORDINARY ?? 7,
                          [level]: days,
                        },
                      }));
                    }}
                    className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs font-extrabold tabular-nums text-foreground outline-none focus:border-primary disabled:opacity-60"
                  />
                </label>
              );
            })}
          </div>
        </div>
        </div>
      )}

      {mode === "WORKFLOW" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
              {isBn ? "অগ্রাধিকার ভিত্তিক SLA (দিন)" : "SLA Days per Priority"}
            </h3>
            <div className="divide-y divide-border/60 text-xs">
              {Object.entries(PRIORITY_SLA_DAYS).map(([k, days]) => (
                <div key={k} className="py-2.5 flex justify-between items-center">
                  <span className="font-bold text-foreground">{k.replace(/_/g, " ")}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-extrabold tabular-nums">
                    {days} {isBn ? "দিন" : "day(s)"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
              {isBn ? "সিদ্ধান্তের সংক্ষিপ্ত বাক্য" : "Canned Remarks"}
            </h3>
            <div className="space-y-2">
              {db.cannedRemarks.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted/35 border border-border/60 text-xs">
                  <span className="font-semibold text-foreground">{isBn ? r.bn : r.en}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRemark(r.id)}
                    className="size-6 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive grid place-items-center cursor-pointer"
                    aria-label="Remove"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              <input value={newRemarkEn} onChange={(e) => setNewRemarkEn(e.target.value)} placeholder="English remark..." className="h-9 px-3 rounded-lg bg-muted/30 border border-border text-xs outline-none focus:border-primary" />
              <input value={newRemarkBn} onChange={(e) => setNewRemarkBn(e.target.value)} placeholder="Bangla remark (optional)..." className="h-9 px-3 rounded-lg bg-muted/30 border border-border text-xs outline-none focus:border-primary" />
            </div>
            <button type="button" onClick={handleAddRemark} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <Plus className="size-3.5" />
              Add Remark
            </button>
          </div>

          <div className="lg:col-span-2 rounded-lg bg-card border border-border/80 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                  {isBn ? "নথি সংরক্ষণ মেয়াদ (Retention Periods)" : "Configurable Retention Periods (Classes A–D)"}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {isBn
                    ? "প্রোডাকশনের আগে মূল সচিবালয় নির্দেশমালা পিডিএফের সাথে মেয়াদ যাচাই করুন।"
                    : "Confirm statutory durations against the official Secretariat Instructions PDF before production."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (activeRole !== "SUPER_ADMIN" && activeRole !== "ADMIN") {
                    toast.error(isBn ? "শুধুমাত্র অ্যাডমিন সংরক্ষণ মেয়াদ পরিবর্তন করতে পারবেন।" : "Permission denied: only Admin can update retention years.");
                    return;
                  }
                  updateMockDb((curr) =>
                    appendAuditLog(
                      { ...curr, retentionYears: retYears },
                      {
                        actorUserId: profile.userId,
                        actorPostId: profile.postId,
                        actorName: profile.nameEn,
                        actorDesignation: profile.designationEn,
                        action: "RETENTION_CONFIG_UPDATED",
                        entityType: "SETTINGS",
                        entityRef: "RETENTION-A-D",
                        summary: `Updated retention years: B=${retYears.CLASS_B}y, C=${retYears.CLASS_C}y, D=${retYears.CLASS_D}y.`,
                      },
                    ),
                  );
                  toast.success(isBn ? "সংরক্ষণ মেয়াদ হালনাগাদ হয়েছে।" : "Retention durations saved.");
                }}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="size-3.5" />
                <span>{isBn ? "সংরক্ষণ" : "Save Retention"}</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-muted/30 border border-border/70 p-3">
                <span className="text-[10px] font-bold uppercase text-muted-foreground block">Class A</span>
                <strong className="text-foreground text-sm">{isBn ? "স্থায়ী" : "Permanent"}</strong>
              </div>
              <FormInput
                label="Class B (Years)"
                type="number"
                min={1}
                max={50}
                value={String(retYears.CLASS_B)}
                onChange={(e) => setRetYears((prev) => ({ ...prev, CLASS_B: Math.max(1, Number(e.target.value) || 1) }))}
              />
              <FormInput
                label="Class C (Years)"
                type="number"
                min={1}
                max={50}
                value={String(retYears.CLASS_C)}
                onChange={(e) => setRetYears((prev) => ({ ...prev, CLASS_C: Math.max(1, Number(e.target.value) || 1) }))}
              />
              <FormInput
                label="Class D (Years)"
                type="number"
                min={1}
                max={50}
                value={String(retYears.CLASS_D)}
                onChange={(e) => setRetYears((prev) => ({ ...prev, CLASS_D: Math.max(1, Number(e.target.value) || 1) }))}
              />
            </div>
          </div>

          <div className="lg:col-span-2 rounded-lg bg-card border border-border/80 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                  {isBn
                    ? "অনুমোদন ক্রম (Channel of Submission)"
                    : "Approval Chain / Channel of Submission"}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {isBn
                    ? "নথি ও পত্র অনুমোদনের নির্ধারিত ধাপসমূহ এবং চূড়ান্ত অনুমোদনকারী নির্ধারণ করুন।"
                    : "Configure ordered submission steps and approving authority for files and official letters."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const invalid = chains.find(
                    (ch) => ch.steps.length === 0 || !ch.steps.some((s) => s.canApprove),
                  );
                  if (invalid) {
                    toast.error(
                      isBn
                        ? `"${invalid.nameBn}" ক্রমে অন্তত একজন অনুমোদনকারী (Can Approve) থাকতে হবে।`
                        : `Chain "${invalid.nameEn}" must include at least one Approver (Can Approve) step.`,
                    );
                    return;
                  }
                  const hasDup = chains.find((ch) => {
                    const ids = ch.steps.map((s) => s.postId);
                    return new Set(ids).size !== ids.length;
                  });
                  if (hasDup) {
                    toast.error(
                      isBn
                        ? `"${hasDup.nameBn}" ক্রমে একই কর্মকর্তা দুবার থাকতে পারবেন না।`
                        : `Chain "${hasDup.nameEn}" contains duplicate officers.`,
                    );
                    return;
                  }
                  updateMockDb((curr) =>
                    appendAuditLog(
                      { ...curr, approvalChains: chains },
                      {
                        actorUserId: profile.userId,
                        actorPostId: profile.postId,
                        actorName: profile.nameEn,
                        actorDesignation: profile.designationEn,
                        action: "APPROVAL_CHAIN_UPDATED",
                        entityType: "SETTINGS",
                        entityRef: `${chains.length} chains`,
                        summary: `Saved ${chains.length} approval chain(s).`,
                      },
                    ),
                  );
                  toast.success(isBn ? "অনুমোদন ক্রম সংরক্ষিত হয়েছে।" : "Approval chains saved.");
                }}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="size-3.5" />
                <span>{isBn ? "ক্রম সংরক্ষণ" : "Save Chains"}</span>
              </button>
            </div>

            {chains.map((chain, cIdx) => (
              <div key={chain.id} className="rounded-lg border border-border/75 bg-muted/15 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-xs text-foreground">
                    {isBn ? chain.nameBn : chain.nameEn}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={chain.appliesTo || "ALL"}
                      onChange={(e) =>
                        setChains((prev) =>
                          prev.map((ch, idx) =>
                            idx === cIdx
                              ? { ...ch, appliesTo: e.target.value as "ALL" | "NOTHI" | "POTRO" | "URGENT" }
                              : ch,
                          ),
                        )
                      }
                      aria-label="Chain applies to"
                      className="h-7 px-2 rounded-md bg-card border border-border text-[10.5px] font-bold outline-none focus:border-primary"
                    >
                      <option value="ALL">{isBn ? "সব নথি ও পত্র" : "All Nothi & Potro"}</option>
                      <option value="NOTHI">{isBn ? "শুধু নথি" : "Nothi Only"}</option>
                      <option value="POTRO">{isBn ? "শুধু পত্র" : "Potro Only"}</option>
                      <option value="URGENT">{isBn ? "জরুরি / অতি জরুরি" : "Urgent / Top Priority"}</option>
                    </select>
                    {chain.isDefault && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-[#006A4E] dark:text-emerald-400 text-[10px] font-bold">
                        {isBn ? "ডিফল্ট ক্রম" : "Default"}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {chain.steps.map((step, sIdx) => {
                    const ph = db.postHolders.find((p) => p.postId === step.postId);
                    return (
                      <div key={`${step.postId}-${sIdx}`} className="inline-flex items-center gap-2">
                        <div className="rounded-lg bg-card border border-border px-3 py-2 text-[11px] flex items-center gap-2">
                          <span className="size-5 rounded-md bg-primary/10 text-primary font-extrabold text-[10px] flex items-center justify-center">
                            {step.order}
                          </span>
                          <div>
                            <div className="font-bold text-foreground">
                              {ph ? (isBn ? ph.nameBn : ph.nameEn) : step.postId}
                            </div>
                            <div className="text-[9.5px] text-muted-foreground">
                              {step.roleLabel}
                              {step.canApprove ? (isBn ? " • অনুমোদনকারী" : " • Approver") : ""}
                            </div>
                          </div>
                          {chain.steps.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove step"
                              onClick={() =>
                                setChains((prev) =>
                                  prev.map((ch, idx) =>
                                    idx === cIdx
                                      ? {
                                          ...ch,
                                          steps: ch.steps
                                            .filter((_, i) => i !== sIdx)
                                            .map((st, i) => ({ ...st, order: i + 1 })),
                                        }
                                      : ch,
                                  ),
                                )
                              }
                              className="size-5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive grid place-items-center cursor-pointer"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          )}
                        </div>
                        {sIdx < chain.steps.length - 1 && (
                          <span className="text-muted-foreground font-bold text-xs">→</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-border/60 flex flex-wrap items-center gap-2">
                  <select
                    value={newStepPostId}
                    onChange={(e) => setNewStepPostId(e.target.value)}
                    aria-label="Select officer for step"
                    className="h-8.5 px-2.5 rounded-lg bg-card border border-border text-xs font-semibold outline-none focus:border-primary"
                  >
                    <option value="">{isBn ? "পদ/কর্মকর্তা নির্বাচন..." : "Select post to add..."}</option>
                    {db.postHolders.map((p) => (
                      <option key={p.postId} value={p.postId}>
                        {isBn ? `${p.nameBn} (${p.designationBn})` : `${p.nameEn} (${p.designationEn})`}
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newStepCanApprove}
                      onChange={(e) => setNewStepCanApprove(e.target.checked)}
                      className="accent-primary"
                    />
                    <span>{isBn ? "অনুমোদন ক্ষমতা" : "Can Approve"}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newStepPostId) {
                        toast.error(isBn ? "কর্মকর্তা নির্বাচন করুন।" : "Select an officer first.");
                        return;
                      }
                      if (chain.steps.some((s) => s.postId === newStepPostId)) {
                        toast.error(isBn ? "এই কর্মকর্তা ইতোমধ্যে এই ক্রমে আছেন।" : "This officer is already in this chain.");
                        return;
                      }
                      const ph = db.postHolders.find((p) => p.postId === newStepPostId);
                      setChains((prev) =>
                        prev.map((ch, idx) =>
                          idx === cIdx
                            ? {
                                ...ch,
                                steps: [
                                  ...ch.steps,
                                  {
                                    order: ch.steps.length + 1,
                                    postId: newStepPostId,
                                    roleLabel: ph?.designationEn || "Reviewer",
                                    canApprove: newStepCanApprove,
                                  },
                                ],
                              }
                            : ch,
                        ),
                      );
                      setNewStepPostId("");
                      setNewStepCanApprove(false);
                    }}
                    className="h-8.5 px-3 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="size-3.5" />
                    <span>{isBn ? "ধাপ যোগ করুন" : "Add Step"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === "NUMBERING" && (
        <div className="rounded-2xl bg-card border border-border/80 p-6 shadow-xs space-y-5 max-w-3xl">
          <div className="rounded-xl bg-primary/8 border border-primary/20 p-4">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-primary">
              {isBn ? "লাইভ প্রিভিউ" : "Live 22-Digit Preview"}
            </div>
            <div className="text-xl font-extrabold text-primary tabular-nums mt-1">
              {formatNothiNumber(numCfg, "08", "04", numCfg.nextNothiSerial)}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FormInput label="Ministry (2d)" value={numCfg.ministryCode} onChange={(e) => setNumCfg({ ...numCfg, ministryCode: e.target.value })} />
            <FormInput label="Directorate (2d)" value={numCfg.directorateCode} onChange={(e) => setNumCfg({ ...numCfg, directorateCode: e.target.value })} />
            <FormInput label="GEO Code (4d)" value={numCfg.geoCode} onChange={(e) => setNumCfg({ ...numCfg, geoCode: e.target.value })} />
            <FormInput label="Sub Office (3d)" value={numCfg.subOfficeCode} onChange={(e) => setNumCfg({ ...numCfg, subOfficeCode: e.target.value })} />
          </div>

          <button type="button" onClick={handleSaveNumbering} className="h-10 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Save className="size-3.5" />
            Save Configuration
          </button>
        </div>
      )}

      {mode === "LETTERHEAD" && (
        <div className="space-y-4 max-w-3xl">
          <div className="rounded-lg bg-card border border-border/80 p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <FormInput label="Ministry / Division (EN)" value={lhMinistryEn} onChange={(e) => setLhMinistryEn(e.target.value)} />
            <FormInput label="Wing / Section (EN)" value={lhWingEn} onChange={(e) => setLhWingEn(e.target.value)} />
            <FormInput label="মন্ত্রণালয় / বিভাগ (BN)" value={lhMinistryBn} onChange={(e) => setLhMinistryBn(e.target.value)} />
            <FormInput label="অনুবিভাগ / শাখা (BN)" value={lhWingBn} onChange={(e) => setLhWingBn(e.target.value)} />
            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (activeRole !== "SUPER_ADMIN" && activeRole !== "ADMIN") {
                    toast.error(isBn ? "শুধুমাত্র অ্যাডমিন প্যাডের শিরোনাম পরিবর্তন করতে পারবেন।" : "Permission denied: only Admin can update letterhead.");
                    return;
                  }
                  if (!lhMinistryEn.trim() || !lhWingEn.trim()) {
                    toast.error(isBn ? "মন্ত্রণালয় ও শাখার নাম (EN) আবশ্যক।" : "Ministry and Wing name (EN) cannot be empty.");
                    return;
                  }
                  updateMockDb((curr) =>
                    appendAuditLog(
                      {
                        ...curr,
                        letterhead: {
                          ministryEn: lhMinistryEn.trim(),
                          wingEn: lhWingEn.trim(),
                          ministryBn: lhMinistryBn.trim(),
                          wingBn: lhWingBn.trim(),
                        },
                      },
                      {
                        actorUserId: profile.userId,
                        actorPostId: profile.postId,
                        actorName: profile.nameEn,
                        actorDesignation: profile.designationEn,
                        action: "LETTERHEAD_UPDATED",
                        entityType: "SETTINGS",
                        entityRef: "LETTERHEAD",
                        summary: `Updated letterhead to "${lhMinistryEn.trim()} • ${lhWingEn.trim()}".`,
                      },
                    ),
                  );
                  toast.success(
                    isBn
                      ? "প্যাডের শিরোনাম সংরক্ষিত হয়েছে — নতুন পত্রে প্রদর্শিত হবে।"
                      : "Letterhead saved — live A4 previews updated.",
                  );
                }}
                className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="size-3.5" />
                <span>{isBn ? "প্যাড সংরক্ষণ করুন" : "Save Letterhead"}</span>
              </button>
            </div>
          </div>
          <div className="rounded-lg bg-white text-slate-900 border border-slate-200 p-8 shadow-sm space-y-4 text-center">
            <img src="/images/bangladesh-gov-logo.png" alt="BD Gov" className="size-16 mx-auto object-contain" />
            <div className="text-base font-extrabold">
              {isBn ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার" : "Government of the People's Republic of Bangladesh"}
            </div>
            <div className="text-xs font-semibold text-slate-600">
              {isBn ? `${lhMinistryBn} • ${lhWingBn}` : `${lhMinistryEn} • ${lhWingEn}`}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-xs">
              <div className="rounded-lg border border-dashed border-slate-300 p-4 space-y-2">
                <div className="flex items-center justify-center gap-1.5 font-bold text-slate-700">
                  <span>{isBn ? "দাপ্তরিক সিল প্রিভিউ" : "Official Seal Preview"}</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold uppercase">
                    {isBn ? "শুধু প্রিভিউ" : "Preview only"}
                  </span>
                </div>
                {sealPreview ? (
                  <img src={sealPreview} alt="Seal preview" className="h-14 mx-auto object-contain" />
                ) : (
                  <div className="text-[11px] text-slate-400">{isBn ? "কোনো সিল আপলোড করা হয়নি" : "No seal image uploaded"}</div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  aria-label="Upload official seal"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setSealPreview(URL.createObjectURL(f));
                  }}
                  className="text-[10.5px] mx-auto block"
                />
              </div>
              <div className="rounded-lg border border-dashed border-slate-300 p-4 space-y-2">
                <div className="flex items-center justify-center gap-1.5 font-bold text-slate-700">
                  <span>{isBn ? "স্বাক্ষর প্রিভিউ (মক)" : "Soft Signature Preview"}</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold uppercase">
                    {isBn ? "শুধু প্রিভিউ" : "Preview only"}
                  </span>
                </div>
                {sigPreview ? (
                  <img src={sigPreview} alt="Signature preview" className="h-14 mx-auto object-contain" />
                ) : (
                  <div className="text-[11px] text-slate-400">{isBn ? "কোনো স্বাক্ষর আপলোড করা হয়নি" : "No signature image uploaded"}</div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  aria-label="Upload soft signature"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setSigPreview(URL.createObjectURL(f));
                  }}
                  className="text-[10.5px] mx-auto block"
                />
              </div>
            </div>
            <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
              <ShieldCheck className="size-3.5 text-[#006A4E]" />
              <span>
                {isBn
                  ? "ICT Act 2006 অনুযায়ী বৈধ ডিজিটাল স্বাক্ষরের জন্য ব্যাকএন্ড CA সার্টিফিকেট (PKI) প্রয়োজন।"
                  : "Local preview only — legally binding digital signatures under ICT Act 2006 require backend CA certificate (PKI)."}
              </span>
            </div>
          </div>
        </div>
      )}

      {mode === "D_NOTHI" && (
        <div className="rounded-2xl bg-card border border-border/80 p-6 shadow-xs space-y-4 max-w-2xl">
          <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-foreground leading-relaxed">
            <strong className="block mb-0.5">
              {isBn ? "ডি-নথি API সীমাবদ্ধতা (স্বচ্ছতা নোট)" : "D-Nothi Integration Scope Notice"}
            </strong>
            {isBn
              ? "অফিসিয়াল ডি-নথি ইন্টিগ্রেশন API কেবল ডাক জমা, পুনঃজমা, ট্র্যাকিং ও ফিডব্যাক সমর্থন করে — নথি সিঙ্ক বা আউটবাউন্ড পত্রজারি API দ্বারা সমর্থিত নয়।"
              : "Official D-Nothi Integration API supports Dak submit, resubmit, tracking, and feedback only. Full Nothi sync and outbound Potro dispatch are NOT supported via API."}
          </div>
          <FormSelect
            label="Integration Mode"
            value={dNothiMode}
            onChange={(e) => setDNothiMode(e.target.value as "INTEGRATE" | "STANDALONE")}
            options={[
              { value: "INTEGRATE", label: "Integrate-and-Extend (D-Nothi Gateway)" },
              { value: "STANDALONE", label: "Standalone Mode" },
            ]}
          />
          <FormInput label="Mock API Gateway Endpoint" value={dNothiEndpoint} onChange={(e) => setDNothiEndpoint(e.target.value)} />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              {isBn
                ? "মক মোড — কোনো লাইভ গেটওয়ে সিঙ্ক সংযুক্ত নয়।"
                : "Mock Mode — no live gateway sync connected."}
            </span>
            <button
              type="button"
              disabled={testingConn}
              onClick={handleTestDNothi}
              className="h-9.5 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {testingConn ? <RefreshCw className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
              <span>{testingConn ? "Testing..." : "Test Connection"}</span>
            </button>
          </div>
        </div>
      )}

      {mode === "AUDIT_LOG" && (() => {
        const actions = Array.from(new Set(db.auditLogs.map((a) => a.action)));
        const entities = Array.from(new Set(db.auditLogs.map((a) => a.entityType)));
        const filteredLogs = db.auditLogs.filter((a) => {
          if (filters.action && a.action !== filters.action) return false;
          if (filters.entityType && a.entityType !== filters.entityType) return false;
          if (filters.actorPostId && a.actorPostId !== filters.actorPostId) return false;
          if (filters.fromDate && a.timestamp.slice(0, 10) < filters.fromDate) return false;
          return true;
        });

        return (
        <>
          <AdvancedFilterCard
            title={isBn ? "ফিল্টার" : "Filter Audit Log"}
            allLabel={isBn ? "সকল" : "All"}
            resetLabel={isBn ? "রিসেট" : "Clear all"}
            values={filters}
            totalCount={db.auditLogs.length}
            filteredCount={filteredLogs.length}
            onChange={(k, v) => setFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => setFilters({})}
            defaultOpen={false}
            fields={[
              {
                key: "action",
                label: "Action",
                type: "select",
                options: actions.map((a) => ({ value: a, label: a })),
              },
              {
                key: "entityType",
                label: "Entity Type",
                type: "select",
                options: entities.map((e) => ({ value: e, label: e })),
              },
              {
                key: "actorPostId",
                label: "Actor",
                type: "select",
                options: db.postHolders.map((p) => ({
                  value: p.postId,
                  label: isBn ? p.nameBn : p.nameEn,
                })),
              },
              { key: "fromDate", label: "From Date", type: "date" },
            ]}
          />
          <DataTable
            columns={[
              { key: "timestamp", label: "Timestamp", sortable: true, accessor: (a) => a.timestamp, render: (a) => <span className="tabular-nums text-muted-foreground">{a.timestamp.slice(0, 19).replace("T", " ")}</span> },
              { key: "actor", label: "Actor", accessor: (a) => a.actorName, render: (a) => <span className="font-bold text-foreground">{a.actorName}</span> },
              { key: "action", label: "Action", accessor: (a) => a.action, render: (a) => <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[9.5px] font-extrabold">{a.action}</span> },
              { key: "ref", label: "Entity Ref", accessor: (a) => a.entityRef, render: (a) => <span className="tabular-nums font-semibold">{a.entityRef}</span> },
              { key: "summary", label: "Summary", accessor: (a) => a.summary, render: (a) => <span className="text-muted-foreground block max-w-[260px] truncate">{a.summary}</span> },
            ]}
            data={filteredLogs}
            exportFilename="immutable-audit-log"
            onRowClick={(a) => setViewingAudit(a)}
            rowActions={(a) => (
              <DataTableRowActions primary={{ label: "View Entry", icon: Eye, onClick: () => setViewingAudit(a) }} />
            )}
          />
          <ViewModal
            open={Boolean(viewingAudit)}
            onOpenChange={(o) => !o && setViewingAudit(null)}
            eyebrow={isBn ? "অপরিবর্তনীয় অডিট লগ এন্ট্রি" : "Immutable Audit Log Entry"}
            title={viewingAudit?.action || ""}
            subtitle={viewingAudit?.entityRef}
            size="lg"
          >
            {viewingAudit && (() => {
              const actorPost = db.postHolders.find((p) => p.postId === viewingAudit.actorPostId);
              return (
                <div className="space-y-4 text-xs">
                  <div className="rounded-lg bg-muted/30 border border-border/75 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Entity Type</span><strong className="text-primary">{viewingAudit.entityType}</strong></div>
                    <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Entity Ref</span><strong className="tabular-nums">{viewingAudit.entityRef}</strong></div>
                    <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">IP Address</span><strong className="tabular-nums">{viewingAudit.ipAddress}</strong></div>
                    <div className="col-span-2"><span className="text-[10px] uppercase font-bold text-muted-foreground block">Timestamp (UTC)</span><strong className="tabular-nums">{viewingAudit.timestamp}</strong></div>
                    <div><span className="text-[10px] uppercase font-bold text-muted-foreground block">Entry ID</span><strong className="tabular-nums">{viewingAudit.id}</strong></div>
                  </div>
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Actor Details</span>
                    <div className="font-bold text-foreground">{viewingAudit.actorName} ({viewingAudit.actorDesignation})</div>
                    {actorPost && <div className="text-muted-foreground">{actorPost.sectionNameEn} • {actorPost.email}</div>}
                  </div>
                  <div className="rounded-lg bg-card border border-border/75 p-4 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">Event Summary</span>
                    <div className="text-[13px] font-semibold text-foreground">{viewingAudit.summary}</div>
                  </div>
                  {(viewingAudit.oldValue || viewingAudit.newValue) && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-rose/5 border border-rose/20 p-3">
                        <span className="text-[10px] uppercase font-bold text-rose block">Previous Value</span>
                        <span>{viewingAudit.oldValue || "—"}</span>
                      </div>
                      <div className="rounded-lg bg-emerald-500/5 border border-emerald-500/20 p-3">
                        <span className="text-[10px] uppercase font-bold text-emerald-700 block">New Value</span>
                        <span>{viewingAudit.newValue || "—"}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </ViewModal>
        </>
        );
      })()}

      <ViewModal
        open={addOrgOpen}
        onOpenChange={setAddOrgOpen}
        title={isBn ? "নতুন শাখা যোগ করুন" : "Add New Section"}
        size="md"
        footer={
          <button type="button" onClick={handleAddOrg} className="h-9 px-4 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer">
            {isBn ? "শাখা সংরক্ষণ করুন" : "Save Section"}
          </button>
        }
      >
        <div className="space-y-3.5">
          <FormInput label="Section Name" required value={orgNameEn} onChange={(e) => setOrgNameEn(e.target.value)} />
          <FormInput label="2-Digit Code Segment" required value={orgCode} onChange={(e) => setOrgCode(e.target.value)} />
        </div>
      </ViewModal>

      {/* Add / Edit Officer Modal */}
      <ViewModal
        open={userFormOpen}
        onOpenChange={setUserFormOpen}
        title={
          editingUser
            ? isBn ? "কর্মকর্তার তথ্য সম্পাদনা" : "Edit Officer Profile & Post"
            : isBn ? "নতুন কর্মকর্তা যোগ করুন" : "Add New Officer & Post"
        }
        subtitle={
          editingUser
            ? `${editingUser.postId} • ${editingUser.email}`
            : isBn
              ? "পদবি, শাখা ও রোল নির্ধারণ করে নতুন দাপ্তরিক প্রোফাইল তৈরি করুন।"
              : "Create an official officer profile with section assignment and role permissions."
        }
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setUserFormOpen(false)}
              className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!uNameEn.trim() || !uDesigEn.trim() || !uSectionId || !uEmail.trim()) {
                  toast.error(isBn ? "সব প্রয়োজনীয় ঘর পূরণ করুন।" : "Please fill Name, Designation, Section, and Email.");
                  return;
                }
                const sec = db.organogram.find((o) => o.id === uSectionId);
                if (editingUser) {
                  updateMockDb((curr) =>
                    appendAuditLog(
                      {
                        ...curr,
                        postHolders: curr.postHolders.map((p) =>
                          p.postId === editingUser.postId
                            ? {
                                ...p,
                                nameEn: uNameEn.trim(),
                                nameBn: uNameBn.trim() || uNameEn.trim(),
                                designationEn: uDesigEn.trim(),
                                designationBn: uDesigBn.trim() || uDesigEn.trim(),
                                sectionId: uSectionId,
                                sectionNameEn: sec?.nameEn || p.sectionNameEn,
                                sectionNameBn: sec?.nameBn || p.sectionNameBn,
                                role: uRole,
                                email: uEmail.trim(),
                                employeeId: uEmpId.trim() || undefined,
                                grade: uGrade.trim() || undefined,
                                supervisorPostId: uSupervisorId || undefined,
                              }
                            : p,
                        ),
                      },
                      {
                        actorUserId: profile.userId,
                        actorPostId: profile.postId,
                        actorName: profile.nameEn,
                        actorDesignation: profile.designationEn,
                        action: "USER_UPDATED",
                        entityType: "USER",
                        entityRef: editingUser.postId,
                        summary: `Updated officer ${uNameEn.trim()} (${uRole}, ${sec?.nameEn || uSectionId}).`,
                      },
                    ),
                  );
                  toast.success(isBn ? "কর্মকর্তার তথ্য হালনাগাদ হয়েছে।" : "Officer profile updated.");
                } else {
                  const newPostId = `post-${Date.now()}`;
                  const newUser: PostHolder = {
                    postId: newPostId,
                    userId: `u-${Date.now()}`,
                    nameEn: uNameEn.trim(),
                    nameBn: uNameBn.trim() || uNameEn.trim(),
                    designationEn: uDesigEn.trim(),
                    designationBn: uDesigBn.trim() || uDesigEn.trim(),
                    sectionId: uSectionId,
                    sectionNameEn: sec?.nameEn || uSectionId,
                    sectionNameBn: sec?.nameBn || uSectionId,
                    role: uRole,
                    email: uEmail.trim(),
                    employeeId: uEmpId.trim() || undefined,
                    grade: uGrade.trim() || undefined,
                    supervisorPostId: uSupervisorId || undefined,
                  };
                  updateMockDb((curr) =>
                    appendAuditLog(
                      { ...curr, postHolders: [newUser, ...curr.postHolders] },
                      {
                        actorUserId: profile.userId,
                        actorPostId: profile.postId,
                        actorName: profile.nameEn,
                        actorDesignation: profile.designationEn,
                        action: "USER_CREATED",
                        entityType: "USER",
                        entityRef: newPostId,
                        summary: `Added officer ${newUser.nameEn} (${newUser.role}) to ${newUser.sectionNameEn}.`,
                      },
                    ),
                  );
                  toast.success(isBn ? "নতুন কর্মকর্তা যোগ করা হয়েছে।" : `Officer added: ${newUser.nameEn}`);
                }
                setUserFormOpen(false);
              }}
              className="h-9 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
            >
              {editingUser
                ? isBn ? "হালনাগাদ সংরক্ষণ" : "Save Changes"
                : isBn ? "কর্মকর্তা যোগ করুন" : "Create Officer"}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-lg bg-primary/[0.04] border border-primary/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="font-bold text-foreground">
              {uNameEn || (isBn ? "নতুন কর্মকর্তা" : "New Officer")}{" "}
              <span className="text-muted-foreground font-normal">
                • {uDesigEn || (isBn ? "পদবি" : "Designation")}
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-primary/12 text-primary font-extrabold text-[10px]">
              {uRole}
            </span>
          </div>
          <div className="rounded-lg bg-card border border-border/80 p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <FormInput label="Full Name (English)" required value={uNameEn} onChange={(e) => setUNameEn(e.target.value)} placeholder="e.g. Md. Rafiqul Islam" />
            <FormInput label="Full Name (Bangla)" value={uNameBn} onChange={(e) => setUNameBn(e.target.value)} placeholder="যেমন: মোঃ রফিকুল ইসলাম" />
            <FormInput label="Designation (English)" required value={uDesigEn} onChange={(e) => setUDesigEn(e.target.value)} placeholder="e.g. Assistant Secretary" />
            <FormInput label="Designation (Bangla)" value={uDesigBn} onChange={(e) => setUDesigBn(e.target.value)} placeholder="যেমন: সহকারী সচিব" />
            <FormSelect
              label="Assigned Section"
              required
              value={uSectionId}
              onChange={(e) => setUSectionId(e.target.value)}
              options={db.organogram
                .filter((o) => o.level === "SECTION")
                .map((o) => ({ value: o.id, label: `${o.nameEn} (${o.codeSegment})` }))}
            />
            <FormSelect
              label="System Role"
              required
              value={uRole}
              onChange={(e) => setURole(e.target.value as EOfficeRole)}
              options={ROLE_COLS.map((r) => ({ value: r, label: r }))}
            />
            <div className="md:col-span-2">
              <FormInput label="Official Email" required type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="name@gov360.gov.bd" />
            </div>
            <FormInput label="Employee ID (Optional)" value={uEmpId} onChange={(e) => setUEmpId(e.target.value)} placeholder="e.g. EMP-1042" />
            <FormInput label="Pay Grade (Optional)" value={uGrade} onChange={(e) => setUGrade(e.target.value)} placeholder="e.g. Grade-5" />
            <div className="md:col-span-2">
              <FormSelect
                label="Reporting Supervisor (Optional)"
                value={uSupervisorId}
                onChange={(e) => setUSupervisorId(e.target.value)}
                options={[
                  { value: "", label: "None / Top-Level" },
                  ...db.postHolders
                    .filter((p) => p.postId !== editingUser?.postId)
                    .map((p) => ({ value: p.postId, label: `${p.nameEn} (${p.designationEn})` })),
                ]}
              />
            </div>
          </div>
        </div>
      </ViewModal>

      {/* Transfer / Handover Modal */}
      <ViewModal
        open={Boolean(transferUser)}
        onOpenChange={(o) => !o && setTransferUser(null)}
        title={isBn ? "কর্মকর্তা বদলি ও দায়িত্ব হস্তান্তর" : "Transfer Officer & Handover Workload"}
        subtitle={transferUser ? `${transferUser.nameEn} • ${transferUser.designationEn}` : undefined}
        size="xl"
        footer={
          transferUser && (
            <>
              <button
                type="button"
                onClick={() => setTransferUser(null)}
                className="h-9 px-4 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold cursor-pointer"
              >
                {isBn ? "বাতিল" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!transferSectionId) {
                    toast.error(isBn ? "নতুন শাখা নির্বাচন করুন।" : "Please select a target section.");
                    return;
                  }
                  if (transferSectionId === transferUser.sectionId) {
                    toast.error(
                      isBn
                        ? "কর্মকর্তা ইতোমধ্যে এই শাখায় কর্মরত আছেন — ভিন্ন শাখা নির্বাচন করুন।"
                        : "Target section matches current section. Choose a different section.",
                    );
                    return;
                  }
                  if (!transferOrderNo.trim() || !transferEffectiveDate) {
                    toast.error(
                      isBn
                        ? "বদলির আদেশ নং এবং কার্যকর তারিখ আবশ্যক।"
                        : "Transfer Order No and Effective Date are required.",
                    );
                    return;
                  }
                  const sec = db.organogram.find((o) => o.id === transferSectionId);
                  const handover = handoverToPostId
                    ? db.postHolders.find((p) => p.postId === handoverToPostId)
                    : undefined;
                  updateMockDb((curr) =>
                    appendAuditLog(
                      {
                        ...curr,
                        postHolders: curr.postHolders.map((p) =>
                          p.postId === transferUser.postId
                            ? {
                                ...p,
                                sectionId: transferSectionId,
                                sectionNameEn: sec?.nameEn || p.sectionNameEn,
                                sectionNameBn: sec?.nameBn || p.sectionNameBn,
                              }
                            : p,
                        ),
                        daks: handover
                          ? curr.daks.map((d) =>
                              d.assignedPostId === transferUser.postId &&
                              d.status !== "CLOSED" &&
                              d.status !== "NO_ACTION"
                                ? { ...d, assignedPostId: handover.postId, sectionId: handover.sectionId }
                                : d,
                            )
                          : curr.daks,
                        nothis: handover
                          ? curr.nothis.map((n) =>
                              n.currentHolderPostId === transferUser.postId &&
                              n.status !== "CLOSED" &&
                              n.status !== "ARCHIVED"
                                ? { ...n, currentHolderPostId: handover.postId }
                                : n,
                            )
                          : curr.nothis,
                      },
                      {
                        actorUserId: profile.userId,
                        actorPostId: profile.postId,
                        actorName: profile.nameEn,
                        actorDesignation: profile.designationEn,
                        action: "USER_TRANSFERRED",
                        entityType: "USER",
                        entityRef: transferUser.postId,
                        summary: `Transferred ${transferUser.nameEn} to ${sec?.nameEn || transferSectionId}${
                          handover ? `; handed over active workload to ${handover.nameEn}` : ""
                        }.`,
                      },
                    ),
                  );
                  toast.success(
                    handover
                      ? `Transferred & handed over active files to ${handover.nameEn}.`
                      : `Transferred ${transferUser.nameEn} to ${sec?.nameEn || transferSectionId}.`,
                  );
                  setTransferUser(null);
                }}
                className="h-9 px-5 rounded-lg bg-primary hover:bg-primary-glow text-primary-foreground text-xs font-bold cursor-pointer"
              >
                {isBn ? "বদলি ও হস্তান্তর সম্পন্ন" : "Confirm Transfer"}
              </button>
            </>
          )
        }
      >
        {transferUser && (() => {
          const openNothis = db.nothis.filter(
            (n) => n.currentHolderPostId === transferUser.postId && n.status !== "CLOSED" && n.status !== "ARCHIVED",
          ).length;
          const openDaks = db.daks.filter(
            (d) => d.assignedPostId === transferUser.postId && d.status !== "CLOSED" && d.status !== "NO_ACTION",
          ).length;
          return (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg bg-card border border-border/80 p-3">
                  <div className="text-lg font-extrabold text-primary tabular-nums">{openNothis}</div>
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Active Nothis</div>
                </div>
                <div className="rounded-lg bg-card border border-border/80 p-3">
                  <div className="text-lg font-extrabold text-amber-600 tabular-nums">{openDaks}</div>
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Active Daks</div>
                </div>
                <div className="rounded-lg bg-card border border-border/80 p-3">
                  <div className="text-sm font-extrabold text-foreground truncate">{transferUser.sectionNameEn}</div>
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Current Section</div>
                </div>
              </div>

              <div className="rounded-lg bg-card border border-border/80 p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <FormSelect
                  label="New Target Section"
                  required
                  value={transferSectionId}
                  onChange={(e) => setTransferSectionId(e.target.value)}
                  options={db.organogram
                    .filter((o) => o.level === "SECTION")
                    .map((o) => ({ value: o.id, label: `${o.nameEn} (${o.codeSegment})` }))}
                />
                <FormSelect
                  label="Handover Active Files To (Optional)"
                  value={handoverToPostId}
                  onChange={(e) => setHandoverToPostId(e.target.value)}
                  options={db.postHolders
                    .filter((p) => p.postId !== transferUser.postId)
                    .map((p) => ({ value: p.postId, label: `${p.nameEn} (${p.designationEn})` }))}
                />
                <FormInput
                  label="Transfer Order No"
                  required
                  value={transferOrderNo}
                  onChange={(e) => setTransferOrderNo(e.target.value)}
                  placeholder="e.g. 05.00.0000.130.08.019.26"
                />
                <FormInput
                  label="Effective Date"
                  type="date"
                  required
                  value={transferEffectiveDate}
                  onChange={(e) => setTransferEffectiveDate(e.target.value)}
                />
              </div>
            </div>
          );
        })()}
      </ViewModal>
    </div>
  );
}
