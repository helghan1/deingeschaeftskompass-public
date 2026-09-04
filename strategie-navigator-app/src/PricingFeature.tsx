import React, { useMemo, useState } from "react";
import { BusinessMetrics } from "./layers/domain/core/types";
import { SimulationParams } from "./layers/domain/simulation/types";
import { MetricCard } from "./layers/ui/components/MetricCard";
import { SimSlider } from "./layers/ui/components/SimSlider";
import { BIChart } from "./layers/ui/components/BIChart";
import { EmptyStateHint } from "./layers/ui/components/EmptyStateHint";
import {
  Target,
  Zap,
  BarChart3,
  AlertTriangle,
  TrendingUp,
  Users,
  ShieldCheck,
  Sparkles,
  MessageCircle,
  ArrowRight,
  Calculator,
  Clock3,
  CalendarDays,
  Percent,
} from "lucide-react";
import { Tooltip } from "./layers/ui/components/Tooltip";

export interface PricingFeatureProps {
  metrics: BusinessMetrics | null;
  baseMetrics: BusinessMetrics | undefined;
  activeSimulationParams: SimulationParams;
  updateSimulationParams: (params: Partial<SimulationParams>) => void;
  isProjectEmpty: boolean;
  profit: number;
  baseProfit: number;
  profitTrend: number;
  onNavigate: (tab: string) => void;
  isExpertMode: boolean;
}

