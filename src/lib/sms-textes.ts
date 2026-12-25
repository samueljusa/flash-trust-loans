import { SUPPORT_PHONE } from "./support";

// Textes des SMS et calendrier des rappels. Caractères simples uniquement : un emoji ou un « ê » double le prix du SMS.

/** Jours d'envoi par rapport à l'échéance (négatif : avant, 0 : le jour même, positif : jours de retard). */
export const ETAPES_RAPPEL = [-2, 0, 1, 2, 3, 5, 7, 14, 21, 30] as const;
/** Au-delà, plus aucun SMS automatique : le dossier se traite à la main. */
export const RETARD_MAX_JOURS = 45;

const JOUR = 86_400_000;
/** Numéro du jour au calendrier de Kinshasa (UTC+1). */
const jourKinshasa = (d: Date) => Math.floor((d.getTime() + 3_600_000) / JOUR);

/** Jours de retard au calendrier : -2 = échéance après-demain, 0 = aujourd'hui, 3 = trois jours de retard. */
export function joursDeRetard(echeance: string, maintenant = new Date()): number {
  return jourKinshasa(maintenant) - jourKinshasa(new Date(echeance));
}

/** Étape en cours : la dernière atteinte. Si aucun passage n'a lieu un jour, le SMS part le lendemain. */
export function etapeRappel(retard: number): number | null {
  if (retard > RETARD_MAX_JOURS) return null;
  return [...ETAPES_RAPPEL].reverse().find((e) => e <= retard) ?? null;
}

/** Remplace les caractères absents de l'alphabet SMS (apostrophe courbe, ê, œ…) par leur équivalent simple. */
export const smsSimple = (t: string) =>
  t.replace(/[’‘]/g, "'").replace(/[\u00a0\u202f]/g, " ").replace(/œ/g, "oe")
    .replace(/[^\n\r @£$¥èéùìòÅå_ÆæßÉ!"#¤%&'()*+,\-./0-9:;<=>?A-ZÄÖÑÜ§a-zäöñüà]/g, (c) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, ""));

const fc = (n: number) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, " ")} FC`;
const date = (d: string) => new Date(d).toLocaleDateString("fr-FR", { timeZone: "Africa/Kinshasa", day: "2-digit", month: "2-digit", year: "numeric" });
const prenom = (p: string | null | undefined) => (p ?? "").trim().split(/\s+/)[0]?.slice(0, 15) || "cher client";
const AIDE = `Aide : ${SUPPORT_PHONE.replace(/\s/g, "")}`;

export function texteVersement(x: { prenom?: string | null; montant: number; reference?: string | null; reste: number; echeance: string | null; numero?: string | null }): string {
  // « Ref: » déjà tapé par l'administrateur : on ne l'écrit pas deux fois.
  const propre = (x.reference ?? "").trim().replace(/^r[ée]f(érence)?\s*[.:]\s*/i, "");
  const ref = propre ? ` (réf. ${propre.slice(0, 24)})` : "";
  const fin = x.echeance ? ` A rembourser : ${fc(x.reste)} avant le ${date(x.echeance)}.` : ` A rembourser : ${fc(x.reste)}.`;
  return smsSimple(`flasshpay : bonjour ${prenom(x.prenom)}, ${fc(x.montant)} envoyés ${x.numero ? `au 0${x.numero.slice(3)}` : "sur votre Mobile Money"}${ref}.${fin} ${AIDE}`);
}

export function texteRappel(x: { prenom?: string | null; reste: number; echeance: string; retard: number }): string {
  const debut = `flasshpay : bonjour ${prenom(x.prenom)}, `;
  const reste = `Reste à payer : ${fc(x.reste)}.`;
  if (x.retard < 0) return smsSimple(`${debut}votre échéance est ${x.retard === -1 ? "demain" : `dans ${-x.retard} jours`} (${date(x.echeance)}). ${reste} Payez dans l'application, menu Payer.`);
  if (x.retard === 0) return smsSimple(`${debut}votre prêt est à rembourser aujourd'hui. ${reste} Payez dans l'application, menu Payer.`);
  return smsSimple(`${debut}votre prêt a ${x.retard} jour${x.retard > 1 ? "s" : ""} de retard. ${reste} Payez dans l'application, menu Payer. ${AIDE}`);
}

export function texteAccepte(x: { prenom?: string | null; montant: number }): string {
  return smsSimple(`flasshpay : bonjour ${prenom(x.prenom)}, votre demande de ${fc(x.montant)} est acceptée. L'argent sera envoyé sur votre Mobile Money. ${AIDE}`);
}

export const texteLibre = (p?: string | null): string => smsSimple(`flasshpay : bonjour ${prenom(p)}, `);

/** Longueur maximale d'un SMS écrit à la main : deux SMS facturés. */
export const SMS_MAX = 306;
/** Nombre de SMS facturés : 160 caractères, puis 153 par partie. */
export const nombreSms = (t: string): number => (t.length <= 160 ? 1 : Math.ceil(t.length / 153));
