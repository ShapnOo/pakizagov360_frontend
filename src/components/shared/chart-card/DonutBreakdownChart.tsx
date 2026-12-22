import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { CustomChartTooltip } from "./CustomChartTooltip";

export interface DonutDatum {
  name: string;
  value: number;
  color: string;
}

interface DonutBreakdownChartProps {
  data: DonutDatum[];
  centerLabel: string;
  height?: number;
}

export function DonutBreakdownChart({
  data,
  centerLabel,
  height = 160,
}: DonutBreakdownChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="space-y-3">
      <div style={{ height }} className="relative w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2.5}
              strokeWidth={0}
            >
              {data.map((entry, idx) => (
                <Cell key={idx} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-extrabold text-foreground tabular-nums leading-none">
            {total}
          </span>
          <span className="text-[9.5px] font-semibold text-muted-foreground mt-1">
            {centerLabel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 px-1">
        {data.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground truncate">
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span className="truncate">{entry.name}</span>
            </span>
            <span className="font-bold text-foreground tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
