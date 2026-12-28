import { useState } from "react";
import { AlertTriangle, ArrowLeft, Eye, EyeOff, Lock, Printer, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { PACKAGE_STAGE_META } from "../constants/procConstants";
import { useProcDb } from "../hooks/useProcDb";
import { recordSealedEstimateAccess } from "../services/procService";

type PkgTab = "OVERVIEW" | "BOQ" | "EGP" | "EVAL" | "AWARD" | "AUDIT";

interface PackageProfilePageProps {
  packageId: string;
  onNavigate: (to: string) => void;
}

export function PackageProfilePage({ packageId, onNavigate }: PackageProfilePageProps) {
  const { activeRole, language } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useProcDb();

  const [tab, setTab] = useState<PkgTab>("OVERVIEW");
  const [estimateRevealed, setEstimateRevealed] = useState(false);

  const pkg = db.packages.find((p) => p.id === packageId || p.packageCode.toLowerCase() === packageId.toLowerCase());
  if (!pkg) {
    return (
      <div className="rounded-2xl bg-card border border-border p-10 text-center space-y-3">
        <div className="text-sm font-extrabold">Package not found: {packageId}</div>
        <button type="button" onClick={() => onNavigate("/procurement/tendering/packages")} className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer">
          Back to Pipeline
        </button>
      </div>
    );
  }

  const stageMeta = PACKAGE_STAGE_META[pkg.stage] || PACKAGE_STAGE_META.APP_PLANNED;
  const pkgBids = db.bids.filter((b) => b.packageId === pkg.id);
  const pkgClrs = db.clarifications.filter((c) => c.packageId === pkg.id);
  const pkgComplaints = db.complaints.filter((c) => c.packageId === pkg.id);
  const pkgAudits = db.auditLogs.filter((a) => a.entityRef === pkg.packageCode || a.entityRef === pkg.id);
  const awardedVendor = pkg.awardedVendorId ? db.vendors.find((v) => v.id === pkg.awardedVendorId) : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate("/procurement/tendering/packages")}
            className="text-xs font-bold text-primary inline-flex items-center gap-1 hover:underline cursor-pointer"
          >
            <ArrowLeft className="size-3.5" /> Back to Package Pipeline
          </button>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-full bg-muted text-foreground text-[10px] font-bold">{pkg.method}</span>
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">{pkg.pprRegime.replace("_", " ")}</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${stageMeta.className}`}>
              {isBn ? stageMeta.labelBn : stageMeta.labelEn}
            </span>
            <button type="button" onClick={() => window.print()} className="h-7 px-2.5 rounded-lg border border-border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
              <Printer className="size-3" /> Print 360°
            </button>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-primary/10 text-primary">{pkg.packageCode}</span>
            {pkg.egpTenderId && <span className="font-mono text-xs text-muted-foreground">{pkg.egpTenderId}</span>}
            {pkg.isAdvanceProcurement && !pkg.budgetConfirmed && (
              <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">ADVANCE • NOA BLOCKED</span>
            )}
          </div>
          <h1 className="text-lg font-extrabold tracking-tight text-foreground mt-1">{pkg.title}</h1>
          <p className="text-xs text-muted-foreground">
            FY {pkg.fiscalYear} • {pkg.category} • Budget Head {pkg.budgetHeadCode} • Tier: <strong>{pkg.approvingTier}</strong>
          </p>
        </div>

        {/* 6 Internal Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/60">
          {(
            [
              ["OVERVIEW", "Overview & Strategy"],
              ["BOQ", "BOQ & Sealed Estimate"],
              ["EGP", "e-GP & Clarifications"],
              ["EVAL", "TOC / TEC & ALT"],
              ["AWARD", "Award, NOA & BO"],
              ["AUDIT", "Audit & Bid-Access"],
            ] as Array<[PkgTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === id ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs text-xs space-y-4">
        {tab === "OVERVIEW" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary">Rule 24 Procurement Strategy</div>
              <p className="text-foreground leading-relaxed bg-muted/30 rounded-xl p-3 border border-border/60">{pkg.strategyNoteRule24}</p>
            </div>
            <div className="space-y-1.5 bg-muted/30 rounded-xl p-3 border border-border/60">
              <div><strong>Fund Source:</strong> {pkg.fundSource.replace(/_/g, " ")}</div>
              <div><strong>Budget Confirmed:</strong> {pkg.budgetConfirmed ? "Yes" : "No (Blocks NOA)"}</div>
              <div><strong>Tender Validity:</strong> {pkg.tenderValidityDays} days</div>
              <div><strong>e-Office Nothi Ref:</strong> {pkg.eOfficeNothiRef || "—"}</div>
              <div><strong>Splitting Alert:</strong> {pkg.splittingAlertFlag ? "FLAGGED" : "Clear"}</div>
            </div>
          </div>
        )}

        {tab === "BOQ" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-primary">
                <Lock className="size-4" />
                <span>Sealed Official Cost Estimate:</span>
                <span className="font-mono text-sm">
                  {estimateRevealed ? `৳${pkg.estimatedCostExclVat.toLocaleString()} (Excl. VAT)` : "••••••••••••"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!estimateRevealed) {
                    recordSealedEstimateAccess(pkg.packageCode, profile.nameEn, activeRole);
                    toast.info("Estimate reveal recorded in BID_ACCESS audit trail.");
                  }
                  setEstimateRevealed((v) => !v);
                }}
                className="h-7 px-2.5 rounded-lg bg-card border border-border font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {estimateRevealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                {estimateRevealed ? "Hide" : "Reveal"}
              </button>
            </div>
            {pkg.boqLines?.length ? (
              <table className="w-full border-collapse">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold">Item Description</th>
                    <th className="px-3 py-2 text-left font-bold">Qty</th>
                    <th className="px-3 py-2 text-left font-bold">Rate Basis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {pkg.boqLines.map((b) => (
                    <tr key={b.id}>
                      <td className="px-3 py-2 font-semibold">{b.itemDesc}</td>
                      <td className="px-3 py-2 tabular-nums">{b.qty} {b.unit}</td>
                      <td className="px-3 py-2 text-muted-foreground">{b.rateBasis}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-muted-foreground">No itemized BOQ lines added yet.</div>
            )}
          </div>
        )}

        {tab === "EGP" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-muted/30 rounded-xl p-3 border border-border/60">
              <div><strong>e-GP Tender ID:</strong> {pkg.egpTenderId || "Not published"}</div>
              <div><strong>Publish Date:</strong> {pkg.publishDate || "—"}</div>
              <div><strong>Deadline:</strong> {pkg.submissionDeadline || "—"}</div>
            </div>
            {pkgClrs.length === 0 ? (
              <div className="text-muted-foreground">No pre-bid clarifications or corrigenda issued.</div>
            ) : (
              pkgClrs.map((c) => (
                <div key={c.id} className="rounded-xl border border-border p-3 space-y-1">
                  <div className="flex justify-between font-bold text-primary">
                    <span>{c.type} — {c.referenceClause}</span>
                    <span className="text-muted-foreground font-normal">{c.issuedAt}</span>
                  </div>
                  <p className="text-muted-foreground">{c.text}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "EVAL" && (
          <div className="space-y-3">
            {pkg.altCheckTriggered && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 px-3 py-2 text-amber-800 dark:text-warning font-bold flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                PPR 2025 ALT Check Triggered: Lowest bid is below 80% of sealed Official Cost Estimate.
              </div>
            )}
            <div className="flex items-center gap-1.5 font-semibold text-success">
              <ShieldCheck className="size-4" />
              COI Signed By: {pkg.coiSignedBy?.join(", ") || "Pending committee signatures"}
            </div>
            {pkgBids.length === 0 ? (
              <div className="text-muted-foreground">No bids opened yet for this package.</div>
            ) : (
              <table className="w-full border-collapse">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold">Vendor</th>
                    <th className="px-3 py-2 text-left font-bold">Read-Out Price</th>
                    <th className="px-3 py-2 text-left font-bold">Tech Score</th>
                    <th className="px-3 py-2 text-left font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {pkgBids.map((b) => (
                    <tr key={b.id}>
                      <td className="px-3 py-2 font-semibold">{db.vendors.find((v) => v.id === b.vendorId)?.vendorName || b.vendorId}</td>
                      <td className="px-3 py-2 tabular-nums">৳{b.readOutPriceBdt.toLocaleString()} {b.isAbnormallyLow && <span className="ml-1 px-1.5 py-0.5 rounded bg-warning/20 text-amber-800 text-[9px] font-bold">ALT</span>}</td>
                      <td className="px-3 py-2 tabular-nums">{b.technicalScore ?? "—"}</td>
                      <td className="px-3 py-2 font-bold">{b.responsiveness}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === "AWARD" && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-muted/30 rounded-xl p-3 border border-border/60">
              <div><strong>Awarded Vendor:</strong> {awardedVendor?.vendorName || "Not awarded yet"}</div>
              <div><strong>Award Value:</strong> {pkg.awardValueBdt ? `৳${pkg.awardValueBdt.toLocaleString()}` : "—"}</div>
              <div><strong>NOA Issue Date:</strong> {pkg.noaIssueDate || "—"}</div>
            </div>
            {pkg.beneficialOwners?.length ? (
              <div>
                <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-primary mb-1.5">Beneficial Ownership Disclosure (PPR 2025)</div>
                {pkg.beneficialOwners.map((bo, i) => (
                  <div key={i} className="rounded-lg border border-border px-3 py-2 flex justify-between">
                    <span><strong>{bo.name}</strong> ({bo.nidOrPassport})</span>
                    <span className="font-bold">{bo.ownershipPct}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground">No Beneficial Ownership disclosure recorded yet.</div>
            )}
            {pkgComplaints.length > 0 && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-destructive font-semibold">
                Open Complaint ({pkgComplaints[0].complaintNo}): {pkgComplaints[0].grounds}
              </div>
            )}
          </div>
        )}

        {tab === "AUDIT" && (
          <div className="space-y-1.5">
            {pkgAudits.length === 0 ? (
              <div className="text-muted-foreground">No audit entries for {pkg.packageCode}.</div>
            ) : (
              pkgAudits.map((a) => (
                <div key={a.id} className="flex flex-wrap justify-between gap-2 py-2 border-b border-border/60 last:border-0">
                  <div>
                    <span className={`mr-2 px-1.5 py-0.5 rounded text-[9px] font-extrabold ${a.category === "BID_ACCESS" ? "bg-violet/15 text-violet" : a.category === "STATUTORY_BLOCK" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>
                      {a.category}
                    </span>
                    <strong>{a.action}</strong> — {a.summary}
                  </div>
                  <span className="text-muted-foreground tabular-nums">{a.actorName} • {a.timestamp.slice(0, 16).replace("T", " ")}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
