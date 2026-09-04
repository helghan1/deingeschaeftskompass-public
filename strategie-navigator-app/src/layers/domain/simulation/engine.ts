import { BusinessMetrics, BusinessKPIs, IndustryBenchmark, SubProject } from "../core/types";
import { SimulationParams, InvestmentParams } from "./types";

export class SimulationEngine {
  /**
   * Applies simulation parameters to a set of base metrics.
   */
  static simulate(base: BusinessMetrics, params: SimulationParams): BusinessMetrics {
    const sim = { ...base };

    // Bestimmung des Elastizitätsfaktors (Standardwert aus Branchen-Benchmark oder spezifischem Metric-Override)
    const benchmarks = this.getIndustryBenchmarks("SERVICE_OFFLINE", base.employees, base.revenue);
    const elasticityFactor = base.priceElasticity ?? benchmarks.defaultElasticity;

    // 1. Revenue Adjustments
    const priceChange = params.priceChangePercent || 0;
    const volumeChange = params.volumeChangePercent || 0;

    // Preis-Elastizitäts-Logik: Mengenänderung wird durch Preisänderung beeinflusst
    const actualVolumeChange = volumeChange - priceChange * elasticityFactor;
    const priceFactor = 1 + priceChange / 100;
    const volumeFactor = 1 + actualVolumeChange / 100;

    sim.revenue = base.revenue * priceFactor * volumeFactor;
    sim.revenue += params.newProductRevenue || 0;
    sim.revenue += params.marketingRevenue || 0;

    // 2. Variable Costs Adjustments (COGS)
    // Variable costs typically scale with volume, but not price
    sim.variableCosts = base.variableCosts * volumeFactor;
    sim.variableCosts += params.newProductCosts || 0;

    // 3. Personnel Costs
    const personnelFactor = 1 + (params.personnelChangePercent || 0) / 100;
    sim.personnelCosts = base.personnelCosts * personnelFactor;

    if (params.newEmployeesCount && params.newEmployeesCount > 0) {
      const salary = params.newEmployeeSalary || 0;
      const lnk = salary * 0.2; // 20% Lohnnebenkosten
      const overhead = params.newEmployeeOverhead || 0;

      sim.personnelCosts += params.newEmployeesCount * (salary + lnk + overhead);
      sim.employees = base.employees + params.newEmployeesCount;

      // Einarbeitungszeit: Reduziert den Umsatz des Inhabers (Opportunitätskosten)
      if (params.newEmployeeTrainingHours && base.billableHours > 0) {
        const ownerHourlyRate = base.revenue / base.billableHours;
        sim.revenue -= params.newEmployeeTrainingHours * ownerHourlyRate;
      }
    }

    // 3b. Freelancer Costs
    sim.freelancerCosts = (base.freelancerCosts || 0) + (params.freelancerCosts || 0);

    // 4. Rent
    const rentFactor = 1 + (params.rentChangePercent || 0) / 100;
    sim.rentCosts = base.rentCosts * rentFactor;

    // 5. Marketing
    sim.marketingCosts = base.marketingCosts + (params.marketingSpend || 0);

    // 6. Billable Hours Efficiency
    if (params.billableHoursChange && base.billableHours > 0) {
      const hourlyRate = base.revenue / base.billableHours;
      sim.revenue += params.billableHoursChange * hourlyRate;
    }

    // 7. Investments (Depreciation and Interest)
    if (params.investments && params.investments.length > 0) {
      const investmentImpact = this.calculateInvestmentImpact(params.investments);
      sim.depreciation += investmentImpact.depreciation;
      sim.otherCosts += investmentImpact.operatingCosts;
      sim.financingCosts += investmentImpact.interest;
    }

    // 7. Recalculate Fixed Costs (Sum of specific fixed components)
    sim.fixedCosts =
      (sim.personnelCosts || 0) +
      (sim.freelancerCosts || 0) +
      (sim.rentCosts || 0) +
      (sim.marketingCosts || 0) +
      (sim.depreciation || 0) +
      (sim.financingCosts || 0) +
      (sim.otherCosts || 0) +
      (sim.softwareCosts || 0) +
      (sim.insuranceCosts || 0) +
      (sim.carCosts || 0) +
      (sim.travelCosts || 0) +
      (sim.legalConsultingCosts || 0) +
      (sim.officeSuppliesCosts || 0);

    return sim;
  }

