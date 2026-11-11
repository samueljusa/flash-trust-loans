import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { motion, useScroll, useTransform, AnimatePresence } from "motion/react";
import { ShieldCheck, Smartphone, TrendingUp, Clock, UserPlus, ScanFace, HandCoins, Wallet, Eye, Lock, Languages, ArrowRight, Check } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Reveal, Stagger, StaggerItem, CountUp, ease } from "@/components/motion";
import { PhoneMockup } from "@/components/site/PhoneMockup";
import { Faq } from "@/components/site/Faq";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { LEVELS, computeLoan, usd, cdf } from "@/lib/loan";
import { useSettings } from "@/lib/useSettings";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => seo("Flash Pret — Microcrédit rapide par Mobile Money en RDC", "Empruntez de 5 $ à 200 $ et recevez l'argent sur Mobile Money. Coût affiché à l'avance, remboursement flexible, niveau de confiance évolutif."),
  component: Home,
});

function Home() {
  return (
    <AppShell wide>
      <Hero />
      <Numbers />
      <Steps />
      <Simulator />
      <Levels />
      <Why />
      <FaqSection />
      <FinalCta />
    </AppShell>
  );
}

function Section({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <section id={id} className={`px-4 py-20 sm:py-28 ${className}`}><div className="mx-auto max-w-6xl">{children}</div></section>;
}

function Heading({ eyebrow, title, sub, center = true, dark = false }: { eyebrow: string; title: React.ReactNode; sub?: string; center?: boolean; dark?: boolean }) {
  return (
    <Reveal className={`mb-12 max-w-3xl ${center ? "mx-auto text-center" : ""}`}>
      <p className={`text-sm font-semibold ${dark ? "text-accent" : "text-primary"}`}>{eyebrow}</p>
      <h2 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{title}</h2>
      {sub && <p className={`mt-4 text-lg ${dark ? "text-ink-muted" : "text-muted-foreground"}`}>{sub}</p>}
    </Reveal>
  );
}

function Hero() {
  const t = useT();
  const { user } = useAuth();
  const s = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const phoneY = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const phoneScale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  const word = (w: string, i: number) => (
    <motion.span key={i} className="inline-block" initial={{ opacity: 0, y: 30, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.9, delay: 0.1 + i * 0.08, ease }}>{w}&nbsp;</motion.span>
  );

  return (
    <div ref={ref} className="bg-hero relative overflow-hidden px-4 pb-16 pt-14 sm:pt-24">
      <motion.div style={{ opacity: textOpacity }} className="mx-auto max-w-4xl text-center">
        <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}
          className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />{t("Disponible partout en RDC", "Ezali na RDC mobimba")}
        </motion.span>
        <h1 className="mt-6 text-[2.75rem] font-bold leading-[1.02] tracking-tight sm:text-7xl">
          {t("L'argent qu'il vous faut.", "Mbongo oyo osengeli.").split(" ").map(word)}
          <br />
          <motion.span className="text-gradient inline-block" initial={{ opacity: 0, y: 30, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, delay: 0.5, ease }}>
            {t("En un éclair.", "Mbangu mbangu.")}
          </motion.span>
        </h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.7, ease }}
          className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground sm:text-xl">
          {t("Empruntez de 5 $ à 200 $, recevez l'argent sur votre Mobile Money et remboursez à votre rythme. Le coût est affiché avant de confirmer.",
             "Defa 5 $ kino 200 $, zwa mbongo na Mobile Money mpe zongisa ndenge olingi. Ntalo emonisami liboso.")}
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.85, ease }}
          className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild><Link to={user ? "/demande" : "/inscription"}>{t("Demander un prêt", "Senga nyongo")}<ArrowRight /></Link></Button>
          <Button size="lg" variant="outline" asChild><Link to="/conditions">{t("Voir les tarifs", "Tala ntalo")}</Link></Button>
        </motion.div>
      </motion.div>
      <motion.div style={{ y: phoneY, scale: phoneScale }} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 0.6, ease }} className="mt-16">
        <PhoneMockup rate={s.interest_rate} fee={s.fee_cdf} />
      </motion.div>
    </div>
  );
}

