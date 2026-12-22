import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

export type KpiColorToken =
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "info"
  | "violet"
  | "rose";

interface KpiStatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  delta?: string;
  trend?: "up" | "down";
  colorToken: KpiColorToken;
  icon: LucideIcon;
  sparklineData: number[];
  onClick?: () => void;
}

const TOKEN_STYLES: Record<
  KpiColorToken,
  {
    cardRing: string;
    iconBox: string;
    stroke: string;
    fill: string;
  }
> = {
  primary: {
    cardRing: "ring-primary/15 hover:ring-primary/30",
    iconBox: "bg-primary/12 text-primary",
    stroke: "var(--primary)",
    fill: "var(--primary)",
  },
  success: {
    cardRing: "ring-success/15 hover:ring-success/30",
    iconBox: "bg-success/15 text-success",
    stroke: "var(--success)",
    fill: "var(--success)",
  },
  warning: {
    cardRing: "ring-warning/20 hover:ring-warning/35",
    iconBox: "bg-warning/15 text-amber-700 dark:text-warning",
    stroke: "var(--warning)",
    fill: "var(--warning)",
  },
  destructive: {
    cardRing: "ring-destructive/15 hover:ring-destructive/30",
    iconBox: "bg-destructive/12 text-destructive",
    stroke: "var(--destructive)",
    fill: "var(--destructive)",
  },
  info: {
    cardRing: "ring-info/15 hover:ring-info/30",
    iconBox: "bg-info/12 text-info",
    stroke: "var(--info)",
    fill: "var(--info)",
  },
  violet: {
    cardRing: "ring-violet/15 hover:ring-violet/30",
    iconBox: "bg-violet/12 text-violet",
    stroke: "var(--violet)",
    fill: "var(--violet)",
  },
  rose: {
    cardRing: "ring-rose/15 hover:ring-rose/30",
    iconBox: "bg-rose/12 text-rose",
    stroke: "var(--rose)",
    fill: "var(--rose)",
  },
};

export function KpiStatCard({
  label,
  value,
  subtitle,
  delta,
  trend = "up",
  colorToken,
  icon: Icon,
  sparklineData,
  onClick,
}: KpiStatCardProps) {
  const styles = TOKEN_STYLES[colorToken];
  const chartData = sparklineData.map((v, i) => ({ i, v }));
  const gradientId = `kpi-spark-${colorToken}-${label.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "text-left rounded-lg bg-card border border-border/75 p-3.5 ring-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between gap-2 w-full",
        styles.cardRing,
        onClick ? "cursor-pointer" : "cursor-default",
      )}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <div className="min-w-0">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground truncate">
            {label}
          </div>
          <div className="text-xl font-extrabold tracking-tight text-foreground mt-0.5 tabular-nums">
            {value}
          </div>
        </div>
        <div
          className={cn(
            "size-7 rounded-lg flex items-center justify-center shrink-0",
            styles.iconBox,
          )}
        >
          <Icon className="size-3.5" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-1.5 w-full">
        {subtitle && (
          <span className="text-[9.5px] text-muted-foreground font-medium truncate">
            {subtitle}
          </span>
        )}
        {delta && (
          <span
            className={cn(
              "ml-auto inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[8.5px] font-bold whitespace-nowrap shrink-0",
              trend === "up"
                ? "bg-success/15 text-success"
                : "bg-destructive/12 text-destructive",
            )}
          >
            {trend === "up" ? (
              <ArrowUpRight className="size-2.5" />
            ) : (
              <ArrowDownRight className="size-2.5" />
            )}
            {delta}
          </span>
        )}
      </div>

      <div className="h-9 w-full -mx-0.5">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={styles.fill} stopOpacity={0.28} />
                <stop offset="100%" stopColor={styles.fill} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="v"
              stroke={styles.stroke}
              strokeWidth={1.75}
              fill={`url(#${gradientId})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </button>
  );
}
