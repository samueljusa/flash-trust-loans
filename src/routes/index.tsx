import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PhoneMockup, LogosCirculaires } from "@/components/site/PhoneMockup";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("Flash Pret — Microcrédit rapide par Mobile Money en RDC", "Jusqu'à 1 000 000 FC et jusqu'à 120 jours pour rembourser. Recevez l'argent sur Mobile Money."),
  component: Home,
});

// Landing reproduite de la maquette apercu-flash-pret-complet.html : verre clair, bleu #1f5eff.
const glass = {
  background: "rgba(255, 255, 255, 0.78)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
} as const;

function Home() {
  return (
    <AppShell>
      <div style={{ background: "#eef2ff" }} className="min-h-screen text-slate-900">
        {/* Hero : 1 colonne sur mobile, 2 colonnes sur PC */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:py-20 lg:grid-cols-2">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-slate-600" style={glass}>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Disponible partout en RDC
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
              L'argent qu'il vous faut.
              <span className="block text-[#1f5eff]">Reçu sur Mobile Money.</span>
            </h1>
            <p className="mt-5 text-lg text-slate-600">
              Jusqu'à 1 000 000 FC, à rembourser sur une durée allant jusqu'à 120 jours.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
              <Link to="/inscription" className="inline-flex h-12 items-center justify-center rounded-full bg-[#1f5eff] px-7 font-semibold text-white shadow-lg">
                Créer mon compte →
              </Link>
              <a href="#comment" className="inline-flex h-12 items-center justify-center rounded-full px-7 font-semibold text-slate-800" style={glass}>
                Comment ça marche
              </a>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <PhoneMockup />
            <LogosCirculaires />
          </div>
        </section>

        {/* Chiffres accrocheurs : aucun taux, frais ni montant de départ */}
        <section className="mx-auto grid max-w-4xl grid-cols-2 gap-4 px-4 pb-16">
          <div className="rounded-3xl p-6 text-center" style={glass}>
            <p className="text-3xl font-extrabold text-[#1f5eff] sm:text-4xl">1 000 000 FC</p>
            <p className="mt-1 text-sm text-slate-600">Jusqu'à</p>
          </div>
          <div className="rounded-3xl p-6 text-center" style={glass}>
            <p className="text-3xl font-extrabold text-[#1f5eff] sm:text-4xl">120 jours</p>
            <p className="mt-1 text-sm text-slate-600">Pour rembourser</p>
          </div>
        </section>

        {/* Comment ça marche */}
        <section id="comment" className="mx-auto max-w-5xl px-4 pb-24">
          <h2 className="text-center text-3xl font-extrabold sm:text-4xl">Comment ça marche</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {["Créez votre compte", "Confirmez votre e-mail", "Vérifiez votre identité", "Recevez l'argent"].map((titre, i) => (
              <div key={titre} className="rounded-3xl p-6" style={glass}>
                <p className="text-sm font-bold text-[#1f5eff]">Étape {i + 1}</p>
                <p className="mt-2 font-semibold">{titre}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
