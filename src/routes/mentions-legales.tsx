import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Reveal } from "@/components/motion";
import { seo } from "@/lib/seo";
import { LEGAL } from "@/lib/legal";
import { SUPPORT_PHONE } from "@/lib/support";

export const Route = createFileRoute("/mentions-legales")({
  head: () => seo("Mentions légales — Flash Pret", "Identité de l'éditeur, hébergement et protection des données de Flash Pret."),
  component: () => <AppShell><Legal /></AppShell>,
});

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr]">
    <dt className="text-sm text-muted-foreground">{k}</dt>
    <dd className="text-sm font-medium">{v}</dd>
  </div>
);

function Legal() {
  const editeur: [string, string][] = [
    ["Raison sociale", LEGAL.raisonSociale],
    ["Forme juridique", LEGAL.formeJuridique],
    ["Numéro RCCM", LEGAL.rccm],
    ["Numéro d'identification nationale", LEGAL.idNat],
    ["Agrément", LEGAL.agrement],
    ["Siège social", LEGAL.siege],
    ["Téléphone", SUPPORT_PHONE],
    ["Adresse e-mail", LEGAL.email],
    ["Directeur de la publication", LEGAL.directeur],
  ];
  const lignes = editeur.filter(([, v]) => v.trim() !== "");

  return (
    <Reveal className="mx-auto max-w-3xl">
      <PageTitle eyebrow="Informations légales" title="Mentions légales" subtitle="Qui nous sommes et qui héberge vos données." />

      {lignes.length > 0 && (
        <section className="mt-8 rounded-3xl border bg-card p-6 sm:p-8">
          <h2 className="text-lg font-semibold">Éditeur du site</h2>
          <dl className="mt-2 divide-y">
            {lignes.map(([k, v]) => <Row key={k} k={k} v={v} />)}
          </dl>
        </section>
      )}

      <section className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Hébergement</h2>
        <dl className="mt-2 divide-y">
          <Row k="Application web" v="Vercel Inc., États-Unis" />
          <Row k="Base de données et fichiers" v="Supabase Inc., États-Unis" />
        </dl>
      </section>

      <section className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Propriété intellectuelle</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          L'ensemble des contenus de ce site (textes, logo, éléments graphiques) est la propriété de Flash Pret. Toute reproduction
          sans autorisation écrite préalable est interdite.
        </p>
      </section>

      <section className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Droit applicable</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Le présent site et les services qu'il propose sont soumis au droit de la République démocratique du Congo.
        </p>
      </section>
    </Reveal>
  );
}
