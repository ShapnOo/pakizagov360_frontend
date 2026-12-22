import {
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  FolderOpen,
  PauseCircle,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type GenericStatus =
  | "UNASSIGNED"
  | "IN_PROGRESS"
  | "IN_NOTHI"
  | "RUNNING"
  | "AWAITING_APPROVAL"
  | "APPROVED_AWAITING_JARI"
  | "APPROVED"
  | "ISSUED"
  | "DISPATCHED"
  | "DELIVERED"
  | "FAILED"
  | "DRAFT"
  | "SIGNED"
  | "RETURNED"
  | "REJECTED"
  | "PARKED"
  | "CLOSED"
  | "NO_ACTION"
  | "ARCHIVED"
  | "DUE_FOR_REVIEW"
  | "PROPOSED_DESTRUCTION"
  | "DESTROYED"
  | "PENDING"
  | "COMPLETED"
  | "OVERDUE";

interface StatusPillProps {
  status: GenericStatus;
  language?: "en" | "bn";
  labelOverride?: string;
  className?: string;
}

const STATUS_META: Record<
  GenericStatus,
  { en: string; bn: string; classes: string; Icon: typeof Clock }
> = {
  UNASSIGNED: { en: "Unassigned", bn: "অবন্টিত", classes: "bg-warning/15 text-amber-700 dark:text-warning", Icon: Clock },
  IN_PROGRESS: { en: "In Progress", bn: "চলমান", classes: "bg-info/15 text-info", Icon: Clock },
  IN_NOTHI: { en: "In Nothi", bn: "নথিতে উপস্থাপিত", classes: "bg-primary/12 text-primary", Icon: FolderOpen },
  RUNNING: { en: "Running", bn: "চলমান", classes: "bg-primary/12 text-primary", Icon: FolderOpen },
  AWAITING_APPROVAL: { en: "Awaiting Approval", bn: "অনুমোদনের অপেক্ষায়", classes: "bg-warning/15 text-amber-700 dark:text-warning", Icon: Clock },
  APPROVED_AWAITING_JARI: { en: "Awaiting Jari", bn: "জারির অপেক্ষায়", classes: "bg-info/15 text-info", Icon: Send },
  APPROVED: { en: "Approved", bn: "অনুমোদিত", classes: "bg-success/15 text-success", Icon: CheckCircle2 },
  ISSUED: { en: "Issued", bn: "জারিকৃত", classes: "bg-success/15 text-success", Icon: Send },
  DISPATCHED: { en: "Dispatched", bn: "প্রেরিত", classes: "bg-info/15 text-info", Icon: Send },
  DELIVERED: { en: "Delivered", bn: "পৌঁছেছে", classes: "bg-success/15 text-success", Icon: CheckCircle2 },
  FAILED: { en: "Failed", bn: "ব্যর্থ", classes: "bg-destructive/15 text-destructive", Icon: XCircle },
  DRAFT: { en: "Draft", bn: "খসড়া", classes: "bg-muted text-muted-foreground", Icon: FileEdit },
  SIGNED: { en: "Signed", bn: "স্বাক্ষরিত", classes: "bg-success/15 text-success", Icon: CheckCircle2 },
  RETURNED: { en: "Returned", bn: "ফেরত", classes: "bg-rose/15 text-rose", Icon: RotateCcw },
  REJECTED: { en: "Rejected", bn: "নামঞ্জুর", classes: "bg-destructive/15 text-destructive", Icon: XCircle },
  PARKED: { en: "Parked", bn: "স্থগিত", classes: "bg-violet/15 text-violet", Icon: PauseCircle },
  CLOSED: { en: "Closed", bn: "নিষ্পত্তিকৃত", classes: "bg-muted text-foreground/80", Icon: CheckCircle2 },
  NO_ACTION: { en: "No Action", bn: "কার্যক্রমহীন", classes: "bg-muted text-muted-foreground", Icon: CheckCircle2 },
  ARCHIVED: { en: "Archived", bn: "সংরক্ষিত", classes: "bg-info/12 text-info", Icon: Archive },
  DUE_FOR_REVIEW: { en: "Due for Review", bn: "পর্যালোচনা যোগ্য", classes: "bg-warning/15 text-amber-700 dark:text-warning", Icon: Clock },
  PROPOSED_DESTRUCTION: { en: "Proposed Destruction", bn: "বিনষ্টের প্রস্তাব", classes: "bg-rose/15 text-rose", Icon: XCircle },
  DESTROYED: { en: "Destroyed", bn: "বিনষ্টকৃত", classes: "bg-destructive/15 text-destructive", Icon: XCircle },
  PENDING: { en: "Pending", bn: "অনিষ্পন্ন", classes: "bg-warning/15 text-amber-700 dark:text-warning", Icon: Clock },
  COMPLETED: { en: "Completed", bn: "সম্পন্ন", classes: "bg-success/15 text-success", Icon: CheckCircle2 },
  OVERDUE: { en: "Overdue", bn: "মেয়াদোত্তীর্ণ", classes: "bg-destructive/15 text-destructive", Icon: XCircle },
};

export function StatusPill({
  status,
  language = "en",
  labelOverride,
  className,
}: StatusPillProps) {
  const meta = STATUS_META[status];
  const Icon = meta.Icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap",
        meta.classes,
        className,
      )}
    >
      <Icon className="size-2.5 shrink-0" />
      <span>{labelOverride || (language === "bn" ? meta.bn : meta.en)}</span>
    </span>
  );
}
