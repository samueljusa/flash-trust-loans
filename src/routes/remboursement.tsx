import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { HoldButton } from "@/components/ui/hold-button";
import { useAuth } from "@/lib/auth";
import { cdf, MIN_REPAYMENT_CDF } from "@/lib/loan";
import { remaining, useMyLoans } from "@/lib/useLoans";
import { seo } from "@/lib/seo";
import { getDb, errMsg } from "@/lib/db";
import { reseauDepuisNumero, NOM_RESEAU, fraisEstimes } from "@/lib/mobile-money";

export const Route = createFileRoute("/remboursement")({
  head: () => seo("Payer — Flash Pret", "Remboursez directement par Mobile Money en RDC."),
  component: RepayPage,
});

function RepayPage() {
  const { user, profile, refresh } = useAuth();
  const { active, reload } = useMyLoans(user?.id);

  const due = active ? remaining(active) : 0;
  const numerosEnregistres: string[] = ((profile as unknown as { mm_numbers?: string[] | null })?.mm_numbers ?? []).filter(Boolean);
  // Un seul numéro de paiement : celui choisi dans la liste enregistrée (aucune saisie libre).
  const [choisi, setChoisi] = useState<string | null>(null);
  const numeroPaiement = choisi ?? numerosEnregistres[0] ?? null;
  const phone = numeroPaiement ? numeroPaiement.replace(/\D/g, "").slice(-9) : "";
  const [nouveau, setNouveau] = useState("");
  // Pas de réseau par défaut : si le numéro n'est pas reconnu, on ne paie pas (évite d'envoyer chez le mauvais opérateur).
  const network = numeroPaiement ? reseauDepuisNumero(numeroPaiement) : null;
  const [amount, setAmount] = useState<string>(due > 0 ? String(Math.round(due)) : "");
  const [busy, setBusy] = useState(false);

  const numericAmount = Math.round(Number(amount || due) || 0);
  const netLabel = network ? NOM_RESEAU[network] : "réseau inconnu";

  const sauverNumeros = async (liste: string[]) => {
    try {
      const db = await getDb();
      const { error } = await db.rpc("set_profile_mm_numbers", { p_numbers: liste });
      if (error) throw error;
      await refresh();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const ajouterNumero = async () => {
    const d = nouveau.replace(/\D/g, "");
    if (d.length < 9) { toast.error("Numéro Mobile Money invalide."); return; }
    const formate = "+243" + d.slice(-9);
    if (numerosEnregistres.includes(formate)) { toast.error("Ce numéro est déjà enregistré."); return; }
    await sauverNumeros([...numerosEnregistres, formate]);
    setNouveau("");
  };
  const retirerNumero = async (n: string) => {
    await sauverNumeros(numerosEnregistres.filter((x) => x !== n));
  };

  const pay = async () => {
    if (!active) { toast.error("Aucun prêt actif à rembourser."); return; }
    if (numericAmount < MIN_REPAYMENT_CDF) { toast.error(`Minimum ${cdf(MIN_REPAYMENT_CDF)}.`); return; }
    if (!numeroPaiement) { toast.error("Ajoutez d'abord un numéro Mobile Money."); return; }
    if (!network) { toast.error("Réseau non reconnu pour ce numéro. Vérifiez le numéro avant de payer."); return; }
    if (network !== "orange" && network !== "airtel") { toast.error(`${NOM_RESEAU[network]} est bientôt disponible. Utilisez Orange Money ou Airtel Money.`); return; }
    const digits = phone;
    if (digits.length < 9) { toast.error("Numéro Mobile Money invalide."); return; }

    setBusy(true);
    try {
      const db = await getDb();
      const { data: sess } = await db.auth.getSession();
      const jeton = sess.session?.access_token;
      if (!jeton) { toast.error("Reconnectez-vous pour payer."); return; }
      const res = await fetch("/api/flasshpay/payer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${jeton}` },
        body: JSON.stringify({
          loanId: active.id,
          amount: numericAmount,
          mobile: "+243" + digits.slice(-9),
          provider: network,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Échec du lancement du paiement");
      toast.success("Demande Mobile Money envoyée sur votre téléphone !");
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur de paiement");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Carte bleue quadrillée EXACT de 73334.webp */}
        <div
          className="rounded-[28px] p-6 text-center text-white shadow-[0_22px_45px_-18px_rgba(31,94,255,0.65)]"
          style={{
            backgroundColor: "#2160f5",
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.10) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">Reste à rembourser</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight">{cdf(due)}</p>
          <p className="mt-1.5 text-xs font-medium text-white/85">Paiement direct Mobile Money</p>
        </div>

        {/* Formulaire EXACT de 73334.webp + 73336.webp */}
        <form onSubmit={(e) => { e.preventDefault(); void pay(); }} className="space-y-5 rounded-[28px] border border-white/85 bg-white/90 p-5 shadow-sm backdrop-blur-xl">
          <div>
            <p className="mb-2.5 text-xs font-extrabold text-slate-900">1. Vos numéros Mobile Money</p>
            <div className="space-y-2">
              {numerosEnregistres.map((n) => {
                const r = reseauDepuisNumero(n);
                const estChoisi = numeroPaiement === n;
                return (
                  <div key={n} className={`flex items-center gap-3 rounded-2xl border-2 p-3 transition ${estChoisi ? "border-[#1f5eff] bg-blue-50/40" : "border-slate-100 bg-white"}`}>
                    <button type="button" onClick={() => setChoisi(n)} className="flex flex-1 items-center gap-3 text-left">
                      <span className="text-sm font-bold text-slate-900">{n}</span>
                      <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">{r ? NOM_RESEAU[r] : "Réseau non reconnu"}</span>
                    </button>
                    <button type="button" onClick={() => retirerNumero(n)} className="text-xs font-semibold text-red-600">Retirer</button>
                  </div>
                );
              })}
              {numerosEnregistres.length < 3 && (
                <div className="flex gap-2">
                  <input value={nouveau} onChange={(e) => setNouveau(e.target.value)} placeholder="+243 …" inputMode="tel" className="h-11 flex-1 rounded-2xl border bg-white px-4 text-sm" />
                  <button type="button" onClick={ajouterNumero} className="h-11 rounded-full bg-slate-900 px-4 text-xs font-bold text-white">Ajouter</button>
                </div>
              )}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-extrabold text-slate-900">2. Montant à payer</p>
            <div className="flex items-center rounded-2xl border border-slate-200 bg-white px-4">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={String(Math.round(due || 5000))}
                className="h-14 flex-1 text-2xl font-extrabold text-slate-900 outline-none"
              />
              <span className="rounded-full bg-[#1f5eff]/10 px-3 py-1 text-xs font-extrabold text-[#1f5eff]">FC</span>
            </div>
            <div className="mt-3 space-y-1 rounded-2xl bg-slate-50 p-3 text-xs text-slate-700">
              <div className="flex justify-between"><span>Montant envoyé à l'opérateur</span><b>{cdf(numericAmount)}</b></div>
              <div className="flex justify-between"><span>Frais opérateur estimés ({network ? NOM_RESEAU[network] : "—"})</span><b>{cdf(fraisEstimes(numericAmount, network))}</b></div>
              <div className="flex justify-between border-t pt-1 text-sm"><span>Total à confirmer sur votre téléphone</span><b>{cdf(numericAmount + fraisEstimes(numericAmount, network))}</b></div>
              <p className="pt-1 text-[11px] text-slate-500">Les frais sont indicatifs : vérifiez le total affiché par l'opérateur avant de confirmer.</p>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <button type="button" onClick={() => setAmount("5000")} className="h-9 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700">5 000 FC</button>
              <button type="button" onClick={() => setAmount("10000")} className="h-9 rounded-full border border-[#1f5eff]/40 bg-blue-50 text-xs font-bold text-[#1f5eff]">10 000 FC</button>
              <button type="button" onClick={() => setAmount(String(Math.round(due)))} className="h-9 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700">Tout payer</button>
            </div>
          </div>

          <HoldButton
            disabled={busy || !active || !numeroPaiement || !network}
            duree={750}
            className="h-12 w-full rounded-full bg-gradient-to-r from-[#2970ff] to-[#1f5eff] text-sm font-extrabold text-white shadow-lg"
          >
            {busy ? "Envoi…" : !numeroPaiement ? "Ajoutez un numéro Mobile Money" : !network ? "Numéro non reconnu" : `Payer ${cdf(numericAmount)} sur ${numeroPaiement} (${netLabel})`}
          </HoldButton>
          <p className="text-center text-[11px] text-slate-500">
            Minimum 800 FC
          </p>
        </form>
      </div>
    </AppShell>
  );
}
