export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(value);
};

export const formatPercent = (value: number): string => {
  return `${value.toFixed(1)}%`;
};

export const getAmountTextColor = (value: number, positiveClass = "text-white", negativeClass = "text-rose-500") => {
  return value < 0 ? negativeClass : positiveClass;
};
