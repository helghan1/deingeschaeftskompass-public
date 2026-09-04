export type UUID = string;
export type Currency = "EUR";

export interface Money {
  amount: number;
  currency: Currency;
}

export type PeriodType = "WEEK" | "MONTH" | "QUARTER" | "YEAR";

export interface TimePeriod {
  type: PeriodType;
  value: string; // e.g. "2024-W12", "2024-03"
}

export interface BusinessMetrics {
  revenue: number;
  fixedCosts: number;
  variableCosts: number;
  personnelCosts: number;
  freelancerCosts: number;
  marketingCosts: number;
  rentCosts: number;
  otherCosts: number;
  depreciation: number;
  financingCosts: number;
  bankBalance: number;
  hoursWorked: number;
  billableHours: number;
  taxRate: number;
  revenueBufferPercent: number;
  targetNetIncome: number;
  employees: number;
  officeSuppliesCosts: number;
  paymentDelayDays?: number; // Neu: Für genauere Liquiditätsprognose (Forderungslaufzeit)
  priceElasticity?: number; // Neu: Wie stark reagiert die Menge auf Preisänderungen
  softwareCosts: number;
  insuranceCosts: number;
  carCosts: number;
  travelCosts: number;
  legalConsultingCosts: number;
  seasonality: number[];
  costSeasonality: number[];
}

export interface BusinessKPIs {
  monthlyProfit: number;
  ebitda: number;
  netProfit: number;
  runwayMonths: number;
  isSolo: boolean;
  revenuePerEmployee: number;
  personnelRatio: number;
  billableRatio: number;
  effectiveNetEarnings: number;
  ownerDependency: number;
  revenuePerOwnerHour: number;
  adjustedMargin: number;
  monthlyMinReserve: number;
  yearlyMinReserve: number;
  minReserve: number;
  tolerableLoss: number;
  invisibleLoss: number;
  breakEvenProgress: number;
  totalCosts: number;
  estimatedTax: number;
  liquidityScore: number;
  profitabilityScore: number;
  efficiencyScore: number;
  healthScore: number;
  actualBillableRate: number;
  targetHourlyRate: number;
  profitMargin: number;
  ownerIndependenceScore: number; // New: Score based on ownerDependency
}

export interface IndustryBenchmark {
  targetRunway: number;
  targetMargin: number;
  targetEfficiency: number;
  typicalPersonnelRatio: number;
  typicalRentRatio: number;
  typicalMarketingRatio: number;
  typicalVariableRatio: number;
  defaultElasticity: number;
  marketContext: string;
  companySizeLabel: string;
}

export interface Insight {
  text: string;
  type: "info" | "warning" | "critical" | "success";
  category?: string;
  label?: string;
}

export interface KPIResult {
  id: string;
  label: string;
  category: "profitability" | "liquidity" | "efficiency" | "growth" | "risk" | "costs";
  value: number;
  trend?: number; // percentage change from last period
  benchmark?: number; // target or market benchmark
  status: "good" | "warning" | "critical" | "info";
  insight?: string;
  unit?: string;
}

import { SimulationParams } from "../simulation/types";

export interface Scenario {
  id: UUID;
  name: string;
  type: "base" | "optimistic" | "pessimistic" | "custom";
  params: SimulationParams;
  isActive: boolean;
}

export interface SubProject {
  id: UUID;
  name: string;
  startMonth: number; // 0-11
  durationMonths: number;
  params: SimulationParams;
  isActive: boolean;
}

export interface Project {
  id: UUID;
  name: string;
  industry: "SERVICE_OFFLINE" | "SERVICE_ONLINE" | "TRADE" | "CRAFT";
  baseMetrics: Record<string, BusinessMetrics>; // Keyed by month (e.g. "0", "1")
  subProjects: SubProject[];
  scenarios: Scenario[];
  createdAt: string;
  updatedAt: string;
  /**
   * Historical snapshots of metrics over time.
   * Each entry records the ISO date and the corresponding BusinessMetrics.
   */
  history: Array<{ date: string; metrics: BusinessMetrics; note?: string }>;
}
