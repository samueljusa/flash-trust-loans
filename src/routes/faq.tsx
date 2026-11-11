import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Faq } from "@/components/site/Faq";
import { Reveal } from "@/components/motion";
import { useT } from "@/lib/i18n";
import { useSettings } from "@/lib/useSettings";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/faq")({
  head: () => seo("Questions fréquentes — Flash Pret", "Tout savoir sur les prêts Flash Pret : montants, coûts, Mobile Money, remboursement et sécurité."),
  component: FaqPage,
});

function FaqPage() {
  const t = useT();
  const s = useSettings();
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <PageTitle eyebrow="FAQ" title={t("Questions fréquentes", "Mituna oyo etunamaka mingi")} subtitle={t("Les réponses claires à ce que vous vous demandez avant d'emprunter.", "Biyano ya polele liboso ya kodefa.")} />
        <Reveal><Faq s={s} /></Reveal>
        <Reveal className="mt-10 rounded-3xl bg-ink p-8 text-center text-ink-foreground">
          <p className="text-xl font-semibold">{t("Prêt à commencer ?", "Olengeli kobanda ?")}</p>
          <p className="mt-1 text-ink-muted">{t("Créez votre compte en deux minutes.", "Sala compte na yo na minuti mibale.")}</p>
          <Button size="lg" className="mt-5" asChild><Link to="/inscription">{t("Ouvrir un compte", "Komikomisa")}</Link></Button>
        </Reveal>
      </div>
    </AppShell>
  );
}
