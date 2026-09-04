import { IndustryEngine } from "../engine";
import { BusinessMetrics, KPIResult } from "../../core/types";
import { Insight } from "../../analytics/types";

export class CraftIndustryEngine implements IndustryEngine {
  id = "CRAFT";
  name = "Handwerk";

  calculateKPIs(m: BusinessMetrics): KPIResult[] {
    const materialRatio = m.revenue > 0 ? (m.variableCosts / m.revenue) * 100 : 0;

    return [
      {
        id: "material_ratio",
        label: "Materialquote",
        category: "profitability",
        value: materialRatio,
        status: materialRatio < 40 ? "good" : materialRatio < 60 ? "warning" : "critical",
      },
      {
        id: "labor_productivity",
        label: "Lohnproduktivität",
        category: "efficiency",
        value: m.hoursWorked > 0 ? m.revenue / m.hoursWorked : 0,
        status: "info",
      },
      {
        id: "min_reserve_target",
        label: "Ziel-Reserve (4 Mon.)",
        category: "liquidity",
        value: m.fixedCosts * 4,
        status: "info",
      },
    ];
  }

  generateInsights(m: BusinessMetrics): Insight[] {
    const insights: Insight[] = [];
    const runway = m.fixedCosts > 0 ? m.bankBalance / m.fixedCosts : 12;

    if (runway < 4) {
      insights.push({
        id: "low_runway_craft",
        severity: "warning",
        category: "liquidity",
        title: "Liquidität unter Branchenschnitt",
        description: `Deine Reserve reicht für ${runway.toFixed(1)} Monate. Im Handwerk sind 4 Monate Ziel-Standard.`,
        recommendation: "Prüfe deine Debitoren-Laufzeiten oder reduziere kurzfristig die Entnahmen.",
      });
    }

    const materialRatio = m.revenue > 0 ? m.variableCosts / m.revenue : 0;

    if (materialRatio > 0.5) {
      insights.push({
        id: "high_material_costs",
        severity: "warning",
        category: "profitability",
        title: "Hoher Materialaufwand",
        description: `Materialkosten fressen ${Math.round(materialRatio * 100)}% deines Umsatzes.`,
        recommendation: "Prüfe Verschnittmengen oder aktualisiere deine Materialaufschläge in Angeboten.",
      });
    }

    return insights;
  }

  validateData(m: BusinessMetrics): string[] {
    const issues: string[] = [];

    if (m.fixedCosts > 0 && m.bankBalance / m.fixedCosts < 1) {
      issues.push("Existenzgefahr: Der aktuelle Cash-Bestand deckt nicht einmal die Fixkosten des nächsten Monats.");
    }

    return issues;
  }
}
