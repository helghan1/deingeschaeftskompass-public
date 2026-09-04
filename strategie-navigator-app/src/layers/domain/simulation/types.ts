import { BusinessMetrics, UUID } from "../core/types";

export interface SimulationParams {
  priceChangePercent?: number;
  volumeChangePercent?: number;
  newProductRevenue?: number;
  newProductCosts?: number;
  marketingSpend?: number;
  marketingRevenue?: number;
  personnelChangePercent?: number;
  freelancerCosts?: number;
  newEmployeesCount?: number;
  newEmployeeSalary?: number;
  newEmployeeTrainingHours?: number;
  newEmployeeOverhead?: number;
  rentChangePercent?: number;
  useCumulativeGrowth?: boolean;
  billableHoursChange?: number;
  taxPaymentRhythm?: "monthly" | "quarterly";
  vacationMonths?: number[];
  vacationImpactPercent?: number;

  // Investments
  investments?: InvestmentParams[];
}

export interface InvestmentParams {
  id: UUID;
  name: string;
  type: "VEHICLE" | "MACHINE" | "IT";
  acquisitionCosts: number;
  usageDurationYears: number;
  interestRatePercent: number;
  isLeasing: boolean;
  leasingRateMonthly?: number;
  annualSubscriptionCosts?: number; // For IT
  kmPerYear?: number; // For Vehicle
  costPerKm?: number; // For Vehicle
  subsidyAmount?: number;
  subsidyAsCashInflow?: boolean;
}

export interface SimulationResult {
  baseMetrics: BusinessMetrics;
  simulatedMetrics: BusinessMetrics;
  delta: BusinessMetrics;
}
