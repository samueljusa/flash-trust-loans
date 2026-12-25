import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { cdf } from "@/lib/loan";
import { fmtDate, useMyLoans, type Loan } from "@/lib/useLoans";
import { seo } from "@/lib/seo";
import { afficherRdc } from "@/lib/numeros";

export const Route = createFileRoute("/historique")({
  head: () => seo("Historique & Reçus — Flash Pret", "Consultez toutes vos demandes et reçus en FC."),
  component: HistoryPage,
});

function meta(status: string) {
  if (status === "decaisse") return { title: "Argent envoyé", badge: "Envoyé", cls: "bg-emerald-500/15 text-emerald-700" };
  if (status === "approuve") return { title: "Versement en cours", badge: "Versement en cours", cls: "bg-blue-500/15 text-blue-700" };
  if (status === "en_attente") return { title: "Demande en vérification", badge: "En attente", cls: "bg-amber-500/15 text-amber-700" };
  if (status === "rembourse") return { title: "Prêt remboursé", badge: "Soldé", cls: "bg-slate-200 text-slate-700" };
  return { title: "Demande refusée", badge: "Refusé", cls: "bg-red-500/15 text-red-700" };
}

function HistoryPage() {
  const { user, profile } = useAuth();
  const { loans, loading } = useMyLoans(user?.id);
  const [selected, setSelected] = useState<Loan | null>(null);

  return (
    <AppShell>
      <div className="rounded-[28px] border border-white/85 bg-white/90 p-5 shadow-sm backdrop-blur-xl">
        <h1 className="mb-4 text-xl font-extrabold tracking-tight text-slate-900">Historique &amp; Reçus</h1>
        {loading ? (
          <p className="text-xs text-slate-500">Chargement…</p>
        ) : loans.length === 0 ? (
          <p className="text-xs text-slate-500">Aucune opération pour le moment.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {loans.map((l) => {
              const m = meta(l.status);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelected(l)}
                  className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:opacity-80"
                >
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">{m.title}</p>
                    <p className="mt-0.5 flex items-center gap-0.5 text-xs text-slate-500">
                      {fmtDate(l.requested_at)} · Voir détails <ChevronRight className="h-3 w-3" />
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-slate-900">{cdf(l.amount)}</p>
                    <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${m.cls}`}>
                      {m.badge}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-3 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md rounded-[30px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Détail de l&apos;opération</h3>
              <button type="button" onClick={() => setSelected(null)} className="rounded-full bg-slate-100 p-1.5 text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 border-y border-slate-100 py-4 text-xs">
              <div className="flex justify-between"><span className="text-slate-500">Libellé</span><b className="text-slate-900">{meta(selected.status).title}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Date</span><b className="text-slate-900">{fmtDate(selected.requested_at)}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Client</span><b className="text-slate-900">{profile?.first_name || "Client"}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Numéro de versement</span><b className="text-slate-900">{afficherRdc(selected.payout_number || profile?.mobile_money_number || profile?.phone)}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Frais client</span><b className="text-emerald-600">0 FC</b></div>
              <div className="flex justify-between text-sm"><span className="font-bold text-slate-900">Montant</span><b className="font-extrabold text-slate-900">{cdf(selected.amount)}</b></div>
            </div>
            <div className="mt-4 flex justify-center">
              <Link to="/recu/$id" params={{ id: selected.id }} className="rounded-full bg-[#1f5eff] px-5 py-2.5 text-xs font-bold text-white">
                Ouvrir le reçu complet
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
