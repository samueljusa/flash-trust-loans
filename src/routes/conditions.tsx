import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageTitle } from "@/components/AppShell";
import { useT } from "@/lib/i18n";
import { computeLoan, usd, cdf, offeredAmount, scoreProfil } from "@/lib/loan";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/useSettings";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/conditions")({
  head: () => seo("Conditions et calcul du prêt — Flash Pret", "Taux d'intérêt, frais, durée et règles de remboursement de Flash Pret."),
  component: Conditions,
});

function Conditions() {
  const t = useT();
  const s = useSettings();
  const { profile } = useAuth();
  const offre = profile ? offeredAmount(profile.trust_level ?? 1, scoreProfil(profile)) : null;
  const amount = offre ?? 0;
  const c = computeLoan(amount, s.interest_rate, s.fee_cdf);
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <PageTitle title={t("Conditions et calcul du prêt", "Mibeko mpe kotanga nyongo")} />
        <div className="rounded-3xl border bg-card p-6">
          <h2 className="font-semibold">{t("Calculateur", "Calculateur")}</h2>
          {offre ? (
            <>
              <p className="mt-3 text-sm text-muted-foreground">{t("Montant qui vous est proposé", "Mbongo oyo esengami")}</p>
              <span className="mt-2 inline-flex rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground">{cdf(offre)}</span>
              <p className="mt-4 text-sm text-muted-foreground">
                {usd(c.amount)} + {usd(c.interest)} ({s.interest_rate} %) = <b className="text-foreground">{usd(c.total)}</b> + {cdf(c.feeCdf)} {t("de frais", "ya frais")}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">{t("Connectez-vous pour voir le montant qui vous est proposé.", "Kofungola mpo na komona mbongo oyo esengami.")}</p>
          )}
        </div>
        <div className="mt-6 space-y-4 text-sm leading-relaxed">
          <Item title={t("Intérêts", "Matomba")}>{t(`${s.interest_rate} % du capital emprunté, calculés une seule fois et affichés en FC avant confirmation.`, `${s.interest_rate} % ya mbongo odefi, etangami mbala moko mpe emonisami liboso ya kondima.`)}</Item>
          <Item title={t("Frais de dossier", "Mbongo ya dossier")}>{t(`${cdf(s.fee_cdf)} par prêt.`, `${cdf(s.fee_cdf)} na nyongo moko.`)}</Item>
          <Item title={t("Durée", "Tango")}>{t(`${s.duration_days} jours de base, plus 1 jour par niveau de confiance, à partir de la réception de l'argent.`, `Mikolo ${s.duration_days} ya base, + 1 na niveau, banda ozwi mbongo.`)}</Item>
          <Item title={t("Remboursement", "Kozongisa")}>{t("Par Mobile Money, en plusieurs fois ou en totalité, avant la date limite. Indiquez la référence de chaque paiement.", "Na Mobile Money, moke moke to mbala moko, liboso ya mokolo ya suka. Koma référence ya paiement moko na moko.")}</Item>
          <Item title={t("Retards", "Retard")}>{s.late_fee_rate > 0
            ? t(`Une pénalité de ${s.late_fee_rate} % du capital s'applique en cas de retard.`, `Pénalité ya ${s.late_fee_rate} % soki retard.`)
            : t("Un retard fait baisser votre niveau de confiance.", "Retard ekokitisa niveau na yo ya elikya.")}</Item>
          <Item title={t("Niveaux", "Ba niveaux")}>{t("Niveau 1 : 14 000 FC · 2 : 35 000 FC · 3 : 75 000 FC · 4 : 150 000 FC · 5 : 400 000 FC · 6 : 1 000 000 FC. Un remboursement à temps fait monter d'un niveau.", "Niveau 1 : 14 000 FC · 2 : 35 000 FC · 3 : 75 000 FC · 4 : 150 000 FC · 5 : 400 000 FC · 6 : 1 000 000 FC. Kozongisa na tango ekomatisa yo.")}</Item>
          <Item title={t("Éligibilité", "Kondimama")}>{t("Identité vérifiée obligatoire, un seul prêt à la fois, un seul compte par personne.", "Bomoto etalelami, nyongo moko na mbala moko, compte moko na moto.")}</Item>
        </div>
      </div>
    </AppShell>
  );
}

function Item({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-2xl border bg-card p-4"><p className="font-semibold">{title}</p><p className="mt-1 text-muted-foreground">{children}</p></div>;
}
