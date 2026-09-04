import React from "react";
import { AlertCircle } from "lucide-react";
import { Tooltip as UTooltip } from "./Tooltip";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from "recharts";

interface BIChartProps {
  data: any[];
  type: "bar" | "area" | "pie";
  metrics: { key: string; color: string; label: string }[];
  height?: number;
  threshold?: number;
}

export const BIChart: React.FC<BIChartProps> = ({ data, type, metrics, height = 300, threshold }) => {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const isBelowThreshold = threshold !== undefined && payload.some((p: any) => p.value < threshold);

      return (
        <div className="bg-[#191818] border border-white/10 p-4 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.25)]">
          <p className="text-slate-400 text-xs font-bold mb-2 uppercase tracking-widest">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex justify-between items-center gap-8 mb-1">
              <span className="text-sm text-white flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}
              </span>
              <span className="text-sm font-black">
                <span className={isBelowThreshold && entry.dataKey === "liquidity" ? "text-rose-500" : ""}>
                  {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(entry.value)}
                </span>
              </span>
            </div>
          ))}
          {isBelowThreshold && (
            <div className="mt-3 pt-3 border-t border-white/10 flex justify-between items-center gap-8">
              <span className="text-[10px] text-rose-500 font-black uppercase tracking-widest flex items-center gap-2">
                <AlertCircle className="w-3 h-3" /> Puffer unterschritten!
              </span>
              <span className="text-xs font-black text-rose-500">
                {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(threshold)}
              </span>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  const CustomizedAxisTick = (props: any) => {
    const { x, y, payload, index } = props;
    const isCurrent = index === 0;
    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={0}
          dy={20}
          textAnchor="middle"
          fill={isCurrent ? "#008cba" : "#64748b"}
          fontSize={10}
          fontWeight={isCurrent ? "900" : "500"}
        >
          {payload.value}
        </text>
        {isCurrent && <circle cx="0" cy="6" r="2" fill="#008cba" />}
      </g>
    );
  };

  return (
    <div className="w-full relative" style={{ height }}>
      {threshold !== undefined && (
        <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
          <div className="text-xs font-black text-rose-400">Puffer</div>
          <div>
            <UTooltip
              content={`Empfohlener Puffer: ${new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(threshold || 0)}.`}
            >
              <svg
                className="w-4 h-4 text-rose-400 cursor-help"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M12 16v-.01"></path>
                <path d="M12 12a2 2 0 1 0-2-2"></path>
              </svg>
            </UTooltip>
          </div>
        </div>
      )}
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {type === "pie" ? (
            <PieChart>
              <Pie
                data={metrics.map((m) => ({
                  name: m.label,
                  value: data[0]?.[m.key] || 0,
                }))}
                cx="50%"
                cy="50%"
                innerRadius="60%"
                outerRadius="80%"
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {metrics.map((m, index) => (
                  <Cell key={`cell-${index}`} fill={m.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              {/* Legend removed */}
            </PieChart>
          ) : type === "bar" ? (
            <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} dy={10} />
              <YAxis
                stroke="#64748b"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${v / 1000}k`}
              />
              <Tooltip content={<CustomTooltip />} />
              {/* Legend removed */}
              {metrics.map((m) => (
                <Bar key={m.key} dataKey={m.key} name={m.label} radius={[4, 4, 0, 0]} barSize={32}>
                  {data.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.isHighlighted ? "#10b981" : m.color} // Highlight winner in emerald
                      fillOpacity={entry.isHighlighted ? 1 : 0.8}
                    />
                  ))}
                </Bar>
              ))}
            </BarChart>
          ) : (
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                {metrics.map((m) => (
                  <linearGradient key={`grad-${m.key}`} id={`color-${m.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={m.color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={m.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#64748b"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tick={<CustomizedAxisTick />}
              />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              {/* Legend removed */}
              {metrics.map((m) => (
                <Area
                  key={m.key}
                  type="monotone"
                  dataKey={m.key}
                  name={m.label}
                  stroke={m.color}
                  strokeWidth={3}
                  fillOpacity={1}
                  fill={`url(#color-${m.key})`}
                />
              ))}
              {threshold !== undefined && (
                <ReferenceLine
                  y={threshold}
                  stroke="#ec4899"
                  strokeDasharray="3 3"
                  label={{
                    value: "Puffer",
                    position: "right",
                    fill: "#ec4899",
                    fontSize: 10,
                    fontWeight: "bold",
                  }}
                />
              )}
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
