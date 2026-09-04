import React, { useState } from "react";
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle2, Info, HelpCircle, RotateCw } from "lucide-react";
import { Tooltip } from "./Tooltip";

interface MetricCardDetail {
  label: string;
  value: string | number;
  hint?: string;
  valueClassName?: string;
}

interface MetricCardVisualization {
  type: "progress" | "sparkline";
  label?: string;
  values?: number[];
  targetValue?: number;
  maxValue?: number;
  tooltip?: string;
}

interface MetricCardProps {
  label: string;
  value: string | number;
  valueClassName?: string;
  className?: string;
  trend?: number;
  status?: "good" | "warning" | "critical" | "info";
  description?: string;
  tooltip?: string;
  unit?: string;
  backTitle?: string;
  backDescription?: string;
  backDetails?: MetricCardDetail[];
  visualization?: MetricCardVisualization;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  valueClassName,
  className,
  trend,
  status = "good",
  description,
  tooltip,
  unit,
  backTitle,
  backDescription,
  backDetails,
  visualization,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const hasBack = Boolean(backDetails?.length || backDescription || backTitle);

  const toggleFlip = () => {
    if (!hasBack) return;
    setIsFlipped((current) => !current);
  };

  const handlePressStart = () => {
    if (!hasBack) return;
    setIsPressed(true);
  };

  const handlePressEnd = () => {
    if (!hasBack) return;
    setIsPressed(false);
  };

  const getStatusColor = () => {
    switch (status) {
      case "good":
        return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
      case "warning":
        return "text-amber-500 bg-amber-500/10 border-amber-500/20";
      case "critical":
        return "text-rose-500 bg-rose-500/10 border-rose-500/20";
      case "info":
        return "text-[#008cba] bg-[#008cba]/10 border-[#008cba]/20";
      default:
        return "text-slate-400 bg-slate-400/10 border-slate-400/20";
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case "good":
        return <CheckCircle2 className="w-3 h-3" />;
      case "warning":
        return <AlertCircle className="w-3 h-3" />;
      case "critical":
        return <AlertCircle className="w-3 h-3" />;
      case "info":
        return <Info className="w-3 h-3" />;
    }
  };

  const getDefaultValueClassName = (value: string | number) => {
    const normalized = String(value).trim();
    return normalized.startsWith("-") ? "text-rose-400" : "text-white";
  };

  const renderProgressVisualization = () => {
    if (!visualization || visualization.type !== "progress" || visualization.targetValue === undefined) return null;

    const currentValue = visualization.values?.[0] ?? (typeof value === "number" ? value : 0);
    const ratio =
      visualization.targetValue > 0 ? Math.max(0, Math.min(1, currentValue / visualization.targetValue)) : 0;
    const formattedCurrent = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(currentValue);
    const formattedTarget = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(
      visualization.targetValue,
    );

    return (
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2 text-[10px] uppercase tracking-[0.18em] font-black text-slate-500">
          <span>{visualization.label || "Zielerreichung"}</span>
          <span>{Math.round(ratio * 100)}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
        <div className="mt-2 text-[10px] text-slate-400 flex justify-between">
          <span>{formattedCurrent}</span>
          <span>{formattedTarget}</span>
        </div>
      </div>
    );
  };

