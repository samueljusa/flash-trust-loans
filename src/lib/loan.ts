/** Taux indicatif uniquement pour l'équivalent 3 $ – 5 $ au départ. */
export const USD_TO_CDF = 2850;

/** Minimum imposé par flasshpay en République démocratique du Congo (CDF). */
export const MIN_REPAYMENT_CDF = 500;

/** Pénalité de retard journalière : 5 % par jour de retard. */
export const LATE_FEE_DAILY_PCT = 5;

/** Au-delà de 2 jours de retard, retour au niveau 1 au prochain prêt. */
export const LATE_RESET_LEVEL_AFTER_DAYS = 2;

/** Durée par plafond en jours (Niveau 1 : 5 jours confirmés ; niveaux 2–6 à confirmer). */
export const LEVEL_DURATIONS_DAYS: Record<number, number | null> = {
  1: 5,
  2: null,
  3: null,
  4: null,
  5: null,
  6: null,
};

export function durationDaysForLevel(level: number): number | null {
  return LEVEL_DURATIONS_DAYS[clampLevel(level)] ?? null;
}

/** Plafonds progressifs en francs congolais (FC), jusqu'à 1 000 000 FC. */
export const LEVELS = [14_000, 35_000, 75_000, 150_000, 400_000, 1_000_000] as const;
export const ONBOARDING_AMOUNTS_CDF = [5_000, 7_000, 8_000, 9_000, 10_000, 11_000] as const;

/**
 * Taux internes en arrière-plan (NE JAMAIS afficher le % côté client).
 * Niveau 1 : 14 000 FC * 42.857142857% = 6 000 FC d'intérêt -> 20 000 FC à rembourser.
 */
export const LEVEL_RATES_PCT: Record<number, number> = {
  1: 42.857142857, // 14 000 -> +6 000 = 20 000 FC
  2: 36,           // 35 000 -> +12 600 = 47 600 FC
  3: 30,           // 75 000 -> +22 500 = 97 500 FC
  4: 24,           // 150 000 -> +36 000 = 186 000 FC
  5: 18,           // 400 000 -> +72 000 = 472 000 FC
  6: 12,           // 1 000 000 -> +120 000 = 1 120 000 FC
};

export function clampLevel(level: number): number {
  return Math.min(Math.max(Math.round(level), 1), 6);
}

export function maxAmountForLevel(level: number): number {
  const i = clampLevel(level) - 1;
  return LEVELS[i] ?? LEVELS[0];
}

export function initialLimitForProfile(profile?: {
  email?: string | null;
  phone?: string | null;
  mm_number?: string | null;
  verification_status?: string | null;
  is_flagged?: boolean | null;
}): number {
  if (!profile || profile.is_flagged) return ONBOARDING_AMOUNTS_CDF[0];
  let score = 0;
  if (profile.email) score += 1;
  if (profile.phone) score += 1;
  if (profile.mm_number) score += 1;
  if (profile.verification_status === "verifie") score += 2;
  if (score >= 4) return ONBOARDING_AMOUNTS_CDF[5];
  if (score >= 2) return ONBOARDING_AMOUNTS_CDF[3];
  return ONBOARDING_AMOUNTS_CDF[0];
}

export function allowedAmounts(level: number): number[] {
  const max = maxAmountForLevel(level);
  const pool = [...ONBOARDING_AMOUNTS_CDF, ...LEVELS];
  return pool.filter((a) => a <= max);
}

export function rateForLevel(level: number): number {
  return LEVEL_RATES_PCT[clampLevel(level)] ?? 42.857142857;
}

export function rateForAmount(amountCdf: number): number {
  const idx = LEVELS.findIndex((lvl) => amountCdf <= lvl);
  const level = idx === -1 ? 6 : idx + 1;
  return rateForLevel(level);
}

export function computeLoan(amountCdf: number, ratePct?: number, feeCdf = 0) {
  const appliedRate = ratePct ?? rateForAmount(amountCdf);
  const interest = Math.round((amountCdf * appliedRate) / 100);
  const total = Math.round(amountCdf + interest);
  const lateFeePerDay = Math.round((amountCdf * LATE_FEE_DAILY_PCT) / 100);
  return {
    amount: amountCdf,
    ratePct: appliedRate, // calcul interne uniquement (ne pas afficher)
    interest,
    total,
    feeCdf,
    lateFeePerDay,
    lateFeeDailyPct: LATE_FEE_DAILY_PCT,
  };
}

export function computeLatePenalty(amountCdf: number, daysLate: number): number {
  if (daysLate <= 0) return 0;
  return Math.round(((amountCdf * LATE_FEE_DAILY_PCT) / 100) * Math.floor(daysLate));
}

export function nextTrustLevel(level: number, repaidOnTime: boolean, daysLate = 0): number {
  if (daysLate > LATE_RESET_LEVEL_AFTER_DAYS) return 1;
  return repaidOnTime ? Math.min(6, level + 1) : Math.max(1, level - 1);
}

export const cdf = (n: number) => `${Math.round(Number(n)).toLocaleString("fr-FR")} FC`;
export const usd = (n: number) => cdf(n);
export const approxUsd = (amountCdf: number) => usd(amountCdf / USD_TO_CDF);

/**
 * Montants proposés par niveau. Une seule personne reçoit UN seul montant : celui de sa liste
 * qui correspond à son score (plus le score est haut, plus le montant est élevé).
 * À valider par l'administrateur. Doit rester identique à offered_amount() dans la base (SQL).
 */
export const OFFER_POOLS: Record<number, readonly number[]> = {
  1: [5_000, 7_000, 8_000, 9_000, 10_000, 11_000, 14_000],
  2: [17_500, 20_000, 25_000, 30_000, 35_000],
  3: [40_000, 50_000, 60_000, 75_000],
  4: [80_000, 100_000, 125_000, 150_000],
  5: [200_000, 250_000, 300_000, 400_000],
  6: [500_000, 750_000, 1_000_000],
};

/** Score 0 à 5 : e-mail (+1), téléphone (+1), Mobile Money (+1), identité vérifiée (+2). */
export function scoreProfil(p?: {
  email?: string | null;
  phone?: string | null;
  mobile_money_number?: string | null;
  verification_status?: string | null;
} | null): number {
  if (!p) return 0;
  return (p.email ? 1 : 0) + (p.phone ? 1 : 0) + (p.mobile_money_number ? 1 : 0) + (p.verification_status === "verifie" ? 2 : 0);
}

export function offeredAmount(level: number, score: number): number {
  const pool = OFFER_POOLS[clampLevel(level)] ?? [];
  const n = pool.length;
  if (n === 0) return 0;
  const sc = Math.min(Math.max(score, 0), 5);
  const idx = Math.min(n - 1, Math.floor((sc * (n - 1)) / 5));
  return pool[idx] ?? 0;
}
