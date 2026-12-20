import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight, Bell, CheckCircle2, Clock, HandCoins, History, Lock, Receipt, ShieldAlert, ShieldCheck, Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { cdf, durationDaysForLevel, LEVEL_RATES_PCT, LEVELS, maxAmountForLevel } from "@/lib/loan";
import { fmtDate, remaining, useMyLoans } from "@/lib/useLoans";
import { getDb } from "@/lib/db";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/tableau-de-bord")({
  head: () => seo("Mon espace — Flash Pret", "Suivez vos plafonds, vos demandes et vos remboursements en FC."),
  component: Dashboard,
});

function statusMeta(status: string): { label: string; cls: string } {
  if (status === "en_attente") return { label: "En attente de validation", cls: "bg-amber-500/15 text-amber-700" };
  if (status === "approuve") return { label: "Versement en cours", cls: "bg-blue-500/15 text-blue-700" };
  if (status === "decaisse") return { label: "Argent envoyé", cls: "bg-emerald-500/15 text-emerald-700" };
  if (status === "rembourse") return { label: "Remboursé", cls: "bg-slate-200 text-slate-700" };
  return { label: "Refusé", cls: "bg-red-500/15 text-red-700" };
}

function countdownText(dueDate: string | null): string {
  if (!dueDate) return "—";
  const diff = new Date(dueDate).getTime() - Date.now();
  if (diff <= 0) return "Échéance dépassée";
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  return `${days} j ${hours} h restantes`;
}

