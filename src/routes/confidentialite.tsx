import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Reveal } from "@/components/motion";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/confidentialite")({
  head: () => seo("Politique de confidentialité — Flash Pret", "Quelles données Flash Pret collecte, pourquoi, et comment vous pouvez les faire modifier ou supprimer."),
  component: () => <AppShell><Confidentialite /></AppShell>,
});

const sections: { titre: string; texte: string[] }[] = [
  {
    titre: "Données collectées",
    texte: [
      "Pour ouvrir et suivre un prêt, nous collectons : votre nom et prénom, votre numéro de téléphone, votre numéro Mobile Money, votre pièce d'identité (carte d'électeur ou passeport), une photo de cette pièce, un selfie, trois contacts de référence et, si vous le renseignez, le lien de votre profil Facebook.",
      "Nous enregistrons aussi l'historique de vos prêts, de vos remboursements et de vos messages au support.",
    ],
  },
  {
    titre: "Pourquoi nous les utilisons",
    texte: [
      "Vérifier votre identité avant tout prêt, prévenir la fraude et les comptes en double, gérer vos prêts et vos remboursements, vous envoyer les rappels d'échéance et les confirmations de versement, et respecter nos obligations légales.",
      "Nous n'utilisons pas vos données à des fins publicitaires.",
    ],
  },
  {
    titre: "Qui peut y accéder",
    texte: [
      "Vos documents sont stockés de façon privée. Seule l'équipe habilitée de Flash Pret peut les consulter, pour la vérification de votre dossier. Vos contacts de référence ne sont appelés qu'en cas de besoin lié à votre prêt.",
    ],
  },
  {
    titre: "Notifications",
    texte: [
      "Les notifications servent uniquement à vos rappels d'échéance, à l'approbation de votre dossier et à la confirmation des versements. Vous pouvez les désactiver dans les réglages de votre navigateur ou de votre téléphone.",
    ],
  },
  {
    titre: "Conservation",
    texte: [
      "Nous conservons vos données le temps de votre relation avec Flash Pret, puis le temps nécessaire aux obligations légales de conservation.",
    ],
  },
  {
    titre: "Vos droits",
    texte: [
      "Vous pouvez demander à consulter, corriger ou supprimer vos données, dans les limites de ces obligations légales. Écrivez-nous depuis la page Support de votre profil ou par WhatsApp.",
    ],
  },
];

function Confidentialite() {
  return (
    <Reveal className="mx-auto max-w-3xl">
      <PageTitle eyebrow="Vie privée" title="Politique de confidentialité" subtitle="Ce que nous collectons, pourquoi, et comment vous gardez le contrôle." />
      <div className="mt-8 space-y-4">
        {sections.map((s) => (
          <section key={s.titre} className="rounded-3xl border border-white/85 bg-white/85 p-6 shadow-sm backdrop-blur-xl">
            <h2 className="text-lg font-bold text-slate-900">{s.titre}</h2>
            {s.texte.map((p, i) => (
              <p key={i} className="mt-3 text-sm leading-relaxed text-slate-600">{p}</p>
            ))}
          </section>
        ))}
      </div>
    </Reveal>
  );
}
