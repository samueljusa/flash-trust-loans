import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Printer, ArrowLeft } from "lucide-react";
import { AppShell, Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/motion";
import { getDb, errMsg } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { usd, cdf } from "@/lib/loan";
import { seo } from "@/lib/seo";
import { ContratPret } from "@/components/ContratPret";
import { CONTRACT_VERSION } from "@/lib/contract";
import { afficherRdc } from "@/lib/numeros";

export const Route = createFileRoute("/recu/$id")({
  head: () => seo("Reçu de prêt — Flash Pret", "Reçu officiel de votre prêt Flash Pret."),
  component: () => <AppShell auth><Receipt /></AppShell>,
});

type Loan = {
  id: string; amount: number; interest_amount: number; fee_cdf: number; fee_paid: boolean;
  total_due: number; amount_paid: number; late_fee_amount: number; is_late: boolean;
  duration_days: number; status: string; requested_at: string; disbursed_at: string | null;
  due_date: string | null; repaid_at: string | null; payout_reference: string | null;
  payout_number?: string | null; late_fee_rate?: number | null; contrat_version?: string | null; contrat_accepte_le?: string | null;
};
type Repayment = { id: string; amount: number; reference: string; confirmed_at: string | null };

const fmtDate = (d: string | null | undefined, _lang: "fr") =>
  d ? new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "—";

function Receipt() {
  const t = useT();
  const lang = "fr" as const;
  const { id } = Route.useParams();
  const { user, profile } = useAuth();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [reps, setReps] = useState<Repayment[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const db = await getDb();
        await db.rpc("mes_penalites");
        const { data: l, error: e1 } = await db.from("loans").select("*").eq("id", id).maybeSingle();
        if (e1) throw e1;
        if (!l) { setError(t("Reçu introuvable.", "Recu ezali te.")); return; }
        setLoan(l as Loan);
        const { data: r } = await db.from("repayments").select("id, amount, reference, confirmed_at").eq("loan_id", id).eq("status", "confirme").order("confirmed_at");
        setReps((r ?? []) as Repayment[]);
      } catch (e) { setError(errMsg(e)); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.id]);

  if (error) return <p className="text-center text-muted-foreground">{error}</p>;
  if (!loan) return <div className="mx-auto max-w-2xl space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-96 w-full rounded-3xl" /></div>;

  const num = `FP-${loan.id.slice(0, 8).toUpperCase()}`;
  const totalDu = Number(loan.total_due) + Number(loan.fee_cdf) + Number(loan.late_fee_amount);
  // Frais encaissés à part par l'administrateur : ils ne font plus partie du reste à payer.
  const remaining = Math.max(0, totalDu - (loan.fee_paid ? Number(loan.fee_cdf) : 0) - Number(loan.amount_paid));
  const settled = loan.status === "rembourse" || remaining <= 0.001;

  return (
    <Reveal className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link to="/historique" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />{t("Retour", "Sima")}</Link>
        <Button size="sm" onClick={() => window.print()}><Printer />{t("Imprimer / PDF", "Bimisa / PDF")}</Button>
      </div>

      <article className="rounded-3xl border bg-card p-6 sm:p-10 print:rounded-none print:border-0 print:shadow-none">
        <header className="flex items-start justify-between gap-4 border-b pb-6">
          <Logo />
          <div className="text-right text-sm">
            <p className="font-semibold">{t("Reçu de prêt", "Recu ya nyongo")}</p>
            <p className="tabular text-muted-foreground">N° {num}</p>
            <p className="text-muted-foreground">{fmtDate(loan.disbursed_at ?? loan.requested_at, lang)}</p>
          </div>
        </header>

        <section className="grid gap-6 py-6 sm:grid-cols-2">
          <Block label={t("Capital versé", "Mbongo oyo epesami")} value={usd(loan.amount)} />
          <Block label={t("Intérêts", "Matomba")} value={usd(loan.interest_amount)} />
          <Block label={t("Frais de dossier", "Frais ya dossier")} value={cdf(loan.fee_cdf)} hint={loan.fee_paid ? t("Payés", "Efuti") : t("À régler", "Esengeli kofuta")} />
          <Block label={t("Durée", "Tango")} value={t(`${loan.duration_days} jours`, `Mikolo ${loan.duration_days}`)} />
          <Block label={t("Date d'échéance", "Mokolo ya kozonga")} value={fmtDate(loan.due_date, lang)} />
          <Block label={t("Référence de versement", "Référence ya kopesa")} value={loan.payout_reference ?? "—"} mono />
        </section>

        <section className="rounded-2xl bg-secondary/60 p-5">
          <h2 className="text-sm font-semibold">{t("Remboursements", "Kozongisa")}</h2>
          {reps.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">{t("Aucun remboursement confirmé pour le moment.", "Kozongisa moko te tii sikoyo.")}</p>
          ) : (
            <ul className="mt-3 divide-y text-sm">
              {reps.map((r) => (
                <li key={r.id} className="flex justify-between py-2">
                  <span className="tabular text-muted-foreground">{fmtDate(r.confirmed_at, lang)} · {r.reference}</span>
                  <span className="tabular font-medium">{usd(r.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 grid grid-cols-2 gap-4 border-t pt-4 text-sm">
            <div><p className="text-muted-foreground">{t("Total dû, frais compris", "Nyonso ya kofuta")}</p><p className="tabular font-semibold">{usd(totalDu)}</p></div>
            <div><p className="text-muted-foreground">{t("Reste à payer", "Eloko ekoya")}</p><p className="tabular font-semibold">{settled ? t("Soldé", "Esilí") : usd(remaining)}</p></div>
          </div>
          {loan.is_late && Number(loan.late_fee_amount) > 0 && (
            <p className="mt-3 text-xs text-destructive">{t(`Retard : pénalité de ${usd(loan.late_fee_amount)} appliquée.`, `Retard : penalite ${usd(loan.late_fee_amount)}.`)}</p>
          )}
        </section>

        {loan.contrat_version === CONTRACT_VERSION && (
          <details className="mt-6 rounded-2xl border p-5 print:hidden">
            <summary className="cursor-pointer text-sm font-semibold">Contrat accepté le {fmtDate(loan.contrat_accepte_le, lang)}</summary>
            <div className="mt-4 border-t pt-4">
              <ContratPret version={loan.contrat_version} termes={{
                emprunteur: `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() || "le titulaire du compte", montant: Number(loan.amount), interets: Number(loan.interest_amount),
                frais: Number(loan.fee_cdf), dureeJours: loan.duration_days, penalitePct: Number(loan.late_fee_rate ?? 0), numero: afficherRdc(loan.payout_number),
                echeance: loan.due_date ? fmtDate(loan.due_date, lang) : null,
              }} />
            </div>
          </details>
        )}

        <footer className="mt-8 border-t pt-4 text-center text-xs text-muted-foreground">
          {t("Ce reçu est généré électroniquement par Flash Pret. Il fait foi jusqu'à preuve contraire.", "Recu oyo ezali elektronik. Esengeli kozala na bokasi.")}
        </footer>
      </article>
    </Reveal>
  );
}

function Block({ label, value, hint, mono }: { label: string; value: string; hint?: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 font-semibold ${mono ? "font-mono text-sm" : "tabular text-lg"}`}>{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