  private static calculateInvestmentImpact(investments: InvestmentParams[]) {
    let totalDepreciation = 0;
    let totalOperatingCosts = 0;
    let totalInterest = 0;

    for (const inv of investments) {
      if (inv.isLeasing) {
        totalOperatingCosts += inv.leasingRateMonthly || 0;
      } else {
        // Lineare Abschreibung (AfA) - Fördermittel reduzieren die Basis, es sei denn, sie sind ein Liquiditätszufluss
        const depreciableAmount = inv.subsidyAsCashInflow
          ? inv.acquisitionCosts
          : Math.max(0, inv.acquisitionCosts - (inv.subsidyAmount || 0));
        const monthlyDepr = inv.usageDurationYears > 0 ? depreciableAmount / (inv.usageDurationYears * 12) : 0;
        totalDepreciation += monthlyDepr;

        // Zinsberechnung auf Basis des (ggf. geförderten) Anschaffungswerts
        const monthlyInterest = (depreciableAmount * ((inv.interestRatePercent || 0) / 100)) / 12;
        totalInterest += monthlyInterest;
      }

      if (inv.type === "VEHICLE" && inv.kmPerYear && inv.costPerKm) {
        totalOperatingCosts += (inv.kmPerYear * inv.costPerKm) / 12;
      }

      if (inv.type === "IT" && inv.annualSubscriptionCosts) {
        totalOperatingCosts += inv.annualSubscriptionCosts / 12;
      }
    }

    return {
      depreciation: totalDepreciation,
      operatingCosts: totalOperatingCosts,
      interest: totalInterest,
    };
  }

  /**
   * Calculates the simulated metrics for a specific month, including all active sub-projects.
   */
  static simulateMonth(
    base: BusinessMetrics,
    globalParams: SimulationParams,
    subProjects: SubProject[],
    monthIndex: number,
    calendarMonthIndex?: number, // Tatsächlicher Kalendermonat (0=Jan..11=Dez) für Saisonalität & Urlaub
  ): BusinessMetrics {
    // calendarMonthIndex wird für Saisonalität/Urlaub verwendet;
    // monthIndex bleibt für relative SubProject-Zeitraum-Prüfungen erhalten.
    const seasonIdx = calendarMonthIndex ?? monthIndex;

    // 1. Start with global simulation on base metrics
    let total = this.simulate(base, globalParams);

    // 2. Add additive impact of each active sub-project that covers this month
    for (const sub of subProjects) {
      if (sub.isActive && monthIndex >= sub.startMonth && monthIndex < sub.startMonth + sub.durationMonths) {
        const subImpact = this.simulate({ ...EMPTY_METRICS }, sub.params);

        total.revenue += subImpact.revenue;
        total.variableCosts += subImpact.variableCosts;
        total.personnelCosts += subImpact.personnelCosts;
        total.freelancerCosts += subImpact.freelancerCosts;
        total.marketingCosts += subImpact.marketingCosts;
        total.rentCosts += subImpact.rentCosts;
        total.depreciation += subImpact.depreciation;
        total.otherCosts += subImpact.otherCosts;
      }
    }

    // 3. Anwendung der Saisonalitäts-Logik auf den aggregierten Monatswert
    // Verwendet seasonIdx (Kalendermonat), damit Jan=0, Feb=1 usw. korrekt zugeordnet werden.
    const revenueFactor = base.seasonality?.[seasonIdx] ?? 1;
    const costFactor = base.costSeasonality?.[seasonIdx] ?? 1;

    // costSeasonality wirkt laut Anforderung nur auf variable Kosten und Marketing
    total.revenue *= revenueFactor;
    total.variableCosts *= costFactor;
    total.marketingCosts *= costFactor;

    // 4. Urlaubs-Logik (Arbeitsausfall)
    // vacationMonths sind Kalender-Monate (0=Jan), daher ebenfalls seasonIdx verwenden.
    if (globalParams.vacationMonths?.includes(seasonIdx)) {
      const impactFactor = 1 - (globalParams.vacationImpactPercent ?? 100) / 100;

      total.revenue *= impactFactor;
      total.variableCosts *= impactFactor;
      total.billableHours *= impactFactor;
    }

    // Abschließende Neuberechnung der Fixkosten (Miete und Versicherung/Sonstiges bleiben konstant)
    total.fixedCosts =
      (total.personnelCosts || 0) +
      (total.rentCosts || 0) +
      (total.freelancerCosts || 0) +
      (total.marketingCosts || 0) +
      (total.depreciation || 0) +
      (total.financingCosts || 0) +
      (total.otherCosts || 0) +
      (total.softwareCosts || 0) +
      (total.insuranceCosts || 0) +
      (total.carCosts || 0) +
      (total.travelCosts || 0) +
      (total.legalConsultingCosts || 0) +
      (total.officeSuppliesCosts || 0);

    return total;
  }