function Numbers() {
  const t = useT();
  const s = useSettings();
  const items = [
    [<><CountUp value={200} /> $</>, t("Plafond maximum", "Ndelo ya likolo")],
    [<><CountUp value={s.interest_rate} /> %</>, t("Intérêts fixes", "Matomba")],
    [<><CountUp value={s.fee_cdf} /> FC</>, t("Frais de dossier", "Frais ya dossier")],
    [<><CountUp value={s.duration_days} /> {t("j", "m")}</>, t("Pour rembourser", "Mpo na kozongisa")],
  ] as const;
  return (
    <section className="bg-ink px-4 py-16 text-ink-foreground">
      <Stagger className="mx-auto grid max-w-6xl grid-cols-2 gap-y-10 md:grid-cols-4">
        {items.map(([v, k], i) => (
          <StaggerItem key={i} className="text-center">
            <p className="tabular text-4xl font-bold tracking-tight sm:text-5xl">{v}</p>
            <p className="mt-1 text-sm text-ink-muted">{k}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

function Steps() {
  const t = useT();
  const steps = [
    [UserPlus, t("Créez votre compte", "Sala compte"), t("Nom, téléphone et e-mail. Deux minutes suffisent.", "Kombo, telefone mpe e-mail. Minuti mibale.")],
    [ScanFace, t("Vérifiez votre identité", "Talelisa bomoto"), t("Photo de votre carte ou passeport et un selfie.", "Foto ya carte to passeport mpe selfie.")],
    [HandCoins, t("Choisissez un montant", "Pona montant"), t("Selon votre niveau, avec le total à rembourser affiché.", "Engebene niveau na yo, na nyonso ya kozongisa.")],
    [Smartphone, t("Recevez sur Mobile Money", "Zwa na Mobile Money"), t("Dès l'acceptation, l'argent arrive sur votre téléphone.", "Soki endimami, mbongo ekoya na telefone.")],
  ] as const;
  return (
    <Section id="fonctionnement">
      <Heading eyebrow={t("Comment ça marche", "Ndenge esalaka")} title={t("Quatre étapes. Aucune paperasse.", "Makambo minei. Mikanda te.")} sub={t("Tout se passe depuis votre téléphone, du début à la fin.", "Nyonso esalemaka na telefone na yo.")} />
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([Icon, title, desc], i) => (
          <StaggerItem key={i} className="group relative rounded-3xl border bg-card p-6 shadow-soft transition-transform duration-500 hover:-translate-y-1">
            <span className="text-xs font-semibold text-muted-foreground">0{i + 1}</span>
            <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Icon className="h-6 w-6" />
            </div>
            <p className="mt-5 text-lg font-semibold">{title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  );
}

function Simulator() {
  const t = useT();
  const s = useSettings();
  const [amount, setAmount] = useState<number>(50);
  const c = computeLoan(amount, s.interest_rate, s.fee_cdf);
  const Num = ({ v }: { v: string }) => (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span key={v} className="inline-block" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease }}>{v}</motion.span>
    </AnimatePresence>
  );
  return (
    <Section className="bg-ink text-ink-foreground">
      <Heading dark eyebrow={t("Simulateur", "Simulateur")} title={t("Sachez exactement ce que vous payez.", "Yeba malamu oyo okofuta.")} sub={t("Aucun coût caché. Ce que vous voyez ici est ce que vous remboursez.", "Ntalo ya kobombama te.")} />
      <Reveal className="mx-auto max-w-3xl rounded-[2rem] border border-ink-foreground/10 bg-ink-foreground/5 p-6 sm:p-10">
        <p className="text-sm text-ink-muted">{t("Montant emprunté", "Mbongo odefi")}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {LEVELS.map((a) => (
            <button key={a} onClick={() => setAmount(a)}
              className={`relative rounded-2xl py-3 text-lg font-semibold transition ${a === amount ? "text-ink" : "text-ink-foreground hover:bg-ink-foreground/10"}`}>
              {a === amount && <motion.span layoutId="sim-pill" className="absolute inset-0 rounded-2xl bg-ink-foreground" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <span className="relative">{a} $</span>
            </button>
          ))}
        </div>
        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          <div><dt className="text-sm text-ink-muted">{t(`Intérêts (${s.interest_rate} %)`, `Matomba (${s.interest_rate} %)`)}</dt><dd className="tabular mt-1 text-2xl font-semibold"><Num v={usd(c.interest)} /></dd></div>
          <div><dt className="text-sm text-ink-muted">{t("Frais de dossier", "Frais ya dossier")}</dt><dd className="tabular mt-1 text-2xl font-semibold">{cdf(c.feeCdf)}</dd></div>
          <div><dt className="text-sm text-ink-muted">{t("Durée", "Tango")}</dt><dd className="tabular mt-1 text-2xl font-semibold">{t(`${s.duration_days} jours`, `Mikolo ${s.duration_days}`)}</dd></div>
        </dl>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-ink-foreground/10 pt-6">
          <div>
            <p className="text-sm text-ink-muted">{t("Total à rembourser", "Nyonso ya kozongisa")}</p>
            <p className="tabular mt-1 text-5xl font-bold tracking-tight sm:text-6xl"><Num v={usd(c.total)} /></p>
            <p className="mt-1 text-sm text-ink-muted">+ {cdf(c.feeCdf)} {t("de frais", "ya frais")}</p>
          </div>
          <Button size="lg" variant="secondary" asChild><Link to="/inscription">{t("Commencer", "Kobanda")}<ArrowRight /></Link></Button>
        </div>
      </Reveal>
    </Section>
  );
}

function Levels() {
  const t = useT();
  return (
    <Section>
      <Heading eyebrow={t("Niveaux de confiance", "Ba niveaux ya elikya")} title={t("Votre sérieux fait grandir votre limite.", "Bosembo na yo ekomatisa ndelo na yo.")} sub={t("Chaque prêt remboursé à temps vous fait passer au niveau suivant. Un retard vous fait redescendre d'un niveau.", "Nyongo nyonso ozongisi na tango ekomatisa yo. Retard ekokitisa yo.")} />
      <div className="mx-auto flex max-w-4xl items-end justify-between gap-2 sm:gap-4">
        {LEVELS.map((a, i) => (
          <div key={a} className="flex flex-1 flex-col items-center">
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.12 }}
              className="mb-2 text-sm font-bold sm:text-xl">{a} $</motion.p>
            <motion.div
              className={`w-full rounded-t-2xl ${i === 5 ? "bg-brand" : "bg-primary"}`}
              style={{ opacity: 0.35 + i * 0.13 }}
              initial={{ height: 0 }} whileInView={{ height: 40 + i * 36 }} viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.9, delay: i * 0.12, ease }}
            />
            <p className="mt-2 text-[11px] font-medium text-muted-foreground sm:text-xs">{t("Niv.", "Niv.")} {i + 1}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function Why() {
  const t = useT();
  const s = useSettings();
  return (
    <Section className="bg-card">
      <Heading eyebrow={t("Pourquoi Flash Pret", "Mpo na nini Flash Pret")} title={t("Pensé pour la vie de tous les jours.", "Esalemi mpo na bomoi ya mokolo na mokolo.")} />
      <Stagger className="grid gap-4 md:grid-cols-3">
        <StaggerItem className="rounded-3xl bg-background p-8 md:col-span-2">
          <Eye className="h-7 w-7 text-primary" />
          <p className="mt-6 text-2xl font-semibold tracking-tight">{t("Transparence totale", "Polele mobimba")}</p>
          <p className="mt-2 max-w-md text-muted-foreground">{t(`${s.interest_rate} % d'intérêts et ${cdf(s.fee_cdf)} de frais. Rien d'autre. Le total exact est affiché avant chaque demande.`, `${s.interest_rate} % ya matomba mpe ${cdf(s.fee_cdf)}. Eloko mosusu te.`)}</p>
        </StaggerItem>
        <StaggerItem className="rounded-3xl bg-ink p-8 text-ink-foreground">
          <Smartphone className="h-7 w-7 text-accent" />
          <p className="mt-6 text-2xl font-semibold tracking-tight">Mobile Money</p>
          <p className="mt-2 text-ink-muted">{t("Recevez et remboursez depuis votre téléphone.", "Zwa mpe zongisa na telefone.")}</p>
        </StaggerItem>
        <StaggerItem className="rounded-3xl bg-background p-8">
          <ShieldCheck className="h-7 w-7 text-success" />
          <p className="mt-6 text-xl font-semibold tracking-tight">{t("Identité vérifiée", "Bomoto etalelami")}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("Chaque client est contrôlé. Un compte par personne.", "Moto na moto atalelamaka. Compte moko na moto.")}</p>
        </StaggerItem>
        <StaggerItem className="rounded-3xl bg-background p-8">
          <Clock className="h-7 w-7 text-primary" />
          <p className="mt-6 text-xl font-semibold tracking-tight">{t("Remboursement flexible", "Kozongisa pete")}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("En une fois ou petit à petit, avant l'échéance.", "Mbala moko to moke moke.")}</p>
        </StaggerItem>
        <StaggerItem className="rounded-3xl bg-background p-8">
          <Lock className="h-7 w-7 text-foreground" />
          <p className="mt-6 text-xl font-semibold tracking-tight">{t("Données protégées", "Ba sango ebatelami")}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("Vos documents restent privés et chiffrés.", "Mikanda na yo ebombami na sekele.")}</p>
        </StaggerItem>
        <StaggerItem className="rounded-3xl bg-background p-8 md:col-span-2">
          <TrendingUp className="h-7 w-7 text-primary" />
          <p className="mt-6 text-2xl font-semibold tracking-tight">{t("Une limite qui évolue avec vous", "Ndelo oyo ekolaka elongo na yo")}</p>
          <p className="mt-2 max-w-md text-muted-foreground">{t("Commencez à 5 $ et montez jusqu'à 200 $ en remboursant à temps.", "Banda na 5 $ kino 200 $.")}</p>
        </StaggerItem>
        <StaggerItem className="rounded-3xl bg-background p-8">
          <Languages className="h-7 w-7 text-primary" />
          <p className="mt-6 text-xl font-semibold tracking-tight">{t("Français et lingala", "Français mpe lingala")}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("Utilisez le site dans la langue qui vous convient.", "Salela site na lokota olingi.")}</p>
        </StaggerItem>
      </Stagger>
    </Section>
  );
}

function FaqSection() {
  const t = useT();
  const s = useSettings();
  return (
    <Section id="faq">
      <Heading eyebrow="FAQ" title={t("Vos questions, nos réponses.", "Mituna na yo, biyano na biso.")} />
      <Reveal className="mx-auto max-w-3xl"><Faq s={s} /></Reveal>
    </Section>
  );
}

function FinalCta() {
  const t = useT();
  const { user } = useAuth();
  return (
    <section className="px-4 pb-24">
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-ink px-6 py-16 text-center text-ink-foreground sm:py-24">
        <div className="bg-brand pointer-events-none absolute -top-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full opacity-30 blur-3xl" />
        <h2 className="relative text-4xl font-bold tracking-tight sm:text-6xl">{t("Prêt quand vous l'êtes.", "Tango nyonso olingi.")}</h2>
        <p className="relative mx-auto mt-4 max-w-md text-lg text-ink-muted">{t("Ouvrez votre compte gratuitement et faites votre première demande aujourd'hui.", "Fungola compte ofele mpe senga lelo.")}</p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" variant="secondary" asChild><Link to={user ? "/demande" : "/inscription"}>{t("Demander un prêt", "Senga nyongo")}<ArrowRight /></Link></Button>
        </div>
        <ul className="relative mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink-muted">
          {[t("Ouverture gratuite", "Ofele"), t("Réponse dans votre espace", "Eyano na esika na yo"), t("Un seul prêt à la fois", "Nyongo moko")].map((x) => (
            <li key={x} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-accent" />{x}</li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
