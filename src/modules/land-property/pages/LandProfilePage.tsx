import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  FileArchive,
  FileSignature,
  Handshake,
  History,
  Info,
  Mail,
  Map,
  Printer,
  Receipt,
  ShieldAlert,
} from "lucide-react";
import { ApprovalChainStrip } from "@/components/shared/workflow/ApprovalChainStrip";
import { useAppStore } from "@/stores/useAppStore";
import {
  KHATIAN_DISCLAIMER_BN,
  KHATIAN_DISCLAIMER_EN,
  MUTATION_STATUS_META,
  POSSESSION_STATUS_META,
  TAX_STATUS_META,
} from "../constants/landConstants";
import { useLandDb } from "../hooks/useLandDb";
import { BangladeshLandMap } from "../components/BangladeshLandMap";
import { CadastralPlotCard } from "../components/CadastralPlotCard";
import { checkPreTransferGuard } from "../services/landService";
import { formatAreaSummary } from "../utils/landAreaUtils";

type ProfileTab =
  | "RECORD"
  | "DOCS"
  | "MUTATION"
  | "CORR"
  | "LEASE"
  | "TAX"
  | "MAP"
  | "HISTORY";

const TABS: Array<{ id: ProfileTab; label: string; icon: typeof Info }> = [
  { id: "RECORD", label: "Record", icon: Info },
  { id: "DOCS", label: "Documents", icon: FileArchive },
  { id: "MUTATION", label: "Mutation", icon: FileSignature },
  { id: "CORR", label: "Correspondence", icon: Mail },
  { id: "LEASE", label: "Lease", icon: Handshake },
  { id: "TAX", label: "Tax", icon: Receipt },
  { id: "MAP", label: "Map", icon: Map },
  { id: "HISTORY", label: "History", icon: History },
];

interface LandProfilePageProps {
  landId: string;
  onNavigate: (to: string) => void;
}

