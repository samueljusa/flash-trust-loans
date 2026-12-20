import { motion } from "motion/react";

// Téléphone compact (maquette) : aucune donnée financière affichée, seulement l'aperçu visuel.
export function PhoneMockup() {
  return (
    <div className="relative mx-auto w-[180px] sm:w-[200px]">
      <div className="rounded-[2.2rem] bg-[#0f172a] p-2 shadow-[0_30px_60px_-20px_rgba(31,94,255,0.35)]">
        <div className="overflow-hidden rounded-[1.9rem] bg-[#eef2ff] p-4">
          <p className="text-xs text-slate-500">Bonjour</p>
          <div className="mt-3 rounded-2xl bg-white/80 p-4 shadow-sm backdrop-blur-xl">
            <p className="text-[11px] font-semibold text-slate-500">Prêt accepté</p>
            <p className="mt-1 text-xl font-bold text-slate-900">Jusqu'à 1 000 000 FC</p>
          </div>
          <div className="mt-3 h-10 rounded-full bg-[#1f5eff]" />
        </div>
      </div>
    </div>
  );
}

const LOGOS = ["Orange Money", "Airtel Money", "M-Pesa"];

// Logos Mobile Money en rotation circulaire autour du téléphone.
export function LogosCirculaires() {
  return (
    <div className="relative mx-auto mt-8 h-44 w-44">
      <motion.div className="absolute inset-0" animate={{ rotate: 360 }} transition={{ duration: 16, repeat: Infinity, ease: "linear" }}>
        {LOGOS.map((nom, i) => {
          const angle = (i / LOGOS.length) * Math.PI * 2;
          return (
            <motion.span
              key={nom}
              className="absolute left-1/2 top-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md"
              style={{
                background: "rgba(255,255,255,0.78)",
                backdropFilter: "blur(24px) saturate(180%)",
                transform: `translate(-50%,-50%) translate(${Math.cos(angle) * 80}px, ${Math.sin(angle) * 80}px)`,
              }}
              animate={{ rotate: -360 }}
              transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
            >
              {nom}
            </motion.span>
          );
        })}
      </motion.div>
    </div>
  );
}