  /**
   * Aggregates 12 months into a yearly total.
   */
  static aggregateYear(monthlyMetrics: BusinessMetrics[]): BusinessMetrics {
    return monthlyMetrics.reduce<BusinessMetrics>(
      (acc, curr) => ({
        ...curr,
        revenue: acc.revenue + curr.revenue,
        fixedCosts: acc.fixedCosts + curr.fixedCosts,
        variableCosts: acc.variableCosts + curr.variableCosts,
        personnelCosts: acc.personnelCosts + curr.personnelCosts,
        freelancerCosts: acc.freelancerCosts + curr.freelancerCosts,
        marketingCosts: acc.marketingCosts + curr.marketingCosts,
        rentCosts: acc.rentCosts + curr.rentCosts,
        officeSuppliesCosts: acc.officeSuppliesCosts + curr.officeSuppliesCosts,
        carCosts: acc.carCosts + curr.carCosts,
        travelCosts: acc.travelCosts + curr.travelCosts,
        legalConsultingCosts: acc.legalConsultingCosts + curr.legalConsultingCosts,
        softwareCosts: acc.softwareCosts + curr.softwareCosts,
        insuranceCosts: acc.insuranceCosts + curr.insuranceCosts,
        otherCosts: acc.otherCosts + curr.otherCosts,
        depreciation: acc.depreciation + curr.depreciation,
        financingCosts: acc.financingCosts + curr.financingCosts,
        hoursWorked: acc.hoursWorked + curr.hoursWorked,
        billableHours: acc.billableHours + curr.billableHours,
      }),
      { ...EMPTY_METRICS },
    );
  }

  /**
   * Berechnet den monatlichen Durchschnitt aus aggregierten Jahreswerten.
   */
  static getMonthlyAverage(yearly: BusinessMetrics): BusinessMetrics {
    return {
      ...yearly,
      revenue: yearly.revenue / 12,
      fixedCosts: yearly.fixedCosts / 12,
      variableCosts: yearly.variableCosts / 12,
      personnelCosts: yearly.personnelCosts / 12,
      freelancerCosts: yearly.freelancerCosts / 12,
      marketingCosts: yearly.marketingCosts / 12,
      rentCosts: yearly.rentCosts / 12,
      otherCosts: yearly.otherCosts / 12,
      depreciation: yearly.depreciation / 12,
      financingCosts: yearly.financingCosts / 12,
      hoursWorked: yearly.hoursWorked / 12,
      billableHours: yearly.billableHours / 12,
      officeSuppliesCosts: yearly.officeSuppliesCosts / 12,
      softwareCosts: yearly.softwareCosts / 12,
      insuranceCosts: yearly.insuranceCosts / 12,
      carCosts: yearly.carCosts / 12,
      travelCosts: yearly.travelCosts / 12,
      legalConsultingCosts: yearly.legalConsultingCosts / 12,
      // Steuersatz und andere Faktoren bleiben identisch
    };
  }