export function LandProfilePage({ landId, onNavigate }: LandProfilePageProps) {
  const { language } = useAppStore();
  const isBn = language === "bn";
  const { db } = useLandDb();
  const [tab, setTab] = useState<ProfileTab>("RECORD");

  const land =
    db.lands.find((l) => l.id.toLowerCase() === landId.toLowerCase()) ||
    db.lands.find((l) => l.propertyNo.toLowerCase() === landId.toLowerCase());

  if (!land) {
    return (
      <div className="rounded-2xl bg-card border border-border p-10 text-center space-y-3">
        <div className="text-base font-extrabold text-foreground">Land Plot Not Found</div>
        <p className="text-xs text-muted-foreground">No plot matches ID <code>{landId}</code>.</p>
        <button
          type="button"
          onClick={() => onNavigate("/land-property/land-register/all")}
          className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
        >
          Back to Land Register
        </button>
      </div>
    );
  }

  const office = db.offices.find((o) => o.id === land.officeId);
  const docs = db.documents.filter((d) => d.entityId === land.id);
  const buildings = db.buildings.filter((b) => b.landId === land.id);
  const mutations = db.mutations.filter((m) => m.landId === land.id);
  const corr = db.correspondence.filter((c) => c.landOrCaseId === land.id);
  const leases = db.leases.filter((l) => l.landId === land.id);
  const taxes = db.taxes.filter((t) => t.landId === land.id);
  const audits = db.auditLogs.filter((a) => a.entityRef === land.propertyNo || a.entityRef === land.id);
  const preTransfer = checkPreTransferGuard(land.id);
  const variance = land.mapAreaDecimal !== undefined ? Number((land.mapAreaDecimal - land.totalAreaDecimal).toFixed(2)) : 0;

  return (
    <div className="space-y-4">
      {/* Sticky Header Card */}
      <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onNavigate("/land-property/land-register/all")}
              className="print:hidden text-xs font-bold text-primary inline-flex items-center gap-1 hover:underline cursor-pointer mb-1"
            >
              <ArrowLeft className="size-3.5" />
              Back to Land Register
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-primary/10 text-primary">
                {land.propertyNo}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">{land.parcelId}</span>
              {land.hasActiveStay && (
                <span className="px-2 py-0.5 rounded-full bg-destructive text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                  <ShieldAlert className="size-3" /> ACTIVE STAY
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold text-foreground">{land.name}</h1>
            <div className="text-xs text-muted-foreground">
              {office?.name || land.officeId} • Mouza <strong>{land.geo.mouza}</strong> (JL {land.geo.jlNo}) •{" "}
              {land.surveyType} Khatian <strong>{land.khatianNo}</strong> •{" "}
              <strong>{formatAreaSummary(land.totalAreaDecimal, language)}</strong>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold ${MUTATION_STATUS_META[land.mutationStatus].className}`}>
                {isBn ? MUTATION_STATUS_META[land.mutationStatus].labelBn : MUTATION_STATUS_META[land.mutationStatus].labelEn}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold ${POSSESSION_STATUS_META[land.possessionStatus].className}`}>
                {isBn ? POSSESSION_STATUS_META[land.possessionStatus].labelBn : POSSESSION_STATUS_META[land.possessionStatus].labelEn}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold ${TAX_STATUS_META[land.taxStatus].className}`}>
                {isBn ? TAX_STATUS_META[land.taxStatus].labelBn : TAX_STATUS_META[land.taxStatus].labelEn}
              </span>
            </div>
            <div className="print:hidden inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-8 px-3 rounded-lg border border-border bg-card hover:bg-muted text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="size-3.5" />
                Print 360°
              </button>
            </div>
          </div>
        </div>

        {/* Mandatory Khatian Legal Disclaimer */}
        <div className="rounded-xl border border-info/30 bg-info/10 px-3.5 py-2 text-[11px] font-medium text-foreground flex items-start gap-2">
          <Info className="size-4 text-info shrink-0 mt-0.5" />
          <span>{isBn ? KHATIAN_DISCLAIMER_BN : KHATIAN_DISCLAIMER_EN}</span>
        </div>

        {/* 8 Internal Tabs */}
        <div className="print:hidden flex items-center gap-1 overflow-x-auto border-t border-border pt-3">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-8.5 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs text-xs">
        {tab === "RECORD" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Division / District</span><strong>{land.geo.division} / {land.geo.district}</strong></div>
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Upazila / Ward</span><strong>{land.geo.upazila} / {land.geo.unionWard}</strong></div>
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Land Class</span><strong>{land.landClass}</strong></div>
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Acquisition</span><strong>{land.acquisitionMode} ({land.acquisitionDate})</strong></div>
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Deed / Order No</span><strong className="font-mono">{land.deedOrOrderNo}</strong></div>
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Mutated Khatian</span><strong>{land.mutatedKhatianNo || "Pending"}</strong></div>
              <div className="col-span-2"><span className="text-muted-foreground block text-[10px] uppercase font-bold">Current Use</span><strong>{land.currentUse}</strong></div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">Dag Breakdown</div>
              <table className="w-full border border-border rounded-lg overflow-hidden">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold">Dag No</th>
                    <th className="px-3 py-2 text-left font-bold">Area (Decimal)</th>
                    <th className="px-3 py-2 text-left font-bold">Share</th>
                    <th className="px-3 py-2 text-left font-bold">Effective Area</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {land.dags.map((d) => (
                    <tr key={d.dagNo}>
                      <td className="px-3 py-2 font-mono font-bold">{d.dagNo}</td>
                      <td className="px-3 py-2 tabular-nums">{d.areaDecimal} dec</td>
                      <td className="px-3 py-2 tabular-nums">{d.share}</td>
                      <td className="px-3 py-2 font-bold tabular-nums">{(d.areaDecimal * d.share).toFixed(2)} dec</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {land.boundaries && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 rounded-xl bg-muted/20 border border-border p-3">
                <div><span className="text-muted-foreground block text-[10px]">North (উত্তর)</span><strong>{land.boundaries.north}</strong></div>
                <div><span className="text-muted-foreground block text-[10px]">South (দক্ষিণ)</span><strong>{land.boundaries.south}</strong></div>
                <div><span className="text-muted-foreground block text-[10px]">East (পূর্ব)</span><strong>{land.boundaries.east}</strong></div>
                <div><span className="text-muted-foreground block text-[10px]">West (পশ্চিম)</span><strong>{land.boundaries.west}</strong></div>
              </div>
            )}

            {buildings.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">Buildings on Plot ({buildings.length})</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {buildings.map((b) => (
                    <div key={b.id} className="rounded-xl border border-border p-3">
                      <div className="font-bold text-foreground">{b.buildingName}</div>
                      <div className="text-muted-foreground">{b.buildingNo} • {b.floors} floors • {b.floorAreaSqft.toLocaleString()} sq ft • {b.condition}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "DOCS" && (
          <div className="space-y-3">
            {docs.length === 0 ? (
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-destructive font-semibold flex items-center gap-2">
                <AlertTriangle className="size-4" />
                Missing mandatory documents (Deed, Khatian, Mouza Map). Upload in Document Vault.
              </div>
            ) : (
              docs.map((d) => (
                <div key={d.id} className="rounded-xl border border-border p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-foreground">{d.docType} — {d.docNo}</div>
                    <div className="text-muted-foreground">{d.fileName} • {d.custodyOffice} ({d.almirahNo} / {d.physicalFileNo})</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-muted font-bold text-[10px]">{d.securityLevel}</span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "MUTATION" && (
          <div className="space-y-4">
            {mutations.length === 0 ? (
              <p className="text-muted-foreground italic">No mutation proposals linked to this plot.</p>
            ) : (
              mutations.map((m) => (
                <div key={m.id} className="rounded-xl border border-border p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-extrabold text-primary font-mono">{m.proposalNo}</div>
                    <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">{m.status.replace(/_/g, " ")}</span>
                  </div>
                  <p className="text-muted-foreground">{m.proposalSummary}</p>
                  <ApprovalChainStrip
                    language={language}
                    steps={m.chain.map((s) => ({
                      id: `${m.id}-${s.stepOrder}`,
                      order: s.stepOrder,
                      titleEn: s.titleEn,
                      roleCode: s.roleCode,
                      actorName: s.actorName,
                      status: s.status,
                      slaDays: s.slaDays,
                      actedAt: s.actedAt,
                      remark: s.remark,
                    }))}
                  />
                </div>
              ))
            )}
          </div>
        )}

        {tab === "CORR" && (
          <div className="space-y-2.5">
            {corr.length === 0 ? (
              <p className="text-muted-foreground italic">No notices or inter-ministry letters linked.</p>
            ) : (
              corr.map((c) => (
                <div key={c.id} className="rounded-xl border border-border p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-primary">{c.smarokNo}</span>
                    <span className="text-[10px] font-bold text-muted-foreground">{c.kind} • {c.issuedAt}</span>
                  </div>
                  <div className="font-bold text-foreground">{c.subject}</div>
                  <div className="text-muted-foreground">{c.body}</div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "LEASE" && (
          <div className="space-y-3">
            {!preTransfer.allowed && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-destructive font-semibold space-y-1">
                <div className="font-extrabold">Pre-Transfer Guard Locked (Act 2023)</div>
                <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                  {preTransfer.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
            {leases.length === 0 ? (
              <p className="text-muted-foreground italic">No active or historical leases on this plot.</p>
            ) : (
              leases.map((l) => (
                <div key={l.id} className="rounded-xl border border-border p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-foreground">{l.leaseNo} — {l.lesseeName}</div>
                    <div className="text-muted-foreground">{l.startDate} → {l.endDate} • ৳{l.annualRentBdt.toLocaleString()}/yr</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-violet/15 text-violet text-[10px] font-bold">{l.status}</span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "TAX" && (
          <div className="space-y-2.5">
            {taxes.length === 0 ? (
              <p className="text-muted-foreground italic">No tax ledger entries recorded yet.</p>
            ) : (
              taxes.map((t) => (
                <div key={t.id} className="rounded-xl border border-border p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{t.taxType.replace(/_/g, " ")} — FY {t.fiscalYear}</div>
                    <div className="text-muted-foreground">Base ৳{t.baseDemandBdt.toLocaleString()} • Penalty ৳{t.penaltyBdt.toLocaleString()} • Total <strong>৳{t.totalDemandBdt.toLocaleString()}</strong></div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.status === "PAID" ? "bg-success/15 text-success" : t.status === "EXEMPT" ? "bg-info/12 text-info" : "bg-rose/15 text-rose"}`}>
                    {t.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "MAP" && (
          <div className="space-y-4">
            {Math.abs(variance) > 0.01 && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                <span>
                  Map vs Record Variance: <strong>{variance > 0 ? `+${variance}` : variance} dec</strong> (Record: {land.totalAreaDecimal} dec, Map: {land.mapAreaDecimal} dec)
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Real Bangladesh Admin Locator Map */}
              <div className="lg:col-span-5 rounded-2xl border border-border/80 bg-muted/15 p-3 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-primary">
                    {isBn ? "বাংলাদেশ অবস্থান মানচিত্র" : "Exact Plot Location"}
                  </span>
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {land.geo.district} → {land.geo.upazila} → {land.geo.mouza}
                  </span>
                </div>
                <BangladeshLandMap
                  lands={[land]}
                  isBn={isBn}
                  compact
                  focusDivision={land.geo.division}
                  focusDistrict={land.geo.district}
                  focusUpazila={land.geo.upazila}
                  focusMouza={land.geo.mouza}
                />
              </div>

              {/* Right: Dynamic Interactive Cadastral Plot Card */}
              <div className="lg:col-span-7">
                <CadastralPlotCard
                  land={land}
                  isBn={isBn}
                  onOpenFullMap={() => onNavigate("/land-property/survey-map/mouza-map")}
                  onNavigate={onNavigate}
                />
              </div>
            </div>
          </div>
        )}

        {tab === "HISTORY" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Record Chain (CS → SA → RS → BS/CITY → Mutation)
              </div>
              <div className="border-l-2 border-primary/40 pl-4 space-y-2.5">
                {land.recordChain.map((rc, i) => (
                  <div key={`${rc.survey}-${i}`}>
                    <div className="font-bold text-foreground">
                      {rc.survey} Khatian {rc.khatianNo} <span className="text-muted-foreground font-normal">({rc.year})</span>
                    </div>
                    <div className="text-muted-foreground">Recorded Owner: {rc.recordedOwner}</div>
                  </div>
                ))}
              </div>
            </div>
            {audits.length > 0 && (
              <div className="space-y-1.5 pt-3 border-t border-border">
                <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground">Audit Events</div>
                {audits.map((a) => (
                  <div key={a.id} className="text-[11px] flex justify-between gap-2 py-1 border-b border-border/50 last:border-0">
                    <span><strong>{a.action}</strong> — {a.summary}</span>
                    <span className="text-muted-foreground shrink-0">{a.timestamp.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
