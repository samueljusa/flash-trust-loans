import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Clock, ShieldCheck, Smartphone, UserPlus, ScanFace, Wallet, ChevronDown } from "lucide-react";
import { useState } from "react";
import { motion } from "motion/react";
import { PhoneMockup } from "@/components/site/PhoneMockup";
import { InstallButton } from "@/components/InstallButton";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    seo(
      "Flash Pret — Microcrédit rapide par Mobile Money en RDC",
      "Obtenez jusqu'à 1 000 000 FC sur votre Mobile Money en RDC. Jusqu'à 120 jours selon votre profil, 100 % en ligne et sécurisé.",
    ),
  component: Home,
});

const STEPS = [
  { icon: UserPlus, title: "Créez votre compte", desc: "Inscription rapide avec votre numéro Mobile Money RDC (+243)." },
  { icon: ScanFace, title: "Vérifiez votre identité", desc: "Envoyez votre pièce d'identité et un selfie sécurisé." },
  { icon: CheckCircle2, title: "Activation du dossier", desc: "Notre équipe valide votre profil et active vos notifications." },
  { icon: Wallet, title: "Recevez vos fonds", desc: "Choisissez votre plafond et recevez l'argent sur Mobile Money." },
];

const FAQS = [
  { q: "Qui peut demander un prêt sur Flash Pret ?", a: "Toute personne majeure résidant en République démocratique du Congo avec un numéro Mobile Money actif (+243)." },
  { q: "Quel montant maximum puis-je obtenir ?", a: "Votre plafond évolue progressivement jusqu'à 1 000 000 FC selon votre historique de remboursement." },
  { q: "Sur quels réseaux puis-je recevoir l'argent ?", a: "Orange Money et Airtel Money sont actifs. M-Pesa et Africell arrivent très bientôt." },
  { q: "Comment fonctionne la durée ?", a: "Les échéances s'adaptent à votre niveau, jusqu'à 120 jours pour les plafonds supérieurs." },
];

function Home() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div
      className="min-h-screen text-slate-900"
      style={{
        background:
          "radial-gradient(circle at 12% 10%, rgba(56,189,248,0.22), transparent 38%), radial-gradient(circle at 88% 12%, rgba(31,94,255,0.16), transparent 40%), #eef2ff",
      }}
    >
      {/* En-tête verre clair épuré */}
      <header className="sticky top-0 z-40 border-b border-slate-900/5 bg-[#f4f7ff]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-slate-900">
            <img src="/logo.jpg" alt="Flash Pret" className="h-9 w-9 rounded-xl object-cover shadow-sm" />
            <span>Flash Pret</span>
          </Link>
          <div className="flex items-center gap-2">
            <InstallButton />
            <Link
              to="/connexion"
              className="inline-flex h-9 items-center justify-center rounded-full bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              Connexion
            </Link>
          </div>
        </div>
      </header>

      {/* Hero verre clair 2 colonnes responsive */}
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
        <section className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="text-center lg:text-left"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-xl">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Disponible uniquement en RDC
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Votre crédit,
              <br />
              <span className="bg-gradient-to-r from-[#1f5eff] to-[#38bdf8] bg-clip-text text-transparent">
                simple et instantané.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0">
              Jusqu&apos;à <strong className="font-extrabold text-slate-900">1 000 000 FC</strong>, directement sur votre
              Mobile Money. Une demande guidée étape par étape, 100 % en ligne.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                to="/inscription"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-7 text-sm font-bold text-white shadow-[0_14px_30px_-14px_rgba(15,23,42,0.55)] transition hover:scale-[1.02] hover:bg-slate-800 sm:w-auto"
              >
                Créer mon compte
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#comment"
                className="inline-flex h-12 w-full items-center justify-center rounded-full border border-slate-900/10 bg-white/80 px-7 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur-xl transition hover:bg-white sm:w-auto"
              >
                Comment ça marche
              </a>
            </div>
          </motion.div>

          <PhoneMockup />
        </section>

        {/* Cartes chiffres clés en verre clair */}
        <section className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            { icon: Wallet, value: "1 000 000 FC", label: "Plafond maximum" },
            { icon: Clock, value: "Jusqu'à 120 j", label: "Échéances évolutives" },
            { icon: Smartphone, value: "Mobile Money", label: "Orange & Airtel RDC" },
            { icon: ShieldCheck, value: "100 % sécurisé", label: "Identité & anti-fraude" },
          ].map(({ icon: Icon, value, label }) => (
            <div
              key={label}
              className="rounded-3xl border border-white/85 bg-white/75 p-4 shadow-[0_20px_44px_-24px_rgba(15,23,42,0.22)] backdrop-blur-xl sm:p-5"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#1f5eff]/10 text-[#1f5eff]">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">{value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{label}</p>
            </div>
          ))}
        </section>

        {/* Comment ça marche */}
        <section id="comment" className="mt-16 scroll-mt-24">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1f5eff]">Comment ça marche</span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Quatre étapes simples.
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, desc }, idx) => (
              <div
                key={title}
                className="rounded-3xl border border-white/85 bg-white/75 p-5 shadow-[0_20px_44px_-24px_rgba(15,23,42,0.18)] backdrop-blur-xl"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1f5eff] to-[#38bdf8] text-white shadow-sm">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-400">0{idx + 1}</span>
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto mt-16 max-w-3xl">
          <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Questions fréquentes
          </h2>
          <div className="mt-6 space-y-3">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-white/85 bg-white/75 shadow-sm backdrop-blur-xl"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-slate-900"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Moyens de paiement en RDC (maquette) */}
      <section className="mx-auto max-w-3xl px-4 pb-16">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Moyens de paiement en RDC</h2>
          <p className="mt-3 text-slate-600">Remboursement direct Mobile Money.</p>
        </div>
        <div className="mt-8 space-y-4">
          {[
            { nom: "Orange Money", etat: "Actif · 0 FC de frais", couleur: "text-emerald-600", logo: "bg-black text-white", lettre: "OM" },
            { nom: "Airtel Money", etat: "Actif · 0 FC de frais", couleur: "text-emerald-600", logo: "bg-red-600 text-white", lettre: "A" },
            { nom: "Vodacom M-Pesa", etat: "Bientôt disponible", couleur: "text-amber-600", logo: "bg-red-100 text-red-600", lettre: "M" },
          ].map((m) => (
            <div key={m.nom} className="flex items-center gap-4 rounded-3xl bg-white/80 p-5 shadow-sm backdrop-blur-xl">
              <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold ${m.logo}`}>{m.lettre}</span>
              <div>
                <p className="font-bold text-slate-900">{m.nom}</p>
                <p className={`text-sm font-semibold ${m.couleur}`}>{m.etat}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <footer className="border-t border-slate-900/5 bg-white/50 py-6 text-center text-xs text-slate-500 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-4 px-4">
          <span>© 2026 Flash Pret · Kinshasa, RDC</span>
          <Link to="/conditions" className="hover:text-slate-800">Conditions</Link>
          <Link to="/mentions-legales" className="hover:text-slate-800">Confidentialité</Link>
          <Link to="/faq" className="hover:text-slate-800">FAQ</Link>
        </div>
      </footer>
    </div>
  );
}
