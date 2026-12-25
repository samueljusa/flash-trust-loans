import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useT } from "@/lib/i18n";
import { computeLoan, usd, cdf } from "@/lib/loan";
import type { Settings } from "@/lib/useSettings";

export function useFaqItems(s: Settings) {
  const t = useT();
  const ex = computeLoan(14_000, s.interest_rate, s.fee_cdf);
  return [
    [t("Qui peut emprunter chez Flash Pret ?", "Nani akoki kodefa na Flash Pret ?"),
     t("Toute personne majeure vivant en RDC, avec un numéro Mobile Money à son nom, une carte d'identité ou un passeport valide et un selfie récent.",
       "Moto nyonso ya mbula 18 na RDC, na numéro Mobile Money na kombo na ye, carte d'identité to passeport mpe selfie.")],
    [t("Combien puis-je emprunter ?", "Nakoki kodefa boni ?"),
     t("Vous commencez au niveau 1 avec 14 000 FC. Chaque prêt remboursé à temps vous fait monter d'un niveau : 35 000 FC, 75 000 FC, 150 000 FC, 400 000 FC, puis 1 000 000 FC.",
       "Obandi na niveau 1 na 14 000 FC. Nyongo nyonso ozongisi na tango ekomatisa yo : 35 000 FC, 75 000 FC, 150 000 FC, 400 000 FC, sima 1 000 000 FC.")],
    [t("Combien coûte un prêt ?", "Nyongo ekosala boni ?"),
     t(`Des intérêts de ${s.interest_rate} % du montant emprunté, plus ${cdf(s.fee_cdf)} de frais de dossier. Exemple : pour ${usd(ex.amount)}, vous remboursez ${usd(ex.total)} + ${cdf(ex.feeCdf)}. Tout est affiché avant de confirmer.`,
       `Matomba ya ${s.interest_rate} % mpe ${cdf(s.fee_cdf)} ya dossier. Ndakisa : ${usd(ex.amount)} → ozongisi ${usd(ex.total)} + ${cdf(ex.feeCdf)}.`)],
    [t("Comment est-ce que je reçois l'argent ?", "Nakozwa mbongo ndenge nini ?"),
     t("Une fois votre demande acceptée, l'argent est envoyé directement sur votre numéro Mobile Money. Vous recevez une notification dans votre espace.",
       "Soki losenga endimami, mbongo ekotindama na Mobile Money na yo. Okozwa sango na esika na yo.")],
    [t("Combien de temps ai-je pour rembourser ?", "Nazali na tango boni mpo na kozongisa ?"),
     t(`${s.duration_days} jours à partir de l'envoi de l'argent. Vous pouvez rembourser en une fois ou en plusieurs petits paiements.`,
       `Mikolo ${s.duration_days} banda ozwi mbongo. Okoki kozongisa mbala moko to moke moke.`)],
    [t("Comment rembourser ?", "Kozongisa ndenge nini ?"),
     t("Envoyez votre paiement par Mobile Money, puis indiquez son montant et sa référence dans la page « Rembourser ». Notre équipe le confirme dès réception.",
       "Tinda mbongo na Mobile Money, sima koma montant mpe référence na lokasa « Kozongisa ». Équipe na biso ekondima yango.")],
    [t("Que se passe-t-il si je rembourse en retard ?", "Soki nazongisi na retard ?"),
     t(`Votre niveau de confiance baisse, ce qui réduit votre prochain plafond.${s.late_fee_rate > 0 ? ` Une pénalité de ${s.late_fee_rate} % du montant emprunté s'ajoute aussi pour chaque jour de retard.` : ""}`,
       `Niveau na yo ekokita.${s.late_fee_rate > 0 ? ` Pénalité ya ${s.late_fee_rate} % mokolo na mokolo.` : ""}`)],
    [t("Puis-je avoir plusieurs prêts en même temps ?", "Nakoki kozala na banyongo ebele ?"),
     t("Non. Un seul prêt à la fois, et un seul compte par personne, pour protéger tout le monde.", "Te. Nyongo moko na mbala moko, compte moko na moto.")],
    [t("Mes documents sont-ils protégés ?", "Mikanda na ngai ebatelami ?"),
     t("Oui. Votre pièce d'identité et votre selfie sont stockés de façon privée et ne sont consultés que par l'équipe de vérification.",
       "Iyo. Mikanda na yo ebombami na sekele, kaka équipe ya botaleli nde ekoki komona yango.")],
  ] as const;
}

export function Faq({ s }: { s: Settings }) {
  const items = useFaqItems(s);
  return (
    <Accordion type="single" collapsible className="divide-y rounded-3xl border bg-card px-5 shadow-soft sm:px-8">
      {items.map(([q, a], i) => (
        <AccordionItem key={i} value={`q${i}`} className="border-0">
          <AccordionTrigger className="py-5 text-left text-base font-semibold hover:no-underline">{q}</AccordionTrigger>
          <AccordionContent className="pb-5 text-[15px] leading-relaxed text-muted-foreground">{a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
