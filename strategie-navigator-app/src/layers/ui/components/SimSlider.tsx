import React from "react";
import { Tooltip } from "./Tooltip";

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

interface SimSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  step?: number;
  onChange: (val: number) => void;
  prefix?: string;
  description?: string;
  tooltip?: string;
  criticalRange?: { min?: number; max?: number };
}

export const SimSlider: React.FC<SimSliderProps> = ({
  label,
  value,
  min,
  max,
  unit = "%",
  step = 1,
  onChange,
  prefix = "",
  description,
  tooltip,
  criticalRange,
}) => {
  const percentage = ((value - min) / (max - min)) * 100;
  const isCritical =
    criticalRange &&
    ((criticalRange.min !== undefined && value <= criticalRange.min) ||
      (criticalRange.max !== undefined && value >= criticalRange.max));

  return (
    <div className="bg-[#191818] p-6 rounded-3xl border border-white/5 hover:border-white/10 transition-all">
      <div className="flex justify-between items-center mb-6">
        <label className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2">
          {label}
          {tooltip && (
            <span className="mt-0.5">
              <Tooltip content={tooltip}>
                <svg
                  className="w-3 h-3 text-slate-600 cursor-help"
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
              </Tooltip>
            </span>
          )}
        </label>
        <span
          className={cn(
            "inline-flex items-center justify-center whitespace-nowrap text-sm font-black px-4 py-1.5 rounded-xl border transition-all duration-300 leading-none min-w-[3rem] flex-shrink-0",
            isCritical
              ? "text-rose-500 bg-rose-500/10 border-rose-500/30 shadow-[0_0_15px_rgba(244,63,94,0.1)]"
              : "text-slate-400 bg-white/5 border-white/10",
          )}
        >
          {prefix}
          {value}
          {unit}
        </span>
      </div>

      <div className="relative h-6 flex items-center group">
        {/* Track (hidden) */}
        <div className="absolute w-full h-1.5 bg-transparent rounded-full" />

        {/* Active Track */}
        <div
          className={cn(
            "absolute h-1.5 rounded-full transition-colors duration-300",
            isCritical ? "bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.4)]" : "bg-transparent",
          )}
          style={{
            left: value >= 0 ? "50%" : `${percentage}%`,
            width: `${Math.abs(percentage - 50)}%`,
          }}
        />

        {/* Center Indicator */}
        <div className="absolute left-1/2 -translate-x-1/2 w-0.5 h-3 bg-white/10 rounded-full" />

        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          onDoubleClick={() => onChange(0)}
          title="Doppelklick zum Zurücksetzen auf 0"
          className={cn(
            "absolute w-full appearance-none bg-transparent cursor-pointer z-10",
            "[&::-webkit-slider-thumb]:appearance-none",
            "[&::-webkit-slider-thumb]:w-6",
            "[&::-webkit-slider-thumb]:h-6",
            "[&::-webkit-slider-thumb]:bg-white",
            "[&::-webkit-slider-thumb]:rounded-full",
            "[&::-webkit-slider-thumb]:border-[5px]",
            isCritical
              ? "[&::-webkit-slider-thumb]:border-rose-500 [&::-webkit-slider-thumb]:shadow-[0_0_20px_rgba(244,63,94,0.5)]"
              : "[&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:shadow-[0_4px_10px_rgba(0,0,0,0.5)]",
            "[&::-webkit-slider-thumb]:hover:scale-110",
            "[&::-webkit-slider-thumb]:transition-all",
          )}
        />
      </div>
    </div>
  );
};
