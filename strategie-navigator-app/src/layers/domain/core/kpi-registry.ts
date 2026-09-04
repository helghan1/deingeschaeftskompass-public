import { BusinessMetrics, KPIResult } from "./types";

export type KPICalculator = (metrics: BusinessMetrics) => number;

export interface KpiModule {
  id: string;
  label: string; // Rein deutsche UI-Labels
  category: KPIResult["category"];
  calculate: KPICalculator;
  getThresholds: (metrics: BusinessMetrics) => { warning: number; critical: number };
  higherIsBetter: boolean;
  format: (value: number) => string;
  unit?: string;
}

export class KPIRegistry {
  private modules: Map<string, KpiModule> = new Map();

  register(module: KpiModule) {
    this.modules.set(module.id, module);
  }

  evaluate(metrics: BusinessMetrics): KPIResult[] {
    return Array.from(this.modules.values()).map((module) => {
      const value = module.calculate(metrics);
      const thresholds = module.getThresholds(metrics);

      let status: KPIResult["status"] = "good";

      if (module.higherIsBetter) {
        if (value < thresholds.warning) status = "warning";
        if (value < thresholds.critical) status = "critical";
      } else {
        if (value > thresholds.warning) status = "warning";
        if (value > thresholds.critical) status = "critical";
      }

      return {
        id: module.id,
        label: module.label,
        category: module.category,
        value,
        status,
        unit: module.unit,
      };
    });
  }
}

export const kpiRegistry = new KPIRegistry();

// Registrierung der Kern-KPIs
kpiRegistry.register({
  id: "profit_margin",
  label: "Gewinnmarge",
  category: "profitability",
  higherIsBetter: true,
  calculate: (m) => (m.revenue > 0 ? ((m.revenue - (m.fixedCosts + m.variableCosts)) / m.revenue) * 100 : 0),
  getThresholds: () => ({ warning: 15, critical: 8 }),
  format: (v) => `${v.toFixed(1)}%`,
  unit: "%",
});

kpiRegistry.register({
  id: "burn_rate",
  label: "Gesamtausgaben",
  category: "costs",
  higherIsBetter: false,
  calculate: (m) => m.fixedCosts + m.variableCosts,
  getThresholds: (m) => ({ warning: m.revenue * 0.9, critical: m.revenue }),
  format: (v) => `${v.toLocaleString()} €`,
  unit: "€",
});

kpiRegistry.register({
  id: "price_power_index",
  label: "Preismacht-Index",
  category: "risk",
  higherIsBetter: true,
  calculate: (m) => {
    const elasticity = m.priceElasticity ?? 1.5;
    const contributionMargin = m.revenue - m.variableCosts;
    if (contributionMargin <= 0) return 0;
    const volumeFactor = 1 - 0.01 * elasticity;
    const simulatedCM = (m.revenue * 1.01 - m.variableCosts) * volumeFactor;
    return ((simulatedCM - contributionMargin) / contributionMargin) * 100;
  },
  getThresholds: () => ({ warning: 0.5, critical: 0 }),
  format: (v) => `${v.toFixed(2)}%`,
  unit: "%",
});
