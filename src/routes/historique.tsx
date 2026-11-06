import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { getDb } from "@/lib/db";
import { usd } from "@/lib/loan";
import { useMyLoans, fmtDate } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/historique")({
  head: () => seo("Historique des transactions — Flash Pret", "Tous vos prêts, décaissements et remboursements Mobile Money."),
  component: () => <AppShell auth><History /></AppShell>,
});

type Tx = { id: string; kind: string; amount: number; reference: string | null; created_at: string };

function History() {
  const t = useT();
  const { user } = useAuth();
  const { loans } = useMyLoans(user?.id);
  const [txs, setTxs] = useState<Tx[]>([]);
  useEffect(() => {
    if (!user) return;
    getDb().then((db) => db.from("transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }))
      .then(({ data }) => setTxs((data as Tx[]) ?? []));
  }, [user]);

  return (
    <div>
      <PageTitle title={t("Historique", "Lisolo")} />
      <h2 className="mb-2 font-semibold">{t("Transactions Mobile Money", "Ba transactions Mobile Money")}</h2>
      <div className="mb-8 overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground"><tr><th className="p-3">Date</th><th className="p-3">Type</th><th className="p-3">{t("Montant", "Motuya")}</th><th className="p-3">Réf.</th></tr></thead>
          <tbody>
            {txs.length === 0 && <tr><td colSpan={4} className="p-3 text-muted-foreground">{t("Aucune transaction.", "Transaction moko te.")}</td></tr>}
            {txs.map((x) => (
              <tr key={x.id} className="border-t">
                <td className="p-3">{fmtDate(x.created_at)}</td>
                <td className="p-3">{x.kind === "decaissement" ? t("Reçu", "Ozwi") : t("Remboursé", "Ozongisi")}</td>
                <td className={`p-3 font-semibold ${x.kind === "decaissement" ? "text-success" : ""}`}>{x.kind === "decaissement" ? "+" : "−"}{usd(x.amount)}</td>
                <td className="p-3 text-muted-foreground">{x.reference ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="mb-2 font-semibold">{t("Mes prêts", "Ba nyongo na ngai")}</h2>
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground"><tr><th className="p-3">Date</th><th className="p-3">{t("Montant", "Motuya")}</th><th className="p-3">Total</th><th className="p-3">{t("Payé", "Efutami")}</th><th className="p-3">{t("Échéance", "Suka")}</th><th className="p-3">{t("Statut", "Ezalela")}</th></tr></thead>
          <tbody>
            {loans.map((l) => (
              <tr key={l.id} className="border-t">
                <td className="p-3">{fmtDate(l.requested_at)}</td><td className="p-3">{usd(l.amount)}</td>
                <td className="p-3">{usd(Number(l.total_due) + Number(l.late_fee_amount))}</td><td className="p-3">{usd(l.amount_paid)}</td>
                <td className="p-3">{fmtDate(l.due_date)}{l.is_late && <span className="ml-1 text-destructive">⚠</span>}</td><td className="p-3"><StatusBadge status={l.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
