import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { getDb, errMsg } from "@/lib/db";
import { LEVELS, computeLoan, maxAmountForLevel, usd, cdf } from "@/lib/loan";
import { useSettings } from "@/lib/useSettings";
import { useMyLoans } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/demande")({
  head: () => seo("Demande de prêt — Flash Pret", "Choisissez un montant autorisé et voyez le total à rembourser avant de confirmer."),
  component: () => <AppShell auth><Request /></AppShell>,
});

function Request() {
  const t = useT();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const s = useSettings();
  const { active } = useMyLoans(user?.id);
  const max = maxAmountForLevel(profile?.trust_level ?? 1);
  const [amount, setAmount] = useState<number>(5);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!profile) return null;
  const c = computeLoan(amount, s.interest_rate, s.fee_cdf);

  if (profile.verification_status !== "verifie")
    return <Blocked text={t("Vérifiez d'abord votre identité.", "Talelisa liboso bomoto na yo.")} to="/verification" cta={t("Vérifier", "Kotalela")} />;
  if (active)
    return <Blocked text={t("Vous avez déjà un prêt en cours.", "Ozali na nyongo moko.")} to="/tableau-de-bord" cta={t("Voir", "Tala")} />;

  const submit = async () => {
    setBusy(true);
    try {
      const db = await getDb();
      const { error } = await db.rpc("request_loan", { p_amount: amount });
      if (error) throw error;
      toast.success(t("Demande envoyée !", "Losenga etindami !"));
      navigate({ to: "/tableau-de-bord" });
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={t("Demander un prêt", "Senga nyongo")} subtitle={t(`Votre plafond au niveau ${profile.trust_level} : ${max} $`, `Ndelo na yo na niveau ${profile.trust_level} : ${max} $`)} />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {LEVELS.map((a) => {
          const locked = a > max;
          return (
            <button key={a} disabled={locked} onClick={() => setAmount(a)}
              className={`relative rounded-2xl border p-4 font-display text-xl font-bold transition ${amount === a ? "border-primary bg-primary text-primary-foreground" : "bg-card"} ${locked ? "opacity-40" : "hover:border-primary"}`}>
              {a} $
              {locked && <Lock className="absolute right-2 top-2 h-3 w-3" />}
            </button>
          );
        })}
      </div>
      <div className="mt-6 rounded-3xl border bg-card p-6">
        <h2 className="font-semibold">{t("Récapitulatif", "Bokuse")}</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <Line k={t("Capital emprunté", "Mbongo odefi")} v={usd(c.amount)} />
          <Line k={t(`Intérêts (${s.interest_rate} %)`, `Matomba (${s.interest_rate} %)`)} v={usd(c.interest)} />
          <Line k={t("Frais de dossier", "Mbongo ya dossier")} v={cdf(c.feeCdf)} />
          <Line k={t("Durée", "Tango")} v={t(`${s.duration_days} jours`, `Mikolo ${s.duration_days}`)} />
          <div className="border-t pt-2"><Line k={t("Total à rembourser", "Nyonso ya kozongisa")} v={`${usd(c.total)} + ${cdf(c.feeCdf)}`} bold /></div>
        </dl>
        <label className="mt-5 flex items-start gap-2 text-sm">
          <Checkbox checked={ok} onCheckedChange={(v) => setOk(!!v)} className="mt-0.5" />
          <span>{t("J'accepte les ", "Nandimi ")}<Link to="/conditions" className="font-semibold text-primary underline">{t("conditions du prêt", "mibeko ya nyongo")}</Link>.</span>
        </label>
        <Button className="mt-4 w-full" size="lg" disabled={!ok || busy} onClick={submit}>{t("Confirmer la demande", "Kondima losenga")}</Button>
      </div>
    </div>
  );
}

function Line({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return <div className={`flex justify-between ${bold ? "text-base font-bold" : ""}`}><dt className={bold ? "" : "text-muted-foreground"}>{k}</dt><dd>{v}</dd></div>;
}

function Blocked({ text, to, cta }: { text: string; to: "/verification" | "/tableau-de-bord"; cta: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center">
      <p className="mb-4">{text}</p><Button asChild><Link to={to}>{cta}</Link></Button>
    </div>
  );
}
