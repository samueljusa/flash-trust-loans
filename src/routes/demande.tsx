import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Lock, ChevronDown, FileText, PenLine } from "lucide-react";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SignaturePad } from "@/components/SignaturePad";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { PushGate } from "@/components/PushGate";
import { Skeleton } from "@/components/ui/skeleton";
import { pushEnabledFor } from "@/lib/push";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { getDb, errMsg } from "@/lib/db";
import { LEVELS, computeLoan, maxAmountForLevel, usd, cdf } from "@/lib/loan";
import { useSettings } from "@/lib/useSettings";
import { useMyLoans } from "@/lib/useLoans";
import { CONTRACT_VERSION, CONTRACT_TITLE, CONTRACT_PREAMBLE, CONTRACT_CLAUSES, CONTRACT_CLOSING } from "@/lib/contract";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/demande")({
  head: () => seo("Demande de prêt — Flash Pret", "Choisissez un montant autorisé, lisez le contrat et signez avant de confirmer."),
  component: () => <AppShell auth><Request /></AppShell>,
});

function Request() {
  const t = useT();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const s = useSettings();
  const { active } = useMyLoans(user?.id);
  const max = maxAmountForLevel(profile?.trust_level ?? 1);
  const [amount, setAmount] = useState<number>(LEVELS[0]);
  const [etape, setEtape] = useState<"recap" | "signature">("recap");
  const [ok, setOk] = useState(false);
  const [word, setWord] = useState("");
  const [sig, setSig] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [pushOk, setPushOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!user) return;
    pushEnabledFor(user.id).then(setPushOk).catch(() => setPushOk(false));
  }, [user?.id]);
  if (!profile || !user) return null;
  const c = computeLoan(amount, s.interest_rate, s.fee_cdf);
  const days = s.duration_days + profile.trust_level;

  if (profile.verification_status !== "verifie")
    return <Blocked text={t("Vérifiez d'abord votre identité.", "Talelisa liboso bomoto na yo.")} to="/verification" cta={t("Vérifier", "Kotalela")} />;
  if (pushOk === null) return <div className="mx-auto max-w-xl"><Skeleton className="h-64 w-full rounded-3xl" /></div>;
  if (!pushOk)
    return <PushGate userId={user.id} onEnabled={() => setPushOk(true)} />;
  if (active)
    return <Blocked text={t("Vous avez déjà un prêt en cours.", "Ozali na nyongo moko.")} to="/tableau-de-bord" cta={t("Voir", "Tala")} />;

  const wordOk = word.trim().toUpperCase() === "OK";
  const canSubmit = ok && !!sig && wordOk && !busy;

  const submit = async () => {
    if (!sig) { toast.error(t("Signez dans le cadre prévu.", "Kobota na esika.")); return; }
    if (!wordOk) { toast.error(t("Écrivez « OK » pour confirmer.", "Koma « OK » mpo na kondima.")); return; }
    setBusy(true);
    try {
      const db = await getDb();
      const sigPath = `${user.id}/signature-${Date.now()}.png`;
      const up = await db.storage.from("identite").upload(sigPath, sig, { contentType: "image/png" });
      if (up.error) throw up.error;
      const { data: loanId, error } = await db.rpc("request_loan", { p_amount: amount });
      if (error) throw error;
      const { error: cErr } = await db.from("loan_contracts").insert({
        loan_id: loanId as string, user_id: user.id, contract_version: CONTRACT_VERSION, signature_path: sigPath, typed_word: "OK",
      });
      if (cErr) throw cErr;
      toast.success(t("Demande envoyée !", "Losenga etindami !"));
      navigate({ to: "/tableau-de-bord" });
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Reveal className="mx-auto max-w-2xl">
      <PageTitle title={t("Demander un prêt", "Senga nyongo")} subtitle={t(`Votre plafond au niveau ${profile.trust_level} : ${cdf(max)}`, `Ndelo na yo na niveau ${profile.trust_level} : ${max} $`)} />

      <Stagger className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {LEVELS.map((a) => {
          const locked = a > max;
          return (
            <StaggerItem key={a}><button disabled={locked} onClick={() => setAmount(a)}
              className={`relative rounded-2xl border p-4 font-display text-xl font-bold transition ${amount === a ? "border-primary bg-primary text-primary-foreground" : "bg-card"} ${locked ? "opacity-40" : "hover:border-primary"}`}>
              {cdf(a)}
              {locked && <Lock className="absolute right-2 top-2 h-3 w-3" />}
            </button></StaggerItem>
          );
        })}
      </Stagger>

      <div className="mt-6 rounded-3xl border bg-card p-6">
        <h2 className="font-semibold">{t("Récapitulatif", "Bokuse")}</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <Line k={t("Capital emprunté", "Mbongo odefi")} v={cdf(c.amount)} />
          <Line k={t("Intérêt", "Matomba")} v={cdf(c.interest)} />
          <Line k={t("Frais de dossier", "Mbongo ya dossier")} v={cdf(c.feeCdf)} />
          <Line k={t("Durée", "Tango")} v={t(`${days} jours`, `Mikolo ${days}`)} />
          <div className="border-t pt-2"><Line k={t("Montant à recevoir", "Mbongo ekozwa")} v={cdf(amount)} bold />
          <Line k={t("Montant à rembourser", "Mbongo esengeli kozongisa")} v={`${cdf(c.total)} + ${cdf(c.feeCdf)} de frais`} bold /></div>
        </dl>
      </div>

      <div className="mt-6 rounded-3xl border bg-card p-6">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-5 w-5 text-primary" />
          <div>
            <h2 className="font-semibold">{CONTRACT_TITLE}</h2>
            <p className="text-xs text-muted-foreground">{t(`Version ${CONTRACT_VERSION}`, `Version ${CONTRACT_VERSION}`)}</p>
          </div>
        </div>
        {etape === "recap" && (
          <div className="mt-6 rounded-3xl border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">{t("Montant à recevoir", "Mbongo ekozwa")}</p>
            <p className="tabular mt-1 text-4xl font-bold">{cdf(amount)}</p>
            <p className="mt-4 text-sm text-muted-foreground">{t("Montant à rembourser", "Mbongo esengeli kozongisa")}</p>
            <p className="tabular mt-1 text-2xl font-semibold">{cdf(c.total)}</p>
            <p className="mt-4 inline-flex rounded-full bg-warning/15 px-3 py-1 text-sm font-medium">{t("Statut : En attente", "Statut : Ezali kotalela")}</p>
            <Button className="mt-6 w-full" size="lg" onClick={() => setEtape("signature")}>{t("Continuer vers la signature", "Kokoba na elikia")}</Button>
          </div>
        )}
        {etape === "signature" && (<>
        <details className="group mt-4 rounded-2xl border">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 text-sm font-semibold">
            {t("Lire le contrat complet", "Tala contrat mobimba")}
            <ChevronDown className="h-4 w-4 text-muted-foreground transition group-open:rotate-180" />
          </summary>
          <div className="max-h-96 space-y-4 overflow-y-auto border-t p-4 text-sm leading-relaxed">
            <p className="text-muted-foreground">{CONTRACT_PREAMBLE}</p>
            {CONTRACT_CLAUSES.map((cl) => (
              <section key={cl.title}>
                <h3 className="font-semibold">{cl.title}</h3>
                {cl.body.map((p, i) => <p key={i} className="mt-1 text-muted-foreground">{p}</p>)}
              </section>
            ))}
            <p className="font-medium">{CONTRACT_CLOSING}</p>
          </div>
        </details>

        <div className="mt-6 space-y-5">
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={ok} onCheckedChange={(v) => setOk(!!v)} className="mt-0.5" />
            <span>{t("J'ai lu le contrat, je comprends les frais, la durée et les pénalités de retard, et je l'accepte.", "Namati contrat, nayebi frais, mikolo mpe penalite, nandimi.")}</span>
          </label>

          <div className="space-y-2">
            <Label className="flex items-center gap-2"><PenLine className="h-4 w-4" />{t("Votre signature", "Nkombo na yo")}</Label>
            <SignaturePad onChange={setSig} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ok-word">{t("Écrivez OK pour confirmer", "Komá OK mpo na kondima")}</Label>
            <Input id="ok-word" value={word} onChange={(e) => setWord(e.target.value)} placeholder="OK" maxLength={4} autoComplete="off" />
          </div>
        </div>

        <Button className="mt-6 w-full" size="lg" disabled={!canSubmit} onClick={submit}>
          {busy ? t("Envoi…", "Ezali kotinda…") : t("Signer et confirmer la demande", "Kobota mpe kondima losenga")}
        </Button>
        </>)}
        {!canSubmit && <p className="mt-2 text-center text-xs text-muted-foreground">{t("Cochez la case, signez et écrivez OK pour continuer.", "Kobota, kotia OK mpo na kokoba.")}</p>}
      </div>
    </Reveal>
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
