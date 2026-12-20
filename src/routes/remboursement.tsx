import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, RefreshCw, Smartphone, CheckCircle2 } from "lucide-react";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { HoldButton } from "@/components/ui/hold-button";
import { Magnetic } from "@/components/ui/magnetic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { getDb, errMsg } from "@/lib/db";
import { cdf, MIN_REPAYMENT_CDF } from "@/lib/loan";
import { useMyLoans, remaining, fmtDate } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/remboursement")({
  head: () => seo("Remboursement — Flash Pret", "Remboursez votre prêt par Mobile Money en RDC (Orange Money, Airtel Money) via flasshpay."),
  component: () => <AppShell auth><Repay /></AppShell>,
});

type Provider = "orange" | "airtel" | "vodacom";

function Repay() {
  const t = useT();
  const { user, profile } = useAuth();
  const { active, repayments, reload } = useMyLoans(user?.id);
  const [provider, setProvider] = useState<Provider>("orange");
  const [mobile, setMobile] = useState((profile as any)?.mm_number ?? profile?.phone ?? "");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastRef, setLastRef] = useState<string | null>(null);

  if (!active || active.status !== "decaisse")
    return (
      <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center">
        <p className="mb-4">{t("Aucun prêt à rembourser.", "Nyongo ya kozongisa ezali te.")}</p>
        <Button asChild><Link to="/tableau-de-bord">{t("Tableau de bord", "Etando")}</Link></Button>
      </div>
    );

  const rest = remaining(active);
  const pending = repayments.filter((r) => r.loan_id === active.id);
  const half = Math.max(MIN_REPAYMENT_CDF, Math.round(rest / 2));

  const payDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (provider === "vodacom") {
      toast.error(t("Vodacom M-Pesa est bientôt disponible.", "Vodacom M-Pesa ekoya kala te."));
      return;
    }
    const a = Math.round(Number(amount.replace(/[^\d]/g, "")));
    if (!(a >= MIN_REPAYMENT_CDF) || a > rest + 1) {
      toast.error(t(`Montant invalide (minimum ${cdf(MIN_REPAYMENT_CDF)}).`, `Motuya ebongi te (minimum ${cdf(MIN_REPAYMENT_CDF)}).`));
      return;
    }
    if (!mobile.trim()) {
      toast.error(t("Indiquez votre numéro Mobile Money.", "Koma numéro Mobile Money na yo."));
      return;
    }
    setBusy(true);
    try {
      const db = await getDb();
      const { data: sessionData } = await db.auth.getSession();
      const token = sessionData.session?.access_token ?? "";
      const res = await fetch("/api/flasshpay/payer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          loanId: active.id,
          amount: a,
          provider,
          mobile: mobile.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string; reference?: string };
      if (!res.ok) throw new Error(json.error || "Erreur paiement");
      setLastRef(json.reference ?? null);
      toast.success(t("Demande envoyée sur votre téléphone ! Validez avec votre code PIN Mobile Money.", "Valider na telefone na yo na code PIN Mobile Money."));
      setAmount("");
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const checkStatus = async (ref: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/flasshpay/statut?ref=${encodeURIComponent(ref)}`);
      const json = (await res.json()) as { status?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Erreur");
      if (json.status === "successful") {
        toast.success(t("Paiement confirmé !", "Paiement endimami !"));
        setLastRef(null);
        reload();
      } else {
        toast.info(t(`Statut actuel : ${json.status}`, `Statut : ${json.status}`));
      }
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={t("Rembourser", "Kozongisa")} subtitle={t("Paiement direct Mobile Money (RDC) — 0 FC de frais ajoutés pour vous.", "Paiement direct na Mobile Money (RDC).")} />

      <div className="rounded-3xl bg-primary p-6 text-primary-foreground">
        <p className="text-sm opacity-80">{t("Reste à payer", "Etikali kofuta")}</p>
        <p className="tabular font-display text-4xl font-extrabold">{cdf(rest)}</p>
        {!active.fee_paid && <p className="text-sm">+ {cdf(active.fee_cdf)} {t("de frais de dossier", "ya frais ya dossier")}</p>}
        <p className="mt-2 text-sm">{t("Date limite :", "Mokolo ya suka :")} <b>{fmtDate(active.due_date)}</b></p>
      </div>

      <form onSubmit={payDirect} className="mt-6 space-y-5 rounded-3xl border bg-card p-6">
        <div>
          <Label className="mb-2 block">{t("1. Choisissez votre opérateur (RDC)", "1. Pona opérateur na yo (RDC)")}</Label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setProvider("orange")}
              className={`rounded-2xl border p-3.5 text-left transition ${provider === "orange" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary"}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">Orange Money</span>
                {provider === "orange" && <CheckCircle2 className="h-4 w-4 text-primary" />}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{t("Instantané", "Noki")}</p>
            </button>

            <button
              type="button"
              onClick={() => setProvider("airtel")}
              className={`rounded-2xl border p-3.5 text-left transition ${provider === "airtel" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary"}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">Airtel Money</span>
                {provider === "airtel" && <CheckCircle2 className="h-4 w-4 text-primary" />}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{t("Instantané", "Noki")}</p>
            </button>

            <button
              type="button"
              disabled
              className="rounded-2xl border border-dashed bg-secondary/40 p-3.5 text-left opacity-65 cursor-not-allowed"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-sm">Vodacom M-Pesa</span>
              </div>
              <p className="mt-1 text-[11px] font-semibold text-amber-600">{t("Bientôt disponible", "Ekoya kala te")}</p>
            </button>
          </div>
        </div>

        <div>
          <Label>{t("2. Numéro Mobile Money", "2. Numéro Mobile Money")}</Label>
          <div className="relative mt-1">
            <Smartphone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Ex : 0820000000" required />
          </div>
        </div>

        <div>
          <Label>{t("3. Montant à rembourser (FC)", "3. Motuya ya kozongisa (FC)")}</Label>
          <div className="mt-1 flex flex-wrap gap-2">
            <Input
              className="flex-1 min-w-[160px]"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Min. ${MIN_REPAYMENT_CDF} FC`}
              required
            />
            {rest > MIN_REPAYMENT_CDF * 2 && (
              <Button type="button" variant="outline" onClick={() => setAmount(String(half))}>
                50 % ({cdf(half)})
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => setAmount(String(Math.round(rest)))}>
              {t("Tout payer", "Futa nyonso")}
            </Button>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {t("Vous payez exactement le montant affiché (frais de passerelle pris en charge par Flash Pret). Paiement total ou par tranches.", "Okoki kofuta moke moke. Notification push ekoyebisa yo.")}
          </p>
        </div>

        <Magnetic><HoldButton disabled={busy} className="w-full h-11 rounded-md bg-primary text-primary-foreground font-medium disabled:opacity-60">
          <ShieldCheck className="h-4 w-4" />
          {busy ? t("Envoi en cours...", "Ezali kotinda...") : t("Maintenez pour payer via Mobile Money", "Kobatela mpo na kofuta")}
        </HoldButton></Magnetic>

        {lastRef && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-secondary/50 p-3 text-xs">
            <span>{t("Paiement en attente de validation :", "Ezali kozela validation :")} <b>{lastRef}</b></span>
            <Button type="button" size="sm" variant="outline" onClick={() => checkStatus(lastRef)} disabled={busy}>
              <RefreshCw className="h-3.5 w-3.5" /> {t("Vérifier", "Talela")}
            </Button>
          </div>
        )}
      </form>

      {pending.length > 0 && (
        <div className="mt-6 rounded-2xl border bg-card p-5">
          <h2 className="mb-2 font-semibold">{t("Paiements de ce prêt", "Ba paiements ya nyongo oyo")}</h2>
          <ul className="divide-y text-sm">
            {pending.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <span>{cdf(r.amount)} · {r.reference} · {fmtDate(r.created_at)}</span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
