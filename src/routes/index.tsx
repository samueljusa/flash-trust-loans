import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Smartphone, TrendingUp, Clock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { LEVELS, computeLoan, usd, cdf } from "@/lib/loan";
import { useSettings } from "@/lib/useSettings";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("Flash Pret — Microcrédit rapide en RDC", "Empruntez de 5 $ à 200 $ par Mobile Money. Intérêts clairs, remboursement flexible."),
  component: Home,
});

function Home() {
  const t = useT();
  const { user } = useAuth();
  const s = useSettings();
  const ex = computeLoan(50, s.interest_rate, s.fee_cdf);
  return (
    <AppShell>
      <section className="grid items-center gap-10 py-6 md:grid-cols-2 md:py-14">
        <div>
          <span className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent-foreground">
            {t("Disponible en RDC", "Ezali na RDC")}
          </span>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            {t("L'argent qu'il vous faut, ", "Mbongo oyo osengeli, ")}
            <span className="text-primary">{t("en un éclair.", "mbangu mbangu.")}</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            {t("Empruntez directement auprès de Flash Pret et recevez votre argent sur Mobile Money. Remboursez petit à petit ou en une fois.",
               "Defa mbongo epai ya Flash Pret mpe zwa yango na Mobile Money. Zongisa moke moke to mbala moko.")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to={user ? "/demande" : "/inscription"}>{t("Demander un prêt", "Senga nyongo")}</Link>
            </Button>
            <Button size="lg" variant="outline" asChild><Link to="/conditions">{t("Voir les conditions", "Tala mibeko")}</Link></Button>
          </div>
        </div>
        <div className="rounded-3xl bg-primary p-6 text-primary-foreground shadow-xl">
          <p className="text-sm opacity-80">{t("Exemple de prêt", "Ndakisa ya nyongo")}</p>
          <p className="mt-1 font-display text-5xl font-extrabold">{usd(ex.amount)}</p>
          <dl className="mt-6 space-y-3 text-sm">
            <Row k={t(`Intérêts (${s.interest_rate} %)`, `Matomba (${s.interest_rate} %)`)} v={usd(ex.interest)} />
            <Row k={t("Frais de dossier", "Mbongo ya dossier")} v={cdf(ex.feeCdf)} />
            <div className="border-t border-primary-foreground/20 pt-3">
              <Row k={t("Total à rembourser", "Nyonso ya kozongisa")} v={`${usd(ex.total)} + ${cdf(ex.feeCdf)}`} bold />
            </div>
          </dl>
        </div>
      </section>

      <section className="py-10">
        <h2 className="font-display text-2xl font-bold">{t("Votre confiance fait grandir votre limite", "Elikya na yo ekomatisa ndelo na yo")}</h2>
        <p className="mt-1 text-muted-foreground">{t("Chaque prêt remboursé à temps vous fait passer au niveau suivant.", "Nyongo nyonso ozongisi na tango ekomatisa yo na niveau oyo elandi.")}</p>
        <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {LEVELS.map((a, i) => (
            <div key={a} className="rounded-2xl border bg-card p-4 text-center">
              <p className="text-xs font-semibold text-muted-foreground">{t("Niveau", "Niveau")} {i + 1}</p>
              <p className="mt-1 font-display text-2xl font-bold text-primary">{a} $</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [ShieldCheck, t("Identité vérifiée", "Bomoto etalelami"), t("Carte ou passeport + selfie.", "Carte to passeport + selfie.")],
          [Smartphone, "Mobile Money", t("Recevez et remboursez depuis votre téléphone.", "Zwa mpe zongisa na telefone na yo.")],
          [Clock, t(`${s.duration_days} jours`, `Mikolo ${s.duration_days}`), t("Pour rembourser, à votre rythme.", "Mpo na kozongisa ndenge olingi.")],
          [TrendingUp, t("Jusqu'à 200 $", "Kino 200 $"), t("Selon votre historique.", "Engebene lisolo na yo.")],
        ].map(([Icon, title, desc], i) => {
          const I = Icon as typeof ShieldCheck;
          return (
            <div key={i} className="rounded-2xl border bg-card p-5">
              <I className="h-6 w-6 text-primary" />
              <p className="mt-3 font-semibold">{title as string}</p>
              <p className="text-sm text-muted-foreground">{desc as string}</p>
            </div>
          );
        })}
      </section>
    </AppShell>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${bold ? "text-base font-bold" : ""}`}>
      <dt className={bold ? "" : "opacity-80"}>{k}</dt><dd>{v}</dd>
    </div>
  );
}
