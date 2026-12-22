import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CustomChartTooltip } from "./CustomChartTooltip";

interface AreaTrendPoint {
  label: string;
  inflow: number;
  disposed: number;
}

interface AreaTrendChartProps {
  data: AreaTrendPoint[];
  inflowLabel: string;
  disposedLabel: string;
  height?: number;
}

export function AreaTrendChart({
  data,
  inflowLabel,
  disposedLabel,
  height = 230,
}: AreaTrendChartProps) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="govInflowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="govDisposedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.26} />
              <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomChartTooltip />} />
          <Area
            type="monotone"
            dataKey="inflow"
            name={inflowLabel}
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="url(#govInflowGrad)"
          />
          <Area
            type="monotone"
            dataKey="disposed"
            name={disposedLabel}
            stroke="var(--chart-2)"
            strokeWidth={2}
            fill="url(#govDisposedGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