  /**
   * Calculates key performance indicators (KPIs) for a given set of metrics.
   */
  static calculateKPIs(
    metrics: BusinessMetrics,
    industry: string = "SERVICE_OFFLINE",
    isYearly: boolean = false,
  ): BusinessKPIs {
    const benchmarks = this.getIndustryBenchmarks(industry, metrics.employees, metrics.revenue);
    const totalCosts = metrics.fixedCosts + metrics.variableCosts;
    const monthlyProfit = metrics.revenue - totalCosts;

    // Taxes
    const estimatedTax = monthlyProfit > 0 ? monthlyProfit * (metrics.taxRate / 100) : 0;
    const netProfit = monthlyProfit - estimatedTax;

    // EBITDA: Gewinn vor Zinsen, Steuern und Abschreibungen
    const ebitda = monthlyProfit + (metrics.depreciation || 0) + (metrics.financingCosts || 0);

    // Runway & Liquidity
    const monthlyFixed = isYearly ? metrics.fixedCosts / 12 : metrics.fixedCosts;
    const runwayMonths = monthlyFixed > 0 ? metrics.bankBalance / monthlyFixed : 99;

    // Solo vs Team Distinction Metrics
    const isSolo = metrics.employees === 0;
    const revenuePerEmployee = !isSolo ? metrics.revenue / metrics.employees : metrics.revenue;
    const personnelRatio = metrics.revenue > 0 ? (metrics.personnelCosts / metrics.revenue) * 100 : 0;

    // Inhaber-Abhängigkeit (Leverage)
    // Bei Solo: 100%. Bei Team: Anteil der Inhaber-Stunden an der Gesamtkapazität
    const totalCapacityHours = isSolo ? metrics.hoursWorked : metrics.hoursWorked + metrics.employees * 160;
    const ownerDependency = totalCapacityHours > 0 ? (metrics.hoursWorked / totalCapacityHours) * 100 : 100;
    const revenuePerOwnerHour = metrics.hoursWorked > 0 ? metrics.revenue / metrics.hoursWorked : 0;

    // Rentabilität inkl. fiktivem Unternehmerlohn (für Solo-Check)
    const fictiveSalary =
      benchmarks.typicalPersonnelRatio > 0 ? (metrics.revenue * benchmarks.typicalPersonnelRatio) / 100 : 5000;
    const adjustedMargin =
      metrics.revenue > 0 ? ((monthlyProfit - (isSolo ? fictiveSalary : 0)) / metrics.revenue) * 100 : 0;

    // Efficiency / Billable Ratio
    const billableRatio = metrics.hoursWorked > 0 ? (metrics.billableHours / metrics.hoursWorked) * 100 : 0;

    // Hourly
    const effectiveNetEarnings = metrics.hoursWorked > 0 ? netProfit / metrics.hoursWorked : 0;

    // Berechnung der harten Mindestreserve basierend auf Branchen-Benchmarks (z.B. 4 Monate Fixkosten im Handwerk)
    const minReserve = monthlyFixed * benchmarks.targetRunway;
    const tolerableLoss = metrics.bankBalance - minReserve;

    // Reserves: lege den "Puffer" so fest, dass er mindestens die branchenbasierte Mindestreserve abdeckt
    // und zusätzlich aus geschätzten Steuerzahlungen + einem Umsatz-Puffer besteht.
    const revenueBuffer = (metrics.revenue * (metrics.revenueBufferPercent || 0)) / 100;
    const taxComponent = estimatedTax; // bereits monatlich berechnet (oder aus Jahresdaten abgeleitet via isYearly)
    const computedBuffer = (taxComponent + revenueBuffer) / (isYearly ? 12 : 1);
    const monthlyMinReserve = Math.max(minReserve, computedBuffer);

    // Strategic Gap
    const targetNet = (metrics.targetNetIncome || 0) * (isYearly ? 12 : 1);
    const grossTarget = metrics.taxRate < 100 ? targetNet / (1 - metrics.taxRate / 100) : targetNet;
    const requiredRevenue = grossTarget + totalCosts;
    const invisibleLoss = Math.max(0, requiredRevenue - metrics.revenue);

    // Break Even
    const breakEvenProgress = Math.min(100, totalCosts > 0 ? (metrics.revenue / totalCosts) * 100 : 0);

    // Benchmarking Scores
    const liquidityScore = Math.max(0, Math.min(100, (runwayMonths / benchmarks.targetRunway) * 100));
    const profitMargin = metrics.revenue > 0 ? (monthlyProfit / metrics.revenue) * 100 : 0;
    const profitabilityScore = Math.max(0, Math.min(100, (profitMargin / benchmarks.targetMargin) * 100));

    const actualBillableRate = metrics.billableHours > 0 ? metrics.revenue / metrics.billableHours : 0;
    const targetHourlyRate = metrics.billableHours > 0 ? requiredRevenue / metrics.billableHours : 0;
    const efficiencyScore =
      targetHourlyRate > 0 ? Math.max(0, Math.min(100, (actualBillableRate / targetHourlyRate) * 100)) : 50;

    // Gewichteter Business Health Score gemäß Dokumentation: 40% Liqui, 40% Rentabilität, 20% Effizienz
    const ownerIndependenceScore = Math.max(0, Math.min(100, 100 - ownerDependency)); // Higher is better
    const healthScore = Math.round(
      liquidityScore * 0.35 + profitabilityScore * 0.35 + efficiencyScore * 0.1 + ownerIndependenceScore * 0.2,
    );

    const yearlyMinReserve = monthlyMinReserve * 12;

    return {
      monthlyProfit,
      ebitda,
      netProfit,
      runwayMonths,
      isSolo,
      revenuePerEmployee,
      personnelRatio,
      billableRatio,
      effectiveNetEarnings,
      ownerDependency,
      ownerIndependenceScore,
      revenuePerOwnerHour,
      adjustedMargin,
      monthlyMinReserve,
      yearlyMinReserve,
      minReserve,
      tolerableLoss,
      invisibleLoss,
      breakEvenProgress,
      totalCosts,
      estimatedTax,
      liquidityScore,
      profitabilityScore,
      efficiencyScore,
      healthScore,
      actualBillableRate,
      targetHourlyRate,
      profitMargin,
    } as BusinessKPIs;
  }

