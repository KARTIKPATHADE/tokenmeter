import { PriceAlertSubscription } from "../db/store";
import { calculateWorkloadReport, roundUsd } from "./calculator";

export interface PriceAlertMatch {
  leadId: string;
  reportSlug: string;
  email: string;
  previousMonthlySavings: number;
  newMonthlySavings: number;
  newAnnualSavings: number;
  savingsDeltaMonthly: number;
}

const MIN_CHANGE_USD = 5.0;

/**
 * Pure deterministic diff over saved price-alert subscribers.
 * Flags any saved workload whose monthly savings shifted by >= $5/mo under
 * current catalog pricing.
 */
export function evaluatePriceChangeAlerts(
  subscriptions: PriceAlertSubscription[]
): PriceAlertMatch[] {
  const alerts: PriceAlertMatch[] = [];

  for (const sub of subscriptions) {
    const recalculated = calculateWorkloadReport(sub.workloadLines);
    const newMonthlySavings = recalculated.totals.monthlySavings;
    const delta = roundUsd(newMonthlySavings - sub.previousMonthlySavings);

    if (Math.abs(delta) >= MIN_CHANGE_USD) {
      alerts.push({
        leadId: sub.leadId,
        reportSlug: sub.reportSlug,
        email: sub.email,
        previousMonthlySavings: sub.previousMonthlySavings,
        newMonthlySavings,
        newAnnualSavings: recalculated.totals.annualSavings,
        savingsDeltaMonthly: delta,
      });
    }
  }

  return alerts;
}
