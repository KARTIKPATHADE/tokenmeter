export function formatUsd(value: number, forceDecimals = false): string {
  const abs = Math.abs(value);
  const decimals = forceDecimals || (abs > 0 && abs < 10) ? 2 : abs < 100 ? 2 : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
