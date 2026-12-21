import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { HoldButton } from "@/components/ui/hold-button";
import { useAuth } from "@/lib/auth";
import { cdf, MIN_REPAYMENT_CDF } from "@/lib/loan";
import { remaining, useMyLoans } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/remboursement")({
  head: () => seo("Payer — Flash Pret", "Remboursez directement par Mobile Money en RDC (0 FC de frais ajoutés)."),
  component: RepayPage,
});

function RepayPage() {
  const { user, profile } = useAuth();
  const { active, reload } = useMyLoans(user?.id);

  const due = active ? remaining(active) : 0;
  const [network, setNetwork] = useState<"orange" | "airtel">("orange");
  const [phone, setPhone] = useState(profile?.mobile_money_number?.replace(/^\+243/, "") ?? "");
  const [amount, setAmount] = useState<string>(due > 0 ? String(Math.round(due)) : "");
  const [busy, setBusy] = useState(false);

  const numericAmount = Math.round(Number(amount || due) || 0);
  const netLabel = network === "orange" ? "Orange Money" : "Airtel Money";

  const pay = async () => {
    if (!active) { toast.error("Aucun prêt actif à rembourser."); return; }
    if (numericAmount < MIN_REPAYMENT_CDF) { toast.error(`Minimum ${cdf(MIN_REPAYMENT_CDF)}.`); return; }
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 9) { toast.error("Entrez un numéro Mobile Money RDC valide."); return; }

    setBusy(true);
    try {
      const res = await fetch("/api/flasshpay/payer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loan_id: active.id,
          amount: numericAmount,
          phone: "+243" + digits.slice(-9),
          network,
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
          <p className="mt-1.5 text-xs font-medium text-white/85">Paiement direct Mobile Money · 0 FC de frais ajoutés</p>
        </div>

        {/* Formulaire EXACT de 73334.webp + 73336.webp */}
        <form onSubmit={(e) => { e.preventDefault(); void pay(); }} className="space-y-5 rounded-[28px] border border-white/85 bg-white/90 p-5 shadow-sm backdrop-blur-xl">
          <div>
            <p className="mb-2.5 text-xs font-extrabold text-slate-900">1. Choisissez votre réseau</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setNetwork("orange")}
                className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition ${
                  network === "orange" ? "border-[#1f5eff] bg-blue-50/40" : "border-slate-100 bg-white"
                }`}
              >
                <img src="/orange-money.webp" alt="Orange Money" className="h-11 w-11 rounded-xl object-cover" />
                <span className="text-xs font-extrabold text-slate-900">Orange Money</span>
              </button>

              <button
                type="button"
                onClick={() => setNetwork("airtel")}
                className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition ${
                  network === "airtel" ? "border-[#1f5eff] bg-blue-50/40" : "border-slate-100 bg-white"
                }`}
              >
                <img src="/airtel-money.png" alt="Airtel Money" className="h-11 w-11 rounded-xl object-contain" />
                <span className="text-xs font-extrabold text-slate-900">Airtel Money</span>
              </button>

              <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 opacity-60">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-sm font-extrabold text-rose-500">M</span>
                <span className="text-xs font-bold text-slate-500">Vodacom</span>
                <span className="text-[10px] font-bold text-amber-600">Bientôt</span>
              </div>

              <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 opacity-60">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-sm font-extrabold text-purple-500">A</span>
                <span className="text-xs font-bold text-slate-500">Africell</span>
                <span className="text-[10px] font-bold text-amber-600">Bientôt</span>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold text-slate-900">2. Numéro Mobile Money (RDC)</p>
            <div className="flex overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <span className="flex items-center gap-1.5 bg-slate-50 px-3.5 text-sm font-bold text-slate-700">🇨🇩 +243</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="820000000"
                className="h-12 flex-1 px-3 text-sm font-semibold outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold text-slate-900">3. Montant à payer</p>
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
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <button type="button" onClick={() => setAmount("5000")} className="h-9 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700">5 000 FC</button>
              <button type="button" onClick={() => setAmount("10000")} className="h-9 rounded-full border border-[#1f5eff]/40 bg-blue-50 text-xs font-bold text-[#1f5eff]">10 000 FC</button>
              <button type="button" onClick={() => setAmount(String(Math.round(due)))} className="h-9 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700">Tout payer</button>
            </div>
          </div>

          <HoldButton
            disabled={busy || !active}
            duree={750}
            className="h-12 w-full rounded-full bg-gradient-to-r from-[#2970ff] to-[#1f5eff] text-sm font-extrabold text-white shadow-lg"
          >
            {busy ? "Envoi…" : `Maintenir : ${cdf(numericAmount)} · ${netLabel}`}
          </HoldButton>
          <p className="text-center text-[11px] text-slate-500">
            Minimum 800 FC · Frais flasshpay pris en charge (0 FC client)
          </p>
        </form>
      </div>
    </AppShell>
  );
}
