import React, { useEffect, useState, useMemo } from "react";
import { useStore } from "../../../shared/store/useStore";
import { MetricCard } from "./MetricCard";
import { SimSlider } from "./SimSlider";
import { BIChart } from "./BIChart";
import {
  Briefcase,
  Zap,
  Users,
  Info,
  TrendingUp,
  HelpCircle,
  Coffee,
  Target,
  Rocket,
  Clock,
  DollarSign,
  Bot,
  UserCheck,
  X,
} from "lucide-react";
import { SimulationEngine } from "../../domain/simulation/engine";
import { motion, AnimatePresence } from "framer-motion";

// Simple alternative to clsx if not available
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export const ScalingAnalysis: React.FC = () => {
  const { activeProject, isExpertMode } = useStore();
  const metrics = activeProject?.baseMetrics["Current"];

  // Lokale Simulations-Parameter für die Wachstumswege
  const [params, setParams] = useState({
    outsourcing: { cost: 500, hoursSaved: 10 },
    ai: { setup: 800, monthly: 60, hoursSaved: 15, qualityControlHours: 2 },
    employee: { salary: 3000, fte: 0.5, revGen: 4000, trainingHours: 40 },
    minijob: { salary: 520, hoursSaved: 20 },
  });

  // Explicitly define the type for comparison to resolve TypeScript errors
  interface ComparisonResult {
    out: { profit: number; rate: number; delta: number };
    ai: {
      profit: number;
      rate: number;
      delta: number;
      amortization: number;
      monthlyAdvantage: number;
      qcCosts: number;
      effectiveSavings: number;
      costPerHour: number;
    };
    emp: {
      profit: number;
      rate: number;
      delta: number;
      oppCosts: number;
      roi: number;
      totalInvestment: number;
      netBenefit: number;
    };
    mj: { profit: number; rate: number; delta: number; costPerHour: number };
  }

  // Verteilung der durch KI gesparten Zeit (in %)
  const [aiTimeDistribution, setAiTimeDistribution] = useState({
    revenue: 50,
    strategic: 30,
    leisure: 20,
  });

  const [showAiTimeHint, setShowAiTimeHint] = useState(true);
  const [showOutsourcingHint, setShowOutsourcingHint] = useState(true);
  const [showEmployeeHint, setShowEmployeeHint] = useState(true);
  const [showAmortizationHint, setShowAmortizationHint] = useState(true);
  const [showImpactHint, setShowImpactHint] = useState(true);
  const [showDependencyHint, setShowDependencyHint] = useState(true);
  const [showEfficiencyHint, setShowEfficiencyHint] = useState(true);
  const [isOutsourcingOpen, setIsOutsourcingOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isEmployeeOpen, setIsEmployeeOpen] = useState(false);
  const [isMinijobOpen, setIsMinijobOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setShowAiTimeHint(localStorage.getItem("dgk_hide_ai_time_hint") !== "true");
    setShowOutsourcingHint(localStorage.getItem("dgk_hide_outsourcing_hint") !== "true");
    setShowEmployeeHint(localStorage.getItem("dgk_hide_employee_hint") !== "true");
    setShowAmortizationHint(localStorage.getItem("dgk_hide_amortization_hint") !== "true");
    setShowImpactHint(localStorage.getItem("dgk_hide_impact_hint") !== "true");
    setShowDependencyHint(localStorage.getItem("dgk_hide_dependency_hint") !== "true");
    setShowEfficiencyHint(localStorage.getItem("dgk_hide_efficiency_hint") !== "true");
  }, []);

  const hideAiTimeHint = () => {
    setShowAiTimeHint(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("dgk_hide_ai_time_hint", "true");
    }
  };

  const hideOutsourcingHint = () => {
    setShowOutsourcingHint(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("dgk_hide_outsourcing_hint", "true");
    }
  };

  const hideEmployeeHint = () => {
    setShowEmployeeHint(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("dgk_hide_employee_hint", "true");
    }
  };

  const hideAmortizationHint = () => {
    setShowAmortizationHint(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("dgk_hide_amortization_hint", "true");
    }
  };

  const hideImpactHint = () => {
    setShowImpactHint(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("dgk_hide_impact_hint", "true");
    }
  };

  const hideDependencyHint = () => {
    setShowDependencyHint(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("dgk_hide_dependency_hint", "true");
    }
  };

  const hideEfficiencyHint = () => {
    setShowEfficiencyHint(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("dgk_hide_efficiency_hint", "true");
    }
  };

  // Funktion zur automatischen Normalisierung auf 100%
  const handleAiDistributionChange = (field: keyof typeof aiTimeDistribution, newValue: number) => {
    const val = Math.max(0, Math.min(100, newValue));

    setAiTimeDistribution((prev) => {
      const otherFields = (Object.keys(prev) as Array<keyof typeof prev>).filter((f) => f !== field);
      const remaining = 100 - val;
      const othersSum = otherFields.reduce((sum, f) => sum + prev[f], 0);

      const next = { ...prev, [field]: val };

      if (othersSum > 0) {
        otherFields.forEach((f) => {
          next[f] = Math.round((prev[f] / othersSum) * remaining);
        });
      } else {
        // Falls die anderen 0 waren, gleichmäßig verteilen
        otherFields.forEach((f) => {
          next[f] = Math.round(remaining / otherFields.length);
        });
      }

      // Rundungsdifferenzen ausgleichen, damit die Summe exakt 100 ergibt
      const total = next.revenue + next.strategic + next.leisure;
      if (total !== 100) {
        const diff = 100 - total;
        next[otherFields[0]] += diff;
      }

      return next;
    });
  };

  if (!metrics) return null;
  const kpis = SimulationEngine.calculateKPIs(metrics);
  const currentHourlyNet = kpis.effectiveNetEarnings;
  const monthlyHoursTotal = metrics.hoursWorked * 4.33;

  const utilization = useMemo(() => {
    return metrics.hoursWorked > 0 ? (metrics.billableHours / (metrics.hoursWorked * 4.33)) * 100 : 0;
  }, [metrics]);

  const comparison = useMemo(() => {
    // 1. Outsourcing: Direkte Kosten vs. Zeitgewinn
    const outProfit = kpis.monthlyProfit - params.outsourcing.cost;
    const outHours = Math.max(1, monthlyHoursTotal - params.outsourcing.hoursSaved);
    const outRate = outProfit / outHours;

    // 2. KI: Amortisierte Setup-Kosten + Laufend vs. Hoher Zeitgewinn
    // Qualitätskontrolle: Zeitaufwand des Inhabers für Review (Opportunitätskosten)
    const aiQCOppCosts = params.ai.qualityControlHours * kpis.actualBillableRate;
    const effectiveAiSavedHours = Math.max(0, params.ai.hoursSaved - params.ai.qualityControlHours);

    // Reinvestitions-Logik: Zeit in 'revenue' erzeugt neuen Umsatz zum aktuellen Stundensatz
    const additionalRevenue = effectiveAiSavedHours * (aiTimeDistribution.revenue / 100) * kpis.actualBillableRate;
    const aiProfit = kpis.monthlyProfit - params.ai.monthly - params.ai.setup / 12 + additionalRevenue - aiQCOppCosts;

    // Wenn Zeit in Freizeit fließt, reduzieren sich die Arbeitsstunden für die Stundensatz-Berechnung
    const aiHours = Math.max(1, monthlyHoursTotal - effectiveAiSavedHours);
    const aiRate = aiProfit / aiHours;

    // Amortisations-Rechnung für KI:
    // Monatlicher Brutto-Vorteil = Wert der netto gesparten Zeit + Mehrumsatz - Laufende Kosten - Review Kosten
    const monthlyAiAdvantage =
      effectiveAiSavedHours * currentHourlyNet + additionalRevenue - params.ai.monthly - aiQCOppCosts;
    const aiAmortizationMonths = monthlyAiAdvantage > 0 ? params.ai.setup / monthlyAiAdvantage : Infinity;

    // 3. Mitarbeiter: Gehalt + 20% Lohnnebenkosten/Overhead vs. Zusätzlicher Umsatz
    const empCost = params.employee.salary * 1.2;
    // Opportunitätskosten: Zeit, die der Inhaber für Training aufwendet und nicht fakturieren kann
    const trainingOppCosts = params.employee.trainingHours * kpis.actualBillableRate;
    const empProfit = kpis.monthlyProfit - empCost + params.employee.revGen - trainingOppCosts;
    // Wir gehen davon aus, dass der Freelancer selbst weiterhin voll arbeitet (Wachstumsszenario)
    const empRate = empProfit / monthlyHoursTotal;

    // 4. Minijob (Hilfskraft)
    const mjCost = params.minijob.salary * 1.3; // inkl. LNK
    const mjProfit = kpis.monthlyProfit - mjCost;
    const mjHours = Math.max(1, monthlyHoursTotal - params.minijob.hoursSaved);
    const mjRate = mjProfit / mjHours;
    const mjCostPerHour = params.minijob.hoursSaved > 0 ? mjCost / params.minijob.hoursSaved : Infinity;

    return {
      out: { profit: outProfit, rate: outRate, delta: outRate - currentHourlyNet },
      ai: {
        profit: aiProfit,
        rate: aiRate,
        delta: aiRate - currentHourlyNet,
        amortization: aiAmortizationMonths,
        monthlyAdvantage: monthlyAiAdvantage,
        qcCosts: aiQCOppCosts,
        effectiveSavings: effectiveAiSavedHours,
        costPerHour:
          effectiveAiSavedHours > 0 ? (params.ai.monthly + params.ai.setup / 12) / effectiveAiSavedHours : Infinity,
      },
      emp: {
        profit: empProfit,
        rate: empRate,
        delta: empRate - currentHourlyNet,
        oppCosts: trainingOppCosts,
      },
      mj: {
        profit: mjProfit,
        rate: mjRate,
        delta: mjRate - currentHourlyNet,
        costPerHour: mjCostPerHour,
      },
    };
  }, [params, metrics, kpis, currentHourlyNet, monthlyHoursTotal, aiTimeDistribution]);

  const efficiencyWinner = useMemo(() => {
    const results = [
      { key: "out", delta: comparison.out.delta },
      { key: "ai", delta: comparison.ai.delta },
      { key: "emp", delta: comparison.emp.delta },
      { key: "mj", delta: comparison.mj.delta },
    ];
    return results.reduce((prev, curr) => (curr.delta > prev.delta ? curr : prev));
  }, [comparison]);

  // Simulation der Inhaber-Abhängigkeit bei Skalierung
  const dependencyData = useMemo(() => {
    if (!metrics) return [];
    const baseOwnerHours = metrics.hoursWorked;
    return Array.from({ length: 6 }, (_, i) => {
      const simEmployees = metrics.employees + i;
      const totalCapacity = simEmployees === 0 ? baseOwnerHours : baseOwnerHours + simEmployees * 160;
      const dep = totalCapacity > 0 ? (baseOwnerHours / totalCapacity) * 100 : 100;
      return {
        name: simEmployees === 0 ? "Solo" : `${simEmployees} MA`,
        dependency: Math.round(dep),
      };
    });
  }, [metrics]);

  const chartData = useMemo(() => {
    const data = [
      { name: "Ist", rate: currentHourlyNet },
      { name: "Outsourcing", rate: comparison.out.rate, isHighlighted: efficiencyWinner?.key === "out" },
    ];

    if (isExpertMode) {
      data.push({ name: "KI-Agents", rate: comparison.ai.rate, isHighlighted: efficiencyWinner?.key === "ai" });
      data.push({ name: "Mitarbeiter", rate: comparison.emp.rate, isHighlighted: efficiencyWinner?.key === "emp" });
      data.push({ name: "Minijob", rate: comparison.mj.rate, isHighlighted: efficiencyWinner?.key === "mj" });
    }
    return data;
  }, [currentHourlyNet, comparison, isExpertMode, efficiencyWinner]);

  // Sankey-Hilfswerte
  const totalSaved = comparison.ai.effectiveSavings;
  const flowValues = {
    rev: (totalSaved * aiTimeDistribution.revenue) / 100,
    strat: (totalSaved * aiTimeDistribution.strategic) / 100,
    leis: (totalSaved * aiTimeDistribution.leisure) / 100,
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-8 lg:gap-10">
        {/* Steuerung */}
        <div className="lg:col-span-1 space-y-6">
          <div className="w-full max-w-full bg-[#191818] border border-white/5 p-8 rounded-[2.5rem] space-y-8">
            <div className="space-y-4">
              <button
                onClick={() => setIsOutsourcingOpen(!isOutsourcingOpen)}
                className="flex w-full items-center justify-between rounded-2xl border border-white/5 bg-white/[0.03] px-4 py-3 text-left transition-all"
              >
                <h3 className="flex min-w-0 flex-1 items-center gap-3 break-words text-[10px] font-black text-[#008cba] uppercase tracking-[0.2em]">
                  <Briefcase className="w-4 h-4 shrink-0" /> 1. Outsourcing (Service)
                </h3>
                <span className="text-slate-400 text-lg">{isOutsourcingOpen ? "−" : "+"}</span>
              </button>

              <AnimatePresence initial={false}>
                {isOutsourcingOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden space-y-4"
                  >
                    <SimSlider
                      label="Kosten / Monat"
                      value={params.outsourcing.cost}
                      min={0}
                      max={2000}
                      unit=" €"
                      step={50}
                      onChange={(v) => setParams((p) => ({ ...p, outsourcing: { ...p.outsourcing, cost: v } }))}
                    />
                    <SimSlider
                      label="Zeitgewinn (Std)"
                      value={params.outsourcing.hoursSaved}
                      min={0}
                      max={40}
                      unit=" h"
                      onChange={(v) => setParams((p) => ({ ...p, outsourcing: { ...p.outsourcing, hoursSaved: v } }))}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isExpertMode && (
              <>
                <div className="space-y-4 pt-4 border-t border-white/5">
                  <button
                    onClick={() => setIsAiOpen(!isAiOpen)}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/5 bg-white/[0.03] px-4 py-3 text-left transition-all"
                  >
                    <h3 className="flex min-w-0 flex-1 items-center gap-3 break-words text-[10px] font-black text-amber-500 uppercase tracking-[0.2em]">
                      <Zap className="w-4 h-4 shrink-0" /> 2. KI-Implementierung
                    </h3>
                    <span className="text-slate-400 text-lg">{isAiOpen ? "−" : "+"}</span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isAiOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden space-y-4"
                      >
                        <SimSlider
                          label="Einrichtung (einm.)"
                          value={params.ai.setup}
                          min={0}
                          max={5000}
                          unit=" €"
                          step={100}
                          onChange={(v) => setParams((p) => ({ ...p, ai: { ...p.ai, setup: v } }))}
                        />
                        <SimSlider
                          label="Laufend / Monat"
                          value={params.ai.monthly}
                          min={0}
                          max={500}
                          unit=" €"
                          step={10}
                          onChange={(v) => setParams((p) => ({ ...p, ai: { ...p.ai, monthly: v } }))}
                        />
                        <SimSlider
                          label="Zeitgewinn (Std)"
                          value={params.ai.hoursSaved}
                          min={0}
                          max={60}
                          unit=" h"
                          onChange={(v) => setParams((p) => ({ ...p, ai: { ...p.ai, hoursSaved: v } }))}
                        />
                        <SimSlider
                          label="Qualitätskontrolle (Std/m)"
                          value={params.ai.qualityControlHours}
                          min={0}
                          max={20}
                          unit=" h"
                          step={0.5}
                          onChange={(v) => setParams((p) => ({ ...p, ai: { ...p.ai, qualityControlHours: v } }))}
                        />

                        <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-4">
                          Gesamter Zeitgewinn:{" "}
                          <span className="text-white">{comparison.ai.effectiveSavings.toFixed(1)}h</span>
                        </div>

                        {/* Zeit-Reinvestition UI */}
                        <div className="pt-6 space-y-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Target className="w-3.5 h-3.5 text-amber-500/50" />
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                              Zeit-Reinvestition (%)
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-3">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-4">
                                <div className="flex-1 h-1.5 bg-transparent rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-500/40"
                                    style={{
                                      width: `${aiTimeDistribution.revenue}%`,
                                    }}
                                  />
                                </div>
                                <input
                                  type="number"
                                  value={aiTimeDistribution.revenue}
                                  onChange={(e) => handleAiDistributionChange("revenue", Number(e.target.value))}
                                  className="w-12 bg-transparent text-[10px] font-bold text-emerald-500 text-right focus:outline-none"
                                />
                              </div>
                              <div className="flex justify-end">
                                <span className="text-[10px] font-black text-emerald-500">Umsatz</span>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-4">
                                <div className="flex-1 h-1.5 bg-transparent rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-indigo-500/40"
                                    style={{
                                      width: `${aiTimeDistribution.strategic}%`,
                                    }}
                                  />
                                </div>
                                <input
                                  type="number"
                                  value={aiTimeDistribution.strategic}
                                  onChange={(e) => handleAiDistributionChange("strategic", Number(e.target.value))}
                                  className="w-12 bg-transparent text-[10px] font-bold text-indigo-500 text-right focus:outline-none"
                                />
                              </div>
                              <div className="flex justify-end">
                                <span className="text-[10px] font-black text-indigo-500">Strategisch</span>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-4">
                                <div className="flex-1 h-1.5 bg-transparent rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-amber-500/40"
                                    style={{ width: `${aiTimeDistribution.leisure}%` }}
                                  />
                                </div>
                                <input
                                  type="number"
                                  value={aiTimeDistribution.leisure}
                                  onChange={(e) => handleAiDistributionChange("leisure", Number(e.target.value))}
                                  className="w-12 bg-transparent text-[10px] font-bold text-amber-500 text-right focus:outline-none"
                                />
                              </div>
                              <div className="flex justify-end">
                                <span className="text-[10px] font-black text-amber-500">Freizeit</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
            {/* Mitarbeiter und Minijob */}
            {isExpertMode && (
              <>
                <div className="space-y-4 pt-4 border-t border-white/5">
                  <button
                    onClick={() => setIsEmployeeOpen(!isEmployeeOpen)}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/5 bg-white/[0.03] px-4 py-3 text-left transition-all"
                  >
                    <h3 className="flex min-w-0 flex-1 items-center gap-3 break-words text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">
                      <Users className="w-4 h-4 shrink-0" /> 3. Mitarbeiter (Einstellung)
                    </h3>
                    <span className="text-slate-400 text-lg">{isEmployeeOpen ? "−" : "+"}</span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isEmployeeOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden space-y-4"
                      >
                        <SimSlider
                          label="Bruttogehalt"
                          value={params.employee.salary}
                          min={0}
                          max={7000}
                          unit=" €"
                          step={100}
                          onChange={(v) => setParams((p) => ({ ...p, employee: { ...p.employee, salary: v } }))}
                        />
                        <SimSlider
                          label="Stellenanteil (FTE)"
                          value={params.employee.fte}
                          min={0.1}
                          max={1.0}
                          unit=""
                          step={0.1}
                          onChange={(v) => setParams((p) => ({ ...p, employee: { ...p.employee, fte: v } }))}
                        />
                        <SimSlider
                          label="Umsatz durch MA"
                          value={params.employee.revGen}
                          min={0}
                          max={15000}
                          unit=" €"
                          step={500}
                          onChange={(v) => setParams((p) => ({ ...p, employee: { ...p.employee, revGen: v } }))}
                        />
                        <SimSlider
                          label="Einarbeitung (Std/Monat)"
                          value={params.employee.trainingHours}
                          min={0}
                          max={60}
                          unit=" h"
                          step={1}
                          onChange={(v) => setParams((p) => ({ ...p, employee: { ...p.employee, trainingHours: v } }))}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="space-y-4 pt-4 border-t border-white/5">
                  <button
                    onClick={() => setIsMinijobOpen(!isMinijobOpen)}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/5 bg-white/[0.03] px-4 py-3 text-left transition-all"
                  >
                    <h3 className="flex min-w-0 flex-1 items-center gap-3 break-words text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em]">
                      <UserCheck className="w-4 h-4 shrink-0" /> 4. Minijob (Hilfskraft)
                    </h3>
                    <span className="text-slate-400 text-lg">{isMinijobOpen ? "−" : "+"}</span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isMinijobOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden space-y-4"
                      >
                        <SimSlider
                          label="Gehalt (Netto)"
                          value={params.minijob.salary}
                          min={0}
                          max={520}
                          unit=" €"
                          step={10}
                          onChange={(v) => setParams((p) => ({ ...p, minijob: { ...p.minijob, salary: v } }))}
                        />
                        <SimSlider
                          label="Zeitgewinn (Std)"
                          value={params.minijob.hoursSaved}
                          min={0}
                          max={40}
                          unit=" h"
                          onChange={(v) => setParams((p) => ({ ...p, minijob: { ...p.minijob, hoursSaved: v } }))}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Analyse & Insights */}
        <div className="lg:col-span-1 space-y-8">
          {/* Status Quo - Current Efficiency */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <MetricCard
              label="Aktuelle Auslastung"
              value={`${utilization.toFixed(1)}%`}
              status={utilization > 70 ? "good" : "warning"}
              description="Abrechenbar vs. Total"
              tooltip="Verhältnis von abrechenbaren Stunden zur Gesamtarbeitszeit. Zeigt, wie viel Zeit produktiv beim Kunden landet."
              className="min-h-[100px]"
            />
            <MetricCard
              label="Ist-Netto / Std"
              value={new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(currentHourlyNet)}
              status="info"
              className="min-h-[100px]"
              description="Dein Status Quo"
              tooltip="Was du aktuell nach allen Kosten und Steuern pro gearbeiteter Stunde verdienst."
            />
            <MetricCard
              label="Ziel-Stundensatz"
              value={new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(
                kpis.targetHourlyRate,
              )}
              status="info"
              description="Für Wunsch-Einkommen"
              tooltip="Diesen Satz müsstest du verlangen, um dein Ziel-Netto bei aktueller Auslastung zu erreichen."
              className="min-h-[100px]"
            />
          </div>

          <div className="h-px bg-white/5 w-full" />

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
            {isExpertMode && (
              <MetricCard
                label="Bester Hebel"
                value={
                  comparison.ai.delta > comparison.out.delta && comparison.ai.delta > comparison.emp.delta
                    ? "KI-Agents"
                    : comparison.out.delta > comparison.emp.delta
                      ? "Outsourcing"
                      : "Einstellung"
                }
                status="good"
                tooltip="Der Weg, der deinen persönlichen Netto-Verdienst pro Arbeitsstunde am stärksten steigert."
                className="min-h-[100px]"
              />
            )}
            {isExpertMode && (
              <React.Fragment>
                <MetricCard
                  label="KI Amortisation"
                  value={comparison.ai.amortization === Infinity ? "Nie" : `${comparison.ai.amortization.toFixed(1)} m`}
                  status={
                    comparison.ai.amortization <= 6 ? "good" : comparison.ai.amortization <= 12 ? "warning" : "critical"
                  }
                  tooltip="Zeitraum in Monaten, bis die Zeitersparnis (bewertet mit deinem aktuellen Stundensatz) die Einrichtungskosten gedeckt hat."
                  description="Payback-Dauer"
                  className="min-h-[100px]"
                />
              </React.Fragment>
            )}
          </div>

          {/* Sankey-Diagramm: KI Zeit-Flow */}
          {isExpertMode && (
            <>
              <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <Zap className="w-32 h-32 text-amber-500" />
                </div>

                <h3 className="text-xl font-black mb-4 flex items-center gap-3">
                  <Zap className="w-6 h-6 text-amber-500" />
                  Zeit-Reinvestition: Wo wird die gewonnene Zeit genutzt?
                </h3>
                <div className="relative">
                  {showAiTimeHint && (
                    <AnimatePresence>
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="relative"
                      >
                        <button
                          type="button"
                          onClick={hideAiTimeHint}
                          className="absolute top-0 right-0 p-2 text-slate-500 hover:text-white transition-colors"
                          title="Diesen Hinweis dauerhaft ausblenden"
                        >
                          <X className="w-5 h-5" />
                        </button>
                        <p className="text-sm text-slate-400 leading-relaxed max-w-2xl mb-10">
                          Die Grafik zeigt, wie die durch KI eingesparte Zeit in Umsatzwachstum, strategische Aufgaben
                          und zusätzliche Ruhephasen reinvestiert wird. So erkennst du auf einen Blick, welcher Hebel
                          für dein Geschäft aktuell den größten Mehrwert bringt.
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  )}
                </div>

                <div className="relative h-64 w-full">
                  {/* Source Node: AI */}
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 z-20">
                    <div className="bg-amber-500/10 border border-amber-500/30 p-6 rounded-[2rem] text-center shadow-[0_8px_24px_rgba(245,158,11,0.08)]">
                      <div className="text-2xl font-black text-amber-500">{totalSaved}h</div>
                      <div className="text-[9px] font-black uppercase text-slate-500 tracking-widest mt-1">
                        KI-Ersparnis
                      </div>
                    </div>
                  </div>

                  {/* Flow SVG */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="flow-rev" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#10b981" stopOpacity="0.4" />
                      </linearGradient>
                      <linearGradient id="flow-strat" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity="0.4" />
                      </linearGradient>
                      <linearGradient id="flow-leis" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.4" />
                      </linearGradient>
                    </defs>

                    {/* Flow Paths */}
                    <path
                      d={`M 100 128 C 300 128, 200 40, 500 40`}
                      stroke="url(#flow-rev)"
                      strokeWidth={Math.max(1, flowValues.rev * 3)}
                      fill="none"
                      className="transition-all duration-700"
                    />
                    <path
                      d={`M 100 128 C 300 128, 200 128, 500 128`}
                      stroke="url(#flow-strat)"
                      strokeWidth={Math.max(1, flowValues.strat * 3)}
                      fill="none"
                      className="transition-all duration-700"
                    />
                    <path
                      d={`M 100 128 C 300 128, 200 216, 500 216`}
                      stroke="url(#flow-leis)"
                      strokeWidth={Math.max(1, flowValues.leis * 3)}
                      fill="none"
                      className="transition-all duration-700"
                    />
                  </svg>

                  {/* Target Nodes */}
                  <div className="absolute right-0 top-0 bottom-0 flex flex-col justify-between py-2 z-20">
                    <div className="flex items-center gap-4 group/item">
                      <div className="text-right">
                        <div className="text-lg font-black text-emerald-500">+{flowValues.rev.toFixed(1)}h</div>
                        <div className="text-[8px] font-black uppercase text-slate-500">Umsatz-Wachstum</div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
                        <Rocket className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="flex items-center gap-4 group/item">
                      <div className="text-right">
                        <div className="text-lg font-black text-indigo-500">+{flowValues.strat.toFixed(1)}h</div>
                        <div className="text-[8px] font-black uppercase text-slate-500">Struktur & Strategie</div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-500">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                    </div>

                    <div className="flex items-center gap-4 group/item">
                      <div className="text-right">
                        <div className="text-lg font-black text-amber-500">+{flowValues.leis.toFixed(1)}h</div>
                        <div className="text-[8px] font-black uppercase text-slate-500">Freizeit & Ruhe</div>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
                        <Coffee className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 p-4 bg-white/[0.02] rounded-2xl border border-white/5 text-[10px] text-slate-500 text-center italic">
                  "KI spart dir nicht nur Zeit, sie gibt dir die Freiheit zu entscheiden, wo dein Business wachsen
                  soll."
                </div>
              </div>

              {/* Amortisations-Check */}
              {params.ai.setup > 0 && (
                <div className="bg-bg-card border border-white/5 p-8 rounded-[2.5rem] shadow-xl">
                  <div className="flex items-center gap-3 mb-6">
                    <Clock className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-lg font-black italic">Setup Amortisations-Verlauf</h3>
                  </div>
                  <div className="relative mb-6">
                    {showAmortizationHint && (
                      <AnimatePresence>
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          className="relative"
                        >
                          <button
                            type="button"
                            onClick={hideAmortizationHint}
                            className="absolute top-0 right-0 p-2 text-slate-500 hover:text-white transition-colors"
                            title="Diesen Hinweis dauerhaft ausblenden"
                          >
                            <X className="w-5 h-5" />
                          </button>
                          <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                            Das Diagramm zeigt den Verlauf deiner Amortisation: Wann deckt die eingesparte Effizienz die
                            Einrichtungskosten. So erkennst du sofort, ob sich die Investition rechnet.
                          </p>
                        </motion.div>
                      </AnimatePresence>
                    )}
                  </div>
                  <div className="space-y-6">
                    <div className="relative h-4 bg-white/5 rounded-full overflow-hidden">
                      {/* Break-even point marker */}
                      {comparison.ai.amortization <= 24 && (
                        <div
                          className="absolute top-0 bottom-0 bg-indigo-500/40 border-r-2 border-indigo-400 z-10"
                          style={{ width: `${(comparison.ai.amortization / 24) * 100}%` }}
                        />
                      )}
                    </div>
                    <div className="flex justify-between text-[10px] font-black text-slate-600 uppercase tracking-widest">
                      <span>Monat 0 (Invest)</span>
                      <span>Monat 12</span>
                      <span>Monat 24</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Die Einrichtungskosten von{" "}
                      <span className="text-white font-bold">
                        {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(params.ai.setup)}
                      </span>{" "}
                      amortisieren sich durch einen monatlichen Effizienz-Gewinn von{" "}
                      <span className="text-emerald-500 font-bold">
                        {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(
                          comparison.ai.monthlyAdvantage,
                        )}
                      </span>
                      .
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Zeitgewinn Visualisierung für den einfachen Modus (Outsourcing Fokus) */}
          {!isExpertMode && params.outsourcing.hoursSaved > 0 && (
            <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Clock className="w-32 h-32 text-[#008cba]" />
              </div>

              <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                <Clock className="w-6 h-6 text-[#008cba]" />
                Dein Zeit-Hebel durch Outsourcing
              </h3>

              <div className="relative mb-8">
                {showOutsourcingHint && (
                  <AnimatePresence>
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="relative"
                    >
                      <button
                        type="button"
                        onClick={hideOutsourcingHint}
                        className="absolute top-0 right-0 p-2 text-slate-500 hover:text-white transition-colors"
                        title="Diesen Hinweis dauerhaft ausblenden"
                      >
                        <X className="w-5 h-5" />
                      </button>
                      <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                        Diese Grafik zeigt, wie Outsourcing dir direkt Stunden zurückgibt und wie viel Arbeitszeit nach
                        der Delegation übrig bleibt. So siehst du, wie viel Freiraum für Strategie oder Erholung
                        entsteht.
                      </p>
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>

              <div className="flex flex-col md:flex-row items-center gap-12">
                {/* Donut Chart für Zeitersparnis */}
                <div className="relative w-40 h-40 shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="transparent"
                      stroke="#008cba"
                      strokeWidth="8"
                      strokeDasharray="251.2"
                      initial={{ strokeDashoffset: 251.2 }}
                      animate={{
                        strokeDashoffset:
                          251.2 -
                          (Math.min(params.outsourcing.hoursSaved, monthlyHoursTotal) /
                            Math.max(1, monthlyHoursTotal)) *
                            251.2,
                      }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-black text-white">{params.outsourcing.hoursSaved}h</span>
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Gespart</span>
                  </div>
                </div>

                <div className="flex-1 space-y-6">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      <span>Arbeitszeit nach Outsourcing</span>
                      <span className="text-white">
                        {Math.max(0, monthlyHoursTotal - params.outsourcing.hoursSaved).toFixed(1)}h / Monat
                      </span>
                    </div>
                    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-[#008cba]/50"
                        initial={{ width: "100%" }}
                        animate={{
                          width: `${(Math.max(0, monthlyHoursTotal - params.outsourcing.hoursSaved) / Math.max(1, monthlyHoursTotal)) * 100}%`,
                        }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Durch die Delegation von Aufgaben gewinnst du monatlich{" "}
                    <span className="text-white font-bold">{params.outsourcing.hoursSaved} Stunden</span> an Lebenszeit
                    zurück. Das entspricht ca.{" "}
                    <span className="text-[#008cba] font-bold">
                      {(params.outsourcing.hoursSaved / 4.33).toFixed(1)} Stunden pro Woche
                    </span>
                    , die du für wertschöpfende Strategie-Arbeit oder Erholung nutzen kannst.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Zeit-Hebel durch Mitarbeiter (Expertenmodus) */}
          {isExpertMode && params.employee.fte > 0 && (
            <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Users className="w-32 h-32 text-indigo-400" />
              </div>

              <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                <Users className="w-6 h-6 text-indigo-400" />
                Kapazitäts-Gewinn durch Mitarbeiter
              </h3>

              <div className="flex flex-col md:flex-row items-center gap-12">
                {/* FTE Visualisierung */}
                <div className="relative w-40 h-40 shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="transparent"
                      stroke="#818cf8"
                      strokeWidth="8"
                      strokeDasharray="251.2"
                      initial={{ strokeDashoffset: 251.2 }}
                      animate={{
                        strokeDashoffset: 251.2 - params.employee.fte * 251.2,
                      }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-black text-white">{params.employee.fte}</span>
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">FTE Anteil</span>
                  </div>
                </div>

                <div className="flex-1 space-y-6">
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                        <div className="text-[10px] font-black text-indigo-400 uppercase mb-1">Brutto-Kapazität</div>
                        <div className="text-xl font-bold text-white">
                          {(params.employee.fte * 40 * 4.33).toFixed(0)}h{" "}
                          <span className="text-xs text-slate-500">/ m</span>
                        </div>
                      </div>
                      <div className="p-4 bg-rose-500/5 rounded-2xl border border-rose-500/10">
                        <div className="text-[10px] font-black text-rose-400 uppercase mb-1">Dein Zeit-Invest</div>
                        <div className="text-xl font-bold text-white">
                          -{params.employee.trainingHours}h <span className="text-xs text-slate-500">/ m</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-white/5">
                      <div className="flex items-center gap-2 mb-4">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-500/50" />
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                          Rentabilitäts-Analyse (ROI)
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                          <div className="text-[10px] font-black text-emerald-400 uppercase mb-1">Mehrumsatz</div>
                          <div className="text-xl font-bold text-white">
                            {new Intl.NumberFormat("de-DE", {
                              style: "currency",
                              currency: "EUR",
                              maximumFractionDigits: 0,
                            }).format(params.employee.revGen)}
                          </div>
                        </div>
                        <div className="p-4 bg-rose-500/5 rounded-2xl border border-rose-500/10">
                          <div className="text-[10px] font-black text-rose-400 uppercase mb-1">Lohnkosten (Total)</div>
                          <div className="text-xl font-bold text-white">
                            {new Intl.NumberFormat("de-DE", {
                              style: "currency",
                              currency: "EUR",
                              maximumFractionDigits: 0,
                            }).format(params.employee.salary * 1.2)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-slate-400 leading-relaxed border-t border-white/5 pt-4">
                      Nach Abzug deiner Trainingszeit verbleibt ein Kapazitäts-Plus von{" "}
                      <span className="text-indigo-400 font-bold">
                        {Math.max(0, params.employee.fte * 40 * 4.33 - params.employee.trainingHours).toFixed(1)}h
                      </span>{" "}
                      bei einem monatlichen Netto-Beitrag von{" "}
                      <span
                        className={cn(
                          "font-bold",
                          params.employee.revGen - params.employee.salary * 1.2 >= 0
                            ? "text-emerald-400"
                            : "text-rose-400",
                        )}
                      >
                        {new Intl.NumberFormat("de-DE", {
                          style: "currency",
                          currency: "EUR",
                          maximumFractionDigits: 0,
                        }).format(params.employee.revGen - params.employee.salary * 1.2)}
                      </span>
                      .
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl">
            <h3 className="text-xl font-black mb-8 flex items-center gap-3">
              <TrendingUp className="w-6 h-6 text-[#008cba]" />
              Impact-Vergleich: Effektiver Stundenverdienst
            </h3>
            <div className="relative mb-6">
              {showImpactHint && (
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="relative"
                  >
                    <button
                      type="button"
                      onClick={hideImpactHint}
                      className="absolute top-0 right-0 p-2 text-slate-500 hover:text-white transition-colors"
                      title="Diesen Hinweis dauerhaft ausblenden"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                      Der Vergleich zeigt dir, wie viel Netto-Ertrag pro Stunde die einzelnen Szenarien bringen. So
                      erkennst du schnell, welcher Hebel aktuell den besten Stundenverdienst liefert.
                    </p>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
            <BIChart
              type="bar"
              data={chartData}
              metrics={[{ key: "rate", color: "#008cba", label: "Netto / Std (€)" }]}
            />
          </div>
        </div>
      </div>

      {/* Kosten-Nutzen-Analyse: KI vs. Minijob – volle Breite */}
      {isExpertMode && (
        <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl">
          <h3 className="text-xl font-black mb-8 flex items-center gap-3">
            <Bot className="w-6 h-6 text-amber-500" />
            Effizienz-Check: KI-Agents vs. Hilfskraft
          </h3>
          <div className="relative mb-6">
            {showEfficiencyHint && (
              <AnimatePresence>
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="relative"
                >
                  <button
                    type="button"
                    onClick={hideEfficiencyHint}
                    className="absolute top-0 right-0 p-2 text-slate-500 hover:text-white transition-colors"
                    title="Diesen Hinweis dauerhaft ausblenden"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                    Diese Gegenüberstellung zeigt dir, wie KI-Agents und eine Hilfskraft im Kosten-Nutzen-Verhältnis
                    abschneiden. So kannst du besser entscheiden, welcher Hebel wirtschaftlich sinnvoller ist.
                  </p>
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* KI Spalte */}
            <div
              className={cn(
                "p-8 rounded-[2.5rem] border transition-all relative overflow-hidden",
                comparison.ai.delta > comparison.mj.delta
                  ? "bg-amber-500/5 border-amber-500/30 shadow-[0_0_30px_rgba(245,158,11,0.05)]"
                  : "bg-white/[0.02] border-white/5 opacity-80",
              )}
            >
              <div className="flex justify-between items-start mb-6">
                <div className="p-3 bg-amber-500/10 rounded-2xl text-amber-500">
                  <Zap className="w-6 h-6" />
                </div>
                {comparison.ai.delta > comparison.mj.delta && (
                  <span className="px-3 py-1 bg-amber-500 text-black text-[9px] font-black uppercase tracking-widest rounded-full">
                    Effizienz-Sieger
                  </span>
                )}
              </div>
              <h4 className="text-lg font-black text-white mb-4">KI-Automatisierung</h4>
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Kosten / Monat</span>
                  <span className="text-sm font-black text-white">
                    {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(
                      params.ai.monthly + params.ai.setup / 12,
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Netto-Zeitgewinn</span>
                  <span className="text-sm font-black text-white">{comparison.ai.effectiveSavings}h</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Preis / Stunde</span>
                  <span
                    className={cn(
                      "text-sm font-black",
                      comparison.ai.costPerHour < comparison.mj.costPerHour ? "text-emerald-400" : "text-white",
                    )}
                  >
                    {comparison.ai.costPerHour === Infinity ? "—" : `${comparison.ai.costPerHour.toFixed(2)} €`}
                  </span>
                </div>
              </div>
            </div>

            {/* Minijob Spalte */}
            <div
              className={cn(
                "p-8 rounded-[2.5rem] border transition-all relative overflow-hidden",
                comparison.mj.delta > comparison.ai.delta
                  ? "bg-emerald-500/5 border-emerald-500/30 shadow-[0_0_30px_rgba(16,185,129,0.05)]"
                  : "bg-white/[0.02] border-white/5 opacity-80",
              )}
            >
              <div className="flex justify-between items-start mb-6">
                <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-500">
                  <UserCheck className="w-6 h-6" />
                </div>
                {comparison.mj.delta > comparison.ai.delta && (
                  <span className="px-3 py-1 bg-emerald-500 text-black text-[9px] font-black uppercase tracking-widest rounded-full">
                    Effizienz-Sieger
                  </span>
                )}
              </div>
              <h4 className="text-lg font-black text-white mb-4">Minijob (Hilfskraft)</h4>
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Kosten (inkl. LNK)</span>
                  <span className="text-sm font-black text-white">
                    {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(
                      params.minijob.salary * 1.3,
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Zeitgewinn (Std)</span>
                  <span className="text-sm font-black text-white">{params.minijob.hoursSaved}h</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Preis / Stunde</span>
                  <span
                    className={cn(
                      "text-sm font-black",
                      comparison.mj.costPerHour < comparison.ai.costPerHour ? "text-emerald-400" : "text-white",
                    )}
                  >
                    {comparison.mj.costPerHour === Infinity ? "—" : `${comparison.mj.costPerHour.toFixed(2)} €`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Strategischer Guide – volle Breite */}
      <div className="bg-[#008cba]/5 border border-[#008cba]/20 p-8 rounded-[2.5rem] flex flex-col sm:flex-row items-start gap-6 w-full">
        <div className="p-3 bg-[#008cba]/10 rounded-2xl text-[#008cba] shrink-0">
          <Info className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0 w-full space-y-3">
          <h4 className="font-black uppercase tracking-widest text-xs text-white">Strategischer Guide</h4>
          <p className="text-sm text-slate-400 leading-relaxed">
            {isExpertMode
              ? comparison.ai.qcCosts > (comparison.ai.monthlyAdvantage + comparison.ai.qcCosts) * 0.5
                ? `Vorsicht: Die Qualitätskontrolle der KI fressen über 50% des Zeitvorteils auf. Das Risiko für Fehlentscheidungen oder 'Sisyphus-Arbeit' ist hier hoch.`
                : comparison.emp.oppCosts > params.employee.revGen
                  ? `Vorsicht: Die Einarbeitungskosten (${new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(comparison.emp.oppCosts)}) sind aktuell höher als der Mehrumsatz des Mitarbeiters. Du verlierst in dieser Phase Geld durch den Zeit-Invest.`
                  : comparison.emp.profit < kpis.monthlyProfit
                    ? "Ein Mitarbeiter reduziert aktuell dein absolutes Netto. Das ist okay, wenn du 'Zeit zurückkaufen' willst, aber riskant ohne Skalierungseffekt."
                    : "Der Mitarbeiter trägt sich selbst! Jeder investierte Gehalts-Euro generiert profitables Wachstum, selbst unter Berücksichtigung deiner Trainingszeit."
              : comparison.out.delta > 0
                ? "Delegation lohnt sich! Du kaufst dir Zeit zurück und steigerst gleichzeitig deinen effektiven Stundenverdienst. Nutze die freie Zeit für wertschöpfende Aufgaben."
                : params.outsourcing.cost > 0
                  ? "Achtung: Die Kosten für Outsourcing sind aktuell höher als der finanzielle Wert der gewonnenen Zeit. Dein Stunden-Netto sinkt. Das lohnt sich nur, wenn du die Zeit für Akquise nutzt."
                  : "Fokus auf Delegation: Nutze Outsourcing, um Zeitfresser loszuwerden. Schalte den Experten-Modus frei, um KI-Agents und Personal-Skalierung zu simulieren."}
          </p>
          {isExpertMode && params.ai.qualityControlHours > 0 && (
            <div className="text-[10px] text-amber-400/70 font-bold uppercase tracking-widest bg-amber-500/5 p-3 rounded-xl border border-amber-500/10 mt-2">
              KI-Review Kosten:{" "}
              {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(comparison.ai.qcCosts)} /
              Monat
            </div>
          )}
          {isExpertMode && params.employee.trainingHours > 0 && (
            <div className="text-[10px] text-rose-400/70 font-bold uppercase tracking-widest bg-rose-500/5 p-3 rounded-xl border border-rose-500/10 mt-2">
              Versteckte Opportunitätskosten:{" "}
              {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(comparison.emp.oppCosts)} /
              Monat
            </div>
          )}
          <div className={cn("grid gap-4 pt-2", isExpertMode ? "grid-cols-2" : "grid-cols-1")}>
            <div className="text-[10px] text-slate-500 leading-tight">
              <strong className="text-white block mb-1">{isExpertMode ? "Outsourcing & KI:" : "Outsourcing:"}</strong>
              Fokus auf Effizienz (Stundensatz-Optimierung). Ideal bei hohem Admin-Aufwand.
            </div>
            {isExpertMode && (
              <div className="text-[10px] text-slate-500 leading-tight">
                <strong className="text-white block mb-1">Einstellung:</strong>
                Fokus auf Kapazität (Umsatz-Optimierung). Ideal, wenn Anfragen abgelehnt werden müssen.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Skalierungs-Hebel: Inhaber-Abhängigkeit – volle Breite */}
      <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl">
        <h3 className="text-xl font-black mb-8 flex items-center gap-3">
          <Users className="w-6 h-6 text-indigo-400" />
          Skalierungs-Hebel: Inhaber-Abhängigkeit
        </h3>
        <div className="relative mb-6">
          {showDependencyHint && (
            <AnimatePresence>
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="relative"
              >
                <button
                  type="button"
                  onClick={hideDependencyHint}
                  className="absolute top-0 right-0 p-2 text-slate-500 hover:text-white transition-colors"
                  title="Diesen Hinweis dauerhaft ausblenden"
                >
                  <X className="w-5 h-5" />
                </button>
                <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                  Diese Fläche zeigt, wie stark deine operative Abhängigkeit sinkt, je mehr Team-Mitglieder du einsetzt.
                  So kannst du einschätzen, wie schnell du dich selbst aus dem Tagesgeschäft lösen kannst.
                </p>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
        <BIChart
          type="area"
          data={dependencyData}
          metrics={[{ key: "dependency", color: "#818cf8", label: "Abhängigkeit (%)" }]}
          height={250}
        />
      </div>
    </div>
  );
};