  /**
   * Führt automatisierte Plausibilitäts-Checks basierend auf Branchen-Benchmarks durch.
   */
  static checkPlausibility(
    metrics: BusinessMetrics,
    industry: string = "SERVICE_OFFLINE",
  ): { message: string; level: "warning" | "critical" }[] {
    const kpis = this.calculateKPIs(metrics, industry);
    const issues: { message: string; level: "warning" | "critical" }[] = [];

    // 1. Zeit-Plausibilität
    if (metrics.billableHours > 200) {
      issues.push({
        message: "Über 200 abrechenbare Stunden? Das entspricht einer 50h-Woche ohne Admin. Sicher?",
        level: "warning",
      });
    }
    if (metrics.billableHours > metrics.hoursWorked * 4.33) {
      issues.push({
        message: "Abrechenbare Stunden übersteigen die Gesamtarbeitszeit. Bitte prüfen.",
        level: "critical",
      });
    }

    // 2. Kosten-Plausibilität
    if (metrics.fixedCosts === 0 && metrics.revenue > 0) {
      issues.push({ message: "0€ Fixkosten? Denke an Versicherungen, Software und Gebühren.", level: "warning" });
    }
    const costPerFte = metrics.employees > 0 ? metrics.personnelCosts / metrics.employees : 0;
    if (metrics.employees > 0 && costPerFte < 1500) {
      issues.push({
        message: "Personalkosten pro Mitarbeiter erscheinen sehr niedrig (unter 1.500€ inkl. Lohnnebenkosten).",
        level: "warning",
      });
    }

    // 3. Margen & Verdienst
    if (kpis.profitMargin > 80) {
      issues.push({
        message: "Eine Gewinnmarge von über 80% ist extrem ungewöhnlich. Prüfe, ob alle Kosten erfasst sind.",
        level: "warning",
      });
    }
    if (kpis.effectiveNetEarnings > 300) {
      issues.push({
        message: `Ein Netto-Verdienst von ${new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(kpis.effectiveNetEarnings)} / Std ist extrem selten.`,
        level: "warning",
      });
    }

    // 4. Steuerliche Plausibilität
    if (metrics.taxRate < 15 && kpis.monthlyProfit > 2000) {
      issues.push({ message: "Deine Steuerquote erscheint sehr niedrig (typisch 25-45% in DE).", level: "warning" });
    }

    return issues;
  }

