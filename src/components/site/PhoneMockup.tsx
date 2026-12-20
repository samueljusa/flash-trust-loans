import { motion } from "motion/react";
import { Check, Zap, Smartphone, TrendingUp } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cdf, computeLoan } from "@/lib/loan";

export function PhoneMockup({ rate, fee }: { rate: number; fee: number }) {
  const t = useT();
  const c = computeLoan(14000, rate, fee);
  return (
    <div className="relative mx-auto w-[190px] sm:w-[210px]">
      <div className="relative rounded-[2.8rem] bg-ink p-2.5 shadow-float">
        <div className="relative overflow-hidden rounded-[2.3rem] bg-background">
          <div className="absolute left-1/2 top-2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-ink" />
          <div className="space-y-3 px-4 pb-6 pt-12">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-muted-foreground">{t("Bonjour, Grâce", "Mbote, Grâce")}</p>
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-ink text-accent"><Zap className="h-3 w-3 fill-current" /></span>
            </div>
            <div className="rounded-2xl bg-card p-4 shadow-soft">
              <p className="text-[10px] font-medium text-muted-foreground">{t("Prêt en cours", "Nyongo ya sikoyo")}</p>
              <p className="mt-0.5 text-3xl font-bold tracking-tight">{cdf(c.amount)}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                <motion.div className="h-full rounded-full bg-primary" initial={{ width: "0%" }} animate={{ width: "62%" }} transition={{ duration: 1.6, delay: 0.8, ease: [0.22, 1, 0.36, 1] }} />
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
                <span>{t("Remboursé 62 %", "Ezongisami 62 %")}</span><span>{cdf(c.total)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-card p-3 shadow-soft">
                <TrendingUp className="h-4 w-4 text-primary" />
                <p className="mt-2 text-[10px] text-muted-foreground">{t("Niveau", "Niveau")}</p>
                <p className="text-sm font-bold">4 / 6</p>
              </div>
              <div className="rounded-2xl bg-card p-3 shadow-soft">
                <Smartphone className="h-4 w-4 text-success" />
                <p className="mt-2 text-[10px] text-muted-foreground">{t("Frais", "Frais")}</p>
                <p className="text-sm font-bold">{cdf(c.feeCdf)}</p>
              </div>
            </div>
            <div className="rounded-2xl bg-primary p-3 text-center text-xs font-semibold text-primary-foreground">{t("Rembourser", "Kozongisa")}</div>
          </div>
        </div>
      </div>
      <motion.div
        className="absolute -left-10 top-24 flex items-center gap-2 rounded-2xl bg-card/95 px-3 py-2.5 shadow-soft backdrop-blur sm:-left-20"
        initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0, y: [0, -6, 0] }}
        transition={{ opacity: { delay: 1.2, duration: 0.6 }, x: { delay: 1.2, duration: 0.6 }, y: { delay: 1.8, duration: 4, repeat: Infinity, ease: "easeInOut" } }}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-success/15 text-success"><Check className="h-4 w-4" /></span>
        <div><p className="text-[11px] font-semibold leading-tight">{t("Prêt accepté", "Nyongo endimami")}</p><p className="text-[10px] text-muted-foreground">{t("à l'instant", "sikoyo")}</p></div>
      </motion.div>
      <motion.div
        className="absolute -right-8 bottom-28 flex items-center gap-2 rounded-2xl bg-card/95 px-3 py-2.5 shadow-soft backdrop-blur sm:-right-16"
        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0, y: [0, 6, 0] }}
        transition={{ opacity: { delay: 1.6, duration: 0.6 }, x: { delay: 1.6, duration: 0.6 }, y: { delay: 2.2, duration: 4.5, repeat: Infinity, ease: "easeInOut" } }}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-accent-foreground"><Smartphone className="h-4 w-4" /></span>
        <div><p className="text-[11px] font-semibold leading-tight">+ {cdf(c.amount)}</p><p className="text-[10px] text-muted-foreground">Mobile Money</p></div>
      </motion.div>
    </div>
  );
}

// Logos de paiement mobile en rotation circulaire (FC).
const LOGOS = ["Orange Money", "Airtel Money", "M-Pesa"];
export function LogosCirculaires() {
  return (
    <div className="relative mx-auto mt-8 h-40 w-40">
      <motion.div className="absolute inset-0" animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }}>
        {LOGOS.map((nom, i) => {
          const angle = (i / LOGOS.length) * Math.PI * 2;
          return (
            <motion.span key={nom} className="absolute left-1/2 top-1/2 whitespace-nowrap rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-soft"
              style={{ transform: `translate(-50%,-50%) translate(${Math.cos(angle) * 70}px, ${Math.sin(angle) * 70}px)` }}
              animate={{ rotate: -360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }}>
              {nom}
            </motion.span>
          );
        })}
      </motion.div>
      <div className="absolute inset-0 m-auto h-12 w-12 rounded-full bg-primary/10" />
    </div>
  );
}
