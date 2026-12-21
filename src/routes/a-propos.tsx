import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Reveal } from "@/components/motion";
import { seo } from "@/lib/seo";
import { LEVELS, cdf } from "@/lib/loan";

export const Route = createFileRoute("/a-propos")({
  head: () => seo("À propos de Flash Pret", "Ce qu'est Flash Pret, comment fonctionnent les prêts et le niveau de confiance."),
  component: () => <AppShell><APropos /></AppShell>,
});

function APropos() {
  return (
    <Reveal className="mx-auto max-w-3xl">
      <PageTitle eyebrow="Flash Pret" title="À propos" subtitle="Des prêts courts, rapides, envoyés par Mobile Money en République démocratique du Congo." />

      <section className="mt-8 rounded-3xl border border-white/85 bg-white/85 p-6 shadow-sm backdrop-blur-xl">
        <h2 className="text-lg font-bold text-slate-900">Comment ça marche</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
          <li>Créez votre compte et vérifiez votre identité une fois.</li>
          <li>Activez les notifications pour suivre votre dossier.</li>
          <li>Une fois votre identité validée, choisissez votre plafond et envoyez votre demande.</li>
          <li>Notre équipe contrôle le dossier, puis envoie l'argent sur votre Mobile Money.</li>
          <li>Remboursez à l'échéance pour monter de niveau.</li>
        </ol>
      </section>

      <section className="mt-6 rounded-3xl border border-white/85 bg-white/85 p-6 shadow-sm backdrop-blur-xl">
        <h2 className="text-lg font-bold text-slate-900">Niveaux de confiance</h2>
        <p className="mt-2 text-sm text-slate-600">Chaque prêt remboursé à temps vous fait monter d'un niveau. Un retard vous fait descendre.</p>
        <ul className="mt-3 space-y-1.5 text-sm">
          {LEVELS.map((a, i) => (
            <li key={a} className="flex justify-between rounded-xl bg-slate-50 px-3 py-2"><span>Niveau {i + 1}</span><b>Jusqu'à {cdf(a)}</b></li>
          ))}
        </ul>
        <Link to="/confiance" className="mt-4 inline-flex text-sm font-semibold text-[#1f5eff]">Voir mon niveau →</Link>
      </section>

      <section className="mt-6 rounded-3xl border border-white/85 bg-white/85 p-6 shadow-sm backdrop-blur-xl">
        <h2 className="text-lg font-bold text-slate-900">Besoin d'aide ?</h2>
        <p className="mt-2 text-sm text-slate-600">Consultez les <Link to="/faq" className="font-semibold text-[#1f5eff]">questions fréquentes</Link>, les <Link to="/conditions" className="font-semibold text-[#1f5eff]">conditions de prêt</Link>, ou écrivez au support depuis votre profil.</p>
      </section>
    </Reveal>
  );
}
