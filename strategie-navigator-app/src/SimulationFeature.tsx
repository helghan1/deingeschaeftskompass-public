import React, { useState, useMemo, useRef, useEffect } from "react";
import { useStore } from "./shared/store/useStore";
import { Project, BusinessMetrics } from "./layers/domain/core/types";
import { SimulationParams } from "./layers/domain/simulation/types";
import { SimulationEngine } from "./layers/domain/simulation/engine";
import { MetricCard } from "./layers/ui/components/MetricCard";
import { BIChart } from "./layers/ui/components/BIChart";
import { SimSlider } from "./layers/ui/components/SimSlider";
import { SubProjectList } from "./layers/ui/components/SubProjectList";
import { EmptyStateHint } from "./layers/ui/components/EmptyStateHint";
import { PricingPowerInfo } from "./layers/ui/components/PricingPowerInfo";
import { kpiRegistry } from "./layers/domain/core/kpi-registry";
import { getOperationalCosts } from "./shared/store/useStore"; // Import the shared function
import {
  // Corrected import for Palmtree and added AlertCircle
  Zap,
  TrendingUp,
  BarChart3,
  ChevronDown,
  ChevronRight,
  FileText,
  FileDown,
  Palmtree,
  AlertCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Hilfsfunktion für bedingte Klassen
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const MONTHS_SHORT = ["Jan", "Feb", "Mrz", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

export interface SimulationFeatureProps {
  metrics: BusinessMetrics | null;
  baseMetrics: BusinessMetrics | undefined;
  activeProject: Project;
  activeSimulationParams: SimulationParams;
  updateSimulationParams: (params: Partial<SimulationParams>) => void;
  resetSimulation: () => void;
  saveSimulationAsScenario: (name: string) => Promise<void>;
  onNavigate: (tab: string) => void;
  isProjectEmpty: boolean;
  profit: number;
  baseProfit: number;
  profitTrend: number;
}

export const SimulationFeature: React.FC<SimulationFeatureProps> = ({
  metrics,
  baseMetrics,
  activeProject,
  activeSimulationParams,
  updateSimulationParams,
  resetSimulation,
  saveSimulationAsScenario,
  onNavigate,
  isProjectEmpty,
  profit,
  baseProfit,
  profitTrend,
}) => {
  const [simulationView, setSimulationView] = useState<"live" | "guv">("live");
  const [sectionAOpen, setSectionAOpen] = useState(false);
  const [sectionBOpen, setSectionBOpen] = useState(false);
  const [sectionCOpen, setSectionCOpen] = useState(false);
  const [sectionDOpen, setSectionDOpen] = useState(false);

  // On mount, open sections on large screens and keep them collapsed on small screens.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const apply = () => {
      const isLarge = mq.matches;
      setSectionAOpen(isLarge);
      setSectionBOpen(isLarge);
      setSectionCOpen(isLarge);
    };
    apply();
    // Listen for breakpoint changes to update state if the user resizes
    if (mq.addEventListener) mq.addEventListener("change", apply);
    else mq.addListener(apply);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", apply);
      else mq.removeListener(apply);
    };
  }, []);
  const liquidityData = useStore((s) => s.getLiquidityProjection()); // Holen der Liquiditätsdaten
  const showToast = useStore((s) => s.showToast);
  const viewType = useStore((s) => s.viewType);
  const guvRef = useRef<HTMLDivElement>(null);

  const handleExportPdf = async () => {
    if (!guvRef.current) return;

    try {
      const [{ jsPDF }, html2canvas] = await Promise.all([
        import("jspdf"),
        import("html2canvas").then((m) => m.default),
      ]);

      const canvas = await html2canvas(guvRef.current, {
        scale: 2,
        backgroundColor: "#191818",
        logging: false,
        useCORS: true,
      });

      const imgData = canvas.toDataURL("image/png");
      const doc = new jsPDF("p", "mm", "a4");
      const pageWidth = doc.internal.pageSize.getWidth();
      const imgWidth = pageWidth - 20;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      doc.setFillColor(25, 24, 24);
      doc.rect(0, 0, pageWidth, doc.internal.pageSize.getHeight(), "F");
      doc.addImage(imgData, "PNG", 10, 10, imgWidth, imgHeight);
      doc.save(`GuV_Vergleich_${activeProject.name.replace(/\s+/g, "_")}.pdf`);
      showToast("PDF generiert", "Der GuV-Vergleich wurde erfolgreich exportiert.", "success");
    } catch (error) {
      console.error("PDF Export Fehler:", error);
      showToast("Fehler", "PDF konnte nicht generiert werden.", "error");
    }
  };

  if (isProjectEmpty || !metrics || !baseMetrics) {
    return <EmptyStateHint onNavigate={onNavigate} />;
  }

  const simKpis = SimulationEngine.calculateKPIs(metrics, activeProject.industry, viewType === "yearly"); // Removed 'as any'
  const baseKpis = SimulationEngine.calculateKPIs(baseMetrics, activeProject.industry, viewType === "yearly"); // Removed 'as any'
  const benchmarks = SimulationEngine.getIndustryBenchmarks(activeProject.industry, metrics.employees, metrics.revenue);

  const pricePowerKpi = useMemo(() => {
    if (baseProfit <= 0) return null;
    return { value: ((baseMetrics.revenue * 0.01) / baseProfit) * 100 };
  }, [baseMetrics.revenue, baseProfit]);

  const revTrend =
    baseMetrics.revenue === 0
      ? 0
      : Math.round(((metrics.revenue - baseMetrics.revenue) / Math.max(1, baseMetrics.revenue)) * 100);

  const runTrend =
    baseKpis.runwayMonths > 0
      ? Math.round(((simKpis.runwayMonths - baseKpis.runwayMonths) / baseKpis.runwayMonths) * 100)
      : 0;

  // Berechnung des Hiring Break-Even (Vollkostenrechnung)
  const hiringAnalysis = useMemo(() => {
    if (activeProject.baseMetrics["Current"].employees !== 0 || !activeSimulationParams.newEmployeesCount) return null;

    const salary = activeSimulationParams.newEmployeeSalary || 0;
    const lnk = salary * 0.2;
    const overhead = activeSimulationParams.newEmployeeOverhead || 0;
    const trainingHours = activeSimulationParams.newEmployeeTrainingHours || 0;
    const ownerRate = baseMetrics.billableHours > 0 ? baseMetrics.revenue / baseMetrics.billableHours : 0;

    const totalMonthlyNewCost = salary + lnk + overhead + trainingHours * ownerRate;
    const dbMarge =
      baseMetrics.revenue > 0 ? (baseMetrics.revenue - baseMetrics.variableCosts) / baseMetrics.revenue : 1;
    const requiredMehrumsatz = totalMonthlyNewCost / (dbMarge > 0 ? dbMarge : 1);

    return { totalMonthlyNewCost, requiredMehrumsatz, ownerRate };
  }, [activeProject, activeSimulationParams, baseMetrics]);

  // Warnung: Einarbeitungszeit gefährdet Cash-Puffer im ersten Monat
  const isHiringRisky = useMemo(() => {
    if (!hiringAnalysis || !liquidityData || liquidityData.length === 0) return false;
    // Prüfe, ob die Liquidität im ersten Monat unter die Mindestreserve fällt
    return liquidityData[0].liquidity < simKpis.minReserve;
  }, [hiringAnalysis, liquidityData, simKpis.minReserve]);

  // Hilfsfunktion zum Verwalten der globalen Investition in der Simulation
  const globalAsset = activeSimulationParams.investments?.[0] || null;

  const updateGlobalAsset = (updates: any) => {
    const currentAssets = [...(activeSimulationParams.investments || [])];
    if (currentAssets.length === 0) {
      // Initialisiere ein Standard-Asset falls keines existiert
      currentAssets.push({
        id: "global-sim-asset",
        name: "Simulierte Investition",
        type: "MACHINE",
        acquisitionCosts: 0,
        isLeasing: false,
        leasingRateMonthly: 0,
        interestRatePercent: 0,
        usageDurationYears: 5,
        subsidyAmount: 0,
        subsidyAsCashInflow: false,
        kmPerYear: 0,
        costPerKm: 0,
        operatingHoursPerYear: 0,
        costPerHour: 0,
        ...updates,
      });
    } else {
      currentAssets[0] = { ...currentAssets[0], ...updates };
    }
    updateSimulationParams({ investments: currentAssets });
  };

  // Hilfsberechnungen für die Kosten-Zusammenfassung in Sektion C
  const assetSummary = useMemo(() => {
    if (!globalAsset) return null;

    let mAfA = 0,
      mInterest = 0,
      mOps = 0;
    let mLeasing = globalAsset.leasingRateMonthly || 0;

    if (!globalAsset.isLeasing) {
      // AfA Berechnung
      if (globalAsset.acquisitionCosts > 0 && globalAsset.usageDurationYears > 0) {
        mAfA = globalAsset.acquisitionCosts / (globalAsset.usageDurationYears * 12);
      }
      // Zinskosten (vereinfacht als Durchschnitt für die Simulation)
      if (globalAsset.acquisitionCosts > 0 && globalAsset.interestRatePercent > 0) {
        mInterest = (globalAsset.acquisitionCosts * (globalAsset.interestRatePercent / 100)) / 12;
      }
      // Laufende Betriebskosten
      if (globalAsset.type === "VEHICLE") {
        mOps = ((globalAsset.kmPerYear || 0) * (globalAsset.costPerKm || 0)) / 12;
      } else if (globalAsset.type === "MACHINE") {
        mOps = (((globalAsset as any).operatingHoursPerYear || 0) * ((globalAsset as any).costPerHour || 0)) / 12;
      }
    }

    const multiplier = viewType === "yearly" ? 12 : 1;
    const total = globalAsset.isLeasing ? mLeasing * multiplier : (mAfA + mInterest + mOps) * multiplier;

    return {
      afa: mAfA * multiplier,
      interest: mInterest * multiplier,
      ops: mOps * multiplier,
      leasing: mLeasing * multiplier,
      total,
    };
  }, [globalAsset, viewType]);

  const totalOpCostsSim = getOperationalCosts(metrics); // Using shared utility
  const totalOpCostsBase = getOperationalCosts(baseMetrics); // Using shared utility

  const ebitdaSim = metrics.revenue - metrics.variableCosts - totalOpCostsSim;
  const ebitSim = ebitdaSim - (metrics.depreciation || 0);
  const ebtSim = ebitSim - (metrics.financingCosts || 0);

  const ebitdaBase = baseMetrics.revenue - baseMetrics.variableCosts - totalOpCostsBase;
  const ebitBase = ebitdaBase - (baseMetrics.depreciation || 0);
  const ebtBase = ebitBase - (baseMetrics.financingCosts || 0);

  // GuV Zeilen-Komponente für den Vergleich
  const GuVComparisonRow = ({
    label,
    baseValue,
    simValue,
    indent = false,
    bold = false,
    isPositive = true,
  }: {
    label: string;
    baseValue: number;
    simValue: number;
    indent?: boolean;
    bold?: boolean;
    isPositive?: boolean;
  }) => {
    const diff = simValue - baseValue;
    const diffPercent = baseValue !== 0 ? (diff / Math.abs(baseValue)) * 100 : 0;

    const format = (v: number) =>
      new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v);

    const isImprovement = isPositive ? diff > 0 : diff < 0;
    const isWorsening = isPositive ? diff < 0 : diff > 0;

    return (
      <div
        className={cn(
          "flex flex-col gap-3 rounded-2xl border border-white/5 bg-white/[0.02] p-4 sm:grid sm:grid-cols-12 sm:gap-4 sm:items-center sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:py-4",
          bold && "sm:bg-white/[0.02] sm:border-t sm:border-white/10 sm:mt-2",
        )}
      >
        <div
          className={cn(
            "text-sm leading-relaxed break-words",
            indent ? "text-slate-400 sm:pl-8" : "font-bold text-slate-200",
            bold && "font-black text-white",
            "sm:col-span-5",
          )}
        >
          {label}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:contents">
          <div
            className={cn(
              "text-sm font-medium",
              baseValue < 0 ? "text-rose-400" : "text-slate-500",
              "sm:col-span-2 sm:text-right",
            )}
          >
            <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 sm:hidden">Basis</div>
            {format(baseValue)}
          </div>
          <div
            className={cn(
              "text-sm font-black",
              bold ? "text-white" : simValue < 0 ? "text-rose-400" : "text-[#008cba]",
              "sm:col-span-2 sm:text-right",
            )}
          >
            <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 sm:hidden">Sim.</div>
            {format(simValue)}
          </div>
          <div
            className={cn(
              "col-span-2 flex flex-col items-start text-xs font-black sm:col-span-3 sm:items-end",
              isImprovement ? "text-emerald-400" : isWorsening ? "text-rose-400" : "text-slate-500",
            )}
          >
            <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 sm:hidden">Diff.</div>
            {diff !== 0 ? (
              <>
                <span>
                  {diff > 0 ? "+" : ""}
                  {format(diff)}
                </span>
                <span className="opacity-60 text-[9px]">
                  ({diff > 0 ? "+" : ""}
                  {diffPercent.toFixed(1)}%)
                </span>
              </>
            ) : (
              <span className="text-slate-700">—</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Simulation Sub-Navigation */}
      <div className="flex justify-center">
        <div className="bg-bg-card p-1.5 rounded-[1.5rem] border border-white/5 flex gap-2">
          <button
            onClick={() => setSimulationView("live")}
            className={cn(
              "px-8 py-3 rounded-2xl text-xs font-black transition-all flex items-center gap-3",
              simulationView === "live"
                ? "bg-[#008cba] text-white shadow-lg shadow-[#008cba]/20"
                : "text-slate-500 hover:text-white",
            )}
          >
            <Zap className="w-4 h-4" /> ECHTZEIT-SIMULATION
          </button>
          <button
            onClick={() => setSimulationView("guv")}
            className={cn(
              "px-8 py-3 rounded-2xl text-xs font-black transition-all flex items-center gap-3",
              simulationView === "guv"
                ? "bg-[#008cba] text-white shadow-lg shadow-[#008cba]/20"
                : "text-slate-500 hover:text-white",
            )}
          >
            <FileText className="w-4 h-4" /> GUV-VERGLEICH
          </button>
        </div>
      </div>

      {simulationView === "live" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sidebar: Hebel */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-bg-card border border-white/5 p-8 rounded-[2.5rem]">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-primary/20 text-primary rounded-xl">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black">Globale Hebel</h3>
              </div>

              <div className="space-y-8">
                <div className="space-y-4">
                  <button
                    onClick={() => setSectionAOpen(!sectionAOpen)}
                    className="flex items-center justify-between w-full text-left group transition-all py-1"
                  >
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#008cba]">
                      A. Wachstum & Umsatz
                    </h4>
                    {sectionAOpen ? (
                      <ChevronDown className="w-4 h-4 sm:w-3 sm:h-3 text-[#008cba]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 sm:w-3 sm:h-3 text-slate-500 group-hover:text-white" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {sectionAOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden space-y-4"
                      >
                        <SimSlider
                          label="Preisanpassung (%)"
                          value={activeSimulationParams.priceChangePercent || 0}
                          min={-20}
                          max={50}
                          criticalRange={{ max: 30 }}
                          onChange={(v) => updateSimulationParams({ priceChangePercent: v })}
                        />
                        <SimSlider
                          label="Absatzmenge (%)"
                          value={activeSimulationParams.volumeChangePercent || 0}
                          min={-50}
                          max={100}
                          criticalRange={{ min: -35 }}
                          onChange={(v) => updateSimulationParams({ volumeChangePercent: v })}
                        />
                        <SimSlider
                          label="Marketing-Budget (€)"
                          value={activeSimulationParams.marketingSpend || 0}
                          min={0}
                          max={5000}
                          unit=" €"
                          step={100}
                          onChange={(v) => updateSimulationParams({ marketingSpend: v })}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="space-y-4 pt-6 border-t border-white/5">
                  <button
                    onClick={() => setSectionBOpen(!sectionBOpen)}
                    className="flex items-center justify-between w-full text-left group transition-all py-1"
                  >
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#008cba]">
                      B. Kosten & Effizienz
                    </h4>
                    {sectionBOpen ? (
                      <ChevronDown className="w-4 h-4 sm:w-3 sm:h-3 text-[#008cba]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 sm:w-3 sm:h-3 text-slate-500 group-hover:text-white" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {sectionBOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden space-y-4"
                      >
                        <SimSlider
                          label="Personal-Bestand (%)"
                          value={activeSimulationParams.personnelChangePercent || 0}
                          min={-50}
                          max={100}
                          onChange={(v) => updateSimulationParams({ personnelChangePercent: v })}
                        />
                        <SimSlider
                          label="Raumkosten (%)"
                          value={activeSimulationParams.rentChangePercent || 0}
                          min={-50}
                          max={50}
                          onChange={(v) => updateSimulationParams({ rentChangePercent: v })}
                        />
                        <SimSlider
                          label="Abrechb. Stunden (+/-)"
                          value={activeSimulationParams.billableHoursChange || 0}
                          min={-40}
                          max={40}
                          unit=" h"
                          onChange={(v) => updateSimulationParams({ billableHoursChange: v })}
                        />

                        {activeProject.baseMetrics["Current"].employees === 0 && (
                          <div className="space-y-4 pt-4 border-t border-dashed border-white/10">
                            <h5 className="text-[9px] font-black text-purple-400 uppercase tracking-widest">
                              Planung: Erste Einstellung
                            </h5>
                            <SimSlider
                              label="Bruttogehalt (€)"
                              value={activeSimulationParams.newEmployeeSalary || 0}
                              min={0}
                              max={8000}
                              step={100}
                              unit=" €"
                              onChange={(v) =>
                                updateSimulationParams({
                                  newEmployeesCount: v > 0 ? 1 : 0,
                                  newEmployeeSalary: v,
                                })
                              }
                            />
                            <SimSlider
                              label="Einarbeitung (Std)"
                              value={activeSimulationParams.newEmployeeTrainingHours || 0}
                              min={0}
                              max={80}
                              unit=" h"
                              onChange={(v) => updateSimulationParams({ newEmployeeTrainingHours: v })}
                            />
                            <SimSlider
                              label="Overhead / MA (€)"
                              value={activeSimulationParams.newEmployeeOverhead || 0}
                              min={0}
                              max={1000}
                              unit=" €"
                              onChange={(v) => updateSimulationParams({ newEmployeeOverhead: v })}
                            />
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="space-y-4 pt-6 border-t border-white/5">
                  <button
                    onClick={() => setSectionCOpen(!sectionCOpen)}
                    className="flex items-center justify-between w-full text-left group transition-all py-1"
                  >
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#008cba]">
                      C. Finanzierung & Güter
                    </h4>
                    {sectionCOpen ? (
                      <ChevronDown className="w-4 h-4 sm:w-3 sm:h-3 text-[#008cba]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 sm:w-3 sm:h-3 text-slate-500 group-hover:text-white" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {sectionCOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden space-y-6"
                      >
                        <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                            Gutsart
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { id: "VEHICLE", label: "KFZ" },
                              { id: "MACHINE", label: "Maschine" },
                              { id: "IT", label: "Software" },
                            ].map((t) => (
                              <button
                                key={t.id}
                                onClick={() => updateGlobalAsset({ type: t.id })}
                                className={cn(
                                  "py-2 rounded-xl text-[9px] font-black border transition-all",
                                  globalAsset?.type === t.id
                                    ? "bg-[#008cba]/20 border-[#008cba]/50 text-[#008cba]"
                                    : "bg-white/5 border-white/5 text-slate-500",
                                )}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                            Modus
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => updateGlobalAsset({ isLeasing: false })}
                              className={cn(
                                "py-2 rounded-xl text-[9px] font-black border transition-all",
                                globalAsset?.isLeasing === false
                                  ? "bg-[#008cba]/20 border-[#008cba]/50 text-[#008cba]"
                                  : "bg-white/5 border-white/5 text-slate-500",
                              )}
                            >
                              KAUF
                            </button>
                            <button
                              onClick={() => updateGlobalAsset({ isLeasing: true })}
                              className={cn(
                                "py-2 rounded-xl text-[9px] font-black border transition-all",
                                globalAsset?.isLeasing === true
                                  ? "bg-[#008cba]/20 border-[#008cba]/50 text-[#008cba]"
                                  : "bg-white/5 border-white/5 text-slate-500",
                              )}
                            >
                              {globalAsset?.type === "IT" ? "ABO" : "LEASING"}
                            </button>
                          </div>
                        </div>

                        {globalAsset?.isLeasing ? (
                          <SimSlider
                            label={globalAsset?.type === "IT" ? "Abo-Gebühr (€/Monat)" : "Leasingrate (€/Monat)"}
                            value={globalAsset?.leasingRateMonthly || 0}
                            min={0}
                            max={3000}
                            step={50}
                            unit=" €"
                            onChange={(v) => updateGlobalAsset({ leasingRateMonthly: v })}
                          />
                        ) : (
                          <>
                            <SimSlider
                              label="Anschaffungskosten"
                              value={globalAsset?.acquisitionCosts || 0}
                              min={0}
                              max={50000}
                              step={500}
                              unit=" €"
                              onChange={(v) => updateGlobalAsset({ acquisitionCosts: v })}
                            />
                            <div className="space-y-3">
                              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                                Finanzierung
                              </label>
                              <div className="grid grid-cols-3 gap-2">
                                {[
                                  { id: "eigen", label: "Eigen", val: 0 },
                                  { id: "teil", label: "Teil", val: 3.5 },
                                  { id: "kredit", label: "Kredit", val: 7.5 },
                                ].map((m) => (
                                  <button
                                    key={m.id}
                                    onClick={() => updateGlobalAsset({ interestRatePercent: m.val })}
                                    className={cn(
                                      "py-2 rounded-xl text-[9px] font-black border transition-all",
                                      globalAsset?.interestRatePercent === m.val
                                        ? "bg-[#008cba]/20 border-[#008cba]/50 text-[#008cba]"
                                        : "bg-white/5 border-white/5 text-slate-500",
                                    )}
                                  >
                                    {m.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <SimSlider
                              label="Nutzungsdauer (Jahre)"
                              value={globalAsset?.usageDurationYears || 5}
                              min={1}
                              max={15}
                              unit=" J"
                              onChange={(v) => updateGlobalAsset({ usageDurationYears: v })}
                            />

                            {/* Laufende Kosten für KFZ / Maschinen im Kauf-Modus */}
                            {globalAsset?.type === "VEHICLE" && (
                              <div className="space-y-4 pt-4 border-t border-white/5">
                                <SimSlider
                                  label="Fahrleistung (km/Jahr)"
                                  value={globalAsset?.kmPerYear || 0}
                                  min={0}
                                  max={50000}
                                  step={1000}
                                  unit=" km"
                                  onChange={(v) => updateGlobalAsset({ kmPerYear: v })}
                                />
                                <SimSlider
                                  label="Sprit/Kosten (€/km)"
                                  value={globalAsset?.costPerKm || 0}
                                  min={0}
                                  max={1.5}
                                  step={0.05}
                                  unit=" €"
                                  onChange={(v) => updateGlobalAsset({ costPerKm: v })}
                                />
                              </div>
                            )}
                            {globalAsset?.type === "MACHINE" && (
                              <div className="space-y-4 pt-4 border-t border-white/5">
                                <SimSlider
                                  label="Nutzung (Std/Jahr)"
                                  value={(globalAsset as any)?.operatingHoursPerYear || 0}
                                  min={0}
                                  max={4000}
                                  step={100}
                                  unit=" h"
                                  onChange={(v) => updateGlobalAsset({ operatingHoursPerYear: v })}
                                />
                                <SimSlider
                                  label="Betriebskosten (€/Std)"
                                  value={(globalAsset as any)?.costPerHour || 0}
                                  min={0}
                                  max={50}
                                  unit=" €"
                                  onChange={(v) => updateGlobalAsset({ costPerHour: v })}
                                />
                              </div>
                            )}
                          </>
                        )}

                        {/* Zusammenfassung der Investitionskosten */}
                        {assetSummary && assetSummary.total > 0 && (
                          <div className="pt-6 border-t border-white/5 space-y-4">
                            <div className="bg-[#008cba]/5 border border-[#008cba]/20 rounded-2xl p-5">
                              <div className="flex justify-between items-center mb-4">
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                  Kosten-Impact ({viewType === "yearly" ? "Jahr" : "Monat"})
                                </span>
                                <span className="text-lg font-black text-white">
                                  {new Intl.NumberFormat("de-DE", {
                                    style: "currency",
                                    currency: "EUR",
                                    maximumFractionDigits: 0,
                                  }).format(assetSummary.total)}
                                </span>
                              </div>

                              <div className="space-y-2">
                                {globalAsset?.isLeasing ? (
                                  <div className="flex justify-between text-[10px]">
                                    <span className="text-slate-500 font-bold uppercase">
                                      {globalAsset?.type === "IT" ? "Abo-Gebühr" : "Leasingrate"}
                                    </span>
                                    <span className="text-slate-300 font-black">
                                      {new Intl.NumberFormat("de-DE", {
                                        style: "currency",
                                        currency: "EUR",
                                        maximumFractionDigits: 0,
                                      }).format(assetSummary.leasing)}
                                    </span>
                                  </div>
                                ) : (
                                  <>
                                    <div className="flex justify-between text-[10px]">
                                      <span className="text-slate-500 font-bold uppercase">AfA (Abschreibung)</span>
                                      <span className="text-slate-300 font-black">
                                        {new Intl.NumberFormat("de-DE", {
                                          style: "currency",
                                          currency: "EUR",
                                          maximumFractionDigits: 0,
                                        }).format(assetSummary.afa)}
                                      </span>
                                    </div>
                                    {assetSummary.interest > 0 && (
                                      <div className="flex justify-between text-[10px]">
                                        <span className="text-slate-500 font-bold uppercase">Zinskosten</span>
                                        <span className="text-slate-300 font-black">
                                          {new Intl.NumberFormat("de-DE", {
                                            style: "currency",
                                            currency: "EUR",
                                            maximumFractionDigits: 0,
                                          }).format(assetSummary.interest)}
                                        </span>
                                      </div>
                                    )}
                                    {assetSummary.ops > 0 && (
                                      <div className="flex justify-between text-[10px]">
                                        <span className="text-slate-500 font-bold uppercase">Betriebskosten</span>
                                        <span className="text-slate-300 font-black">
                                          {new Intl.NumberFormat("de-DE", {
                                            style: "currency",
                                            currency: "EUR",
                                            maximumFractionDigits: 0,
                                          }).format(assetSummary.ops)}
                                        </span>
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>

                              <div className="mt-4 pt-4 border-t border-white/5">
                                <p className="text-[9px] text-slate-500 leading-relaxed italic">
                                  {globalAsset?.isLeasing
                                    ? "Die Rate mindert direkt Gewinn und Liquidität."
                                    : "Kauf: Die AfA mindert nur den Gewinn (buchhalterisch). Zinsen und Betrieb mindern beides."}
                                </p>
                                {!globalAsset?.isLeasing && (globalAsset?.acquisitionCosts ?? 0) > 0 && (
                                  <p className="text-[9px] text-emerald-400 font-black uppercase tracking-widest mt-2">
                                    Einmal-Invest (Monat 1):{" "}
                                    {new Intl.NumberFormat("de-DE", {
                                      style: "currency",
                                      currency: "EUR",
                                      maximumFractionDigits: 0,
                                    }).format(globalAsset?.acquisitionCosts || 0)}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              <div className="space-y-4 pt-6 border-t border-white/5">
                <button
                  onClick={() => setSectionDOpen(!sectionDOpen)}
                  className="flex items-center justify-between w-full text-left group transition-all py-1"
                >
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#008cba]">
                    D. Urlaubsplanung
                  </h4>
                  {sectionDOpen ? (
                    <ChevronDown className="w-4 h-4 sm:w-3 sm:h-3 text-[#008cba]" />
                  ) : (
                    <ChevronRight className="w-4 h-4 sm:w-3 sm:h-3 text-slate-500 group-hover:text-white" />
                  )}
                </button>
                <AnimatePresence initial={false}>
                  {sectionDOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden space-y-6"
                    >
                      <div className="grid grid-cols-4 gap-2">
                        {MONTHS_SHORT.map((m, idx) => {
                          const isSelected = (activeSimulationParams.vacationMonths || []).includes(idx);
                          return (
                            <button
                              key={m}
                              onClick={() => {
                                const current = activeSimulationParams.vacationMonths || [];
                                const next = isSelected ? current.filter((i) => i !== idx) : [...current, idx];
                                updateSimulationParams({ vacationMonths: next });
                              }}
                              className={cn(
                                "py-2 rounded-xl text-[9px] font-black border transition-all",
                                isSelected
                                  ? "bg-purple-500/20 border-purple-500/50 text-purple-400"
                                  : "bg-white/5 border-white/5 text-slate-500",
                              )}
                            >
                              {m}
                            </button>
                          );
                        })}
                      </div>
                      <SimSlider
                        label="Produktivitäts-Verlust (%)"
                        value={activeSimulationParams.vacationImpactPercent ?? 100}
                        min={0}
                        max={100}
                        unit="%"
                        onChange={(v) => updateSimulationParams({ vacationImpactPercent: v })}
                        description="Anteil des Umsatzes, der im gewählten Zeitraum ausfällt."
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-8 pt-8 border-t border-white/5 space-y-3">
                <button
                  onClick={() => {
                    resetSimulation();
                    showToast("Simulation zurückgesetzt", "Alle Hebel wurden auf den Standardwert gesetzt.", "info");
                  }}
                  className="w-full py-4 text-slate-500 hover:text-white font-bold text-sm"
                >
                  Simulation Zurücksetzen
                </button>
              </div>
            </div>
          </div>

          {/* Hauptbereich: Auswirkungs-Analyse */}
          <div className="lg:col-span-2 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              <MetricCard
                label="Progn. Umsatz"
                value={new Intl.NumberFormat("de-DE", {
                  style: "currency",
                  currency: "EUR",
                  maximumFractionDigits: 0,
                }).format(metrics.revenue)}
                trend={revTrend}
                status={metrics.revenue >= baseMetrics.revenue ? "good" : "warning"}
                tooltip="Der prognostizierte Umsatz basierend auf deinen Simulations-Einstellungen."
                className="min-h-[100px]"
              />
              <MetricCard
                label={metrics.employees > 0 ? "Sim. EBITDA" : "Sim. Gewinn"}
                value={new Intl.NumberFormat("de-DE", {
                  style: "currency",
                  currency: "EUR",
                  maximumFractionDigits: 0,
                }).format(metrics.employees > 0 ? simKpis.ebitda : profit)}
                trend={profitTrend}
                status={profit >= baseProfit ? "good" : "warning"}
                tooltip={
                  metrics.employees > 0
                    ? "Gewinn vor Zinsen, Steuern und Abschreibungen - zeigt die operative Kraft des Systems."
                    : "Dein prognostizierter Monatsgewinn."
                }
                className="min-h-[100px]"
              />
              <MetricCard
                label="Liquidität (Runway)"
                value={`${simKpis.runwayMonths.toFixed(0)} Mon.`}
                trend={runTrend}
                status={simKpis.runwayMonths >= 6 ? "good" : simKpis.runwayMonths >= 3 ? "warning" : "critical"}
                tooltip="Die simulierte finanzielle Reichweite in Monaten."
                className="min-h-[100px]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {hiringAnalysis ? (
                <MetricCard
                  label="Einstellungs-Hürde"
                  value={new Intl.NumberFormat("de-DE", {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  }).format(hiringAnalysis.requiredMehrumsatz)}
                  status={
                    metrics.revenue - baseMetrics.revenue >= hiringAnalysis.requiredMehrumsatz ? "good" : "warning"
                  }
                  description="Break-Even Mehrumsatz"
                  tooltip={`Damit die Einstellung neutral ist, musst du ${new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(hiringAnalysis.requiredMehrumsatz)} mehr Umsatz machen. Gesamtkosten der Stelle inkl. deiner Einarbeitungszeit: ${new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(hiringAnalysis.totalMonthlyNewCost)}.`}
                  className="min-h-[100px]"
                />
              ) : metrics.employees === 0 ? (
                <MetricCard
                  label="Strategische Lücke"
                  value={new Intl.NumberFormat("de-DE", {
                    style: "currency",
                    currency: "EUR",
                    maximumFractionDigits: 0,
                  }).format(simKpis.invisibleLoss)}
                  status={simKpis.invisibleLoss === 0 ? "good" : "warning"}
                  tooltip="Differenz zwischen Ist-Gewinn und Wunsch-Netto (inkl. Steuern & Puffer)."
                  className="min-h-[100px]"
                />
              ) : (
                <MetricCard
                  label="Effizienz pro Kopf"
                  value={`${(metrics.revenue / Math.max(1, metrics.employees)).toLocaleString("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })}`}
                  description="Umsatz pro Mitarbeiter"
                  status={simKpis.personnelRatio < 50 ? "good" : "warning"}
                  tooltip="Ein wichtiger Benchmark: Wie viel Umsatz generiert das System pro Vollzeitkraft?"
                  className="min-h-[100px]"
                />
              )}

              <MetricCard
                label="Inhaber-Abhängigkeit"
                value={`${simKpis.ownerDependency.toFixed(0)}%`}
                status={simKpis.ownerDependency < 50 ? "good" : simKpis.ownerDependency < 80 ? "warning" : "info"}
                description={simKpis.ownerDependency > 90 ? "Kritisches Klumpenrisiko" : "Delegations-Grad"}
                tooltip="Zeigt, wie viel Prozent der operativen Kapazität direkt an deiner Person hängt. Je niedriger, desto skalierbarer und wertvoller ist dein Unternehmen."
                className="min-h-[100px]"
              />
            </div>

            {/* Warnung: Einarbeitungszeit gefährdet Cash-Puffer */}
            <AnimatePresence>
              {isHiringRisky && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-6 rounded-[2rem] border bg-rose-500/10 border-rose-500/20 text-rose-400 flex items-start gap-4 overflow-hidden"
                >
                  <AlertCircle className="w-6 h-6 shrink-0 mt-1" />
                  <div className="space-y-1">
                    <h4 className="font-black uppercase tracking-widest text-[10px]">
                      Liquiditäts-Warnung: Erste Einstellung
                    </h4>
                    <p className="text-sm font-medium leading-relaxed">
                      Die geplante Einstellung und die damit verbundene Einarbeitungszeit führen dazu, dass dein
                      Kontostand im ersten Monat unter die empfohlene Mindestreserve von{" "}
                      {new Intl.NumberFormat("de-DE", {
                        style: "currency",
                        currency: "EUR",
                        maximumFractionDigits: 0,
                      }).format(simKpis.minReserve)}{" "}
                      fällt. Prüfe, ob du die Einarbeitungszeit reduzieren oder den Startzeitpunkt anpassen kannst.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl">
              <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                <BarChart3 className="w-6 h-6 text-[#008cba]" /> Live-Vergleich: Basis vs. Simulation
              </h3>
              <BIChart
                type="bar"
                data={[
                  { name: "Umsatz", Basis: baseMetrics.revenue, Simulation: metrics.revenue },
                  { name: "Gewinn", Basis: baseProfit, Simulation: profit },
                  {
                    name: "Kosten",
                    Basis: baseMetrics.fixedCosts + baseMetrics.variableCosts,
                    Simulation: metrics.fixedCosts + metrics.variableCosts,
                  },
                ]}
                metrics={[
                  { key: "Basis", color: "#64748b", label: "Basis" },
                  { key: "Simulation", color: "#008cba", label: "Simulation" },
                ]}
              />
            </div>

            {pricePowerKpi && (
              <PricingPowerInfo indexValue={pricePowerKpi.value} industryElasticity={benchmarks.defaultElasticity} />
            )}

            <SubProjectList />
          </div>
        </div>
      ) : (
        <div
          ref={guvRef}
          className="bg-bg-card border border-white/5 p-4 sm:p-10 rounded-[2rem] sm:rounded-[3rem] shadow-xl max-w-4xl mx-auto"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-start mb-6 sm:mb-10">
            <div>
              <h3 className="text-xl sm:text-2xl font-black flex items-center gap-3 sm:gap-4">
                <TrendingUp className="text-emerald-500 w-6 h-6 sm:w-7 sm:h-7" />
                Erfolgsrechnung: Basis vs. Simulation
              </h3>
              <p className="text-slate-500 text-sm mt-1">Detaillierte Gegenüberstellung der G&V-Positionen</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4">
              <button
                onClick={handleExportPdf}
                className="flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2 bg-[#008cba]/10 text-[#008cba] hover:bg-[#008cba] hover:text-white border border-[#008cba]/20 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest group"
                title="Diesen Vergleich als PDF speichern"
              >
                <FileDown className="w-4 h-4" />
                PDF Export
              </button>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-3 py-2 sm:px-4 sm:py-2 bg-white/5 rounded-xl border border-white/5">
                {viewType === "yearly" ? "Jahreswerte" : "Monatswerte"}
              </span>
            </div>
          </div>

          <div className="hidden sm:grid sm:grid-cols-12 sm:gap-4 sm:mb-4 sm:pb-2 sm:border-b-2 sm:border-white/10 sm:text-[10px] sm:font-black sm:text-slate-600 sm:uppercase sm:tracking-[0.2em]">
            <div className="sm:col-span-5">Position</div>
            <div className="sm:col-span-2 sm:text-right">Basis</div>
            <div className="sm:col-span-2 sm:text-right">Simuliert</div>
            <div className="sm:col-span-3 sm:text-right">Differenz</div>
          </div>

          <div className="space-y-0">
            <GuVComparisonRow label="Umsatz (Netto)" baseValue={baseMetrics.revenue} simValue={metrics.revenue} bold />
            <GuVComparisonRow
              label="− Wareneinsatz / Variable Kosten"
              baseValue={baseMetrics.variableCosts}
              simValue={metrics.variableCosts}
              indent
              isPositive={false}
            />
            <GuVComparisonRow
              label="= Bruttogewinn (Rohertrag)"
              baseValue={baseMetrics.revenue - baseMetrics.variableCosts}
              simValue={metrics.revenue - metrics.variableCosts}
              bold
            />

            <div className="pt-4 pb-2">
              <GuVComparisonRow
                label="− Personalkosten"
                baseValue={baseMetrics.personnelCosts}
                simValue={metrics.personnelCosts}
                indent
                isPositive={false}
              />
              <GuVComparisonRow
                label="− Freelancer / Outsourcing"
                baseValue={baseMetrics.freelancerCosts || 0}
                simValue={metrics.freelancerCosts || 0}
                indent
                isPositive={false}
              />
              <GuVComparisonRow
                label="− Raumkosten / Miete"
                baseValue={baseMetrics.rentCosts}
                simValue={metrics.rentCosts}
                indent
                isPositive={false}
              />
              <GuVComparisonRow
                label="− Marketingkosten"
                baseValue={baseMetrics.marketingCosts}
                simValue={metrics.marketingCosts}
                indent
                isPositive={false}
              />
              <GuVComparisonRow
                label="− Sonstige Fixkosten"
                baseValue={
                  getOperationalCosts(baseMetrics) -
                  (baseMetrics.personnelCosts +
                    ((baseMetrics as any).freelancerCosts || 0) +
                    baseMetrics.rentCosts +
                    baseMetrics.marketingCosts)
                }
                simValue={
                  totalOpCostsSim -
                  (metrics.personnelCosts + (metrics.freelancerCosts ?? 0) + metrics.rentCosts + metrics.marketingCosts)
                }
                indent
                isPositive={false}
              />
            </div>

            <GuVComparisonRow label="= EBITDA" baseValue={ebitdaBase} simValue={ebitdaSim} bold />
            <GuVComparisonRow
              label="− Abschreibungen (AfA)"
              baseValue={baseMetrics.depreciation}
              simValue={metrics.depreciation}
              indent
              isPositive={false}
            />
            <GuVComparisonRow label="= EBIT (Betriebsergebnis)" baseValue={ebitBase} simValue={ebitSim} bold />
            <GuVComparisonRow
              label="− Zinsen / Finanzierung"
              baseValue={baseMetrics.financingCosts}
              simValue={metrics.financingCosts}
              indent
              isPositive={false}
            />
            <GuVComparisonRow label="= EBT (Ergebnis vor Steuern)" baseValue={ebtBase} simValue={ebtSim} bold />
            <GuVComparisonRow
              label={`− Steuern (${metrics.taxRate}%)`}
              baseValue={baseKpis.estimatedTax}
              simValue={simKpis.estimatedTax}
              indent
              isPositive={false}
            />
            <GuVComparisonRow label="= Nettogewinn" baseValue={baseKpis.netProfit} simValue={simKpis.netProfit} bold />
          </div>
        </div>
      )}
    </div>
  );
};
