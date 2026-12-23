import { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  Calendar,
  CornerDownLeft,
  CreditCard,
  FileText,
  FolderOpen,
  Lock,
  Mail,
  MessageSquare,
  Search,
  Send,
  UserCheck,
} from "lucide-react";
import { getFlattenedMenuItems } from "@/config/menu/menuRegistry";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { useCspDb } from "@/modules/citizen-services/hooks/useCspDb";
import { isDakMaskedForUser, isNothiMaskedForUser } from "@/modules/e-office/utils/delegation";
import { DEMO_ROLE_PROFILES, useAppStore } from "@/stores/useAppStore";

interface GlobalSearchInputProps {
  moduleId?: string;
  onNavigate: (to: string) => void;
}

type SearchResultKind = "MENU" | "DAK" | "NOTHI" | "POTRO" | "UO" | "MEETING" | "LIBRARY" | "CSP_APP" | "CSP_CERT" | "CSP_PAY";

interface SearchResultItem {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle: string;
  to: string;
  masked?: boolean;
}

const KIND_META: Record<
  SearchResultKind,
  { labelEn: string; labelBn: string; icon: typeof FileText; tone: string }
> = {
  MENU: {
    labelEn: "Menus",
    labelBn: "মেনু",
    icon: FileText,
    tone: "bg-muted text-muted-foreground",
  },
  DAK: {
    labelEn: "Dak",
    labelBn: "ডাক",
    icon: Mail,
    tone: "bg-info/12 text-info",
  },
  NOTHI: {
    labelEn: "Nothi",
    labelBn: "নথি",
    icon: FolderOpen,
    tone: "bg-primary/12 text-primary",
  },
  POTRO: {
    labelEn: "Potro",
    labelBn: "পত্র",
    icon: Send,
    tone: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  },
  UO: {
    labelEn: "UO Notes",
    labelBn: "ইউ.ও. নোট",
    icon: MessageSquare,
    tone: "bg-violet-500/12 text-violet-700 dark:text-violet-400",
  },
  MEETING: {
    labelEn: "Meetings",
    labelBn: "সভা",
    icon: Calendar,
    tone: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
  },
  LIBRARY: {
    labelEn: "Library & Guard Files",
    labelBn: "লাইব্রেরি ও গার্ড ফাইল",
    icon: BookOpen,
    tone: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  },
  CSP_APP: {
    labelEn: "Citizen Applications",
    labelBn: "নাগরিক আবেদন",
    icon: UserCheck,
    tone: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  },
  CSP_CERT: {
    labelEn: "Citizen Certificates",
    labelBn: "নাগরিক সনদ",
    icon: Award,
    tone: "bg-primary/12 text-primary",
  },
  CSP_PAY: {
    labelEn: "Citizen Payments",
    labelBn: "নাগরিক পেমেন্ট",
    icon: CreditCard,
    tone: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
  },
};