export const PricingFeature: React.FC<PricingFeatureProps> = ({
  metrics,
  baseMetrics,
  activeSimulationParams,
  updateSimulationParams,
  isProjectEmpty,
  profit,
  baseProfit,
  profitTrend,
  onNavigate,
  isExpertMode,
}) => {
  if (isProjectEmpty || !metrics || !baseMetrics) {
    return <EmptyStateHint onNavigate={onNavigate} />;
  }

  const currentMargin = metrics.revenue > 0 ? ((metrics.revenue - metrics.variableCosts) / metrics.revenue) * 100 : 0;
  const priceChange = activeSimulationParams.priceChangePercent || 0;
  const [targetNetIncome, setTargetNetIncome] = useState(metrics.targetNetIncome || 5000);
  const [availableHoursPerMonth, setAvailableHoursPerMonth] = useState(
    metrics.hoursWorked > 0 ? metrics.hoursWorked : 160,
  );
  const [utilizationPercent, setUtilizationPercent] = useState(60);
  const [vacationDays, setVacationDays] = useState(20);
  const [healthInsurancePercent, setHealthInsurancePercent] = useState(8);
  const [pensionPercent, setPensionPercent] = useState(5);
  const [taxPercent, setTaxPercent] = useState(metrics.taxRate || 30);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);

  // Sicherheitsmarge: Wie viel Absatzverlust wird durch Preiserhöhung toleriert?
  const maxVolumeLoss = priceChange > 0 ? (priceChange / (currentMargin / 100 + priceChange / 100)) * 100 : 0;

  // Pricing Leverage: Hebel bei +1% Preis
  const pricingPower = useMemo(() => {
    if (baseProfit <= 0) return 0;
    const onePercentRev = baseMetrics.revenue * 0.01;
    return (onePercentRev / baseProfit) * 100;
  }, [baseMetrics, baseProfit]);

  // Preispsychologie
  const impliedBaseRate = baseMetrics.billableHours > 0 ? baseMetrics.revenue / baseMetrics.billableHours : 0;
  const simRate = impliedBaseRate * (1 + priceChange / 100);

  const applyPriceSuggestion = (targetPrice: number) => {
    if (impliedBaseRate > 0) {
      const neededPercent = (targetPrice / impliedBaseRate - 1) * 100;
      updateSimulationParams({ priceChangePercent: Math.round(neededPercent * 10) / 10 });
    }
  };

  const getPsychologicalSuggestions = (price: number) => {
    if (price <= 0) return [];
    const rounded = Math.round(price);
    const thresholds = [rounded - 0.01, rounded - 1, rounded - 5];
    return [...new Set(thresholds)].filter((t) => t > 0 && Math.abs(t - price) / price < 0.15).sort((a, b) => b - a);
  };

  const suggestions = getPsychologicalSuggestions(simRate);
  const isThresholdDanger = simRate > 10 && (simRate % 100 <= 5 || simRate % 10 <= 0.5);

  const pricingSensitivityData = useMemo(() => {
    return [-10, -5, 0, 5, 10, 15, 20].map((pct) => {
      const simRev = baseMetrics.revenue * (1 + pct / 100);
      const simProfit = simRev - (baseMetrics.fixedCosts + baseMetrics.variableCosts);
      return {
        name: `${pct > 0 ? "+" : ""}${pct}%`,
        Gewinn: simProfit,
      };
    });
  }, [baseMetrics]);

  const targetProfitBoostPercent = 15;
  const targetProfitBoostValue = baseProfit * (targetProfitBoostPercent / 100);
  const baseContributionMargin =
    baseMetrics.revenue > 0 ? ((baseMetrics.revenue - baseMetrics.variableCosts) / baseMetrics.revenue) * 100 : 0;
  const priceIncreaseNeededForTarget =
    baseContributionMargin > 0 && baseMetrics.revenue > 0
      ? (targetProfitBoostValue / (baseMetrics.revenue * (baseContributionMargin / 100))) * 100
      : 0;
  const effectivePriceChange = Math.max(0, priceChange > 0 ? priceChange : priceIncreaseNeededForTarget);
  const maxVolumeLossForBreakEven = effectivePriceChange > 0 ? 100 * (1 - 1 / (1 + effectivePriceChange / 100)) : 0;
  const maxCustomerLossAt100 = Math.max(0, Math.round(maxVolumeLossForBreakEven * 10) / 10);

  const effectiveBillableHours =
    availableHoursPerMonth * (utilizationPercent / 100) * Math.max(0, 1 - vacationDays / 260);
  const requiredGrossRevenue =
    targetNetIncome / Math.max(0.01, 1 - (taxPercent + healthInsurancePercent + pensionPercent) / 100);
  const requiredGrossHourlyRate = effectiveBillableHours > 0 ? requiredGrossRevenue / effectiveBillableHours : 0;
  const currentImpliedHourlyRate = metrics.billableHours > 0 ? metrics.revenue / metrics.billableHours : 0;
  const rateGap = requiredGrossHourlyRate - currentImpliedHourlyRate;

  const argumentationPillars = [
    {
      title: "Mehrwert statt Rabatt",
      copy: "Die Erhöhung begründet sich in höherem Nutzen, mehr Sicherheit und weniger Reibung im Prozess.",
    },
    {
      title: "Kosten und Zeit sind gestiegen",
      copy: "Der Preis muss den realen Aufwand, die Komplexität und die Verantwortung widerspiegeln.",
    },
    {
      title: "Nur wenige Kunden dürfen weggehen",
      copy: `Bei einer Erhöhung von ${effectivePriceChange.toFixed(1)}% darfst du ungefähr ${maxCustomerLossAt100.toFixed(1)}% der Kunden verlieren und trotzdem den gleichen Deckungsbeitrag halten.`,
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          label="Gewinn-Hebel"
          value={`${pricingPower.toFixed(1)}x`}
          status="good"
          description="Gewinn-Hebel bei +1% Preis"
          tooltip="Dieser Faktor zeigt, wie stark dein Gewinn skaliert, wenn du die Preise nur um 1% erhöhst. Ein Hebel von 5x bedeutet: 1% mehr Preis = 5% mehr Gewinn."
          className="min-h-[100px]"
        />
        <MetricCard
          label="Deckungsbeitrag"
          value={`${currentMargin.toFixed(1)}%`}
          status={currentMargin > 40 ? "good" : "warning"}
          description="Marge nach var. Kosten"
          className="min-h-[100px]"
        />
        <MetricCard
          label="Sim. Monatsgewinn"
          value={new Intl.NumberFormat("de-DE", {
            style: "currency",
            currency: "EUR",
            maximumFractionDigits: 0,
          }).format(profit)}
          status={profit > baseProfit ? "good" : "info"}
          trend={profitTrend}
          className="min-h-[100px]"
        />
        {isExpertMode && (
          <MetricCard
            label="Tolerierbarer Verlust"
            value={priceChange > 0 ? `-${maxVolumeLoss.toFixed(1)}%` : "0%"}
            status="info"
            description="Max. Absatzrückgang"
            tooltip="So viel weniger Einheiten/Stunden darfst du verkaufen, damit du nach der Preiserhöhung immer noch denselben Gewinn machst wie vorher."
            className="min-h-[100px]"
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:items-start">
        <div className="lg:col-span-1 bg-[#191818] border border-white/5 p-8 rounded-[2.5rem] space-y-10 self-start">
          <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em] flex items-center gap-2">
            <Target className="w-4 h-4" /> Strategische Hebel
          </h3>
          <SimSlider
            label="Preisanpassung"
            value={activeSimulationParams.priceChangePercent || 0}
            onChange={(val) => updateSimulationParams({ priceChangePercent: val })}
            min={-10}
            max={50}
            unit="%"
            criticalRange={{ max: 30 }}
            description="Direkte Erhöhung deiner Sätze/Preise"
            tooltip="Erhöht deinen Basispreis. Doppelklick auf den Regler setzt auf 0 zurück."
          />
          <SimSlider
            label="Erwarteter Absatz-Effekt"
            value={activeSimulationParams.volumeChangePercent || 0}
            onChange={(val) => updateSimulationParams({ volumeChangePercent: val })}
            min={-50}
            max={50}
            unit="%"
            criticalRange={{ min: -35 }}
            description="Wie reagieren Kunden auf den neuen Preis?"
            tooltip="Schätze, wie stark der Absatz bei der Preisänderung sinkt/steigt."
          />

          <div className="pt-6 border-t border-white/5">
            <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
              <div className="text-[10px] font-black text-emerald-500 uppercase mb-2">Ergebnis-Impact</div>
              <div className="text-2xl font-black text-white">
                {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(profit - baseProfit)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">Zusätzlicher Gewinn pro Monat</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl">
            <h3 className="text-xl font-black mb-6 flex items-center gap-3">
              <Zap className="w-6 h-6 text-amber-500" /> Preispsychologie & Schwellen
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-white/[0.02] rounded-2xl border border-white/5">
                <span className="text-[10px] font-black text-slate-500 uppercase mb-2 block">
                  Simulierter Preis (Ø)
                </span>
                <div className="text-3xl font-black text-white">
                  {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(simRate)}
                </div>
                {isThresholdDanger && (
                  <div className="mt-3 flex items-center gap-2 text-rose-400 text-[10px] font-bold uppercase tracking-tight">
                    <Tooltip content="Dein simulierter Preis liegt an einer runden Schwelle — das kann zu stärkerem Absatzrückgang führen.">
                      <AlertTriangle className="w-3 h-3 cursor-help" />
                    </Tooltip>
                    Psychologische Barriere überschritten
                  </div>
                )}
              </div>
              <div className="p-6 bg-white/[0.02] rounded-2xl border border-white/5">
                <span className="text-[10px] font-black text-slate-500 uppercase mb-4 block">
                  Empfohlene Schwellenpreise
                </span>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => applyPriceSuggestion(s)}
                      className="px-3 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs font-bold text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all"
                    >
                      {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(s)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {isExpertMode && (
            <div className="bg-bg-card border border-white/5 p-10 rounded-[3rem] shadow-xl">
              <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                <BarChart3 className="w-6 h-6 text-emerald-500" /> Gewinn-Sensitivität (Preis-Variation)
              </h3>
              <BIChart
                type="area"
                data={pricingSensitivityData}
                metrics={[{ key: "Gewinn", color: "#10b981", label: "Proj. Gewinn (€)" }]}
              />
            </div>
          )}
        </div>
      </div>

      {isExpertMode && (
        <div className="mt-8 space-y-8">
          <div className="w-full rounded-[2.5rem] border border-[#008cba]/20 bg-[#111111]/80 p-8 shadow-[0_20px_60px_rgba(0,140,186,0.08)]">
            <div className="flex items-start gap-4">
              <div className="rounded-2xl bg-[#008cba]/10 p-3 text-[#008cba]">
                <Calculator className="h-6 w-6" />
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-500">
                  Mindeststundensatz-Rechner
                </div>
                <h3 className="mt-1 text-xl font-black text-white">
                  Rückwärtsrechnung: Ziel-Netto → Brutto-Stundensatz
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Dieser Rechner zeigt dir, welchen Brutto-Stundensatz du wirklich brauchst, wenn du dein gewünschtes
                  Netto erreichen willst – inklusive Leerläufen, Urlaub, Sozialbeiträgen und Steuerlast.
                </p>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-4">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                  Ziel-Netto / Monat
                </label>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3">
                  <span className="text-slate-500">€</span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={targetNetIncome}
                    onChange={(e) => setTargetNetIncome(Number(e.target.value))}
                    className="w-full bg-transparent text-sm font-semibold text-white outline-none"
                  />
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-4">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                  Verfügbare Stunden / Monat
                </label>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3">
                  <Clock3 className="h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={availableHoursPerMonth}
                    onChange={(e) => setAvailableHoursPerMonth(Number(e.target.value))}
                    className="w-full bg-transparent text-sm font-semibold text-white outline-none"
                  />
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-4">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Auslastung</label>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3">
                  <Percent className="h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={utilizationPercent}
                    onChange={(e) => setUtilizationPercent(Number(e.target.value))}
                    className="w-full bg-transparent text-sm font-semibold text-white outline-none"
                  />
                  <span className="text-slate-500">%</span>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-4">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                  Urlaubstage / Jahr
                </label>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3">
                  <CalendarDays className="h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    min="0"
                    max="365"
                    step="1"
                    value={vacationDays}
                    onChange={(e) => setVacationDays(Number(e.target.value))}
                    className="w-full bg-transparent text-sm font-semibold text-white outline-none"
                  />
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-4">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                  Krankenversicherung
                </label>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3">
                  <ShieldCheck className="h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={healthInsurancePercent}
                    onChange={(e) => setHealthInsurancePercent(Number(e.target.value))}
                    className="w-full bg-transparent text-sm font-semibold text-white outline-none"
                  />
                  <span className="text-slate-500">%</span>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-4">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                  Rentenvorsorge
                </label>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3">
                  <ShieldCheck className="h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={pensionPercent}
                    onChange={(e) => setPensionPercent(Number(e.target.value))}
                    className="w-full bg-transparent text-sm font-semibold text-white outline-none"
                  />
                  <span className="text-slate-500">%</span>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-4 md:col-span-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Steuerlast</label>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-3">
                  <Percent className="h-4 w-4 text-slate-500" />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Number(e.target.value))}
                    className="w-full bg-transparent text-sm font-semibold text-white outline-none"
                  />
                  <span className="text-slate-500">%</span>
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-[1.5rem] border border-emerald-500/20 bg-emerald-500/10 p-5">
                <div className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-400">
                  Benötigter Brutto-Stundensatz
                </div>
                <div className="mt-2 text-3xl font-black text-white">{formatCurrency(requiredGrossHourlyRate)}</div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Bei {utilizationPercent}% Auslastung und {vacationDays} Urlaubstagen brauchst du diesen Satz, um dein
                  Ziel-Netto zu erreichen.
                </p>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-5">
                <div className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-500">
                  Benötigter Brutto-Umsatz / Monat
                </div>
                <div className="mt-2 text-2xl font-black text-white">{formatCurrency(requiredGrossRevenue)}</div>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  Dieser Umsatz ist der Mindest-Topline-Bedarf vor Steuern und Sozialabgaben.
                </p>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#191818] p-5">
                <div className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-500">
                  Fakturierbare Stunden / Monat
                </div>
                <div className="mt-2 text-2xl font-black text-white">{effectiveBillableHours.toFixed(1)} h</div>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  Das Ergebnis aus verfügbaren Stunden, Auslastung und Urlaubstagen.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5 text-sm leading-relaxed text-slate-400">
              <div className="font-black uppercase tracking-[0.25em] text-slate-500">Praxis-Tipp</div>
              <div className="mt-2">
                Dein aktueller Satz liegt bei {formatCurrency(currentImpliedHourlyRate)}. Der Unterschied zu deinem
                Mindestbedarf beträgt {formatCurrency(rateGap)} pro Stunde.
              </div>
            </div>
          </div>

          <div className="w-full relative overflow-hidden rounded-[2.5rem] border border-[#008cba]/20 bg-gradient-to-br from-[#008cba]/10 via-[#191818] to-amber-500/10 p-8 shadow-[0_25px_80px_rgba(0,140,186,0.12)]">
            <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-[#008cba]/20 blur-3xl" />
            <div className="absolute bottom-0 left-0 h-28 w-28 rounded-full bg-amber-500/10 blur-3xl" />
            <div className="relative space-y-8">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-white/10 p-3 text-[#008cba]">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-500">
                      Preiserhöhungs-Briefing
                    </div>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                      Dieses Briefing hilft dir, die Erhöhung sauber nachzuvollziehen.
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#141414]/70 px-4 py-3 text-sm text-slate-400">
                  <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">Kurz-Check</div>
                  <div className="mt-1 font-semibold text-white">
                    Ziel: +{targetProfitBoostPercent}% Gewinn bei bis zu {maxCustomerLossAt100.toFixed(1)}%
                    Kundenverlust
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="rounded-[1.75rem] border border-white/10 bg-[#111111]/80 p-5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
                      <TrendingUp className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">
                        Notwendige Erhöhung
                      </div>
                      <div className="text-xl font-black text-white">{priceIncreaseNeededForTarget.toFixed(1)}%</div>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-400">
                    Wenn du deinen Gewinn um {targetProfitBoostPercent}% steigern willst, braucht es bei den Basiswerten
                    der Unternehmensbasis im Kern eine Preisänderung von ungefähr{" "}
                    {priceIncreaseNeededForTarget.toFixed(1)}% bei stabilem Absatz.
                  </p>
                </div>

                <div className="rounded-[1.75rem] border border-white/10 bg-[#111111]/80 p-5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-amber-500/10 p-2 text-amber-400">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">
                        Max. Kundenverlust
                      </div>
                      <div className="text-xl font-black text-white">{maxVolumeLossForBreakEven.toFixed(1)}%</div>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-400">
                    Bei {effectivePriceChange.toFixed(1)}% Preiserhöhung darfst du ungefähr{" "}
                    {maxCustomerLossAt100.toFixed(1)}% der Kunden verlieren und trotzdem noch besser dastehen – bei 100
                    Kunden wären das rund {Math.round((maxCustomerLossAt100 / 100) * 100)} Kunden.
                  </p>
                </div>

                <div className="rounded-[1.75rem] border border-white/10 bg-[#111111]/80 p-5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#008cba]/10 p-2 text-[#008cba]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">
                        Preis-Argumente
                      </div>
                      <div className="text-xl font-black text-white">klar & überzeugend</div>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-400">
                    Die beste Begründung ist nicht „mehr Geld“, sondern: bessere Qualität, mehr Sicherheit und eine
                    bessere Planung für dich und deine Kunden.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#008cba]/10 p-2 text-[#008cba]">
                      <MessageCircle className="h-5 w-5" />
                    </div>
                    <h5 className="text-lg font-black text-white">Argumentationshilfe</h5>
                  </div>
                  <div className="mt-5 space-y-3">
                    {argumentationPillars.map((item) => (
                      <div
                        key={item.title}
                        className="flex gap-3 rounded-2xl border border-white/5 bg-[#111111]/70 p-3"
                      >
                        <div className="mt-0.5 rounded-lg bg-emerald-500/10 p-1.5 text-emerald-400">
                          <ArrowRight className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-black text-white">{item.title}</div>
                          <div className="mt-1 text-sm leading-relaxed text-slate-400">{item.copy}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[2rem] border border-emerald-500/20 bg-emerald-500/10 p-6">
                  <div className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-400">
                    Sofort einsetzbar
                  </div>
                  <p className="mt-4 text-lg font-black text-white">
                    „Wir passen den Preis um {effectivePriceChange.toFixed(1)}% an, weil unser Aufwand, unsere Qualität
                    und unsere Verfügbarkeit gestiegen sind. Damit bleiben wir wirtschaftlich stabil, auch wenn wir{" "}
                    {maxCustomerLossAt100.toFixed(1)}% der Kunden verlieren.“
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-slate-300">
                    So klingt die Botschaft klar, kalkuliert und nicht defensiv – genau das stärkt Vertrauen.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
