import { LEGAL } from "./legal";
import { cdf } from "./loan";
import { SUPPORT_PHONE } from "./support";

/** À changer à chaque modification du texte : la version acceptée est enregistrée avec le prêt. */
export const CONTRACT_VERSION = "2026-12-v2";
export const CONTRACT_TITLE = "Contrat de prêt Flash Pret";

export type TermesPret = {
  emprunteur: string;
  montant: number;
  interets: number;
  frais: number;
  dureeJours: number;
  /** % du capital par jour de retard */
  penalitePct: number;
  numero: string;
  echeance?: string | null;
};

const pct = (n: number) => String(n).replace(".", ",");

/** Texte du contrat avec les chiffres exacts du prêt. */
export function clausesContrat(x: TermesPret): { titre: string; texte: string[] }[] {
  const societe = [
    LEGAL.raisonSociale && `${LEGAL.raisonSociale}${LEGAL.formeJuridique ? ` (${LEGAL.formeJuridique})` : ""}`,
    LEGAL.rccm && `RCCM ${LEGAL.rccm}`, LEGAL.idNat && `Id. Nat. ${LEGAL.idNat}`, LEGAL.agrement && `agrément ${LEGAL.agrement}`, LEGAL.siege && `siège : ${LEGAL.siege}`,
  ].filter(Boolean).join(", ");
  const total = x.montant + x.interets + x.frais;
  const parJour = (x.montant * x.penalitePct) / 100;
  return [
    { titre: "1. Les parties", texte: [`Le prêteur est Flash Pret${societe ? `, ${societe}` : ""}.`, `L'emprunteur est ${x.emprunteur}, dont l'identité a été vérifiée par Flash Pret.`] },
    { titre: "2. Le prêt", texte: [`Flash Pret prête ${cdf(x.montant)} à l'emprunteur. L'argent est envoyé par Mobile Money sur le numéro ${x.numero}, choisi par l'emprunteur. L'emprunteur vérifie que ce numéro est exact et à son nom.`, "Flash Pret peut accepter ou refuser la demande. Le contrat prend effet le jour où l'argent est envoyé."] },
    { titre: "3. Ce que l'emprunteur rembourse", texte: [`Capital : ${cdf(x.montant)}. Intérêts : ${cdf(x.interets)}. Frais de dossier : ${cdf(x.frais)}. Total : ${cdf(total)}.`, "Les intérêts et les frais sont calculés une seule fois. Ils restent dus en cas de remboursement anticipé."] },
    { titre: "4. La durée", texte: [`Le total est à rembourser dans les ${x.dureeJours} jours qui suivent l'envoi de l'argent.${x.echeance ? ` Date limite : ${x.echeance}.` : " La date limite est affichée dans l'espace de l'emprunteur."}`] },
    { titre: "5. Le remboursement", texte: ["L'emprunteur paie par Mobile Money depuis l'application, en une ou plusieurs fois. Le prêt est soldé quand la totalité est reçue."] },
    { titre: "6. Le retard", texte: [
      ...(parJour > 0 ? [`À partir du lendemain de la date limite, une pénalité de ${cdf(parJour)} (${pct(x.penalitePct)} % du capital) s'ajoute pour chaque jour de retard, jusqu'au remboursement complet.`] : ["Aucune pénalité d'argent n'est ajoutée en cas de retard."]),
      "Un retard fait aussi baisser le niveau de confiance. Au-delà de 2 jours, l'emprunteur peut revenir au niveau 1.",
      "Flash Pret envoie des rappels par SMS, notification ou WhatsApp. En cas de difficulté, l'emprunteur contacte le support au plus vite. Sans solution amiable, Flash Pret peut saisir la justice.",
    ] },
    { titre: "7. Les contacts de référence", texte: ["Si l'emprunteur a donné des contacts de référence, ils servent seulement à le joindre. Flash Pret ne leur parle pas de la dette et ne leur demande jamais de la payer."] },
    { titre: "8. Les données personnelles", texte: ["La pièce d'identité, le selfie, la signature et les numéros servent à vérifier l'identité, à gérer le prêt et à éviter la fraude. Ils restent privés. L'emprunteur peut demander à les voir, à les corriger ou à les supprimer, dans les limites de la loi."] },
    { titre: "9. Les informations fournies", texte: ["L'emprunteur déclare être majeur et avoir donné des informations vraies. Un faux document entraîne la fermeture du compte et le remboursement immédiat du prêt."] },
    { titre: "10. La signature", texte: ["La case cochée, la signature tracée sur l'écran et le mot « OK » valent accord de l'emprunteur. Flash Pret enregistre la version du contrat, la signature et la date."] },
    { titre: "11. Les modifications", texte: ["Un changement de taux, de frais ou de durée ne concerne que les nouvelles demandes. Ce prêt garde les conditions de ce contrat."] },
    { titre: "12. La loi applicable", texte: [`Ce contrat suit le droit de la République démocratique du Congo. Les tribunaux compétents sont ceux de Kinshasa, sauf si la loi en décide autrement. Support : ${SUPPORT_PHONE}.`] },
  ];
}