  static getIndustryBenchmarks(industry: string, employees: number = 0, revenue: number = 0): IndustryBenchmark {
    // Benchmarks basierend auf Branche, Umsatz und Unternehmensgröße
    const isSolo = employees === 0;
    const companySizeSegment =
      revenue >= 1000000
        ? "großes Unternehmen"
        : revenue >= 500000
          ? "mittelständisches Unternehmen"
          : revenue >= 200000
            ? "kleines Unternehmen"
            : "Kleinstunternehmen";
    const revenueLabel =
      revenue > 0
        ? new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(
            revenue,
          )
        : "keine Umsatzangabe";
    const companySizeLabel = `${companySizeSegment} (${employees} MA, ${revenueLabel})`;
    const benchmarkSizeAdjustment =
      revenue > 0
        ? {
            margin: revenue < 200000 ? 2 : revenue >= 500000 ? -1 : 0,
            runway: revenue < 200000 ? 1 : revenue >= 1000000 ? -1 : 0,
          }
        : { margin: 0, runway: 0 };

    switch (industry) {
      case "CRAFT": // Handwerk
        return {
          targetRunway: 4 + benchmarkSizeAdjustment.runway,
          targetMargin: 12 + benchmarkSizeAdjustment.margin,
          targetEfficiency: 85,
          typicalPersonnelRatio: 45,
          typicalRentRatio: 8,
          typicalMarketingRatio: 3,
          typicalVariableRatio: 20,
          defaultElasticity: 0.8, // Handwerk: Eher unelastisch (Notwendigkeit)
          companySizeLabel,
          marketContext: isSolo ? "Solo-Handwerker" : `Handwerksbetrieb (${companySizeSegment})`,
        };
      case "TRADE": // Handel
        return {
          targetRunway: 3 + benchmarkSizeAdjustment.runway,
          targetMargin: 8 + benchmarkSizeAdjustment.margin,
          targetEfficiency: 90,
          typicalPersonnelRatio: 15,
          typicalRentRatio: 12,
          typicalMarketingRatio: 5,
          defaultElasticity: 2.0, // Handel: Hochgradig elastisch durch Vergleichbarkeit
          typicalVariableRatio: 60,
          companySizeLabel,
          marketContext: isSolo ? "Einzelhandel" : `Groß-/Handelsunternehmen (${companySizeSegment})`,
        };
      case "SERVICE_ONLINE": // Agenturen, SaaS, Online
        return {
          targetRunway: 6 + benchmarkSizeAdjustment.runway,
          targetMargin: 25 + benchmarkSizeAdjustment.margin,
          targetEfficiency: 75,
          typicalPersonnelRatio: 40,
          typicalRentRatio: 2,
          typicalMarketingRatio: 15,
          defaultElasticity: 1.2,
          typicalVariableRatio: 10,
          companySizeLabel,
          marketContext: isSolo ? "Digitaler Freelancer" : `Digital-Agentur (${companySizeSegment})`,
        };
      case "SERVICE_OFFLINE": // Beratung, Therapie, etc.
      default:
        return {
          targetRunway: 5 + benchmarkSizeAdjustment.runway,
          targetMargin: 20 + benchmarkSizeAdjustment.margin,
          targetEfficiency: 80,
          typicalPersonnelRatio: 35,
          typicalRentRatio: 15,
          typicalMarketingRatio: 5,
          defaultElasticity: 1.5,
          typicalVariableRatio: 15,
          companySizeLabel,
          marketContext: isSolo ? "Einzelberater" : `Beratungsunternehmen (${companySizeSegment})`,
        };
    }
  }

  static getMarketInsight(
    type: "liquidity" | "profitability" | "efficiency",
    value: number,
    industry: string,
    employees: number = 0,
    revenue: number = 0,
  ) {
    const benchmarks = this.getIndustryBenchmarks(industry, employees, revenue);

    if (type === "liquidity") {
      const target = benchmarks.targetRunway;
      if (value < target * 0.5)
        return { text: `Kritisch: Unter ${benchmarks.marketContext} Durchschnitt`, color: "text-rose-500" };
      if (value < target)
        return { text: `Solider Durchschnitt für ${benchmarks.marketContext}`, color: "text-amber-500" };
      return { text: `Exzellent! Top 10% in der Branche ${industry}`, color: "text-emerald-500" };
    }
    if (type === "profitability") {
      const target = benchmarks.targetMargin;
      if (value < target * 0.5) return { text: `Rendite unter Branchenschnitt (${target}%)`, color: "text-rose-500" };
      if (value < target)
        return { text: `Guter Durchschnitt für ${benchmarks.marketContext}`, color: "text-amber-500" };
      return { text: `Herausragend! Top Rendite für ${industry}`, color: "text-emerald-500" };
    }
    if (type === "efficiency") {
      const target = benchmarks.targetEfficiency;
      if (value < target * 0.7) return { text: `Effizienz unter Branchenschnitt`, color: "text-rose-500" };
      if (value < target) return { text: `Gehobener Durchschnitt`, color: "text-amber-500" };
      return { text: `Elite: Top 5% Effizienz-Niveau`, color: "text-emerald-500" };
    }
    return { text: "", color: "" };
  }

