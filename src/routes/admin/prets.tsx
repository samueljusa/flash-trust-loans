import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { getDb, errMsg } from "@/lib/db";
import { usd, cdf } from "@/lib/loan";
import { fmtDate, remaining, type Loan, type Repayment } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/prets")({
  head: () => seo("Gestion des prêts — Flash Pret", "Valider, décaisser et suivre les prêts et remboursements."),
  component: () => <AppShell admin><Loans /></AppShell>,
});

type P = { id: string; first_name: string; last_name: string; phone: string | null; mobile_money_number: string | null; trust_level: number };
const FILTERS = ["tous", "en_attente", "approuve", "decaisse", "rembourse", "refuse"] as const;

function Loans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [reps, setReps] = useState<Repayment[]>([]);
  const [people, setPeople] = useState<Record<string, P>>({});
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("tous");

  const load = useCallback(async () => {
    const db = await getDb();
    const [l, r, p] = await Promise.all([
      db.from("loans").select("*").order("requested_at", { ascending: false }),
      db.from("repayments").select("*").eq("status", "en_attente").order("created_at"),
      db.from("profiles").select("id, first_name, last_name, phone, mobile_money_number, trust_level"),
    ]);
    setLoans((l.data as Loan[]) ?? []); setReps((r.data as Repayment[]) ?? []);
    setPeople(Object.fromEntries(((p.data as P[]) ?? []).map((x) => [x.id, x])));
  }, []);
  useEffect(() => { load(); }, [load]);

  const call = async (fn: string, args: Record<string, unknown>, ok: string) => {
    try {
      const db = await getDb();
      const { data, error } = await db.rpc(fn, args);
      if (error) throw error;
      toast.success(typeof data === "number" ? `${ok} (${data})` : ok); load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const shown = filter === "tous" ? loans : loans.filter((l) => l.status === filter);
  const name = (id: string) => (people[id] ? `${people[id].first_name} ${people[id].last_name}` : "—");

  return (
    <div>
      <PageTitle title="Gestion des prêts" />
      <h2 className="mb-3 font-display text-xl font-bold">Remboursements à confirmer ({reps.length})</h2>
      <p className="mb-3 text-sm text-muted-foreground">Vérifiez la réception sur votre compte Mobile Money avant de confirmer.</p>
      <div className="mb-8 space-y-2">
        {reps.length === 0 && <p className="text-sm text-muted-foreground">Aucun.</p>}
        {reps.map((r) => {
          const l = loans.find((x) => x.id === r.loan_id);
          return (
            <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4 text-sm">
              <span className="flex-1"><b>{name(r.user_id)}</b> · {usd(r.amount)} · réf. <b>{r.reference}</b> · {fmtDate(r.created_at)}</span>
              <Button size="sm" onClick={() => call("admin_confirm_repayment", { p_rep: r.id, p_ok: true, p_fee_paid: false }, "Confirmé")}>Confirmer</Button>
              {l && !l.fee_paid && <Button size="sm" variant="secondary" onClick={() => call("admin_confirm_repayment", { p_rep: r.id, p_ok: true, p_fee_paid: true }, "Confirmé avec frais")}>Confirmer + frais {cdf(l.fee_cdf)} reçus</Button>}
              <Button size="sm" variant="destructive" onClick={() => call("admin_confirm_repayment", { p_rep: r.id, p_ok: false, p_fee_paid: false }, "Rejeté")}>Non reçu</Button>
            </div>
          );
        })}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full border px-3 py-1 text-sm ${filter === f ? "bg-primary text-primary-foreground" : ""}`}>{f.replace("_", " ")}</button>
        ))}
        <Button size="sm" variant="outline" className="ml-auto" onClick={() => call("admin_apply_late_fees", {}, "Retards mis à jour")}>Détecter les retards</Button>
      </div>
      <div className="space-y-3">
        {shown.map((l) => {
          const p = people[l.user_id];
          return (
            <div key={l.id} className="rounded-2xl border bg-card p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-base">{name(l.user_id)}</b>
                <span className="text-muted-foreground">niveau {p?.trust_level} · MM {p?.mobile_money_number ?? p?.phone}</span>
                <span className="ml-auto"><StatusBadge status={l.status} /></span>
              </div>
              <p className="mt-2">
                Capital <b>{usd(l.amount)}</b> · Intérêts {usd(l.interest_amount)} ({l.interest_rate} %) · Frais {cdf(l.fee_cdf)} {l.fee_paid ? "✓" : ""}
                {Number(l.late_fee_amount) > 0 && <> · Pénalité {usd(l.late_fee_amount)}</>}
              </p>
              <p className="text-muted-foreground">
                Demandé {fmtDate(l.requested_at)} · Échéance {fmtDate(l.due_date)} · Payé {usd(l.amount_paid)} · Reste {usd(remaining(l))}
                {l.is_late && <span className="ml-1 font-semibold text-destructive">EN RETARD</span>}
              </p>
              {l.status === "en_attente" && (
                <div className="mt-3 flex gap-2">
                  <Button size="sm" onClick={() => call("admin_decide_loan", { p_loan: l.id, p_ok: true, p_note: null }, "Prêt accepté")}>Accepter</Button>
                  <Button size="sm" variant="destructive" onClick={() => {
                    const note = window.prompt("Motif du refus ?") ?? "";
                    call("admin_decide_loan", { p_loan: l.id, p_ok: false, p_note: note.slice(0, 200) }, "Prêt refusé");
                  }}>Refuser</Button>
                </div>
              )}
              {l.status === "approuve" && (
                <Button size="sm" className="mt-3" onClick={() => {
                  const ref = window.prompt(`Envoyez ${usd(l.amount)} par Mobile Money au ${p?.mobile_money_number ?? p?.phone}, puis saisissez la référence de l'envoi :`);
                  if (ref && ref.trim().length >= 3) call("admin_disburse", { p_loan: l.id, p_reference: ref.trim().slice(0, 60) }, "Décaissement enregistré");
                }}>Marquer comme envoyé</Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
