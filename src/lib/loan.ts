export const LEVELS = [5, 10, 20, 50, 100, 200] as const;

export function maxAmountForLevel(level: number): number {
  const i = Math.min(Math.max(Math.round(level), 1), 6) - 1;
  return LEVELS[i] ?? 5;
}

export function allowedAmounts(level: number): number[] {
  const max = maxAmountForLevel(level);
  return LEVELS.filter((a) => a <= max);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeLoan(amount: number, ratePct = 25, feeCdf = 560) {
  const interest = round2((amount * ratePct) / 100);
  return { amount, interest, total: round2(amount + interest), feeCdf };
}

export function nextTrustLevel(level: number, repaidOnTime: boolean): number {
  return repaidOnTime ? Math.min(6, level + 1) : Math.max(1, level - 1);
}

export const usd = (n: number) =>
  `${Number(n).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;
export const cdf = (n: number) => `${Number(n).toLocaleString("fr-FR")} FC`;