  const renderSparklineVisualization = () => {
    if (!visualization || visualization.type !== "sparkline" || !visualization.values?.length) return null;

    const values = visualization.values;
    const maxValue = visualization.maxValue ?? Math.max(...values, visualization.targetValue ?? 0, 1);
    const minValue = Math.min(...values, visualization.targetValue ?? 0, 0);
    const range = maxValue - minValue || 1;

    return (
      <div className="mt-4">
        <div className="text-[10px] uppercase tracking-[0.18em] font-black text-slate-500 mb-2">
          {visualization.label || "Trend"}
        </div>
        <div className="w-full h-16 rounded-[1.5rem] bg-white/5 p-2">
          <svg className="w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
            {values.map((val, index) => {
              const barHeight = Math.max(2, ((val - minValue) / range) * 28);
              const x = index * (100 / values.length) + 3;
              const y = 36 - barHeight;
              return (
                <rect key={index} x={x} y={y} width={6} height={barHeight} rx="2" fill="#38bdf8" fillOpacity="0.85" />
              );
            })}
            {visualization.targetValue !== undefined && (
              <line
                x1="0"
                y1={`${36 - ((visualization.targetValue - minValue) / range) * 28}`}
                x2="100"
                y2={`${36 - ((visualization.targetValue - minValue) / range) * 28}`}
                stroke="#f97316"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            )}
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div
      style={{ perspective: 1200, WebkitPerspective: 1200, transform: "translateZ(0)" }}
      role={hasBack ? "button" : undefined}
      tabIndex={hasBack ? 0 : undefined}
      aria-pressed={hasBack ? isFlipped : undefined}
      aria-label={hasBack ? "Karte drehen für Zusatzinformationen" : undefined}
      className={`group relative overflow-hidden min-w-0 transition-[box-shadow,transform] duration-300 ease-out ${className ?? ""} ${
        hasBack ? "cursor-pointer hover:shadow-[0_10px_24px_rgba(0,0,0,0.24)]" : ""
      } ${isPressed ? "shadow-inner" : ""} ${hasBack && isFlipped ? "z-10" : ""}`}
      onClick={toggleFlip}
      onKeyDown={(e) => {
        if (!hasBack) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleFlip();
        }
      }}
      onMouseDown={handlePressStart}
      onMouseUp={handlePressEnd}
      onMouseLeave={() => {
        handlePressEnd();
        if (hasBack) setIsFlipped(false);
      }}
      onTouchStart={handlePressStart}
      onTouchEnd={handlePressEnd}
      onTouchCancel={handlePressEnd}
      onMouseEnter={() => hasBack && setIsFlipped(true)}
    >
      <div
        className="relative w-full min-w-0 grid transition-all duration-500 ease-[cubic-bezier(.4,0,.2,1)]"
        style={{
          willChange: "transform",
          transformStyle: "preserve-3d",
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
          transitionProperty: "transform, min-height",
        }}
      >
        <div
          className={`bg-[#151515] border border-white/[0.12] p-2 rounded-[1.75rem] overflow-hidden min-w-0 shadow-[0_1px_0_rgba(255,255,255,0.03)_inset] ${isFlipped ? "absolute inset-0" : ""}`}
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            WebkitFontSmoothing: "antialiased",
            MozOsxFontSmoothing: "grayscale",
            gridArea: "1 / 1",
            transform: "translateZ(0)",
            outline: "1px solid transparent",
          }}
        >
          <div className="absolute -right-3 -top-3 w-16 h-16 rounded-full border border-[#008cba]/20 bg-[#008cba]/10 pointer-events-none" />

          <div className="flex justify-between items-start mb-3 relative min-w-0">
            <div className="flex items-start gap-2 pr-4 flex-1 min-w-0">
              <span className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-500 break-words max-w-full">
                {label}
              </span>
              {tooltip && (
                <div className="shrink-0 mt-0.5">
                  <Tooltip content={tooltip}>
                    <HelpCircle className="w-3 h-3 text-slate-600 hover:text-slate-400 cursor-help transition-colors" />
                  </Tooltip>
                </div>
              )}
            </div>
            <div className={`p-1.5 rounded-xl border shrink-0 self-end ${getStatusColor()}`}>
              <div className="w-3 h-3 flex items-center justify-center">{getStatusIcon()}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-baseline gap-2 mb-2 min-w-0">
            <h3
              className={`text-lg sm:text-xl font-black tracking-tight min-w-0 break-words ${valueClassName ?? getDefaultValueClassName(value)}`}
            >
              {value}
            </h3>
            {unit && <span className="text-xs font-bold text-slate-600 mb-0.5">{unit}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {trend !== undefined && (
              <div
                className={`flex items-center gap-1 text-xs font-black ${trend >= 0 ? "text-emerald-500" : "text-rose-500"}`}
              >
                {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {Math.abs(trend)}%
              </div>
            )}
            {description && (
              <p className="text-[9px] text-slate-500 font-bold uppercase tracking-[0.18em] break-words min-w-0">
                {description}
              </p>
            )}
          </div>

          {visualization && (
            <div className="mt-3 min-w-0">
              {visualization.type === "progress" ? renderProgressVisualization() : renderSparklineVisualization()}
            </div>
          )}

          {hasBack && (
            <div className="absolute bottom-4 right-4 flex items-center justify-center text-slate-400 transition-colors duration-300 group-hover:text-white">
              <RotateCw className={`w-5 h-5 transition-transform duration-300 ${isFlipped ? "rotate-180" : ""}`} />
            </div>
          )}
        </div>

        {hasBack && (
          <div
            className={`bg-[#141414] border border-white/[0.12] p-4 rounded-[1.75rem] overflow-hidden min-w-0 shadow-[0_1px_0_rgba(255,255,255,0.03)_inset] ${!isFlipped ? "absolute inset-0" : ""}`}
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              WebkitFontSmoothing: "antialiased",
              MozOsxFontSmoothing: "grayscale",
              transform: "rotateY(180deg) translateZ(0)",
              gridArea: "1 / 1",
              outline: "1px solid transparent",
            }}
          >
            <div className="flex justify-between items-start mb-3 min-w-0">
              <div className="flex flex-col gap-2 flex-1 min-w-0">
                <span className="text-[9px] font-black uppercase tracking-[0.18em] text-slate-500 break-words max-w-full">
                  {backTitle || "Optimales Setup"}
                </span>
                {backDescription && (
                  <p className="text-[11px] font-black text-white tracking-tight leading-snug break-words">
                    {backDescription}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {backDetails?.map((detail, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-white/[0.12] bg-[#1a1a1a] p-3 shadow-[0_1px_0_rgba(255,255,255,0.03)_inset]"
                >
                  <div className="flex justify-between items-center gap-2 mb-2">
                    <span className="text-[9px] uppercase tracking-[0.16em] text-slate-200 font-black">
                      {detail.label}
                    </span>
                    <span
                      className={`text-[11px] font-black ${detail.valueClassName ?? getDefaultValueClassName(detail.value)}`}
                    >
                      {detail.value}
                    </span>
                  </div>
                  {detail.hint && <p className="text-[10px] text-slate-300 leading-relaxed">{detail.hint}</p>}
                </div>
              ))}
            </div>

            <div className="mt-4 text-[9px] text-slate-500 uppercase tracking-[0.18em] font-black">
              Klick zum Zurückklappen
            </div>

            <div className="absolute bottom-4 right-4 flex items-center justify-center text-slate-400 transition-colors duration-300 group-hover:text-white">
              <RotateCw className={`w-5 h-5 transition-transform duration-300 ${isFlipped ? "rotate-180" : ""}`} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