export function GlobalSearchInput({
  moduleId = "e-office",
  onNavigate,
}: GlobalSearchInputProps) {
  const { language, activeRole } = useAppStore();
  const isBn = language === "bn";
  const profile = DEMO_ROLE_PROFILES[activeRole];
  const { db } = useEOfficeDb();
  const { db: cspDb } = useCspDb();

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const allMenus = useMemo(() => getFlattenedMenuItems(moduleId), [moduleId]);

  const flatResults = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();

    if (!q) {
      return allMenus.slice(0, 6).map((item) => ({
        id: `menu-${item.to}`,
        kind: "MENU",
        title: isBn ? item.labelBn : item.labelEn,
        subtitle: isBn ? item.parentBn : item.parentEn,
        to: item.to,
      }));
    }

    const menus: SearchResultItem[] = allMenus
      .filter(
        (item) =>
          item.labelEn.toLowerCase().includes(q) ||
          item.labelBn.toLowerCase().includes(q) ||
          item.parentEn.toLowerCase().includes(q) ||
          item.parentBn.toLowerCase().includes(q),
      )
      .slice(0, 4)
      .map((item) => ({
        id: `menu-${item.to}`,
        kind: "MENU",
        title: isBn ? item.labelBn : item.labelEn,
        subtitle: isBn ? item.parentBn : item.parentEn,
        to: item.to,
      }));

    const daks: SearchResultItem[] = db.daks
      .filter((d) => {
        const isMasked = isDakMaskedForUser(d, activeRole, profile.postId);
        if (isMasked) {
          return (
            d.diaryNo.toLowerCase().includes(q) ||
            (d.trackingNo?.toLowerCase().includes(q) ?? false)
          );
        }
        return (
          d.diaryNo.toLowerCase().includes(q) ||
          (d.trackingNo?.toLowerCase().includes(q) ?? false) ||
          d.subject.toLowerCase().includes(q) ||
          d.senderName.toLowerCase().includes(q) ||
          d.senderOrg.toLowerCase().includes(q)
        );
      })
      .slice(0, 4)
      .map((d) => {
        const isMasked = isDakMaskedForUser(d, activeRole, profile.postId);
        return {
          id: `dak-${d.id}`,
          kind: "DAK",
          title: isMasked
            ? isBn
              ? "সিলকৃত / গোপনীয় ডাক"
              : "Sealed / Confidential Dak"
            : d.subject,
          subtitle: isMasked
            ? `${d.diaryNo} • ${isBn ? "সীমিত প্রবেশাধিকার" : "Restricted Access"}`
            : `${d.diaryNo}${d.trackingNo ? ` • ${d.trackingNo}` : ""} • ${d.senderOrg}`,
          to: `/e-office/dak/${d.id}`,
          masked: isMasked,
        };
      });

    const nothis: SearchResultItem[] = db.nothis
      .filter((n) => {
        const isMasked = isNothiMaskedForUser(n, db.daks, activeRole, profile.postId);
        if (isMasked) return n.nothiNo.toLowerCase().includes(q);
        return (
          n.nothiNo.toLowerCase().includes(q) ||
          n.subject.toLowerCase().includes(q)
        );
      })
      .slice(0, 4)
      .map((n) => {
        const isMasked = isNothiMaskedForUser(n, db.daks, activeRole, profile.postId);
        return {
          id: `nothi-${n.id}`,
          kind: "NOTHI",
          title: isMasked
            ? isBn
              ? "গোপনীয় নথি"
              : "Confidential Nothi"
            : n.subject,
          subtitle: isMasked
            ? `${n.nothiNo} • ${isBn ? "সীমিত প্রবেশাধিকার" : "Restricted Access"}`
            : `${n.nothiNo} • ${n.status.replace(/_/g, " ")}`,
          to: `/e-office/nothi/${n.id}`,
          masked: isMasked,
        };
      });

    const potros: SearchResultItem[] = db.potros
      .filter((p) => {
        const linkedNothi = db.nothis.find((n) => n.id === p.nothiId);
        const isMasked = isNothiMaskedForUser(linkedNothi, db.daks, activeRole, profile.postId);
        if (isMasked) {
          return (
            (p.smarokNo?.toLowerCase().includes(q) ?? false) ||
            p.nothiNo.toLowerCase().includes(q)
          );
        }
        return (
          (p.smarokNo?.toLowerCase().includes(q) ?? false) ||
          p.nothiNo.toLowerCase().includes(q) ||
          p.subject.toLowerCase().includes(q)
        );
      })
      .slice(0, 4)
      .map((p) => {
        const linkedNothi = db.nothis.find((n) => n.id === p.nothiId);
        const isMasked = isNothiMaskedForUser(linkedNothi, db.daks, activeRole, profile.postId);
        return {
          id: `potro-${p.id}`,
          kind: "POTRO",
          title: isMasked
            ? isBn
              ? "গোপনীয় পত্র"
              : "Confidential Potro"
            : p.subject,
          subtitle: isMasked
            ? `${p.smarokNo || p.nothiNo} • ${isBn ? "সীমিত প্রবেশাধিকার" : "Restricted Access"}`
            : `${p.smarokNo || p.nothiNo} • ${p.potroType.replace(/_/g, " ")}`,
          to: `/e-office/potro/${p.id}`,
          masked: isMasked,
        };
      });

    const uoNotes: SearchResultItem[] = db.uoNotes
      .filter(
        (u) =>
          u.refNo.toLowerCase().includes(q) ||
          u.subject.toLowerCase().includes(q),
      )
      .slice(0, 3)
      .map((u) => ({
        id: `uo-${u.id}`,
        kind: "UO",
        title: u.subject,
        subtitle: `${u.refNo} • ${u.status.replace(/_/g, " ")}`,
        to: `/e-office/noting/uo-notes?openId=${u.id}`,
      }));

    const meetings: SearchResultItem[] = db.meetings
      .filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          (m.noticeSmarokNo?.toLowerCase().includes(q) ?? false) ||
          m.venueOrLink.toLowerCase().includes(q),
      )
      .slice(0, 3)
      .map((m) => ({
        id: `mtg-${m.id}`,
        kind: "MEETING",
        title: m.title,
        subtitle: `${m.meetingDate} • ${m.venueOrLink}`,
        to: `/e-office/meetings/upcoming?openId=${m.id}`,
      }));

    const guardFiles: SearchResultItem[] = db.guardFiles
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.referenceNo.toLowerCase().includes(q) ||
          g.issuingAuthority.toLowerCase().includes(q),
      )
      .slice(0, 3)
      .map((g) => ({
        id: `gf-${g.id}`,
        kind: "LIBRARY",
        title: g.title,
        subtitle: `${g.referenceNo} • ${g.category.replace(/_/g, " ")}`,
        to: "/e-office/nothi/guard-file",
      }));

    const cspApps: SearchResultItem[] = cspDb.applications
      .filter(
        (a) =>
          a.trackingNo.toLowerCase().includes(q) ||
          a.applicantName.toLowerCase().includes(q) ||
          a.purpose.toLowerCase().includes(q),
      )
      .slice(0, 4)
      .map((a) => ({
        id: `csp-app-${a.id}`,
        kind: "CSP_APP",
        title: `${a.trackingNo} — ${a.applicantName}`,
        subtitle: `${a.status.replace(/_/g, " ")} • ${a.purpose.slice(0, 50)}`,
        to: "/citizen-services/applications/all",
      }));

    const cspCerts: SearchResultItem[] = cspDb.certificates
      .filter(
        (c) =>
          c.certificateNo.toLowerCase().includes(q) ||
          c.holderName.toLowerCase().includes(q) ||
          c.trackingNo.toLowerCase().includes(q),
      )
      .slice(0, 3)
      .map((c) => ({
        id: `csp-cert-${c.id}`,
        kind: "CSP_CERT",
        title: `${c.certificateNo} — ${c.holderName}`,
        subtitle: `${c.serviceNameEn} • ${c.status}`,
        to: "/citizen-services/certificates/issued",
      }));

    const cspPays: SearchResultItem[] = cspDb.payments
      .filter(
        (p) =>
          p.receiptNo.toLowerCase().includes(q) ||
          p.trackingNo.toLowerCase().includes(q) ||
          (p.demandNoteNo?.toLowerCase().includes(q) ?? false) ||
          (p.transactionRef?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 3)
      .map((p) => ({
        id: `csp-pay-${p.id}`,
        kind: "CSP_PAY",
        title: `${p.receiptNo} — ৳${p.totalAmount.toLocaleString()}`,
        subtitle: `${p.trackingNo} • ${p.status}`,
        to: "/citizen-services/payments/register",
      }));

    return [...menus, ...daks, ...nothis, ...potros, ...uoNotes, ...meetings, ...guardFiles, ...cspApps, ...cspCerts, ...cspPays];
  }, [allMenus, db.daks, db.nothis, db.potros, db.uoNotes, db.meetings, db.guardFiles, cspDb.applications, cspDb.certificates, cspDb.payments, query, isBn, profile.postId, activeRole]);

  const grouped = useMemo(() => {
    const order: SearchResultKind[] = ["MENU", "CSP_APP", "CSP_CERT", "CSP_PAY", "DAK", "NOTHI", "POTRO", "UO", "MEETING", "LIBRARY"];
    return order
      .map((kind) => ({
        kind,
        items: flatResults.filter((r) => r.kind === kind),
      }))
      .filter((g) => g.items.length > 0);
  }, [flatResults]);

  useEffect(() => {
    setFocusedIndex(0);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSelect = (to: string) => {
    onNavigate(to);
    setIsOpen(false);
    setQuery("");
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setIsOpen(true);
      return;
    }
    if (flatResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex((prev) => (prev + 1) % flatResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = flatResults[focusedIndex];
      if (target) handleSelect(target.to);
    }
  };

  let runningIndex = -1;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setIsOpen((v) => !v);
          window.setTimeout(() => inputRef.current?.focus(), 40);
        }}
        aria-label={isBn ? "খুঁজুন" : "Search records and menus"}
        className="md:hidden size-9 grid place-items-center rounded-lg border border-border/80 bg-muted/40 hover:bg-muted text-foreground cursor-pointer shrink-0"
      >
        <Search className="size-4" />
      </button>

      <div className="relative group hidden md:block">
        <Search className="size-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="gov360-search-listbox"
          aria-autocomplete="list"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder={
            isBn
              ? "ডাক, নথি, স্মারক বা মেনু খুঁজুন..."
              : "Search Dak, Nothi, Potro, or menus..."
          }
          className="w-60 lg:w-72 focus:w-88 pl-10 pr-14 h-9.5 rounded-full bg-muted/80 border border-border/70 focus:border-primary/80 focus:bg-card focus:ring-4 focus:ring-primary/10 outline-none text-xs transition-all duration-300 font-semibold text-foreground placeholder:text-muted-foreground"
        />
        <kbd className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-card border border-border text-muted-foreground shadow-2xs select-none pointer-events-none">
          ⌘K
        </kbd>
      </div>

      {isOpen && (
        <div
          id="gov360-search-listbox"
          role="listbox"
          className="fixed left-3 right-3 top-16 md:absolute md:left-auto md:right-0 md:top-11.5 md:w-[440px] bg-popover/95 backdrop-blur-xl border border-border rounded-lg shadow-[0_20px_50px_rgba(0,0,0,0.14)] overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="p-2 border-b border-border/70 md:hidden">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
              autoFocus
              placeholder={
                isBn
                  ? "ডাক, নথি, স্মারক বা মেনু খুঁজুন..."
                  : "Search Dak, Nothi, Potro, or menus..."
              }
              className="w-full h-9 px-3 rounded-lg bg-muted border border-border text-xs font-semibold outline-none focus:border-primary"
            />
          </div>
          <div className="px-4 py-2.5 bg-muted/40 border-b border-border/70 flex items-center justify-between text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest">
            <span>
              {query.trim()
                ? `${isBn ? "ফলাফল" : "Search Results"} (${flatResults.length})`
                : isBn
                  ? "দ্রুত অ্যাক্সেস মেনু"
                  : "Quick Access Menus"}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-muted text-[8.5px] font-bold lowercase tracking-normal">
              ↑↓ enter • esc
            </span>
          </div>

          <div className="max-h-96 overflow-y-auto p-1.5 space-y-2">
            {grouped.map((group) => {
              const meta = KIND_META[group.kind];
              const Icon = meta.icon;
              return (
                <div key={group.kind} className="space-y-0.5">
                  <div className="px-2.5 pt-1 pb-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                    <span>{isBn ? meta.labelBn : meta.labelEn}</span>
                    <span className="tabular-nums">{group.items.length}</span>
                  </div>
                  {group.items.map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isFocused = idx === focusedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setFocusedIndex(idx)}
                        onClick={() => handleSelect(item.to)}
                        className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-md transition-colors cursor-pointer ${
                          isFocused
                            ? "bg-primary/10 text-primary"
                            : "text-foreground/85 hover:bg-muted/70"
                        }`}
                      >
                        <div
                          className={`size-7 rounded-md flex items-center justify-center shrink-0 ${
                            item.masked
                              ? "bg-warning/15 text-amber-700 dark:text-warning"
                              : meta.tone
                          }`}
                        >
                          {item.masked ? (
                            <Lock className="size-3.5" />
                          ) : (
                            <Icon className="size-3.5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[11.5px] font-bold truncate">
                            {item.title}
                          </div>
                          <div className="text-[10px] text-muted-foreground truncate tabular-nums">
                            {item.subtitle}
                          </div>
                        </div>
                        {isFocused && (
                          <CornerDownLeft className="size-3 text-primary shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {flatResults.length === 0 && (
              <div className="px-4 py-8 text-center text-muted-foreground font-semibold text-[11px]">
                {isBn
                  ? "কোনো ডাক, নথি, পত্র বা মেনু পাওয়া যায়নি।"
                  : "No matching menus, Dak, Nothi, or Potro found."}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
