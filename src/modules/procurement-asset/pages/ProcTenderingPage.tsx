import { useMemo, useState } from "react";
import { AlertTriangle, BadgeCheck, Eye, Globe2, MessageSquareWarning, Scale } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table/DataTable";
import { ViewModal } from "@/components/shared/feedback/ViewModal";
import { useConfirm } from "@/components/shared/feedback/ConfirmProvider";
import { FormInput } from "@/components/shared/form/FormInput";
import { FormSelect } from "@/components/shared/form/FormSelect";
import { FormTextarea } from "@/components/shared/form/FormTextarea";
import { PageHeader } from "@/components/shared/page-header/PageHeader";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";
import { PACKAGE_STAGE_META } from "../constants/procConstants";
import { useProcDb } from "../hooks/useProcDb";
import { appendProcAuditLog, updateProcDb } from "../services/mockProcDb";
import {
  addClarification,
  evaluateBid,
  fileBidderComplaint,
  issueNoa,
  publishTenderEgp,
} from "../services/procService";
import type { AppPackage, BidEntry, BidderComplaint } from "../types/procurement.types";

interface ProcTenderingPageProps {
  currentPath: string;
  onNavigate: (to: string) => void;
}

export function ProcTenderingPage({ currentPath, onNavigate }: ProcTenderingPageProps) {
  const { activeRole, language } = useAppStore();
  const confirm = useConfirm();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const canWrite = activeRole !== "AUD";
  const { db } = useProcDb();
  const sub = currentPath.split("/").pop() || "packages";

  // Form #4: Publish e-GP modal
  const [pubTarget, setPubTarget] = useState<AppPackage | null>(null);
  const [egpId, setEgpId] = useState("");
  const [pubDate, setPubDate] = useState(new Date().toISOString().slice(0, 10));
  const [deadline, setDeadline] = useState(new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10));
  const [validity, setValidity] = useState("90");

  // Form #5: Clarification modal
  const [clrOpen, setClrOpen] = useState(false);
  const [clrPkgId, setClrPkgId] = useState(db.packages[0]?.id || "");
  const [clrType, setClrType] = useState<"CLARIFICATION" | "CORRIGENDUM" | "TIME_EXTENSION">("CLARIFICATION");
  const [clrClause, setClrClause] = useState("ITT 14.2");
  const [clrText, setClrText] = useState("");

  // Form #7: Evaluate bid modal
  const [evalTarget, setEvalTarget] = useState<BidEntry | null>(null);
  const [coiSigned, setCoiSigned] = useState(false);
  const [evalResp, setEvalResp] = useState<"RESPONSIVE" | "NON_RESPONSIVE">("RESPONSIVE");
  const [evalReason, setEvalReason] = useState("");

  // Form #8: Issue NOA modal
  const [noaTarget, setNoaTarget] = useState<AppPackage | null>(null);
  const [noaVendorId, setNoaVendorId] = useState(db.vendors[0]?.id || "");
  const [noaValue, setNoaValue] = useState("0");
  const [boName, setBoName] = useState("");
  const [boNid, setBoNid] = useState("");
  const [boPct, setBoPct] = useState("100");

  // Form #9: Complaint modal
  const [cmpOpen, setCmpOpen] = useState(false);
  const [cmpPkgId, setCmpPkgId] = useState(db.packages[0]?.id || "");
  const [cmpVendorId, setCmpVendorId] = useState(db.vendors[0]?.id || "");
  const [cmpStage, setCmpStage] = useState<"PE" | "HOPE" | "REVIEW_PANEL">("HOPE");
  const [cmpGrounds, setCmpGrounds] = useState("");
  const [cmpPause, setCmpPause] = useState(true);

  // View Bid & Complaint modals
  const [viewingBid, setViewingBid] = useState<BidEntry | null>(null);
  const [viewingCmp, setViewingCmp] = useState<BidderComplaint | null>(null);

  // Form #6: TOC Tender Opening Sheet modal
  const [tocOpen, setTocOpen] = useState(false);
  const [tocPkgId, setTocPkgId] = useState(db.packages[0]?.id || "");
  const [tocVendorId, setTocVendorId] = useState(db.vendors[0]?.id || "");
  const [tocMembers, setTocMembers] = useState("Tahmid Afsar Shapno, Farhana Yasmin, Kamrul Islam");
  const [tocPrice, setTocPrice] = useState("4500000");
  const [tocSecPresent, setTocSecPresent] = useState(true);

  // Form #10: Consultant TOR, EOI & Negotiation modal
  const [torOpen, setTorOpen] = useState(false);
  const [torPkgId, setTorPkgId] = useState(db.packages.find((p) => p.category === "CONSULTANT")?.id || db.packages[0]?.id || "");
  const [torMethod, setTorMethod] = useState("QCBS");
  const [torTechW, setTorTechW] = useState("80");
  const [torFinW, setTorFinW] = useState("20");
  const [torShortlist, setTorShortlist] = useState("4");
  const [torFee, setTorFee] = useState("14000000");
  const [torNotes, setTorNotes] = useState("");

  const visiblePackages = useMemo(() => {
    if (sub === "consultant") return db.packages.filter((p) => p.category === "CONSULTANT");
    if (sub === "award") return db.packages.filter((p) => ["AWARD_APPROVED", "NOA_ISSUED", "CONTRACT_SIGNED", "IN_EXECUTION"].includes(p.stage));
    return db.packages;
  }, [db.packages, sub]);

  const pkgCols: DataTableColumn<AppPackage>[] = [
    { key: "code", label: "Package", sortable: true, accessor: (p) => p.packageCode, render: (p) => <span className="font-mono font-bold text-primary text-xs">{p.packageCode}</span> },
    {
      key: "title",
      label: "Title & Method",
      accessor: (p) => `${p.title} ${p.method}`,
      render: (p) => (
        <div>
          <div className="font-bold text-xs text-foreground">{p.title}</div>
          <div className="text-[10.5px] text-muted-foreground">{p.method} • {p.egpTenderId || "Unpublished"} • Valid {p.tenderValidityDays}d</div>
        </div>
      ),
    },
    {
      key: "stage",
      label: "Stage",
      accessor: (p) => p.stage,
      render: (p) => {
        const m = PACKAGE_STAGE_META[p.stage] || PACKAGE_STAGE_META.APP_PLANNED;
        return <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${m.className}`}>{isBn ? m.labelBn : m.labelEn}</span>;
      },
    },
    {
      key: "actions",
      label: "Actions",
      render: (p) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(`/procurement/tendering/packages/${p.id}`);
            }}
            className="h-7 px-2 rounded-lg bg-primary/10 text-primary text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Eye className="size-3" /> 360°
          </button>
          {canWrite && sub === "egp-sync" && p.stage !== "PUBLISHED_EGP" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPubTarget(p);
                setEgpId(`EGP-2026-${Math.floor(10000 + Math.random() * 89999)}`);
                setValidity(String(p.tenderValidityDays || 90));
              }}
              className="h-7 px-2 rounded-lg bg-blue-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Globe2 className="size-3" /> Publish
            </button>
          )}
          {canWrite && sub === "award" && p.stage === "AWARD_APPROVED" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setNoaTarget(p);
                setNoaValue(String(p.awardValueBdt || p.estimatedCostExclVat));
              }}
              className="h-7 px-2 rounded-lg bg-emerald-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <BadgeCheck className="size-3" /> Issue NOA
            </button>
          )}
        </div>
      ),
    },
  ];

  const bidCols: DataTableColumn<BidEntry>[] = [
    { key: "pkg", label: "Package", accessor: (b) => b.packageId, render: (b) => <span className="font-mono font-bold text-primary text-xs">{db.packages.find((p) => p.id === b.packageId)?.packageCode || b.packageId}</span> },
    { key: "vendor", label: "Bidder", accessor: (b) => b.vendorId, render: (b) => {
      const v = db.vendors.find((x) => x.id === b.vendorId);
      return (
        <div>
          <div className="font-bold text-xs">{v?.vendorName || b.vendorId}</div>
          {v?.debarmentStatus === "DEBARRED" && (
            <span className="px-1.5 py-0.5 rounded bg-destructive/15 text-destructive text-[9px] font-extrabold">BPPA DEBARRED</span>
          )}
        </div>
      );
    }},
    { key: "price", label: "Read-Out Price", accessor: (b) => b.readOutPriceBdt, render: (b) => <span className="tabular-nums text-xs font-semibold">৳{b.readOutPriceBdt.toLocaleString()} {b.isAbnormallyLow && <span className="ml-1 px-1.5 py-0.5 rounded bg-warning/20 text-amber-800 text-[9px] font-bold">ALT &lt;80%</span>}</span> },
    { key: "resp", label: "Status", accessor: (b) => b.responsiveness, render: (b) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${b.responsiveness === "RESPONSIVE" ? "bg-success/15 text-success" : b.responsiveness === "NON_RESPONSIVE" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}`}>{b.responsiveness}</span> },
    {
      key: "eval",
      label: "Actions",
      render: (b) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={(e) => { e.stopPropagation(); setViewingBid(b); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <Eye className="size-3" /> View
          </button>
          {canWrite && (
            <button type="button" onClick={(e) => { e.stopPropagation(); setEvalTarget(b); setCoiSigned(false); }} className="h-7 px-2 rounded-lg bg-primary text-primary-foreground text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
              <Scale className="size-3" /> TEC Eval
            </button>
          )}
        </div>
      ),
    },
  ];

  const cmpCols: DataTableColumn<BidderComplaint>[] = [
    { key: "no", label: "Complaint No", accessor: (c) => c.complaintNo, render: (c) => <span className="font-mono font-bold text-destructive text-xs">{c.complaintNo}</span> },
    { key: "stage", label: "Forum", accessor: (c) => c.stage, render: (c) => <span className="text-xs font-bold">{c.stage}</span> },
    { key: "grounds", label: "Grounds", accessor: (c) => c.grounds, render: (c) => <span className="text-xs text-muted-foreground">{c.grounds}</span> },
    { key: "pause", label: "Award Gate", accessor: (c) => (c.pausesAward ? "PAUSED" : "ACTIVE"), render: (c) => c.pausesAward ? <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">Paused</span> : <span className="text-xs">Active</span> },
    { key: "status", label: "Status", accessor: (c) => c.status, render: (c) => <span className="text-xs font-bold">{c.status}</span> },
    {
      key: "view",
      label: "View",
      render: (c) => (
        <button type="button" onClick={(e) => { e.stopPropagation(); setViewingCmp(c); }} className="h-7 px-2 rounded-lg border border-border bg-card hover:bg-muted text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
          <Eye className="size-3" /> View
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumbs={[
          { label: isBn ? "ক্রয় ও সম্পদ" : "Procurement & Asset", onClick: () => onNavigate("/procurement/dashboard") },
          { label: isBn ? "দরপত্র ও মূল্যায়ন" : "Tendering & Award" },
          { label: sub.replace(/-/g, " ").toUpperCase() },
        ]}
        primaryAction={
          canWrite && sub === "egp-sync"
            ? { label: "Clarification (Form #5)", icon: Globe2, onClick: () => setClrOpen(true) }
            : canWrite && sub === "evaluation"
              ? { label: "TOC Opening (Form #6)", icon: Scale, onClick: () => setTocOpen(true) }
              : canWrite && sub === "consultant"
                ? { label: "Consultant TOR (Form #10)", icon: BadgeCheck, onClick: () => setTorOpen(true) }
                : canWrite && sub === "complaints"
                  ? { label: "File Complaint (Form #9)", icon: MessageSquareWarning, onClick: () => setCmpOpen(true) }
                  : undefined
        }
      />

      {sub === "evaluation" ? (
        <DataTable columns={bidCols} data={db.bids} exportFilename="proc-tec-evaluation" />
      ) : sub === "complaints" ? (
        <DataTable columns={cmpCols} data={db.complaints} exportFilename="proc-complaints" />
      ) : sub === "tender-security" ? (
        <DataTable
          columns={[
            { key: "pkg", label: "Package", accessor: (b) => b.packageId, render: (b) => <span className="font-mono font-bold text-primary text-xs">{db.packages.find((p) => p.id === b.packageId)?.packageCode || b.packageId}</span> },
            { key: "vendor", label: "Bidder", accessor: (b) => b.vendorId, render: (b) => <span className="font-bold text-xs">{db.vendors.find((v) => v.id === b.vendorId)?.vendorName || b.vendorId}</span> },
            { key: "sec", label: "Security Present", accessor: (b) => (b.tenderSecurityPresent ? "YES" : "NO"), render: (b) => b.tenderSecurityPresent ? <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-[10px] font-bold">Verified</span> : <span className="px-2 py-0.5 rounded-full bg-destructive/15 text-destructive text-[10px] font-bold">Missing</span> },
            { key: "price", label: "Bid Value", accessor: (b) => b.readOutPriceBdt, render: (b) => <span className="tabular-nums text-xs">৳{b.readOutPriceBdt.toLocaleString()}</span> },
          ]}
          data={db.bids}
          exportFilename="proc-tender-securities"
        />
      ) : (
        <DataTable
          columns={pkgCols}
          data={visiblePackages}
          exportFilename={`proc-tendering-${sub}`}
          onRowClick={(p) => onNavigate(`/procurement/tendering/packages/${p.id}`)}
        />
      )}

      {/* Form #4: Publish e-GP */}
      <ViewModal open={Boolean(pubTarget)} onOpenChange={(o) => !o && setPubTarget(null)} title="Publish on e-GP (Rule 78(4) Guard — Form #4)">
        <div className="space-y-3">
          <FormInput label="e-GP Tender ID *" value={egpId} onChange={(e) => setEgpId(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="Publish Date" type="date" value={pubDate} onChange={(e) => setPubDate(e.target.value)} />
            <FormInput label="Submission Deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          <FormInput label="Tender Validity Days (60–150)" type="number" value={validity} onChange={(e) => setValidity(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPubTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!pubTarget) return;
                const res = publishTenderEgp({
                  packageId: pubTarget.id,
                  egpTenderId: egpId,
                  publishDate: pubDate,
                  submissionDeadline: deadline,
                  tenderValidityDays: Number(validity) || 90,
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(`Published ${egpId} on e-GP!`);
                setPubTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Publish Now
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #5: Clarification */}
      <ViewModal open={clrOpen} onOpenChange={(o) => !o && setClrOpen(false)} title="Pre-Bid Clarification / Corrigendum (Form #5)">
        <div className="space-y-3">
          <FormSelect label="Package" value={clrPkgId} onChange={(e) => setClrPkgId(e.target.value)} options={db.packages.map((p) => ({ value: p.id, label: `${p.packageCode} — ${p.title}` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Type" value={clrType} onChange={(e) => setClrType(e.target.value as "CLARIFICATION" | "CORRIGENDUM" | "TIME_EXTENSION")} options={[{ value: "CLARIFICATION", label: "Clarification" }, { value: "CORRIGENDUM", label: "Corrigendum" }, { value: "TIME_EXTENSION", label: "Time Extension" }]} />
            <FormInput label="Clause Ref" value={clrClause} onChange={(e) => setClrClause(e.target.value)} />
          </div>
          <FormTextarea label="Text / Answer *" value={clrText} onChange={(e) => setClrText(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setClrOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const res = addClarification({ packageId: clrPkgId, type: clrType, referenceClause: clrClause, text: clrText }, profile.nameEn, activeRole);
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Published clarification.");
                setClrOpen(false);
                setClrText("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #7: Evaluate Bid */}
      <ViewModal open={Boolean(evalTarget)} onOpenChange={(o) => !o && setEvalTarget(null)} title="TEC Evaluation — COI & Debarment Guard (Form #7)">
        <div className="space-y-3 text-xs">
          <label className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 font-bold cursor-pointer">
            <input type="checkbox" checked={coiSigned} onChange={(e) => setCoiSigned(e.target.checked)} className="size-4 accent-primary" />
            <span>I declare zero Conflict of Interest (COI) for this evaluation.</span>
          </label>
          <FormSelect label="Responsiveness" value={evalResp} onChange={(e) => setEvalResp(e.target.value as "RESPONSIVE" | "NON_RESPONSIVE")} options={[{ value: "RESPONSIVE", label: "Responsive" }, { value: "NON_RESPONSIVE", label: "Non-Responsive" }]} />
          <FormInput label="Evaluation Note / Reason" value={evalReason} onChange={(e) => setEvalReason(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEvalTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!evalTarget) return;
                const res = evaluateBid({ bidId: evalTarget.id, responsiveness: evalResp, coiSigned, reason: evalReason, actorName: profile.nameEn, actorRole: activeRole });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Bid evaluation saved.");
                setEvalTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save Evaluation
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #8: Issue NOA */}
      <ViewModal open={Boolean(noaTarget)} onOpenChange={(o) => !o && setNoaTarget(null)} title="Issue NOA & Beneficial Ownership (Form #8)">
        <div className="space-y-3">
          {noaTarget?.isAdvanceProcurement && !noaTarget.budgetConfirmed && (
            <div className="rounded-xl bg-destructive/10 border border-destructive/40 p-2.5 text-xs text-destructive font-bold flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0" />
              Advance Procurement Gate: Budget not confirmed — NOA is blocked.
            </div>
          )}
          <FormSelect label="Awarded Vendor" value={noaVendorId} onChange={(e) => setNoaVendorId(e.target.value)} options={db.vendors.map((v) => ({ value: v.id, label: v.vendorName }))} />
          <FormInput label="Award Value (BDT)" type="number" value={noaValue} onChange={(e) => setNoaValue(e.target.value)} />
          <div className="grid grid-cols-3 gap-2">
            <FormInput label="BO Name *" value={boName} onChange={(e) => setBoName(e.target.value)} />
            <FormInput label="NID/Passport *" value={boNid} onChange={(e) => setBoNid(e.target.value)} />
            <FormInput label="Share %" type="number" value={boPct} onChange={(e) => setBoPct(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNoaTarget(null)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={async () => {
                if (!noaTarget) return;
                if (!boName.trim() || !boNid.trim()) { toast.error("Beneficial Owner name & NID are required."); return; }
                const ok = await confirm({ title: `Issue NOA for ${noaTarget.packageCode}?`, description: "Verifies Beneficial Owner disclosure and locks award decision.", confirmLabel: "Yes, Issue NOA" });
                if (!ok) return;
                const res = issueNoa({
                  packageId: noaTarget.id,
                  awardedVendorId: noaVendorId,
                  awardValueBdt: Number(noaValue) || 0,
                  beneficialOwners: [{ name: boName.trim(), nidOrPassport: boNid.trim(), ownershipPct: Number(boPct) || 100 }],
                  actorName: profile.nameEn,
                  actorRole: activeRole,
                });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success(`NOA issued for ${noaTarget.packageCode}!`);
                setNoaTarget(null);
              }}
              className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              Issue NOA
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #9: File Complaint */}
      <ViewModal open={cmpOpen} onOpenChange={(o) => !o && setCmpOpen(false)} title="File Bidder Complaint (Form #9)">
        <div className="space-y-3">
          <FormSelect label="Package" value={cmpPkgId} onChange={(e) => setCmpPkgId(e.target.value)} options={db.packages.map((p) => ({ value: p.id, label: `${p.packageCode} — ${p.title}` }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormSelect label="Complainant Vendor" value={cmpVendorId} onChange={(e) => setCmpVendorId(e.target.value)} options={db.vendors.map((v) => ({ value: v.id, label: v.vendorName }))} />
            <FormSelect label="Forum" value={cmpStage} onChange={(e) => setCmpStage(e.target.value as "PE" | "HOPE" | "REVIEW_PANEL")} options={[{ value: "PE", label: "PE" }, { value: "HOPE", label: "HOPE" }, { value: "REVIEW_PANEL", label: "BPPA Review Panel" }]} />
          </div>
          <FormTextarea label="Complaint Grounds *" value={cmpGrounds} onChange={(e) => setCmpGrounds(e.target.value)} />
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={cmpPause} onChange={(e) => setCmpPause(e.target.checked)} className="size-4 accent-primary" />
            <span>Pause Award Process until resolved</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCmpOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const res = fileBidderComplaint({ packageId: cmpPkgId, complainantVendorId: cmpVendorId, stage: cmpStage, grounds: cmpGrounds, pausesAward: cmpPause, actorName: profile.nameEn, actorRole: activeRole });
                if (!res.ok) { toast.error(res.error); return; }
                toast.success("Complaint logged.");
                setCmpOpen(false);
                setCmpGrounds("");
              }}
              className="h-9 px-4 rounded-lg bg-destructive text-destructive-foreground text-xs font-bold cursor-pointer"
            >
              Submit Complaint
            </button>
          </div>
        </div>
      </ViewModal>

      {/* View Bid Details Modal */}
      <ViewModal open={Boolean(viewingBid)} onOpenChange={(o) => !o && setViewingBid(null)} title="Bid Submission Details" size="md">
        {viewingBid && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Package</span><strong className="font-mono text-primary">{db.packages.find((p) => p.id === viewingBid.packageId)?.packageCode || viewingBid.packageId}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Bidder</span><strong>{db.vendors.find((v) => v.id === viewingBid.vendorId)?.vendorName || viewingBid.vendorId}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Read-Out Price</span><strong className="tabular-nums">৳{viewingBid.readOutPriceBdt.toLocaleString()}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Responsiveness</span><strong>{viewingBid.responsiveness}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Tender Security</span><strong>{viewingBid.tenderSecurityPresent ? "Verified" : "Missing"}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">ALT Flag (&lt;80%)</span><strong>{viewingBid.isAbnormallyLow ? "Yes — Requires Justification" : "No"}</strong></div>
          </div>
        )}
      </ViewModal>

      {/* View Complaint Details Modal */}
      <ViewModal open={Boolean(viewingCmp)} onOpenChange={(o) => !o && setViewingCmp(null)} title={viewingCmp ? `${viewingCmp.complaintNo} — Complaint Details` : "Complaint Details"} size="md">
        {viewingCmp && (
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/30 border border-border p-4 text-xs">
            <div><span className="text-[10px] text-muted-foreground block">Complaint No</span><strong className="font-mono text-destructive">{viewingCmp.complaintNo}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Forum</span><strong>{viewingCmp.stage}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Status</span><strong>{viewingCmp.status}</strong></div>
            <div><span className="text-[10px] text-muted-foreground block">Award Gate</span><strong>{viewingCmp.pausesAward ? "Paused" : "Active"}</strong></div>
            <div className="col-span-2"><span className="text-[10px] text-muted-foreground block">Grounds</span><p className="text-foreground leading-relaxed">{viewingCmp.grounds}</p></div>
          </div>
        )}
      </ViewModal>

      {/* Form #6: TOC Tender Opening Sheet Modal */}
      <ViewModal open={tocOpen} onOpenChange={(o) => !o && setTocOpen(false)} title="TOC Tender Opening Sheet (Form #6)" subtitle="Min 3 TOC members required • Auto-flags Abnormally Low Tender (< 80% estimate)">
        <div className="space-y-3 text-xs">
          <FormSelect label="Package *" value={tocPkgId} onChange={(e) => setTocPkgId(e.target.value)} options={db.packages.map((p) => ({ value: p.id, label: `${p.packageCode} — ${p.title}` }))} />
          <FormSelect label="Bidder / Vendor *" value={tocVendorId} onChange={(e) => setTocVendorId(e.target.value)} options={db.vendors.map((v) => ({ value: v.id, label: v.vendorName }))} />
          <FormInput label="TOC Members (comma-separated, min 3) *" value={tocMembers} onChange={(e) => setTocMembers(e.target.value)} />
          <FormInput label="Read-Out Bid Price (BDT) *" type="number" min="0" value={tocPrice} onChange={(e) => setTocPrice(e.target.value)} />
          <label className="flex items-center gap-2 font-semibold cursor-pointer">
            <input type="checkbox" checked={tocSecPresent} onChange={(e) => setTocSecPresent(e.target.checked)} className="size-4 accent-primary" />
            <span>Tender Security Present &amp; Verified</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTocOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const members = tocMembers.split(",").map((m) => m.trim()).filter(Boolean);
                if (members.length < 3) {
                  toast.error("At least 3 TOC committee members are required.");
                  return;
                }
                const pkg = db.packages.find((p) => p.id === tocPkgId);
                const price = Math.max(0, Number(tocPrice) || 0);
                const isAlt = pkg ? price < pkg.estimatedCostExclVat * 0.8 : false;
                const newBid: BidEntry = {
                  id: `bid-${Date.now()}`,
                  packageId: tocPkgId,
                  vendorId: tocVendorId,
                  readOutPriceBdt: price,
                  tenderSecurityPresent: tocSecPresent,
                  debarmentPassed: db.vendors.find((v) => v.id === tocVendorId)?.debarmentStatus !== "DEBARRED",
                  responsiveness: "PENDING",
                  isAbnormallyLow: isAlt,
                };
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    {
                      ...curr,
                      bids: [newBid, ...curr.bids],
                      packages: curr.packages.map((p) => (p.id === tocPkgId ? { ...p, stage: "OPENED_TOC" } : p)),
                    },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "TOC_BID_OPENED",
                      category: "BID_ACCESS",
                      entityRef: pkg?.packageCode || tocPkgId,
                      summary: `Opened bid ৳${price.toLocaleString()} (${members.length} TOC members${isAlt ? ", ALT <80%" : ""}).`,
                    },
                  ),
                );
                toast.success(`TOC bid logged${isAlt ? " — ALT (<80%) flagged!" : "."}`);
                setTocOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Record Opening
            </button>
          </div>
        </div>
      </ViewModal>

      {/* Form #10: Consultant TOR, EOI & Negotiation Modal */}
      <ViewModal open={torOpen} onOpenChange={(o) => !o && setTorOpen(false)} title="Consultant TOR, EOI & Negotiation (Form #10)" subtitle="QCBS/FBS/LCS/QBS/SSS/IC • Weights must sum to 100% • Max 6 shortlisted firms">
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormSelect label="Consultant Package *" value={torPkgId} onChange={(e) => setTorPkgId(e.target.value)} options={db.packages.map((p) => ({ value: p.id, label: `${p.packageCode} — ${p.title}` }))} />
            <FormSelect label="Selection Method *" value={torMethod} onChange={(e) => setTorMethod(e.target.value)} options={[{ value: "QCBS", label: "QCBS" }, { value: "FBS", label: "FBS" }, { value: "LCS", label: "LCS" }, { value: "QBS", label: "QBS" }, { value: "SSS", label: "SSS" }, { value: "IC", label: "IC" }]} />
            <FormInput label="Technical Weight (%)" type="number" value={torTechW} onChange={(e) => setTorTechW(e.target.value)} />
            <FormInput label="Financial Weight (%)" type="number" value={torFinW} onChange={(e) => setTorFinW(e.target.value)} />
            <FormInput label="Shortlisted Firms (max 6)" type="number" min="1" max="6" value={torShortlist} onChange={(e) => setTorShortlist(e.target.value)} />
            <FormInput label="Final Agreed Fee (BDT)" type="number" min="0" value={torFee} onChange={(e) => setTorFee(e.target.value)} />
          </div>
          <FormTextarea label="Negotiation Minutes / TOR Summary *" value={torNotes} onChange={(e) => setTorNotes(e.target.value)} placeholder="Key deliverables, personnel CVs verified, and agreed fee schedule..." />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTorOpen(false)} className="h-9 px-3 rounded-lg border border-border text-xs font-bold cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={() => {
                const tw = Number(torTechW) || 0;
                const fw = Number(torFinW) || 0;
                const sl = Number(torShortlist) || 0;
                if (tw + fw !== 100) { toast.error(`Tech (${tw}%) + Fin (${fw}%) must equal 100%.`); return; }
                if (sl < 1 || sl > 6) { toast.error("Shortlisted firms must be between 1 and 6 per PPR."); return; }
                if (!torNotes.trim()) { toast.error("Negotiation minutes / TOR summary is required."); return; }
                const pkg = db.packages.find((p) => p.id === torPkgId);
                updateProcDb((curr) =>
                  appendProcAuditLog(
                    {
                      ...curr,
                      packages: curr.packages.map((p) => (p.id === torPkgId ? { ...p, method: torMethod as AppPackage["method"], awardValueBdt: Math.max(0, Number(torFee) || 0) } : p)),
                    },
                    {
                      actorName: profile.nameEn,
                      actorRole: activeRole,
                      action: "CONSULTANT_TOR_SAVED",
                      category: "GENERAL",
                      entityRef: pkg?.packageCode || torPkgId,
                      summary: `${torMethod} (${tw}/${fw}), ${sl} shortlisted, agreed fee ৳${(Number(torFee) || 0).toLocaleString()}.`,
                    },
                  ),
                );
                toast.success("Consultant TOR & negotiation saved.");
                setTorOpen(false);
                setTorNotes("");
              }}
              className="h-9 px-4 rounded-lg bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
            >
              Save TOR &amp; Minutes
            </button>
          </div>
        </div>
      </ViewModal>
    </div>
  );
}
