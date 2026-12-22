import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Clock, FileCheck2, MailWarning } from "lucide-react";
import { useEOfficeDb } from "@/modules/e-office/hooks/useEOfficeDb";
import { useAppStore } from "@/stores/useAppStore";

interface NotificationItem {
  id: string;
  titleEn: string;
  titleBn: string;
  detailEn: string;
  detailBn: string;
  time: string;
  type: "urgent" | "approval" | "reminder";
  read: boolean;
  to: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n-1",
    titleEn: "Urgent Dak Assigned",
    titleBn: "জরুরি ডাক ন্যস্ত করা হয়েছে",
    detailEn: "DAK-2026-00142 requires action within 24 hours.",
    detailBn: "DAK-2026-00142 ২৪ ঘণ্টার মধ্যে নিষ্পত্তি প্রয়োজন।",
    time: "12m ago",
    type: "urgent",
    read: false,
    to: "/e-office/my-desk/inbox",
  },
  {
    id: "n-2",
    titleEn: "Note Awaiting Approval",
    titleBn: "নোট অনুমোদনের অপেক্ষায়",
    detailEn: "Nothi 05.00.0000.130.08.0042.26 submitted by SAS.",
    detailBn: "নথি 05.00.0000.130.08.0042.26 অনুমোদনের জন্য পেশ করা হয়েছে।",
    time: "45m ago",
    type: "approval",
    read: false,
    to: "/e-office/noting/awaiting-decision",
  },
  {
    id: "n-3",
    titleEn: "Potro Reply Reminder Due",
    titleBn: "তাগিদপত্রের সময়সীমা আসন্ন",
    detailEn: "Reminder #2 scheduled for Office Memo 104.",
    detailBn: "অফিস স্মারক ১০৪-এর জন্য তাগিদপত্র নির্ধারিত।",
    time: "2h ago",
    type: "reminder",
    read: true,
    to: "/e-office/potro/follow-up",
  },
];

interface NotificationMenuProps {
  onNavigate: (to: string) => void;
}

export function NotificationMenu({ onNavigate }: NotificationMenuProps) {
  const { language } = useAppStore();
  const { db } = useEOfficeDb();
  const [isOpen, setIsOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const items = useMemo<NotificationItem[]>(() => {
    const out: NotificationItem[] = [];
    const unassignedCount = db.daks.filter((d) => d.status === "UNASSIGNED").length;
    const awaitingNothiCount = db.nothis.filter((n) => n.status === "AWAITING_APPROVAL").length;
    const awaitingJariCount = db.potros.filter((p) => p.status === "APPROVED_AWAITING_JARI").length;
    if (unassignedCount > 0) {
      out.push({
        id: "live-unassigned",
        titleEn: `${unassignedCount} Unassigned Dak Pending`,
        titleBn: `${unassignedCount}টি অবণ্টিত ডাক অপেক্ষমাণ`,
        detailEn: "Awaiting distribution from Central Registry.",
        detailBn: "কেন্দ্রীয় রেজিস্ট্রি থেকে বণ্টনের অপেক্ষায়।",
        time: "Live",
        type: "urgent",
        read: readIds.includes("live-unassigned"),
        to: "/e-office/dak/unassigned",
      });
    }
    if (awaitingNothiCount > 0) {
      out.push({
        id: "live-nothi",
        titleEn: `${awaitingNothiCount} Nothi Awaiting Approval`,
        titleBn: `${awaitingNothiCount}টি নথি অনুমোদনের অপেক্ষায়`,
        detailEn: "Ready for decision on your desk queue.",
        detailBn: "সিদ্ধান্তের জন্য অপেক্ষমাণ।",
        time: "Live",
        type: "approval",
        read: readIds.includes("live-nothi"),
        to: "/e-office/my-desk/awaiting-approval",
      });
    }
    if (awaitingJariCount > 0) {
      out.push({
        id: "live-jari",
        titleEn: `${awaitingJariCount} Approved Potro Ready for Jari`,
        titleBn: `${awaitingJariCount}টি অনুমোদিত পত্র জারির অপেক্ষায়`,
        detailEn: "Issue Smarok number and dispatch.",
        detailBn: "স্মারক নম্বর বরাদ্দ ও প্রেরণের জন্য প্রস্তুত।",
        time: "Live",
        type: "reminder",
        read: readIds.includes("live-jari"),
        to: "/e-office/potro/awaiting-jari",
      });
    }
    return out.length > 0 ? out : INITIAL_NOTIFICATIONS;
  }, [db.daks, db.nothis, db.potros, readIds]);

  const unreadCount = items.filter((item) => !item.read).length;

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const markAllRead = () => {
    setReadIds(items.map((item) => item.id));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="relative size-9 grid place-items-center rounded-lg hover:bg-muted text-foreground/80 hover:text-foreground transition-colors duration-200 cursor-pointer"
        title={language === "bn" ? "বিজ্ঞপ্তি" : "Notifications"}
      >
        <Bell className={`size-4.5 ${unreadCount > 0 ? "text-primary" : ""}`} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 px-1 py-0.2 text-[8px] font-extrabold bg-destructive text-destructive-foreground rounded-full min-w-[14px] text-center shadow-xs">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-11.5 w-[340px] bg-popover/95 backdrop-blur-xl border border-border rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-4 py-3 border-b border-border/70 bg-muted/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-foreground">
                {language === "bn" ? "বিজ্ঞপ্তি" : "Notifications"}
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-primary/15 text-primary rounded-full">
                  {unreadCount}
                </span>
              )}
              <span className="px-1.5 py-0.5 text-[9px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 rounded-full">
                {language === "bn" ? "ডেমো" : "Demo"}
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
              >
                {language === "bn" ? "সব পঠিত" : "Mark all read"}
              </button>
            )}
          </div>

          <div className="max-h-[300px] overflow-y-auto divide-y divide-border/60">
            {items.map((item) => {
              const Icon =
                item.type === "urgent"
                  ? MailWarning
                  : item.type === "approval"
                    ? FileCheck2
                    : Clock;
              const iconTone =
                item.type === "urgent"
                  ? "bg-destructive/10 text-destructive"
                  : item.type === "approval"
                    ? "bg-warning/15 text-warning"
                    : "bg-info/15 text-info";

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setReadIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
                    onNavigate(item.to);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-muted/60 transition-colors cursor-pointer ${
                    !item.read ? "bg-primary/5" : ""
                  }`}
                >
                  <div className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${iconTone}`}>
                    <Icon className="size-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-foreground truncate">
                        {language === "bn" ? item.titleBn : item.titleEn}
                      </span>
                      {!item.read && (
                        <span className="size-1.5 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                      {language === "bn" ? item.detailBn : item.detailEn}
                    </p>
                    <span className="text-[9px] text-muted-foreground/80 mt-1 block">
                      {item.time}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
