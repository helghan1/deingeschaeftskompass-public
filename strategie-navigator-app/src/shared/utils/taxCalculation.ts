export interface TaxEstimate {
  annualProfit: number;
  incomeTax: number;
  incomeTaxAfterCredit: number;
  solidaritySurcharge: number;
  tradeTax: number;
  churchTax: number;
  incomeTaxCredit: number;
  taxPayableThisYear: number;
  annualHealthInsurance: number;
  annualVatPrepayments: number;
  monthlyReserve: number;
  estimatedNetAfterTax: number;
}

export function calculateGermanTaxEstimate(params: {
  annualProfit: number;
  annualRevenue: number;
  municipalMultiplier?: number;
  includeChurchTax?: boolean;
  churchTaxRate?: number;
  healthInsuranceRate?: number;
}): TaxEstimate {
  const annualProfit = Math.max(0, Math.round(params.annualProfit));
  const annualRevenue = Math.max(0, Math.round(params.annualRevenue));
  const municipalMultiplier = params.municipalMultiplier ?? 400;
  const includeChurchTax = params.includeChurchTax ?? false;
  const churchTaxRate = params.churchTaxRate ?? 0.09;
  const healthInsuranceRate = params.healthInsuranceRate ?? 0.14;

  let incomeTax = 0;
  let remaining = annualProfit;
  const brackets = [
    { limit: 10908, rate: 0 },
    { limit: 25700, rate: 0.14 },
    { limit: 58596, rate: 0.23 },
    { limit: 93596, rate: 0.42 },
    { limit: Number.POSITIVE_INFINITY, rate: 0.45 },
  ];

  let previousLimit = 0;
  for (const bracket of brackets) {
    const taxableAmount = Math.max(0, Math.min(remaining, bracket.limit - previousLimit));
    incomeTax += taxableAmount * bracket.rate;
    remaining -= taxableAmount;
    previousLimit = bracket.limit;
    if (remaining <= 0) {
      break;
    }
  }

  const solidaritySurcharge = annualProfit > 100000 ? incomeTax * 0.055 : 0;
  const tradeTaxBase = Math.max(0, annualProfit - 24500);
  const tradeTax = tradeTaxBase * 0.035 * (municipalMultiplier / 100);
  const incomeTaxCredit = Math.min(incomeTax, tradeTax * 0.5);
  const incomeTaxAfterCredit = Math.max(0, incomeTax - incomeTaxCredit);
  const churchTax = includeChurchTax ? incomeTaxAfterCredit * churchTaxRate : 0;

  const annualHealthInsurance = annualProfit * healthInsuranceRate;
  const annualVatPrepayments = annualRevenue * 0.19;
  const taxPayableThisYear = incomeTaxAfterCredit + solidaritySurcharge + tradeTax + churchTax;
  const monthlyReserve = (taxPayableThisYear + annualHealthInsurance + annualVatPrepayments) / 12;
  const estimatedNetAfterTax = annualProfit - taxPayableThisYear - annualHealthInsurance - annualVatPrepayments;

  return {
    annualProfit,
    incomeTax,
    incomeTaxAfterCredit,
    solidaritySurcharge,
    tradeTax,
    churchTax,
    incomeTaxCredit,
    taxPayableThisYear,
    annualHealthInsurance,
    annualVatPrepayments,
    monthlyReserve,
    estimatedNetAfterTax,
  };
}