  /**
   * Projects liquidity over 12 months based on seasonality and tax rhythm.
   */
  static projectLiquidity(
    base: BusinessMetrics,
    params: SimulationParams,
    subProjects: SubProject[],
    bankBalance: number,
    industry: string = "SERVICE_OFFLINE",
  ): { month: string; liquidity: number; profit: number; minReserve: number; tolerableLoss: number }[] {
    const projection = [];
    let taxAccumulator = 0; // Accumulator for monthly estimated taxes
    let runningBase = { ...base };
    let currentBalance = bankBalance;
    const months = ["Jan", "Feb", "Mrz", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
    const benchmarks = this.getIndustryBenchmarks(industry, base.employees, base.revenue);

    // Startmonat ermitteln, damit Saisonalitäts-Faktoren auf den richtigen Kalendermonat treffen.
    const startCalendarMonth = new Date().getMonth(); // 0=Jan..11=Dez

    for (let i = 0; i < 12; i++) {
      const calendarMonth = (startCalendarMonth + i) % 12;
      const simulatedMonth = this.simulateMonth(runningBase, params, subProjects, i, calendarMonth);
      const kpis = this.calculateKPIs(simulatedMonth, industry);

      // Add one-time subsidy cash inflows for investments starting this month
      for (const sub of subProjects) {
        if (sub.isActive && sub.startMonth === i) {
          for (const inv of sub.params.investments || []) {
            if (inv.subsidyAsCashInflow && inv.subsidyAmount && inv.subsidyAmount > 0) {
              currentBalance += inv.subsidyAmount;
            }
          }
        }
      }

      // Calculate cash flow before tax payments
      // We subtract non-cash depreciation from total costs to get cash-relevant costs
      const cashFlow =
        simulatedMonth.revenue -
        (simulatedMonth.fixedCosts + simulatedMonth.variableCosts - simulatedMonth.depreciation);

      currentBalance += cashFlow;

      if (params.taxPaymentRhythm === "monthly") {
        currentBalance -= kpis.estimatedTax;
      } else {
        // Accumulate monthly estimated tax
        taxAccumulator += kpis.estimatedTax;
        // Quarterly tax payment (March, June, September, December - 0-indexed: 2, 5, 8, 11)
        if ([2, 5, 8, 11].includes(i)) {
          currentBalance -= taxAccumulator;
          taxAccumulator = 0; // Reset accumulator after payment
        }
      }

      // Optionales kumulatives Wachstum: Der Monatswert wird zur neuen Basis für den Folgemonat
      if (params.useCumulativeGrowth) {
        runningBase = simulatedMonth;
      }

      // Die Mindestreserve wird für jeden Monat basierend auf den simulierten Fixkosten berechnet
      const monthlyMinReserveValue = simulatedMonth.fixedCosts * benchmarks.targetRunway;

      projection.push({
        month: months[i],
        liquidity: currentBalance,
        profit: kpis.monthlyProfit,
        // Injektion der Schwellenwerte für das Charting (BIChart.tsx)
        minReserve: monthlyMinReserveValue,
        tolerableLoss: currentBalance - monthlyMinReserveValue,
      });
    }

    return projection;
  }
}

export const EMPTY_METRICS: BusinessMetrics = {
  revenue: 0,
  fixedCosts: 0,
  variableCosts: 0,
  personnelCosts: 0,
  freelancerCosts: 0,
  marketingCosts: 0,
  rentCosts: 0,
  otherCosts: 0,
  depreciation: 0,
  financingCosts: 0,
  bankBalance: 0,
  hoursWorked: 0,
  billableHours: 0,
  taxRate: 0,
  revenueBufferPercent: 0,
  targetNetIncome: 0,
  employees: 0,
  officeSuppliesCosts: 0,
  carCosts: 0,
  travelCosts: 0,
  legalConsultingCosts: 0,
  softwareCosts: 0,
  insuranceCosts: 0,
  seasonality: [],
  costSeasonality: [],
};

export const SAMPLE_METRICS: BusinessMetrics = {
  revenue: 12500,
  fixedCosts: 5200,
  variableCosts: 2500,
  personnelCosts: 4000,
  freelancerCosts: 0,
  marketingCosts: 500,
  rentCosts: 1200,
  otherCosts: 300,
  depreciation: 200,
  financingCosts: 100,
  bankBalance: 25000,
  hoursWorked: 160,
  billableHours: 120,
  taxRate: 30,
  revenueBufferPercent: 15,
  targetNetIncome: 4500,
  employees: 2,
  officeSuppliesCosts: 150,
  carCosts: 450,
  travelCosts: 300,
  legalConsultingCosts: 100,
  softwareCosts: 250,
  insuranceCosts: 200,
  seasonality: Array(12).fill(1),
  costSeasonality: Array(12).fill(1),
};
