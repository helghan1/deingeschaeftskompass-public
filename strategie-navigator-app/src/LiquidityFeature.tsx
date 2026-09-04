import React from "react";
import { Project, BusinessMetrics } from "./layers/domain/core/types";
import { SimulationParams } from "./layers/domain/simulation/types";
import { SimulationEngine } from "./layers/domain/simulation/engine";
import { BIChart } from "./layers/ui/components/BIChart";
import { EmptyStateHint } from "./layers/ui/components/EmptyStateHint";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Calendar, Zap, Info, HelpCircle } from "lucide-react";
import { useStore } from "./shared/store/useStore";
import { Tooltip } from "./layers/ui/components/Tooltip";

export interface LiquidityFeatureProps {
  metrics: BusinessMetrics | null;
  activeProject: Project;
  activeSimulationParams: SimulationParams;
  updateSimulationParams: (params: Partial<SimulationParams>) => void;
  isExpertMode: boolean;
  liquidityData: { name: string; liquidity: number; profit: number }[];
  updateBaseMetrics: (period: string, metrics: BusinessMetrics) => Promise<void>;
  onNavigate: (tab: string) => void;
}

const MONTHS = ["Jan", "Feb", "Mrz", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

export const LiquidityFeature: React.FC<LiquidityFeatureProps> = ({
  metrics,
  activeProject,
  activeSimulationParams,
  updateSimulationParams,
  isExpertMode,
  liquidityData,
  updateBaseMetrics,
  onNavigate,
}) => {
  if (!metrics || !activeProject) return <EmptyStateHint onNavigate={onNavigate} />;

  const viewType = useStore((s) => s.viewType);
  const kpis = SimulationEngine.calculateKPIs(metrics, activeProject.industry, viewType === "yearly");
  const baseMetrics = activeProject.baseMetrics["Current"];

  const handleSeasonalityChange = (index: number, value: number) => {
    const newSeasonality = [...(baseMetrics.seasonality || Array(12).fill(1))];
    newSeasonality[index] = value;
    updateBaseMetrics("Current", { ...baseMetrics, seasonality: newSeasonality });
  };

  const handleCostSeasonalityChange = (index: number, value: number) => {
    const newCostSeasonality = [...(baseMetrics.costSeasonality || Array(12).fill(1))];
    newCostSeasonality[index] = value;
    updateBaseMetrics("Current", { ...baseMetrics, costSeasonality: newCostSeasonality });
  };

  const setCostPreset = (preset: number[]) => {
    updateBaseMetrics("Current", { ...baseMetrics, costSeasonality: preset });
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-[#191818] border border-white/5 p-10 rounded-[3rem] shadow-xl">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-2xl font-black flex items-center gap-4">
              <Activity className="text-indigo-500 w-7 h-7" />
              12-Monats Liquiditätsprognose
            </h3>
            {baseMetrics.seasonality?.some((f) => f !== 1) && (
              <div className="px-4 py-2 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center gap-2">
                <Calendar className="w-3 h-3 text-purple-400" />
                <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">
                  Saisonalität aktiv
                </span>
              </div>
            )}
          </div>

          <BIChart
            type="area"
            data={liquidityData}
            metrics={[{ key: "liquidity", color: "#6366f1", label: "Cash-Bestand" }]}
            threshold={kpis.monthlyMinReserve}
          />
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          {/* Steuer-Rhythmus Switch */}
          <div className="bg-[#191818] border border-white/5 p-6 rounded-[2rem]">
            <h4 className="text-slate-500 font-black uppercase tracking-widest text-[10px] mb-4">
              Steuer-Zahlrhythmus
            </h4>
            <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
              <button
                onClick={() => updateSimulationParams({ taxPaymentRhythm: "monthly" })}
                className={`flex-1 py-2 text-[10px] font-black rounded-lg transition-all ${
                  activeSimulationParams.taxPaymentRhythm === "monthly"
                    ? "bg-[#008cba] text-white shadow-lg"
                    : "text-slate-500 hover:text-white"
                }`}
              >
                MONATLICH
              </button>
              <button
                onClick={() => updateSimulationParams({ taxPaymentRhythm: "quarterly" })}
                className={`flex-1 py-2 text-[10px] font-black rounded-lg transition-all ${
                  activeSimulationParams.taxPaymentRhythm !== "monthly"
                    ? "bg-[#008cba] text-white shadow-lg"
                    : "text-slate-500 hover:text-white"
                }`}
              >
                QUARTAL
              </button>
            </div>
          </div>

          <div className="bg-indigo-500/10 border border-indigo-500/20 p-8 rounded-[2.5rem]">
            <div className="flex justify-between items-start mb-4">
              <h4 className="text-indigo-400 font-black uppercase tracking-widest text-xs">Cash-Status</h4>
              <Tooltip content="Dein aktueller Kontostand als Basis für die kommenden 12 Monate.">
                <HelpCircle className="w-4 h-4 text-indigo-400/50" />
              </Tooltip>
            </div>
            <div className="text-4xl font-black mb-2 text-white">
              {new Intl.NumberFormat("de-DE", {
                style: "currency",
                currency: "EUR",
                maximumFractionDigits: 0,
              }).format(metrics.bankBalance)}
            </div>
            <p className="text-slate-400 text-sm">Aktueller Kontostand</p>
          </div>

          <div className="bg-emerald-500/10 border border-emerald-500/20 p-8 rounded-[2.5rem]">
            <div className="flex justify-between items-start mb-4">
              <h4 className="text-emerald-400 font-black uppercase tracking-widest text-xs">Runway</h4>
              <Tooltip content="Überlebensfähigkeit in Monaten, falls der Umsatz morgen auf 0€ einbrechen würde.">
                <HelpCircle className="w-4 h-4 text-emerald-400/50" />
              </Tooltip>
            </div>
            <div className="text-4xl font-black mb-2 text-white">{kpis.runwayMonths.toFixed(0)} Monate</div>
            <p className="text-slate-400 text-sm">Finanzielle Reichweite</p>
          </div>

          <div className="bg-[#008cba]/5 border border-[#008cba]/10 p-6 rounded-[2rem] flex gap-4 items-start">
            <div className="p-2 bg-[#008cba]/20 rounded-lg text-[#008cba]">
              <Info className="w-4 h-4" />
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed uppercase font-bold tracking-wider">
              Die Prognose berücksichtigt Fixkosten, variable Anteile sowie Saisonalität und Steuer-Rhythmen.
            </p>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isExpertMode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="bg-[#191818] border border-white/5 p-10 rounded-[3rem] space-y-12"
          >
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-purple-400/40" />
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-500">
                  Saisonalitäts-Profil (Umsatz-Multiplikator)
                </h4>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-3">
                {MONTHS.map((month, idx) => (
                  <div key={month} className="space-y-1 text-center">
                    <span className="text-[8px] font-black text-slate-500 uppercase">{month}</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={baseMetrics.seasonality?.[idx] ?? 1}
                      onChange={(e) => handleSeasonalityChange(idx, parseFloat(e.target.value) || 0)}
                      className="w-full bg-purple-500/[0.05] border border-purple-500/20 rounded-lg px-1 py-2 text-center focus:border-purple-500 outline-none transition-all font-bold text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-6 pt-8 border-t border-white/5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-amber-500/40" />
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500">
                    Zahlungskalender (Variable Kosten & Marketing)
                  </h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCostPreset(Array(12).fill(1))}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[8px] font-black text-amber-400 hover:bg-amber-500 hover:text-white transition-all uppercase tracking-widest"
                  >
                    Monatlich
                  </button>
                  <button
                    onClick={() => setCostPreset([3, 0, 0, 3, 0, 0, 3, 0, 0, 3, 0, 0])}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[8px] font-black text-amber-400 hover:bg-amber-500 hover:text-white transition-all uppercase tracking-widest"
                  >
                    Quartal
                  </button>
                  <button
                    onClick={() => setCostPreset([12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[8px] font-black text-amber-400 hover:bg-amber-500 hover:text-white transition-all uppercase tracking-widest"
                  >
                    Jährlich (Jan)
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-3">
                {MONTHS.map((month, idx) => (
                  <div key={`${month}-cost`} className="space-y-1 text-center">
                    <span className="text-[8px] font-black text-slate-500 uppercase">{month}</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={baseMetrics.costSeasonality?.[idx] ?? 1}
                      onChange={(e) => handleCostSeasonalityChange(idx, parseFloat(e.target.value) || 0)}
                      className="w-full bg-amber-500/[0.05] border border-amber-500/20 rounded-lg px-1 py-2 text-center focus:border-amber-500 outline-none transition-all font-bold text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