function Dashboard() {
  const { user, profile, loading: authLoading } = useAuth();
  const { loans, active, loading } = useMyLoans(user?.id);
  const [notifs, setNotifs] = useState<{ id: string; message: string; created_at: string }[]>([]);

  useEffect(() => {
    if (!user?.id) return;
    getDb().then((db) =>
      db.from("notifications").select("id,message,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5)
        .then(({ data }) => setNotifs((data as { id: string; message: string; created_at: string }[]) ?? [])),
    );
  }, [user?.id]);

  if (authLoading || !profile) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl rounded-3xl border border-white/80 bg-white/75 p-8 text-center text-sm text-slate-500 backdrop-blur-xl">
          Chargement de votre espace…
        </div>
      </AppShell>
    );
  }

  const level = Math.min(Math.max(profile.trust_level ?? 1, 1), 6);
  const verified = profile.verification_status === "verifie";
  const pendingKyc = profile.verification_status === "en_attente";
  const rejectedKyc = profile.verification_status === "rejete";
  const maxNow = maxAmountForLevel(level);
  const firstName = profile.first_name || "Client";

  return (
    <AppShell>
      <div className="space-y-5 pb-10">
        {/* En-tête de bienvenue */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Espace client Flash Pret</p>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Bonjour, {firstName}</h1>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-sm font-extrabold text-white shadow-sm">
            {firstName.slice(0, 2).toUpperCase()}
          </span>
        </div>

        {/* Étape KYC si non vérifié */}
        {!verified && (
          <div className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-5 backdrop-blur-xl ${rejectedKyc ? "border-red-200 bg-red-50/85" : pendingKyc ? "border-amber-200 bg-amber-50/85" : "border-white/85 bg-white/80 shadow-sm"}`}>
            <div className="flex items-start gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${rejectedKyc ? "bg-red-500/15 text-red-600" : pendingKyc ? "bg-amber-500/15 text-amber-600" : "bg-[#1f5eff]/10 text-[#1f5eff]"}`}>
                {rejectedKyc ? <ShieldAlert className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
              </span>
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  {rejectedKyc ? "Vérification refusée" : pendingKyc ? "Dossier KYC en cours de validation" : "Étape 1 : Vérifiez votre identité"}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {rejectedKyc
                    ? (profile.verification_note || "Merci de renvoyer une pièce lisible et un selfie.")
                    : pendingKyc
                      ? "Notre équipe vérifie votre pièce d'identité. Vous serez notifié dès l'activation."
                      : "Envoyez votre pièce d'identité et un selfie pour débloquer votre plafond."}
                </p>
              </div>
            </div>
            {!pendingKyc && (
              <Link to="/verification" className="inline-flex h-10 items-center justify-center rounded-full bg-[#1f5eff] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#1a4ed6]">
                {rejectedKyc ? "Renvoyer" : "Commencer"}
              </Link>
            )}
          </div>
        )}

        {/* Prêt actif (verrou d'un seul prêt à la fois + compteur) */}
        {active && (
          <div className="rounded-3xl border border-slate-900/10 bg-slate-900 p-5 text-white shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-white/70">Prêt en cours</span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusMeta(active.status).cls.replace("text-amber-700", "text-amber-300").replace("text-blue-700", "text-sky-300").replace("text-emerald-700", "text-emerald-300")}`}>
                {statusMeta(active.status).label}
              </span>
            </div>
            <p className="mt-2 text-3xl font-extrabold tracking-tight">{cdf(active.amount)}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-white/10 p-3">
                <p className="text-white/70">Reste à rembourser</p>
                <p className="mt-0.5 text-sm font-extrabold">{cdf(remaining(active))}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3">
                <p className="flex items-center gap-1 text-white/70"><Clock className="h-3 w-3" /> Compteur</p>
                <p className="mt-0.5 text-sm font-extrabold">
                  {active.status === "decaisse" ? countdownText(active.due_date) : `Échéance : ${fmtDate(active.due_date)}`}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {active.status === "decaisse" && (
                <Link to="/remboursement" className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-white px-4 text-xs font-extrabold text-slate-900">
                  Rembourser maintenant
                </Link>
              )}
              <Link to="/recu/$id" params={{ id: active.id }} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white/15 px-4 text-xs font-bold text-white">
                <Receipt className="h-3.5 w-3.5" /> Voir le reçu
              </Link>
            </div>
          </div>
        )}

        {/* Carrousel horizontal des cartes de plafonds (avec cadenas) */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Vos plafonds disponibles</h2>
            <span className="text-xs font-semibold text-slate-500">Niveau {level} / 6</span>
          </div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
            {LEVELS.map((amt, idx) => {
              const lvl = idx + 1;
              const unlocked = lvl <= level;
              const days = durationDaysForLevel(lvl) ?? (lvl === 1 ? 5 : lvl * 10);
              const totalPct = LEVEL_RATES_PCT[lvl] ?? 12;
              const dailyPct = (totalPct / days).toFixed(2).replace(".", ",");
              const cardAmt = lvl === 1 ? maxNow : amt;

              return (
                <div
                  key={lvl}
                  className={`min-w-[260px] snap-center rounded-[28px] border p-5 backdrop-blur-xl transition sm:min-w-[280px] ${
                    unlocked
                      ? "border-[#1f5eff]/20 bg-gradient-to-br from-[#ff9a8b]/90 via-[#ff6a88]/85 to-[#ff99ac]/90 text-slate-900 shadow-[0_18px_36px_-18px_rgba(255,106,136,0.55)]"
                      : "border-white/80 bg-white/70 text-slate-500 shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${unlocked ? "bg-white/80 text-slate-900" : "bg-slate-200/80 text-slate-600"}`}>
                      {unlocked ? <CheckCircle2 className="h-3 w-3 text-emerald-600" /> : <Lock className="h-3 w-3" />}
                      Plafond {lvl}
                    </span>
                    <span className="text-[11px] font-bold opacity-80">{unlocked ? "Déverrouillé" : "Verrouillé"}</span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-900/10 pt-4">
                    <div>
                      <p className="text-[11px] font-semibold opacity-75">Montant maximal</p>
                      <p className="mt-0.5 text-lg font-extrabold tracking-tight">{cdf(cardAmt)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold opacity-75">Intérêt quotidien</p>
                      <p className="mt-0.5 text-lg font-extrabold tracking-tight">{dailyPct} %</p>
                    </div>
                  </div>

                  <div className="mt-5">
                    {!unlocked ? (
                      <div className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-slate-900/10 text-xs font-bold text-slate-600">
                        <Lock className="h-3.5 w-3.5" /> Remboursez le niveau {lvl - 1}
                      </div>
                    ) : !verified ? (
                      <Link to="/verification" className="flex h-11 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        Vérifier mon identité
                      </Link>
                    ) : active ? (
                      <div className="flex h-11 items-center justify-center rounded-full bg-slate-900/20 text-xs font-bold text-slate-900">
                        Prêt en cours
                      </div>
                    ) : (
                      <Link
                        to="/demande"
                        className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-slate-900 text-xs font-extrabold text-white shadow-md hover:bg-slate-800"
                      >
                        Appliquer <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Actions rapides */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link to="/demande" className="flex items-center gap-2.5 rounded-2xl border border-white/85 bg-white/80 p-3.5 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xl">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1f5eff]/10 text-[#1f5eff]"><HandCoins className="h-4 w-4" /></span>
            Emprunter
          </Link>
          <Link to="/remboursement" className="flex items-center gap-2.5 rounded-2xl border border-white/85 bg-white/80 p-3.5 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xl">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600"><Wallet className="h-4 w-4" /></span>
            Rembourser
          </Link>
          <Link to="/historique" className="flex items-center gap-2.5 rounded-2xl border border-white/85 bg-white/80 p-3.5 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xl">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900/10 text-slate-700"><History className="h-4 w-4" /></span>
            Historique
          </Link>
          <Link to="/verification" className="flex items-center gap-2.5 rounded-2xl border border-white/85 bg-white/80 p-3.5 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xl">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600"><ShieldCheck className="h-4 w-4" /></span>
            Mon identité
          </Link>
        </div>

        {/* Derniers reçus cliquables */}
        {!loading && loans.length > 0 && (
          <section className="rounded-3xl border border-white/85 bg-white/80 p-5 shadow-sm backdrop-blur-xl">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Receipt className="h-4 w-4 text-[#1f5eff]" /> Mes reçus
            </h3>
            <div className="space-y-2">
              {loans.slice(0, 4).map((l) => (
                <Link
                  key={l.id}
                  to="/recu/$id"
                  params={{ id: l.id }}
                  className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white/85 px-4 py-3 text-xs transition hover:bg-white"
                >
                  <div>
                    <p className="font-extrabold text-slate-900">{cdf(l.amount)}</p>
                    <p className="text-[11px] text-slate-500">{fmtDate(l.requested_at)}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusMeta(l.status).cls}`}>
                    {statusMeta(l.status).label}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Notifications */}
        <section className="rounded-3xl border border-white/85 bg-white/80 p-5 shadow-sm backdrop-blur-xl">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Bell className="h-4 w-4 text-[#1f5eff]" /> Notifications
          </h3>
          {notifs.length === 0 ? (
            <p className="text-xs text-slate-500">Rien de nouveau pour le moment.</p>
          ) : (
            <div className="space-y-2">
              {notifs.map((n) => (
                <Link
                  key={n.id}
                  to={active ? "/recu/$id" : "/historique"}
                  params={active ? { id: active.id } : undefined}
                  className="block rounded-2xl border border-slate-200/70 bg-white/85 px-4 py-3 text-xs text-slate-700 hover:bg-white"
                >
                  <p>{n.message}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{fmtDate(n.created_at)}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
