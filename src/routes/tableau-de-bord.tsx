import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, Lock, ShieldAlert, ShieldCheck, X, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { cdf } from "@/lib/loan";
import { fmtDate, remaining, useMyLoans, type Loan } from "@/lib/useLoans";
import { seo } from "@/lib/seo";
import { afficherRdc } from "@/lib/numeros";
import { joursDeRetard } from "@/lib/sms-textes";
import { useSettings } from "@/lib/useSettings";

export const Route = createFileRoute("/tableau-de-bord")({
  head: () => seo("Espace client — Flash Pret", "Suivez vos plafonds, votre échéance et vos opérations en FC."),
  component: Dashboard,
});

function useLiveCountdown(dueDate: string | null) {
  const [text, setText] = useState("—");
  useEffect(() => {
    if (!dueDate) { setText("—"); return; }
    const tick = () => {
      const diff = new Date(dueDate).getTime() - Date.now();
      if (diff <= 0) { const j = joursDeRetard(dueDate); setText(j > 0 ? `${j} jour${j > 1 ? "s" : ""}` : "aujourd'hui"); return; }
      const d = Math.floor(diff / 86_400_000);
      const h = String(Math.floor((diff % 86_400_000) / 3_600_000)).padStart(2, "0");
      const m = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, "0");
      const s = String(Math.floor((diff % 60_000) / 1000)).padStart(2, "0");
      setText(`${d} j ${h}:${m}:${s}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [dueDate]);
  return text;
}

function loanBadge(status: string) {
  if (status === "decaisse") return { title: "Envoyé · À rembourser", rowTitle: "Argent envoyé", cls: "bg-emerald-500/15 text-emerald-700" };
  if (status === "approuve") return { title: "Versement en cours", rowTitle: "Versement en cours", cls: "bg-blue-500/15 text-blue-700" };
  if (status === "en_attente") return { title: "En attente", rowTitle: "Demande en vérification", cls: "bg-amber-500/15 text-amber-700" };
  if (status === "rembourse") return { title: "Remboursé", rowTitle: "Prêt soldé", cls: "bg-slate-200 text-slate-700" };
  return { title: "Refusé", rowTitle: "Demande refusée", cls: "bg-red-500/15 text-red-700" };
}

function Dashboard() {
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { loans, active } = useMyLoans(user?.id);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const reglages = useSettings();
  const countdown = useLiveCountdown(active?.status === "decaisse" ? active.due_date : null);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/connexion" });
  }, [authLoading, user, navigate]);

  if (authLoading) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-white/85 bg-white/80 p-8 text-center text-sm text-slate-500 backdrop-blur-xl">
          Chargement de votre espace…
        </div>
      </AppShell>
    );
  }
  if (!user || !profile) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-white/85 bg-white/80 p-8 text-center text-sm text-slate-600 backdrop-blur-xl">
          {!user ? "Connectez-vous pour accéder à votre espace." : "Votre profil n'a pas pu être chargé. Réessayez dans un instant."}
          <div className="mt-4 flex justify-center gap-3">
            <Link to="/connexion" className="font-semibold text-primary">Connexion</Link>
            <button type="button" className="font-semibold text-primary" onClick={() => window.location.reload()}>Réessayer</button>
          </div>
        </div>
      </AppShell>
    );
  }

  const level = Math.min(Math.max(profile.trust_level ?? 1, 1), 6);
  const verified = profile.verification_status === "verifie";
  const pendingKyc = profile.verification_status === "en_attente";
  const rejectedKyc = profile.verification_status === "rejete";
  const firstName = profile.first_name || "Client";
  const retard = active?.status === "decaisse" && active.due_date ? joursDeRetard(active.due_date) : 0;
  const penaliteJour = active ? (Number(active.amount) * Number(active.late_fee_rate ?? reglages.late_fee_rate)) / 100 : 0;
  const dueDisplay = active ? remaining(active) : 0;

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header profil */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#2b74ff] to-[#1f5eff] text-base font-extrabold text-white shadow-md">
              {firstName.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500">Bonjour</p>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{firstName}</h1>
            </div>
          </div>
          <span className="rounded-full bg-[#1f5eff]/10 px-3 py-1 text-[11px] font-extrabold text-[#1f5eff]">
            COD · CDF
          </span>
        </div>

        {/* Carte bleue quadrillée EXACT de 73330.webp */}
        <div
          className="rounded-[28px] p-5 text-white shadow-[0_22px_45px_-18px_rgba(31,94,255,0.65)]"
          style={{
            backgroundColor: "#2160f5",
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.10) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
            {active ? "Reste à rembourser" : "Compte client Flash Pret"}
          </p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight">
            {active ? cdf(dueDisplay) : "0 FC"}
          </p>
          <p className="mt-1 text-xs font-medium text-white/85">
            {verified ? "Compte validé · Jusqu'à 1 000 000 FC" : pendingKyc ? "Vérification en cours d'examen" : "Identité requise · Jusqu'à 1 000 000 FC"}
          </p>

          {active?.status === "decaisse" && (
            <div className={`mt-3.5 flex items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-bold backdrop-blur-md ${retard > 0 ? "bg-red-600" : "bg-white/15"}`}>
              <span className="text-white/90">{retard > 0 ? "En retard de" : countdown === "aujourd'hui" ? "À rembourser" : "Échéance dans"}</span>
              <span className="tabular-nums">{countdown}</span>
            </div>
          )}
          {retard > 0 && (
            <p className="mt-2 text-xs font-medium text-white">
              {Number(active?.late_fee_amount) > 0 && <>Pénalités déjà ajoutées : <b>{cdf(Number(active?.late_fee_amount))}</b>. </>}
              {penaliteJour > 0 && <>{cdf(penaliteJour)} s&apos;ajoutent chaque jour.</>}
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              to={verified ? "/demande" : "/verification"}
              className="flex h-11 items-center justify-center rounded-full bg-white text-sm font-extrabold text-[#1f5eff] shadow-sm transition hover:bg-blue-50"
            >
              Demander
            </Link>
            <Link
              to="/remboursement"
              className="flex h-11 items-center justify-center rounded-full bg-white/20 text-sm font-extrabold text-white backdrop-blur-md transition hover:bg-white/30"
            >
              Payer
            </Link>
          </div>
        </div>

        {/* Bannière KYC si non vérifié */}
        {!verified && (
          <div className={`flex items-center justify-between gap-3 rounded-3xl border p-4 backdrop-blur-xl ${rejectedKyc ? "border-red-200 bg-red-50/90" : pendingKyc ? "border-amber-200 bg-amber-50/90" : "border-white/85 bg-white/85 shadow-sm"}`}>
            <div className="flex items-start gap-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${rejectedKyc ? "bg-red-500/15 text-red-600" : pendingKyc ? "bg-amber-500/15 text-amber-600" : "bg-[#1f5eff]/10 text-[#1f5eff]"}`}>
                {rejectedKyc ? <ShieldAlert className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  {rejectedKyc ? "Identité refusée" : pendingKyc ? "Validation admin en cours" : "Vérifiez votre identité"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  {rejectedKyc ? (profile.verification_note || "Renvoyez vos documents.") : pendingKyc ? "Vous serez notifié dès l'activation." : "Étape obligatoire avant votre premier prêt."}
                </p>
              </div>
            </div>
            {!pendingKyc && (
              <Link to="/verification" className="shrink-0 rounded-full bg-slate-900 px-3.5 py-2 text-[11px] font-bold text-white">
                {rejectedKyc ? "Renvoyer" : "Commencer"}
              </Link>
            )}
          </div>
        )}

        {/* Activité récente EXACT de 73330.webp (cliquable -> détail de l'opération 73328.webp) */}
        <section className="rounded-[28px] border border-white/85 bg-white/85 p-5 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.18)] backdrop-blur-xl">
          <h3 className="mb-3 text-base font-extrabold text-slate-900">Activité récente</h3>
          {loans.length === 0 ? (
            <p className="text-xs text-slate-500">Aucune opération pour le moment.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {loans.slice(0, 6).map((l) => {
                const b = loanBadge(l.status);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSelectedLoan(l)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:opacity-80"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">{b.rowTitle}</p>
                      <p className="mt-0.5 flex items-center gap-0.5 text-xs text-slate-500">
                        {fmtDate(l.requested_at)} · Voir détails <ChevronRight className="h-3 w-3" />
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-slate-900">{cdf(l.status === "decaisse" ? remaining(l) : l.amount)}</p>
                      <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${b.cls}`}>
                        {b.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modale Détail de l'opération EXACT de 73328.webp */}
      {selectedLoan && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-3 backdrop-blur-sm" onClick={() => setSelectedLoan(null)}>
          <div className="w-full max-w-md rounded-[30px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Détail de l&apos;opération</h3>
              <button type="button" onClick={() => setSelectedLoan(null)} className="rounded-full bg-slate-100 p-1.5 text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 border-y border-slate-100 py-4 text-xs">
              <div className="flex justify-between"><span className="text-slate-500">Libellé</span><b className="text-slate-900">{loanBadge(selectedLoan.status).rowTitle}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Date</span><b className="text-slate-900">{fmtDate(selectedLoan.requested_at)}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Client</span><b className="text-slate-900">{firstName}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Numéro de versement</span><b className="text-slate-900">{afficherRdc(selectedLoan.payout_number || profile.mobile_money_number || profile.phone)}</b></div>
              <div className="flex justify-between"><span className="text-slate-500">Frais client</span><b className="text-emerald-600">0 FC</b></div>
              <div className="flex justify-between text-sm"><span className="font-bold text-slate-900">Montant</span><b className="font-extrabold text-slate-900">{cdf(selectedLoan.amount)}</b></div>
            </div>
            <div className="mt-4 flex justify-center">
              <Link to="/recu/$id" params={{ id: selectedLoan.id }} className="rounded-full bg-[#1f5eff]/10 px-5 py-2 text-xs font-bold text-[#1f5eff]">
                {loanBadge(selectedLoan.status).title}
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
