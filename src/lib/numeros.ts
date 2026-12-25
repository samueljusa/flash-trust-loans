import { NOM_RESEAU, reseauDepuisNumero } from "./mobile-money";

/** Numéro RDC en chiffres seuls avec l'indicatif (243 + 9 chiffres). Null si le numéro n'est pas plausible. */
export function normaliserRdc(brut: string | null | undefined): string | null {
  const d = String(brut ?? "").replace(/\D/g, "").replace(/^00/, "").replace(/^243/, "").replace(/^0/, "");
  return /^[89]\d{8}$/.test(d) ? "243" + d : null;
}

/** Ex. « +243 84 123 4567 ». Un numéro non reconnu est rendu tel quel. */
export function afficherRdc(brut: string | null | undefined): string {
  const n = normaliserRdc(brut);
  return n ? `+243 ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8)}` : (brut ?? "").trim() || "—";
}

/** Opérateur affiché à partir du préfixe. */
export function operateurRdc(brut: string | null | undefined): string | null {
  const n = normaliserRdc(brut);
  if (!n) return null;
  const r = reseauDepuisNumero(n);
  if (r) return NOM_RESEAU[r];
  return n.startsWith("24390") ? "Africell Money" : null;
}

type ProfilNumeros = { phone?: string | null; mobile_money_number?: string | null; mm_numbers?: string[] | null } | null | undefined;

/** Numéros du client sans doublon : Mobile Money principal, autres numéros Mobile Money, puis téléphone du compte. */
export function numerosDuClient(p: ProfilNumeros): string[] {
  const tous = [p?.mobile_money_number, ...(p?.mm_numbers ?? []), p?.phone].map(normaliserRdc).filter((n): n is string => !!n);
  return [...new Set(tous)];
}

/** Numéros saisis par le client que le site ne reconnaît pas comme numéros RDC : à montrer tels quels, jamais à cacher. */
export function numerosNonReconnus(p: ProfilNumeros): string[] {
  const tous = [p?.mobile_money_number, ...(p?.mm_numbers ?? []), p?.phone].map((n) => (n ?? "").trim()).filter((n) => n && !normaliserRdc(n));
  return [...new Set(tous)];
}

/** Numéro qui reçoit l'argent du prêt : celui choisi dans la demande, sinon (anciennes demandes) le numéro principal du dossier. */
export function numeroVersement(pret: { payout_number?: string | null } | null | undefined, p: ProfilNumeros): string | null {
  return normaliserRdc(pret?.payout_number) ?? numerosDuClient(p)[0] ?? null;
}

/** Numéros qui reçoivent les SMS : celui du versement, puis le téléphone du compte s'il est différent. */
export function numerosSms(pret: { payout_number?: string | null } | null | undefined, p: ProfilNumeros): string[] {
  return [...new Set([numeroVersement(pret, p), normaliserRdc(p?.phone)].filter((n): n is string => !!n))];
}
