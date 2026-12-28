import { useState } from "react";
import {
  CheckCircle2,
  FileText,
  History,
  Mail,
  Plus,
  Printer,
  Scale,
  SearchCode,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { GovRecordViewModal } from "@/components/shared/feedback/GovRecordViewModal";
import { SensitivityBadge } from "@/components/shared/feedback/SensitivityBadge";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { MaskedPiiField } from "@/components/shared/forms/MaskedPiiField";
import { useAppStore } from "@/stores/useAppStore";
import { GrievanceSlaBadge, GrievanceStatusBadge } from "./GrievanceStatusBadge";
import { INTAKE_CHANNEL_LABELS, RELATED_MODULE_LABELS } from "../constants/grievanceConstants";
import { useGrievanceDb } from "../hooks/useGrievanceDb";
import { addEvidence, logPiiReveal, verifyRemedyAndClose } from "../services/grievanceService";
import type { ComplaintRecord } from "../types";

type ProfileTab =
  | "summary"
  | "timeline"
  | "evidence"
  | "correspondence"
  | "investigation"
  | "resolution"
  | "audit";

const TABS: Array<{ id: ProfileTab; label: string; icon: typeof Shield }> = [
  { id: "summary", label: "Summary", icon: Shield },
  { id: "timeline", label: "Timeline", icon: History },
  { id: "evidence", label: "Evidence", icon: FileText },
  { id: "correspondence", label: "Correspondence", icon: Mail },
  { id: "investigation", label: "Investigation", icon: SearchCode },
  { id: "resolution", label: "Resolution & Appeal", icon: Scale },
  { id: "audit", label: "Audit Log", icon: CheckCircle2 },
];

export function ComplaintProfile360Modal({
  complaint,
  open,
  onClose,
}: {
  complaint: ComplaintRecord | null;
  open: boolean;
  onClose: () => void;
}) {
  const db = useGrievanceDb();
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const [tab, setTab] = useState<ProfileTab>("summary");
  const [printOpen, setPrintOpen] = useState(false);
  const [remedyProof, setRemedyProof] = useState("");
  const [evName, setEvName] = useState("");

  if (!complaint) return null;

  const live = db.complaints.find((c) => c.id === complaint.id) ?? complaint;
  const canRevealPii = activeRole === "SUPER_ADMIN" || activeRole === "GRO" || activeRole === "LEGAL";

  const timelines = db.timelines.filter((t) => t.complaintId === live.id);
  const evidences = db.evidence.filter((e) => e.complaintId === live.id);
  const correspondences = db.correspondence.filter((x) => x.complaintId === live.id);
  const siteVisits = db.siteVisits.filter((s) => s.complaintId === live.id);
  const hearings = db.hearings.filter((h) => h.complaintId === live.id);
  const invReports = db.investigationReports.filter((r) => r.complaintId === live.id);
  const resolutions = db.resolutions.filter((r) => r.complaintId === live.id);
  const appeals = db.appeals.filter((a) => a.complaintId === live.id);
  const audits = db.auditLogs.filter((a) => a.entityId === live.id || a.trackingNo === live.trackingNo);

  const handleAddEvidence = async () => {
    if (!evName.trim()) return;
    const ok = await confirm({
      title: `Upload evidence "${evName.trim()}"?`,
      description: `This document will be added to the case vault for ${live.trackingNo}.`,
      confirmLabel: "Yes, Upload",
    });
    if (!ok) return;
    addEvidence({
      complaintId: live.id,
      fileName: evName.trim(),
      fileType: "PDF",
      fileSizeLabel: "240 KB",
      documentType: "EVIDENCE",
      description: "Uploaded via Complaint Profile 360.",
      uploadedBy: "Tahmid Afsar Shapno",
      uploadedByRole: "SUPER_ADMIN",
      isConfidential: live.sensitivity !== "NORMAL",
      disclosableInRti: live.sensitivity === "NORMAL",
    });
    setEvName("");
    toast.success("Evidence added to case vault.");
  };

  const handleVerifyRemedy = async () => {
    const ok = await confirm({
      title: `Verify remedy & permanently close ${live.trackingNo}?`,
      description: "Final closure confirms promised remedy execution is verified with proof.",
      confirmLabel: "Yes, Verify & Close",
    });
    if (!ok) return;
    const res = verifyRemedyAndClose(live.id, remedyProof);
    if (res.ok) {
      toast.success("Remedy verified & complaint closed.");
      setRemedyProof("");
    } else {
      toast.error(res.error ?? "Verification failed");
    }
  };

  return (
    <>
      <ViewModal
        open={open}
        onOpenChange={(o) => !o && onClose()}
        title={`Complaint Profile 360 — ${live.trackingNo}`}
        subtitle={live.subject}
        size="xl"
        fixedHeight
        badge={<SensitivityBadge level={live.sensitivity} language={language} compact />}
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GrievanceStatusBadge status={live.status} language={language} />
              <GrievanceSlaBadge complaint={live} holidays={db.holidays} language={language} />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPrintOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-bold text-white cursor-pointer"
              >
                <Printer className="size-3.5" /> Official Dossier
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg border border-border bg-card px-3.5 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        }
      >
        <div className="flex h-full flex-col gap-4">
          {/* 7 Internal Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-border pb-2.5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto pr-1 space-y-4">
            {tab === "summary" && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                    Case Details
                  </h4>
                  <p className="text-sm font-bold text-foreground">{live.subject}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{live.description}</p>
                  <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                    <div>
                      <span className="text-muted-foreground">Channel:</span>{" "}
                      <span className="font-bold">{INTAKE_CHANNEL_LABELS[live.channel]?.en}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Module:</span>{" "}
                      <span className="font-bold">{RELATED_MODULE_LABELS[live.relatedModule]?.en}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Division:</span>{" "}
                      <span className="font-bold">{live.division}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">SLA Due:</span>{" "}
                      <span className="font-mono font-bold">{live.slaDueDate}</span>
                    </div>
                    {live.eOfficeRefNo && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Linked e-Office Nothi:</span>{" "}
                        <span className="font-mono font-bold text-primary">{live.eOfficeRefNo}</span>
                      </div>
                    )}
                    {live.helpline333TicketNo && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Helpline 333 Ref:</span>{" "}
                        <span className="font-mono font-bold">{live.helpline333TicketNo}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-2.5">
                  <h4 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                    Complainant & Protection Shield
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-muted-foreground">Name: </span>
                      {live.complainant.isWhistleblowerProtected || live.sensitivity === "SEA_SH_CONFIDENTIAL" ? (
                        <MaskedPiiField
                          value={live.complainant.fullName}
                          canReveal={canRevealPii}
                          onReveal={() => logPiiReveal(live.id, live.trackingNo, "fullName")}
                        />
                      ) : (
                        <span className="font-bold">{live.complainant.fullName ?? "Anonymous"}</span>
                      )}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Mobile: </span>
                      {live.complainant.isWhistleblowerProtected || live.sensitivity === "SEA_SH_CONFIDENTIAL" ? (
                        <MaskedPiiField
                          value={live.complainant.mobile}
                          canReveal={canRevealPii}
                          onReveal={() => logPiiReveal(live.id, live.trackingNo, "mobile")}
                        />
                      ) : (
                        <span className="font-mono font-bold">{live.complainant.mobile ?? "—"}</span>
                      )}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Assigned Officer: </span>
                      <span className="font-bold">{live.assignedOfficerName ?? "Unassigned"}</span>
                    </div>
                    {live.accusedOfficerName && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-900">
                        <span className="font-bold">COI Guard Active:</span> Accused officer{" "}
                        <span className="font-bold">{live.accusedOfficerName}</span> ({live.accusedUnitId})
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === "timeline" && (
              <div className="space-y-2">
                {timelines.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No timeline events recorded yet.</p>
                ) : (
                  timelines.map((ev) => (
                    <div key={ev.id} className="rounded-xl border border-border bg-card p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-foreground">{ev.action}</span>
                        <span className="font-mono text-[10.5px] text-muted-foreground">
                          {ev.timestamp.slice(0, 16).replace("T", " ")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{ev.details}</p>
                      <p className="mt-1 text-[10.5px] font-semibold text-primary">
                        {ev.actorName} ({ev.actorRole})
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "evidence" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    value={evName}
                    onChange={(e) => setEvName(e.target.value)}
                    placeholder="e.g. Verified_Receipt_Scan.pdf"
                    className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddEvidence}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground cursor-pointer"
                  >
                    <Plus className="size-3.5" /> Add Evidence
                  </button>
                </div>
                {evidences.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No evidence files uploaded yet.</p>
                ) : (
                  evidences.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                      <div>
                        <p className="text-xs font-bold text-foreground">{ev.fileName}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {ev.documentType} • {ev.fileSizeLabel} • Uploaded by {ev.uploadedBy}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          ev.disclosableInRti
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {ev.disclosableInRti ? "RTI Disclosable" : "Sec 2 Excluded"}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "correspondence" && (
              <div className="space-y-2">
                {correspondences.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No correspondence or e-Office sync entries.</p>
                ) : (
                  correspondences.map((co) => (
                    <div key={co.id} className="rounded-xl border border-border bg-card p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-foreground">{co.subject}</p>
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                          {co.type}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{co.body}</p>
                      {co.eOfficeRefNo && (
                        <p className="mt-1 font-mono text-[10.5px] font-bold text-primary">
                          e-Office: {co.eOfficeRefNo} ({co.dakSyncStatus ?? "SYNCED"})
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "investigation" && (
              <div className="space-y-3">
                <p className="text-xs font-extrabold uppercase text-muted-foreground">
                  Site Visits ({siteVisits.length}) • Hearings ({hearings.length}) • Reports ({invReports.length})
                </p>
                {siteVisits.map((s) => (
                  <div key={s.id} className="rounded-xl border border-border bg-card p-3 text-xs">
                    <p className="font-bold">Site Visit: {s.location} ({s.visitDate})</p>
                    <p className="text-muted-foreground">{s.findings}</p>
                  </div>
                ))}
                {hearings.map((h) => (
                  <div key={h.id} className="rounded-xl border border-border bg-card p-3 text-xs">
                    <p className="font-bold">Hearing: {h.hearingDate} {h.hearingTime} • {h.venue}</p>
                    <p className="text-muted-foreground">{h.minutesSummary ?? h.agenda}</p>
                  </div>
                ))}
                {invReports.map((r) => (
                  <div key={r.id} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 text-xs">
                    <p className="font-bold text-emerald-900">Report: {r.allegationSubstantiated}</p>
                    <p className="text-emerald-800">{r.summary}</p>
                  </div>
                ))}
                {siteVisits.length === 0 && hearings.length === 0 && invReports.length === 0 && (
                  <p className="text-xs text-muted-foreground">No investigation records yet.</p>
                )}
              </div>
            )}

          {tab === "resolution" && (
              <div className="space-y-3">
                {resolutions.length > 0 && resolutions[0].approvalSteps.length > 0 && (
                  <div className="rounded-xl border border-border bg-muted/20 p-3">
                    <p className="mb-2 text-[10.5px] font-extrabold uppercase tracking-wide text-muted-foreground">
                      Approval Chain Progress
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {resolutions[0].approvalSteps.map((st, idx) => (
                        <div key={st.stepNo} className="flex items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${
                              st.status === "APPROVED"
                                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                : st.status === "RETURNED"
                                  ? "border-rose-300 bg-rose-50 text-rose-800"
                                  : st.status === "PENDING"
                                    ? "border-amber-300 bg-amber-50 text-amber-900"
                                    : "border-slate-200 bg-white text-slate-500"
                            }`}
                          >
                            {st.stepNo}. {st.role} — {st.status}
                          </span>
                          {idx < resolutions[0].approvalSteps.length - 1 && (
                            <span className="text-muted-foreground">→</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {live.status === "RESOLVED_REMEDY_PENDING" && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-2">
                    <p className="text-xs font-extrabold text-amber-900">
                      Remedy Execution Verification Gate (Required before Final Closure)
                    </p>
                    <div className="flex gap-2">
                      <input
                        value={remedyProof}
                        onChange={(e) => setRemedyProof(e.target.value)}
                        placeholder="Enter proof note / receipt ref / citizen confirmation"
                        className="h-9 flex-1 rounded-lg border border-amber-300 bg-white px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyRemedy}
                        className="h-9 rounded-lg bg-emerald-700 px-3 text-xs font-bold text-white cursor-pointer"
                      >
                        Verify & Close
                      </button>
                    </div>
                  </div>
                )}
                {resolutions.map((r) => (
                  <div key={r.id} className="rounded-xl border border-border bg-card p-3 text-xs space-y-1">
                    <p className="font-bold">{r.outcomeType}: {r.summary}</p>
                    <p className="text-muted-foreground">{r.orderText}</p>
                    <p className="text-[10.5px] font-semibold">Status: {r.status}</p>
                  </div>
                ))}
                {appeals.map((a) => (
                  <div key={a.id} className="rounded-xl border border-rose-200 bg-rose-50/40 p-3 text-xs space-y-1">
                    <p className="font-bold text-rose-900">Appeal {a.appealNo} ({a.status})</p>
                    <p className="text-rose-800">{a.reason}</p>
                  </div>
                ))}
                {resolutions.length === 0 && appeals.length === 0 && (
                  <p className="text-xs text-muted-foreground">No resolution draft or appeal filed yet.</p>
                )}
              </div>
            )}

            {tab === "audit" && (
              <div className="space-y-2">
                {audits.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No audit entries for this case yet.</p>
                ) : (
                  audits.map((a) => (
                    <div key={a.id} className="rounded-xl border border-border bg-card p-3 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="font-bold">{a.action}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {a.timestamp.slice(0, 16).replace("T", " ")}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {a.actorName} ({a.actorRole}) • {a.fieldDiff ?? "—"}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </ViewModal>

      {printOpen && (
        <GovRecordViewModal
          open={printOpen}
          onClose={() => setPrintOpen(false)}
          title={`Official Dossier — ${live.trackingNo}`}
          formTitle="GRIEVANCE REDRESS SYSTEM — CASE PROFILE 360"
          refNo={live.trackingNo}
          date={live.submittedAt}
          classification={live.sensitivity === "NORMAL" ? "INTERNAL" : "CONFIDENTIAL"}
          wingName="Grievance Redress Cell • Ministry of Public Infrastructure & Estates"
          sections={[
            {
              title: "Case Overview",
              fields: [
                { label: "Tracking No", value: live.trackingNo, mono: true },
                { label: "Status", value: live.status },
                { label: "Subject", value: live.subject, fullWidth: true },
                { label: "Description", value: live.description, fullWidth: true },
                { label: "Division / Office", value: `${live.division} • ${live.officeId}` },
                { label: "SLA Due", value: live.slaDueDate, mono: true },
              ],
            },
          ]}
        />
      )}
    </>
  );
}
