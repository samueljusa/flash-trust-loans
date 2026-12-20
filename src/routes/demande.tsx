import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SignaturePad } from "@/components/SignaturePad";
import { useAuth } from "@/lib/auth";
import { errMsg, getDb } from "@/lib/db";
import { cdf, durationDaysForLevel, LATE_FEE_DAILY_PCT, LEVEL_RATES_PCT, maxAmountForLevel, MIN_REPAYMENT_CDF } from "@/lib/loan";
import { useMyLoans } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/demande")({
  head: () => seo("Demande de prêt — Flash Pret", "Vérifiez le montant à recevoir et à rembourser en FC."),
  component: LoanRequest,
});

function LoanRequest() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { active } = useMyLoans(user?.id);

  const level = Math.min(Math.max(profile?.trust_level ?? 1, 1), 6);
  const max = maxAmountForLevel(level);
  const duration = durationDaysForLevel(level) ?? (level === 1 ? 5 : level * 10);
  const ratePct = LEVEL_RATES_PCT[level] ?? 12;

  const [amount, setAmount] = useState<number>(max);
  const [signed, setSigned] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const safeAmount = Math.min(Math.max(amount, MIN_REPAYMENT_CDF), max);
  const interest = Math.round((safeAmount * ratePct) / 100);
  const totalRepay = safeAmount + interest;

  const submit = async () => {
    if (!user || !profile) return;
    if (profile.verification_status !== "verifie") {
      toast.error("Votre identité doit d'abord être vérifiée.");
      return;
    }
    if (active) {
      toast.error("Vous avez déjà un prêt en cours. Remboursez-le d'abord.");
      return;
    }
    if (!accepted) {
      toast.error("Veuillez accepter les conditions du prêt.");
      return;
    }
    if (!signed) {
      toast.error("Veuillez signer avant d'envoyer votre demande.");
      return;
    }
    setBusy(true);
    try {
      const db = await getDb();
      const { error } = await db.rpc("request_loan", { p_amount: safeAmount });
      if (error) throw error;
      toast.success("Demande envoyée ! Statut : En attente de validation.");
      navigate({ to: "/tableau-de-bord" });
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (active) {
    return (
      <AppShell>
        <div className="mx-auto max-w-md space-y-4 rounded-3xl border border-white/85 bg-white/80 p-6 text-center shadow-sm backdrop-blur-xl">
          <Lock className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="text-xl font-extrabold text-slate-900">Un prêt est déjà en cours</h1>
          <p className="text-sm text-slate-600">Vous devez d&apos;abord rembourser votre prêt actuel avant de faire une nouvelle demande.</p>
          <Link to="/tableau-de-bord" className="inline-flex h-11 items-center justify-center rounded-full bg-slate-900 px-6 text-xs font-bold text-white">
            Retour à mon espace
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-4 pb-12">
        <div className="flex items-center justify-between">
          <Link to="/tableau-de-bord" className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 backdrop-blur-xl">
            <ArrowLeft className="h-3.5 w-3.5" /> Retour
          </Link>
          <span className="rounded-full bg-[#1f5eff]/10 px-3 py-1 text-xs font-bold text-[#1f5eff]">
            {duration} jours
          </span>
        </div>

        {/* En-tête montant */}
        <div className="rounded-[28px] bg-slate-900 p-6 text-center text-white shadow-xl">
          <p className="text-xs font-medium text-white/70">Montant du prêt</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight text-[#ff8a3d]">{cdf(safeAmount)}</p>
          <input
            type="range"
            min={MIN_REPAYMENT_CDF}
            max={max}
            step={500}
            value={safeAmount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="mt-4 w-full accent-[#ff8a3d]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-white/60">
            <span>{cdf(MIN_REPAYMENT_CDF)}</span>
            <span>{cdf(max)}</span>
          </div>
        </div>

        {/* Bloc Montant à recevoir */}
        <div className="rounded-3xl border border-white/85 bg-white/85 p-5 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-sm font-extrabold text-emerald-700">Montant à recevoir</span>
            <span className="text-lg font-extrabold text-emerald-700">{cdf(safeAmount)}</span>
          </div>
          <div className="mt-3 space-y-2 text-xs text-slate-600">
            <div className="flex justify-between"><span>Capital demandé</span><b className="text-slate-900">{cdf(safeAmount)}</b></div>
            <div className="flex justify-between"><span>Frais Mobile Money client</span><b className="text-emerald-700">0 FC</b></div>
          </div>
        </div>

        {/* Bloc Montant à rembourser */}
        <div className="rounded-3xl border border-white/85 bg-white/85 p-5 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-sm font-extrabold text-slate-900">Montant à rembourser</span>
            <span className="text-lg font-extrabold text-slate-900">{cdf(totalRepay)}</span>
          </div>
          <div className="mt-3 space-y-2 text-xs text-slate-600">
            <div className="flex justify-between"><span>Capital</span><b className="text-slate-900">{cdf(safeAmount)}</b></div>
            <div className="flex justify-between"><span>Frais de dossier / service</span><b className="text-slate-900">{cdf(interest)}</b></div>
            <div className="flex justify-between"><span>Pénalité de retard</span><b className="text-amber-700">{LATE_FEE_DAILY_PCT} % par jour</b></div>
          </div>
        </div>

        {/* Signature */}
        <div className="rounded-3xl border border-white/85 bg-white/85 p-5 shadow-sm backdrop-blur-xl">
          <p className="mb-2 text-xs font-extrabold text-slate-900">Signature électronique</p>
          <SignaturePad onChange={setSigned} />
          <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 accent-[#1f5eff]" />
            <span>J&apos;accepte de rembourser {cdf(totalRepay)} sous {duration} jours.</span>
          </label>
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-900 text-sm font-extrabold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-60"
        >
          <ShieldCheck className="h-4 w-4" />
          {busy ? "Envoi…" : "Soumettre ma demande"}
        </button>
      </div>
    </AppShell>
  );
}
