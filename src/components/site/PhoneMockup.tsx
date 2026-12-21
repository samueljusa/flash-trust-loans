import { motion } from "motion/react";

// Téléphone 3D (spécification de la maquette) : zone 320×430 (sm : 370×460), châssis titane 204 px,
// orbite pointillée 310 px (sm : 345 px) de 22 s, logos Mobile Money contre-rotés pour rester droits.
const ORBIT_SPIN = { duration: 22, repeat: Infinity, ease: "linear" as const };

export function PhoneMockup() {
  return (
    <div className="relative mx-auto flex h-[430px] w-[320px] items-center justify-center sm:h-[460px] sm:w-[370px]">
      {/* Halo flou derrière */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#1f5eff]/22 to-[#38bdf8]/18 blur-3xl" />

      {/* Orbite pointillée, en rotation */}
      <motion.div
        className="pointer-events-none absolute h-[310px] w-[310px] rounded-full border border-dashed border-[#1f5eff]/25 sm:h-[345px] sm:w-[345px]"
        animate={{ rotate: 360 }}
        transition={ORBIT_SPIN}
      >
        <Logo pos="top" className="-top-6 left-1/2 -translate-x-1/2" src="/orange-money.webp" alt="Orange Money" />
        <Logo pos="bottom" className="-bottom-6 left-1/2 -translate-x-1/2" src="/airtel-money.png" alt="Airtel Money" />
        <Badge className="top-1/2 -left-7 -translate-y-1/2" text="M-Pesa" />
      </motion.div>

      {/* Châssis 3D titane */}
      <motion.div
        className="relative w-[204px] rounded-[36px] bg-gradient-to-b from-[#525866] via-[#1c2029] to-[#3f4654] p-[4px] shadow-[0_40px_70px_-20px_rgba(15,23,42,0.55)]"
        style={{ transformStyle: "preserve-3d" }}
        initial={{ rotateY: -6 }}
        animate={{ rotateY: -6 }}
        whileHover={{ rotateY: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Boutons latéraux */}
        <span className="absolute -left-[2.5px] top-24 h-10 w-[2.5px] rounded-l bg-slate-400" />
        <span className="absolute -left-[2.5px] top-36 h-14 w-[2.5px] rounded-l bg-slate-400" />
        <span className="absolute -right-[2.5px] top-32 h-16 w-[2.5px] rounded-r bg-slate-400" />

        {/* Écran */}
        <div className="relative h-[420px] overflow-hidden rounded-[32px] border-[3px] border-black bg-[#eef2ff]">
          {/* Reflet verre */}
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-24 rotate-[30deg] bg-white/30 blur-md" />

          {/* Barre de statut + Dynamic Island */}
          <div className="relative flex items-center justify-between px-5 pt-2.5 text-[9px] font-semibold text-slate-900">
            <span>16:08</span>
            <span className="absolute left-1/2 top-2 h-[15px] w-[54px] -translate-x-1/2 rounded-full bg-black" />
            <span>5G · 100%</span>
          </div>

          {/* En-tête */}
          <div className="mt-6 flex items-center justify-between px-4">
            <div className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#1f5eff] to-[#38bdf8] text-[10px] text-white">⚡</span>
              <span className="text-[11px] font-extrabold text-slate-900">Flash Pret</span>
            </div>
            <span className="rounded-full bg-white px-2 py-0.5 text-[8px] font-bold text-slate-600">🇨🇩 RDC</span>
          </div>

          {/* Carte bleue */}
          <div className="mx-3 mt-3 rounded-2xl bg-gradient-to-br from-[#1f5eff] to-[#38bdf8] p-3.5 text-white shadow-lg">
            <p className="text-[8px] uppercase tracking-widest opacity-80">Plafond</p>
            <p className="mt-1 text-[17px] font-extrabold tracking-tight">1 000 000 FC</p>
            <p className="text-[9px] opacity-90">Jusqu'à 120 jours</p>
          </div>

          {/* Mini-cartes verre */}
          <div className="mx-3 mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/70 p-2.5 shadow-sm backdrop-blur-xl">
              <p className="text-[8px] font-semibold text-slate-500">Mobile Money</p>
              <p className="mt-0.5 text-[10px] font-bold text-slate-900">Orange · Airtel</p>
            </div>
            <div className="rounded-xl bg-white/70 p-2.5 shadow-sm backdrop-blur-xl">
              <p className="text-[8px] font-semibold text-slate-500">Sécurité</p>
              <p className="mt-0.5 text-[10px] font-bold text-emerald-600">100 % vérifié</p>
            </div>
          </div>

          {/* Paliers progressifs 1 à 6 */}
          <div className="mx-3 mt-3">
            <p className="text-[8px] font-semibold text-slate-500">Paliers progressifs</p>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <span key={n} className={`h-1.5 flex-1 rounded-full ${n === 1 ? "bg-[#1f5eff]" : "bg-slate-300"}`} />
              ))}
            </div>
          </div>

          {/* Bouton noir */}
          <div className="mx-3 mt-4 rounded-full bg-[#0f172a] py-2 text-center text-[10px] font-bold text-white">Créer mon compte</div>

          {/* Barre home */}
          <div className="absolute bottom-2 left-1/2 h-1 w-20 -translate-x-1/2 rounded-full bg-slate-900/80" />
        </div>
      </motion.div>
    </div>
  );
}

// Logo Mobile Money sur l'orbite : contre-rotation (-360°) pour rester droit.
function Logo({ src, alt, className }: { pos: "top" | "bottom"; src: string; alt: string; className: string }) {
  return (
    <div className={`absolute ${className}`}>
      <motion.div
        animate={{ rotate: -360 }}
        transition={ORBIT_SPIN}
        className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/90 bg-white/95 p-1.5 shadow-lg backdrop-blur-xl"
      >
        <img src={src} alt={alt} className="h-full w-full rounded-xl object-contain" />
      </motion.div>
    </div>
  );
}

function Badge({ text, className }: { text: string; className: string }) {
  return (
    <div className={`absolute ${className}`}>
      <motion.div
        animate={{ rotate: -360 }}
        transition={ORBIT_SPIN}
        className="flex h-11 items-center justify-center rounded-2xl border border-white/90 bg-emerald-50/95 px-3 text-[11px] font-extrabold text-emerald-700 shadow-lg"
      >
        {text}
      </motion.div>
    </div>
  );
}
