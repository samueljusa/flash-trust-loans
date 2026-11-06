import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { getDb, errMsg } from "@/lib/db";
import { usd, cdf } from "@/lib/loan";
import { useMyLoans, remaining, fmtDate } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/remboursement")({
  head: () => seo("Remboursement — Flash Pret", "Remboursez votre prêt par Mobile Money, en partie ou en totalité."),
  component: () => <AppShell auth><Repay /></AppShell>,
});

function Repay() {
  const t = useT();
  const { user } = useAuth();
  const { active, repayments, reload } = useMyLoans(user?.id);
  const [amount, setAmount] = useState("");
  const [ref, setRef] = useState("");
  const [busy, setBusy] = useState(false);

  if (!active || active.status !== "decaisse")
    return (
      <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center">
        <p className="mb-4">{t("Aucun prêt à rembourser.", "Nyongo ya kozongisa ezali te.")}</p>
        <Button asChild><Link to="/tableau-de-bord">{t("Tableau de bord", "Etando")}</Link></Button>
      </div>
    );

  const rest = remaining(active);
  const pending = repayments.filter((r) => r.loan_id === active.id);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = Number(amount.replace(",", "."));
    if (!(a > 0) || a > rest + 0.001) { toast.error(t("Montant invalide", "Motuya ebongi te")); return; }
    setBusy(true);
    try {
      const db = await getDb();
      const { error } = await db.rpc("declare_repayment", { p_loan: active.id, p_amount: a, p_reference: ref });
      if (error) throw error;
      toast.success(t("Paiement déclaré. Il sera confirmé après vérification.", "Paiement eyebisami. Ekondimama sima ya kotala."));
      setAmount(""); setRef(""); reload();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={t("Rembourser", "Kozongisa")} />
      <div className="rounded-3xl bg-primary p-6 text-primary-foreground">
        <p className="text-sm opacity-80">{t("Reste à payer", "Etikali kofuta")}</p>
        <p className="font-display text-4xl font-extrabold">{usd(rest)}</p>
        {!active.fee_paid && <p className="text-sm">+ {cdf(active.fee_cdf)} {t("de frais de dossier", "ya frais ya dossier")}</p>}
        <p className="mt-2 text-sm">{t("Date limite :", "Mokolo ya suka :")} <b>{fmtDate(active.due_date)}</b></p>
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-3xl border bg-card p-6">
        <p className="text-sm text-muted-foreground">{t("1. Envoyez le montant par Mobile Money au numéro Flash Pret. 2. Indiquez ici le montant et la référence de la transaction.", "1. Tinda mbongo na Mobile Money na numéro ya Flash Pret. 2. Koma awa motuya mpe référence ya transaction.")}</p>
        <div>
          <Label>{t("Montant ($)", "Motuya ($)")}</Label>
          <div className="flex gap-2">
            <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            <Button type="button" variant="outline" onClick={() => setAmount(rest.toFixed(2))}>{t("Tout payer", "Futa nyonso")}</Button>
          </div>
        </div>
        <div><Label>{t("Référence Mobile Money", "Référence Mobile Money")}</Label><Input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={60} required /></div>
        <Button className="w-full" disabled={busy}>{t("Déclarer le paiement", "Yebisa paiement")}</Button>
      </form>
      {pending.length > 0 && (
        <div className="mt-6 rounded-2xl border bg-card p-5">
          <h2 className="mb-2 font-semibold">{t("Paiements de ce prêt", "Ba paiements ya nyongo oyo")}</h2>
          <ul className="divide-y text-sm">
            {pending.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <span>{usd(r.amount)} · {r.reference} · {fmtDate(r.created_at)}</span><StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
