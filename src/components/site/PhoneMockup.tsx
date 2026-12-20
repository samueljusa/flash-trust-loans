import { motion } from "motion/react";
import { ShieldCheck, Smartphone, Sparkles } from "lucide-react";

export function PhoneMockup() {
  return (
    <div className="relative mx-auto flex h-[390px] w-[300px] items-center justify-center sm:h-[420px] sm:w-[340px]">
      {/* Halo verre clair */}
      <div className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-br from-[#1f5eff]/20 via-[#38bdf8]/20 to-emerald-300/15 blur-3xl" />

      {/* Anneau orbital des réseaux Mobile Money */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute h-[300px] w-[300px] rounded-full border border-dashed border-[#1f5eff]/25 sm:h-[330px] sm:w-[330px]"
      >
        <div className="absolute -top-5 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-2xl border border-white/80 bg-white/90 p-1.5 shadow-lg backdrop-blur-xl">
          <img src="/orange-money.webp" alt="Orange Money" className="h-full w-full rounded-lg object-cover" />
        </div>
        <div className="absolute -bottom-5 left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-2xl border border-white/80 bg-white/90 p-1.5 shadow-lg backdrop-blur-xl">
          <img src="/airtel-money.png" alt="Airtel Money" className="h-full w-full rounded-lg object-contain" />
        </div>
        <div className="absolute top-1/2 -left-6 flex h-10 -translate-y-1/2 items-center justify-center rounded-2xl border border-white/80 bg-emerald-50/95 px-2.5 text-[10px] font-extrabold text-emerald-700 shadow-lg backdrop-blur-xl">
          M-Pesa
        </div>
      </motion.div>

      {/* Téléphone compact 3D */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-[204px] rounded-[34px] border-[5px] border-slate-900 bg-gradient-to-b from-[#eef2ff] to-white p-2.5 shadow-[0_26px_55px_-22px_rgba(15,23,42,0.45)]"
      >
        <div className="mx-auto mb-2.5 h-4 w-16 rounded-full bg-slate-900" />
        <div className="space-y-2.5 rounded-[24px] bg-white/80 p-3 backdrop-blur-xl">
          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
            <span>Flash Pret</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> RDC
            </span>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#1f5eff] to-[#38bdf8] p-3 text-white shadow-md">
            <p className="text-[10px] font-medium text-white/85">Plafond évolutif</p>
            <p className="mt-0.5 text-[19px] font-extrabold tracking-tight">1 000 000 FC</p>
            <p className="mt-1 text-[10px] font-medium text-white/90">Jusqu&apos;à 120 jours</p>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-xl border border-slate-200/70 bg-white/85 p-2">
              <Smartphone className="h-3.5 w-3.5 text-[#1f5eff]" />
              <p className="mt-1 text-[9px] font-bold text-slate-800">Mobile Money</p>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-white/85 p-2">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <p className="mt-1 text-[9px] font-bold text-slate-800">100 % sécurisé</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-2.5 py-2 text-[10px] font-semibold text-white">
            <Sparkles className="h-3 w-3 text-[#38bdf8]" />
            <span>Réponse rapide</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
