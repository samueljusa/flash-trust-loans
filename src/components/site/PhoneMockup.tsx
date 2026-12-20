import { motion } from "motion/react";
import { Lock, ShieldCheck, Smartphone, Wifi } from "lucide-react";

export function PhoneMockup() {
  return (
    <div className="relative mx-auto flex h-[430px] w-[320px] items-center justify-center sm:h-[460px] sm:w-[370px]">
      {/* Halo ambiant verre clair */}
      <div className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-br from-[#1f5eff]/22 via-[#38bdf8]/18 to-emerald-300/15 blur-3xl" />

      {/* Anneau orbital avec logos contre-rotés (restent parfaitement droits) */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute h-[310px] w-[310px] rounded-full border border-dashed border-[#1f5eff]/25 sm:h-[345px] sm:w-[345px]"
      >
        <div className="absolute -top-6 left-1/2 -translate-x-1/2">
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/90 bg-white/95 p-1.5 shadow-[0_12px_28px_-10px_rgba(249,115,22,0.55)] backdrop-blur-xl"
          >
            <img src="/orange-money.webp" alt="Orange Money" className="h-full w-full rounded-xl object-cover" />
          </motion.div>
        </div>

        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2">
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/90 bg-white/95 p-1.5 shadow-[0_12px_28px_-10px_rgba(220,38,38,0.5)] backdrop-blur-xl"
          >
            <img src="/airtel-money.png" alt="Airtel Money" className="h-full w-full rounded-xl object-contain" />
          </motion.div>
        </div>

        <div className="absolute top-1/2 -left-7 -translate-y-1/2">
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
            className="flex h-11 items-center justify-center rounded-2xl border border-white/90 bg-emerald-50/95 px-3 text-[11px] font-extrabold text-emerald-700 shadow-[0_12px_28px_-10px_rgba(16,185,129,0.55)] backdrop-blur-xl"
          >
            M-Pesa
          </motion.div>
        </div>
      </motion.div>

      {/* Châssis 3D Titanium iPhone fidèle à la maquette */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96, rotateY: -8 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotateY: -6 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ rotateY: 0, scale: 1.02 }}
        style={{ perspective: 1000 }}
        className="relative z-10 w-[204px] rounded-[36px] bg-gradient-to-br from-[#525866] via-[#1c2029] to-[#3f4654] p-[4px] shadow-[0_32px_60px_-20px_rgba(15,23,42,0.55),inset_0_1px_1px_rgba(255,255,255,0.45)]"
      >
        {/* Boutons latéraux réalistes */}
        <span className="pointer-events-none absolute -left-[2.5px] top-20 h-7 w-[2.5px] rounded-l bg-slate-500/80" />
        <span className="pointer-events-none absolute -left-[2.5px] top-30 h-11 w-[2.5px] rounded-l bg-slate-500/80" />
        <span className="pointer-events-none absolute -right-[2.5px] top-28 h-14 w-[2.5px] rounded-r bg-slate-500/80" />

        {/* Écran interne */}
        <div className="relative overflow-hidden rounded-[32px] border-[3px] border-black bg-[#eef2ff] px-3 pb-3 pt-2">
          {/* Reflet verre diagonal */}
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/45 blur-2xl" />

          {/* Barre de statut + Dynamic Island */}
          <div className="relative z-10 mb-2.5 flex items-center justify-between text-[8px] font-bold text-slate-700">
            <span>16:08</span>
            <div className="h-[15px] w-[54px] rounded-full bg-black shadow-inner" />
            <span className="flex items-center gap-0.5"><Wifi className="h-2.5 w-2.5" /> 5G</span>
          </div>

          {/* En-tête mini app */}
          <div className="relative z-10 mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <img src="/logo.jpg" alt="FP" className="h-5 w-5 rounded-md object-cover shadow-sm" />
              <span className="text-[10px] font-extrabold text-slate-900">Flash Pret</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[8px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> RDC
            </span>
          </div>

          {/* Carte plafond bleu dégradé */}
          <div className="relative z-10 rounded-2xl bg-gradient-to-br from-[#1f5eff] via-[#2b74ff] to-[#38bdf8] p-3 text-white shadow-[0_12px_24px_-10px_rgba(31,94,255,0.6)]">
            <p className="text-[9px] font-medium text-white/85">Plafond évolutif</p>
            <p className="mt-0.5 text-[18px] font-extrabold tracking-tight">1 000 000 FC</p>
            <p className="mt-0.5 text-[9px] font-semibold text-white/90">Jusqu&apos;à 120 jours</p>
          </div>

          {/* Mini cartes verre */}
          <div className="relative z-10 mt-2.5 grid grid-cols-2 gap-1.5">
            <div className="rounded-xl border border-white/90 bg-white/80 p-2 backdrop-blur-md">
              <Smartphone className="h-3.5 w-3.5 text-[#1f5eff]" />
              <p className="mt-1 text-[8.5px] font-bold text-slate-800">Mobile Money</p>
            </div>
            <div className="rounded-xl border border-white/90 bg-white/80 p-2 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <p className="mt-1 text-[8.5px] font-bold text-slate-800">100 % vérifié</p>
            </div>
          </div>

          {/* Mini plafond verrouillé */}
          <div className="relative z-10 mt-2 flex items-center justify-between rounded-xl border border-white/90 bg-white/75 px-2.5 py-2 backdrop-blur-md">
            <span className="flex items-center gap-1 text-[8.5px] font-bold text-slate-700">
              <Lock className="h-3 w-3 text-slate-400" /> Paliers progressifs
            </span>
            <span className="rounded-full bg-[#1f5eff]/10 px-1.5 py-0.5 text-[8px] font-extrabold text-[#1f5eff]">1–6</span>
          </div>

          {/* Mini CTA */}
          <div className="relative z-10 mt-2.5 rounded-full bg-slate-900 py-2 text-center text-[9.5px] font-extrabold text-white shadow-md">
            Créer mon compte
          </div>

          {/* Barre home iPhone */}
          <div className="mx-auto mt-2.5 h-[3px] w-16 rounded-full bg-slate-900/80" />
        </div>
      </motion.div>
    </div>
  );
}
