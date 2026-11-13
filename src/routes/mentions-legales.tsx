import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Reveal } from "@/components/motion";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/mentions-legales")({
  head: () => seo("Mentions légales — Flash Pret", "Identité de l'éditeur, hébergement et protection des données de Flash Pret."),
  component: () => <AppShell><Legal /></AppShell>,
});

// Complétez les champs entre crochets avant publication.
const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="grid gap-1 py-3 sm:grid-cols-[200px_1fr]">
    <dt className="text-sm text-muted-foreground">{k}</dt>
    <dd className="text-sm font-medium">{v}</dd>
  </div>
);

function Legal() {
  return (
    <Reveal className="mx-auto max-w-3xl">
      <PageTitle eyebrow="Informations légales" title="Mentions légales" subtitle="Qui nous sommes, comment nous hébergeons vos données, et comment nous les protégeons." />

      <section className="mt-8 rounded-3xl border bg-card p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Éditeur du site</h2>
        <dl className="mt-2 divide-y">
          <Row k="Raison sociale" v="[RAISON SOCIALE À COMPLÉTER]" />
          <Row k="Forme juridique" v="[À COMPLÉTER]" />
          <Row k="Numéro RCCM" v="[À COMPLÉTER]" />
          <Row k="Numéro d'identification nationale" v="[À COMPLÉTER]" />
          <Row k="Agrément / autorisation" v="[Numéro d'agrément délivré par la Banque Centrale du Congo, À COMPLÉTER]" />
          <Row k="Siège social" v="[ADRESSE À COMPLÉTER], Kinshasa, République démocratique du Congo" />
          <Row k="Téléphone" v="+243 808 782 440" />
          <Row k="Adresse e-mail" v="[À COMPLÉTER]" />
          <Row k="Directeur de la publication" v="[NOM À COMPLÉTER]" />
        </dl>
      </section>

      <section className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Hébergement</h2>
        <dl className="mt-2 divide-y">
          <Row k="Application web" v="Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis" />
          <Row k="Base de données et fichiers" v="Supabase Inc., États-Unis (région à préciser)" />
        </dl>
      </section>

      <section className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Protection des données personnelles</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Flash Pret collecte uniquement les informations nécessaires à l'octroi et au suivi des prêts : identité, pièce d'identité,
          selfie, numéro Mobile Money, contacts de référence et, si vous le choisissez, le lien de votre profil Facebook.
          Ces données servent à vérifier votre identité, prévenir la fraude, gérer vos prêts et respecter nos obligations légales.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Vos documents sont stockés de façon confidentielle et ne sont accessibles qu'à l'équipe habilitée. Vous pouvez demander
          l'accès, la rectification ou la suppression de vos données auprès du support, dans les limites des obligations légales de conservation.
        </p>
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
          Les litiges relèvent des juridictions de Kinshasa, sous réserve des règles d'ordre public.
        </p>
      </section>
    </Reveal>
  );
}
