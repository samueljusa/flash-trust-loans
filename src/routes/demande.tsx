import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Hourglass, Lock, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SignaturePad } from "@/components/SignaturePad";
import { ContratPret } from "@/components/ContratPret";
import { CONTRACT_VERSION } from "@/lib/contract";
import { useAuth } from "@/lib/auth";
import { errMsg, getDb } from "@/lib/db";
import { cdf, offeredAmount, scoreProfil } from "@/lib/loan";
import { remaining, useMyLoans } from "@/lib/useLoans";
import { useReglesPret } from "@/lib/useSettings";
import { afficherRdc, normaliserRdc, numerosDuClient, operateurRdc } from "@/lib/numeros";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/demande")({
  head: () => seo("Finaliser votre demande — Flash Pret", "Vérifiez le montant à recevoir et à rembourser en FC."),
  component: LoanRequest,
});

function LoanRequest() {
  const { user, profile, loading: authLoading } = useAuth();
  const { active, reload } = useMyLoans(user?.id);

  const level = Math.min(Math.max(profile?.trust_level ?? 1, 1), 6);
  const amount = offeredAmount(level, scoreProfil(profile));
  // Mêmes chiffres que request_loan dans la base : le client voit exactement ce qu'il devra.
  const regles = useReglesPret();
  const duration = regles?.duration_days ?? 0;
  const interest = (amount * (regles?.interest_rate ?? 0)) / 100;
  const frais = regles?.fee_cdf ?? 0;
  const totalRepay = amount + interest + frais;
  const penaliteJour = (amount * (regles?.late_fee_rate ?? 0)) / 100;

  const [accepted, setAccepted] = useState(false);
  const [signed, setSigned] = useState<Blob | null>(null);
  const [okText, setOkText] = useState("");
  const [busy, setBusy] = useState(false);
  // Numéro qui recevra l'argent : « autre » ouvre la saisie d'un numéro différent.
  const [choix, setChoix] = useState<string | null>(null);
  const [autre, setAutre] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (authLoading || !profile || regles === undefined) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-white/85 bg-white/80 p-8 text-center text-sm text-slate-500">Chargement…</div>
      </AppShell>
    );
  }

  const mesNumeros = numerosDuClient(profile);
  const choisi = choix ?? mesNumeros[0] ?? "autre";
  const numero = choisi === "autre" ? normaliserRdc(autre) : choisi;

  // Blocage strict tant que le KYC n'est pas validé
  if (profile.verification_status !== "verifie") {
    return (
      <AppShell>
        <div className="rounded-[28px] border border-white/85 bg-white/85 p-7 text-center shadow-sm backdrop-blur-xl">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/10 text-[#1f5eff]">
            <ShieldCheck className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">Vérification d&apos;identité requise</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Votre compte doit d&apos;abord être validé par notre équipe avant de pouvoir accéder à une demande de prêt.
          </p>
          <Link to="/verification" className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#1f5eff] text-sm font-bold text-white">
            Vérifier mon identité
          </Link>
        </div>
      </AppShell>
    );
  }

  // Écran 73324.webp après envoi
  if (submitted || active?.status === "en_attente") {
    return (
      <AppShell>
        <div className="rounded-[28px] border border-white/85 bg-white/85 p-6 text-center shadow-sm backdrop-blur-xl">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/10 text-[#1f5eff]">
            <Hourglass className="h-6 w-6" />
          </span>
          <span className="mt-3 inline-flex rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-700">
            En attente de validation
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">Demande en cours de vérification</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            L&apos;argent ne part pas automatiquement : notre équipe contrôle votre dossier et votre numéro Mobile Money avant le versement.
          </p>

          <div className="mt-5 space-y-2 rounded-2xl bg-slate-50 p-4 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Capital demandé</span><b className="text-slate-900">{cdf(active?.amount ?? amount)}</b></div>
            <div className="flex justify-between"><span className="text-slate-500">Total à rembourser</span><b className="text-slate-900">{cdf(active ? remaining(active) : totalRepay)}</b></div>
            <div className="flex justify-between"><span className="text-slate-500">Durée</span><b className="text-slate-900">{active?.duration_days ?? duration} jours</b></div>
            {(active?.payout_number || numero) && <div className="flex justify-between"><span className="text-slate-500">Argent envoyé sur</span><b className="text-slate-900">{afficherRdc(active?.payout_number ?? numero)}</b></div>}
          </div>

          <div className="mt-5 space-y-3 text-left text-xs">
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="h-3.5 w-3.5" /></span>
              <div><p className="font-extrabold text-slate-900">Demande reçue</p><p className="text-slate-500">Contrat signé et enregistré.</p></div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1f5eff] font-bold text-white">2</span>
              <div><p className="font-extrabold text-slate-900">Vérification en cours</p><p className="text-slate-500">Contrôle KYC, anti-doublon et validation admin.</p></div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 font-bold text-slate-600">3</span>
              <div><p className="font-extrabold text-slate-700">Versement Mobile Money</p><p className="text-slate-500">Transfert manuel après validation.</p></div>
            </div>
          </div>

          <Link to="/tableau-de-bord" className="mt-6 flex h-11 items-center justify-center rounded-full bg-[#1f5eff] text-sm font-bold text-white">
            Retour à mon espace
          </Link>
        </div>
      </AppShell>
    );
  }

  // Écran 73332.webp : verrou d'un seul prêt actif
  if (active) {
    return (
      <AppShell>
        <div className="rounded-[28px] border border-white/85 bg-white/85 p-7 text-center shadow-sm backdrop-blur-xl">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/10 text-amber-500">
            <Lock className="h-7 w-7" />
          </span>
          <span className="mt-3 inline-flex rounded-full bg-blue-500/10 px-3 py-1 text-[11px] font-bold text-[#1f5eff]">Prêt actif</span>
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">Remboursez d&apos;abord ce prêt</h1>
          <p className="mt-1.5 text-xs text-slate-600">Vous avez déjà un prêt en cours. Soldez-le avant de demander un nouveau montant.</p>
          <Link to="/remboursement" className="mt-5 flex h-11 items-center justify-center rounded-full bg-[#1f5eff] text-sm font-bold text-white shadow-md">
            Rembourser maintenant
          </Link>
        </div>
      </AppShell>
    );
  }

  if (!regles) {
    return (
      <AppShell>
        <div className="rounded-3xl border border-white/85 bg-white/80 p-8 text-center text-sm text-slate-600">
          Les conditions du prêt n&apos;ont pas pu être chargées.
          <button type="button" onClick={() => window.location.reload()} className="mt-4 block w-full font-semibold text-[#1f5eff]">Réessayer</button>
        </div>
      </AppShell>
    );
  }

  const submit = async () => {
    if (!numero) { toast.error("Indiquez un numéro Mobile Money valide pour recevoir l'argent."); return; }
    if (!accepted) { toast.error("Acceptez le contrat de prêt."); return; }
    if (!signed) { toast.error("Signez dans la case prévue."); return; }
    if (okText.trim().toUpperCase() !== "OK") { toast.error("Tapez OK pour confirmer."); return; }
    setBusy(true);
    try {
      const db = await getDb();
      const signature = `${profile.id}/signature-${Date.now()}`;
      const envoi = await db.storage.from("identite").upload(signature, signed, { contentType: "image/png" });
      if (envoi.error) throw envoi.error;
      const { error } = await db.rpc("demander_pret", { p_amount: amount, p_numero: numero, p_contrat: CONTRACT_VERSION, p_signature: signature });
      if (error) throw error;
      await reload();
      setSubmitted(true);
      toast.success("Demande envoyée !");
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-4 rounded-[28px] border border-white/85 bg-white/85 p-5 shadow-sm backdrop-blur-xl">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Finaliser votre demande</h1>
          <p className="mt-0.5 text-xs text-slate-500">Vérifiez le montant proposé, acceptez le contrat et signez.</p>
        </div>

        {/* Bloc sombre EXACT de 73320.webp */}
        <div className="rounded-[24px] bg-gradient-to-br from-[#0f172a] to-[#1e293b] p-6 text-center text-white shadow-lg">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">Montant du prêt</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight">{cdf(amount)}</p>
          <span className="mt-3 inline-flex rounded-full bg-[#1f5eff] px-3.5 py-1 text-xs font-bold text-white">
            {duration} jours
          </span>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-sm font-extrabold">
            <span className="text-emerald-700">Montant à recevoir</span>
            <span className="text-emerald-700">{cdf(amount)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 text-sm font-extrabold">
            <span className="text-slate-900">Montant à rembourser</span>
            <span className="text-[#1f5eff]">{cdf(totalRepay)}</span>
          </div>
          <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between"><span>Capital</span><b className="text-slate-900">{cdf(amount)}</b></div>
            <div className="flex justify-between"><span>Intérêts</span><b className="text-slate-900">{cdf(interest)}</b></div>
            <div className="flex justify-between"><span>Frais de dossier</span><b className="text-slate-900">{cdf(frais)}</b></div>
          </div>
          {penaliteJour > 0 && (
            <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
              En cas de retard, <b className="text-red-600">{cdf(penaliteJour)} s&apos;ajoutent chaque jour</b> ({String(regles.late_fee_rate).replace(".", ",")} % du montant prêté).
            </p>
          )}
        </div>

        <fieldset className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <legend className="sr-only">Numéro qui recevra l&apos;argent</legend>
          <p className="text-sm font-extrabold text-slate-900">Sur quel numéro envoyer l&apos;argent ?</p>
          <p className="mt-0.5 text-xs text-slate-500">Choisissez un compte Mobile Money à votre nom. Vos SMS arriveront aussi sur ce numéro.</p>
          <div className="mt-3 space-y-2">
            {[...mesNumeros, "autre"].map((n) => (
              <label key={n} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 px-3 py-2 text-sm transition ${choisi === n ? "border-[#1f5eff] bg-blue-50/40" : "border-slate-100"}`}>
                <input type="radio" name="numero-versement" checked={choisi === n} onChange={() => setChoix(n)} className="h-4 w-4 accent-[#1f5eff]" />
                <span className="font-bold text-slate-900">{n === "autre" ? "Un autre numéro" : afficherRdc(n)}</span>
                {n !== "autre" && operateurRdc(n) && <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">{operateurRdc(n)}</span>}
              </label>
            ))}
          </div>
          {choisi === "autre" && (
            <div className="mt-2">
              <input value={autre} onChange={(e) => setAutre(e.target.value)} placeholder="+243 84 000 0000" inputMode="tel" aria-label="Autre numéro Mobile Money" className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold outline-none focus:border-[#1f5eff]" />
              {autre.trim() && <p className={`mt-1 text-xs ${numero ? "text-slate-500" : "text-red-600"}`}>{numero ? `${afficherRdc(numero)}${operateurRdc(numero) ? ` · ${operateurRdc(numero)}` : ""}` : "Numéro incomplet : 9 chiffres après +243."}</p>}
            </div>
          )}
        </fieldset>

        <details className="group rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <summary className="flex min-h-6 cursor-pointer items-center justify-between text-sm font-extrabold text-slate-900">
            Lire le contrat de prêt <span className="text-xs font-bold text-[#1f5eff] group-open:hidden">Ouvrir</span><span className="hidden text-xs font-bold text-[#1f5eff] group-open:inline">Fermer</span>
          </summary>
          <div className="mt-3 border-t border-slate-100 pt-3">
            <ContratPret version={CONTRACT_VERSION} termes={{
              emprunteur: `${profile.first_name} ${profile.last_name}`.trim() || "le titulaire du compte", montant: amount, interets: interest, frais,
              dureeJours: duration, penalitePct: regles.late_fee_rate, numero: numero ? afficherRdc(numero) : "indiqué dans la demande",
            }} />
          </div>
        </details>

        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="h-4 w-4 accent-[#1f5eff]" />
          J&apos;ai lu et j&apos;accepte le contrat de prêt.
        </label>

        <div>
          <p className="mb-1.5 text-xs font-extrabold text-slate-900">Signature</p>
          <SignaturePad onChange={setSigned} />
        </div>

        <div>
          <p className="mb-1.5 text-xs font-extrabold text-slate-900">Tapez « OK »</p>
          <input
            value={okText}
            onChange={(e) => setOkText(e.target.value)}
            placeholder="OK"
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold uppercase outline-none focus:border-[#1f5eff]"
          />
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#2970ff] to-[#1f5eff] text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
        >
          {busy ? "Envoi…" : "Envoyer ma demande"}
        </button>
      </div>
    </AppShell>
  );
}
