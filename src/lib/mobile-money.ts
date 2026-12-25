// Réseaux Mobile Money acceptés sur le site (RDC) : Orange Money et Airtel Money.
// Détection par préfixe du numéro local (9 chiffres). Préfixes à valider avec l'opérateur.
export type Reseau = "orange" | "airtel" | "vodacom" | null;

const PREFIXES: Record<string, Exclude<Reseau, null>> = {
  "80": "orange", "84": "orange", "85": "orange", "89": "orange",
  "97": "airtel", "98": "airtel", "99": "airtel",
  "81": "vodacom", "82": "vodacom", "83": "vodacom",
};

export function reseauDepuisNumero(numero: string): Reseau {
  const d = numero.replace(/\D/g, "").replace(/^243/, "").replace(/^0/, "");
  if (d.length < 2) return null;
  return PREFIXES[d.slice(0, 2)] ?? null;
}

export const NOM_RESEAU: Record<Exclude<Reseau, null>, string> = {
  orange: "Orange Money",
  airtel: "Airtel Money",
  vodacom: "M-Pesa (Vodacom)",
};

// Frais opérateur indicatifs (catalogue RDC). Affichés pour correspondre à la confirmation de l'opérateur ;
// seul le montant de la dette est envoyé à l'opérateur.
export const TAUX_FRAIS_PCT: Record<Exclude<Reseau, null>, number> = {
  orange: 5.45,
  airtel: 4.7,
  vodacom: 4.2,
};

export function fraisEstimes(montant: number, reseau: Reseau): number {
  if (!reseau) return 0;
  return Math.round((montant * TAUX_FRAIS_PCT[reseau]) / 100);
}
