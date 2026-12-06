import type { CurrencyCode } from '../types/boardroom';

export interface FinancialAssumptions {
  initialCustomers: number;
  monthlyGrowthRatePct: number;
  monthlyArpu: number;
  monthlyFixedCost: number;
  variableCostPerCustomer: number;
  initialCapital: number;
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const symbols: Record<CurrencyCode, string> = {
    ZAR: 'R',
    USD: '$',
    GBP: '£',
    EUR: '€',
  };
  const sym = symbols[currency] || '$';
  const abs = Math.abs(amount);
  const formatted =
    abs >= 1_000_000
      ? `${(abs / 1_000_000).toFixed(2)}M`
      : abs >= 1_000
        ? `${(abs / 1_000).toFixed(1)}K`
        : abs.toFixed(0);
  return `${amount < 0 ? '-' : ''}${sym}${formatted}`;
}

export function computeScenarioSeries(
  horizon: string,
  assumptions: FinancialAssumptions,
): {
  sufficientInputs: boolean;
  series: Array<{
    period: string;
    optimisticRevenue: number;
    baseRevenue: number;
    pessimisticRevenue: number;
    baseExpenses: number;
  }>;
  summaryByCase: {
    optimistic: { totalRevenue: number; totalExpenses: number; netProfit: number; endingCustomers: number };
    baseCase: { totalRevenue: number; totalExpenses: number; netProfit: number; endingCustomers: number };
    pessimistic: { totalRevenue: number; totalExpenses: number; netProfit: number; endingCustomers: number };
  };
} {
  const sufficientInputs =
    assumptions.initialCustomers > 0 &&
    assumptions.monthlyArpu > 0 &&
    assumptions.monthlyFixedCost >= 0;

  const monthsMap: Record<string, number> = {
    '6 months': 6,
    '1 year': 12,
    '3 years': 36,
    '5 years': 60,
    '10 years': 120,
  };
  const totalMonths = monthsMap[horizon] || 12;

  const baseRate = assumptions.monthlyGrowthRatePct / 100;
  const optRate = baseRate * 1.35 + 0.015;
  const pessRate = Math.max(-0.05, baseRate * 0.5 - 0.01);

  const simulateCase = (rate: number) => {
    let customers = assumptions.initialCustomers;
    let totalRevenue = 0;
    let totalExpenses = 0;
    const checkpoints: number[] = [];

    for (let m = 1; m <= totalMonths; m++) {
      // Logistic-style moderation over long horizons so compounding stays realistic
      const dampening = m > 36 ? 0.55 : m > 18 ? 0.78 : 1;
      customers = Math.max(0, customers * (1 + rate * dampening));
      const rev = customers * assumptions.monthlyArpu;
      const exp = assumptions.monthlyFixedCost * (1 + (m / totalMonths) * 0.45) + customers * assumptions.variableCostPerCustomer;
      totalRevenue += rev;
      totalExpenses += exp;
      checkpoints.push(rev);
    }

    return {
      totalRevenue: Math.round(totalRevenue),
      totalExpenses: Math.round(totalExpenses),
      netProfit: Math.round(totalRevenue - totalExpenses),
      endingCustomers: Math.round(customers),
      checkpoints,
    };
  };

  const opt = simulateCase(optRate);
  const base = simulateCase(baseRate);
  const pess = simulateCase(pessRate);

  // Sample 6 evenly spaced points for chart
  const steps = 6;
  const series = Array.from({ length: steps }, (_, idx) => {
    const monthIndex = Math.min(totalMonths - 1, Math.round(((idx + 1) / steps) * totalMonths) - 1);
    const label =
      totalMonths <= 12
        ? `M${monthIndex + 1}`
        : `Y${((monthIndex + 1) / 12).toFixed(1)}`;
    const baseMonthlyExp =
      assumptions.monthlyFixedCost * (1 + ((monthIndex + 1) / totalMonths) * 0.45) +
      (base.checkpoints[monthIndex] / Math.max(1, assumptions.monthlyArpu)) * assumptions.variableCostPerCustomer;

    return {
      period: label,
      optimisticRevenue: Math.round(opt.checkpoints[monthIndex] || 0),
      baseRevenue: Math.round(base.checkpoints[monthIndex] || 0),
      pessimisticRevenue: Math.round(pess.checkpoints[monthIndex] || 0),
      baseExpenses: Math.round(baseMonthlyExp || 0),
    };
  });

  return {
    sufficientInputs,
    series,
    summaryByCase: {
      optimistic: {
        totalRevenue: opt.totalRevenue,
        totalExpenses: opt.totalExpenses,
        netProfit: opt.netProfit,
        endingCustomers: opt.endingCustomers,
      },
      baseCase: {
        totalRevenue: base.totalRevenue,
        totalExpenses: base.totalExpenses,
        netProfit: base.netProfit,
        endingCustomers: base.endingCustomers,
      },
      pessimistic: {
        totalRevenue: pess.totalRevenue,
        totalExpenses: pess.totalExpenses,
        netProfit: pess.netProfit,
        endingCustomers: pess.endingCustomers,
      },
    },
  };
}
