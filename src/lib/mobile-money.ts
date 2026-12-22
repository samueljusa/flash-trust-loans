// Détection du réseau Mobile Money RDC à partir des 2 premiers chiffres du numéro local (9 chiffres).
// Préfixes à valider avec l'opérateur avant la mise en production.
export type Reseau = "orange" | "airtel" | "vodacom" | "africell" | null;

const PREFIXES: Record<string, Exclude<Reseau, null>> = {
  "81": "vodacom", "82": "vodacom", "83": "vodacom",
  "97": "airtel", "98": "airtel", "99": "airtel",
  "89": "orange", "84": "orange",
  "85": "africell",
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
  africell: "Africell Money",
};
