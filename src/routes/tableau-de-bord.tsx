import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Bell, ShieldAlert, ShieldCheck, HandCoins, Wallet, History, Award, ArrowRight, Clock, Check, Hourglass } from "lucide-react";
import { AppShell, Notice } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Stagger, StaggerItem, ease } from "@/components/motion";
import { useAuth } from "@/lib/auth";
import { useT, useLang } from "@/lib/i18n";
import { getDb } from "@/lib/db";
import { maxAmountForLevel, cdf, LEVELS } from "@/lib/loan";
import { useMyLoans, remaining, fmtDate, type Loan } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/tableau-de-bord")({
  head: () => seo("Mon espace — Flash Pret", "Suivez votre prêt, votre niveau de confiance et vos notifications."),
  component: () => <AppShell auth><Dashboard /></AppShell>,
});

type Notif = { id: string; message: string; read: boolean; created_at: string };

// Carrousel horizontal des plafonds : niveau 1 ouvert, niveaux 2 à 6 verrouillés (cadenas).
function PlafondsCarrousel({ niveau, actif }: { niveau: number; actif: boolean }) {
  const t = useT();
  return (
    <div className="mt-6 space-y-3">
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
        {LEVELS.map((plafond, i) => {
          const n = i + 1;
          const ouvert = n <= niveau && !actif;
          return (
            <div key={n} className={`snap-start min-w-[160px] rounded-2xl border p-4 ${ouvert ? "bg-card shadow-soft" : "bg-muted/40 opacity-70"}`}>
              <p className="text-xs text-muted-foreground">{t(`Plafond ${n}`, `Ndelo ${n}`)}</p>
              <p className="mt-1 text-lg font-bold">{cdf(plafond)}</p>
              <p className="mt-2 text-xs">{t(`Taux : ${n === 1 ? "25" : "25"} % par jour`, "")}</p>
              {!ouvert && <p className="mt-2 text-xs text-muted-foreground">🔒 {t("Verrouillé", "Efungami")}</p>}
            </div>
          );
        })}
      </div>
      {actif && <p className="text-sm text-muted-foreground">🔒 {t("Un seul prêt actif à la fois.", "Nyongo moko kaka na mbala moko.")}</p>}
    </div>
  );
}

function Dashboard() {
  const t = useT();
  const { lang } = useLang();
  const { user, profile } = useAuth();
  const { active, loans, loading } = useMyLoans(user?.id);
  const [notifs, setNotifs] = useState<Notif[]>([]);

  useEffect(() => {
    if (!user) return;
    getDb().then(async (db) => {
      const { data } = await db.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(8);
      setNotifs((data as Notif[]) ?? []);
      await db.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    }).catch(() => {});
  }, [user]);

  if (!profile) {
    return <Notice title={t("Profil en préparation", "Profil ezali kobongisama")}><p className="text-muted-foreground">{t("Votre profil n'est pas encore disponible. Rechargez la page dans un instant.", "Profil na yo ezali naino te. Zongela lokasa.")}</p></Notice>;
  }
  const verified = profile.verification_status === "verifie";
  const repaidCount = loans.filter((l) => l.status === "rembourse").length;
  const today = new Date().toLocaleDateString(lang === "ln" ? "fr-CD" : "fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="mx-auto max-w-5xl">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className="mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm capitalize text-muted-foreground">{today}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{t("Bonjour", "Mbote")}, {profile.first_name || t("à vous", "na yo")}</h1>
        </div>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-ink-foreground">
          {(profile.first_name[0] ?? "") + (profile.last_name[0] ?? "") || "FP"}
        </div>
      </motion.div>

      {!verified && <VerifyBanner status={profile.verification_status} note={profile.verification_note} />}

      <Stagger className="grid gap-4 lg:grid-cols-3">
        <StaggerItem className="lg:col-span-2">
          <LoanCard loan={active} loading={loading} verified={verified} max={maxAmountForLevel(profile.trust_level)} />
        </StaggerItem>
        <StaggerItem>
          <TrustCard level={profile.trust_level} repaid={repaidCount} />
        </StaggerItem>
      </Stagger>

      <Stagger className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          { to: "/demande", icon: HandCoins, label: t("Emprunter", "Kodefa") },
          { to: "/remboursement", icon: Wallet, label: t("Rembourser", "Kozongisa") },
          { to: "/historique", icon: History, label: t("Historique", "Lisolo") },
          { to: "/verification", icon: ShieldCheck, label: t("Mon identité", "Bomoto na ngai") },
        ] as const).map((a) => (
          <StaggerItem key={a.to}>
            <Link to={a.to} className="group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft transition hover:-translate-y-0.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"><a.icon className="h-5 w-5" /></span>
              <span className="text-sm font-semibold">{a.label}</span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>

      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3, ease }} className="mt-8 rounded-3xl border bg-card p-6 shadow-soft">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Bell className="h-4 w-4" /> {t("Notifications", "Ba sango")}</h2>
        {notifs.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("Rien de nouveau pour le moment.", "Sango ya sika te.")}</p>
        ) : (
          <ul className="space-y-1">
            {notifs.map((n) => (
              <li key={n.id} className="flex items-start gap-3 rounded-2xl px-3 py-3 hover:bg-secondary">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-border" : "bg-primary"}`} />
                <span className={`flex-1 text-sm ${n.read ? "text-muted-foreground" : "font-medium"}`}>{n.message}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{fmtDate(n.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </motion.section>
    </div>
  );
}

function VerifyBanner({ status, note }: { status: string; note: string | null }) {
  const t = useT();
  const pending = status === "en_attente";
  const rejected = status === "rejete";
  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}
      className={`mb-6 flex flex-wrap items-center gap-4 rounded-3xl border p-5 ${rejected ? "border-destructive/30 bg-destructive/5" : "bg-card shadow-soft"}`}>
      <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${rejected ? "bg-destructive/10 text-destructive" : pending ? "bg-warning/15 text-foreground" : "bg-primary/10 text-primary"}`}>
        {pending ? <Hourglass className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {pending ? t("Vérification en cours", "Botaleli ezali kosalema") : rejected ? t("Vérification refusée", "Botaleli eboyami") : t("Vérifiez votre identité", "Talelisa bomoto na yo")}
        </p>
        <p className="text-sm text-muted-foreground">
          {pending ? t("Notre équipe examine vos documents. Vous serez notifié ici.", "Équipe ezali kotala mikanda na yo.")
            : rejected ? (note || t("Vos documents n'ont pas pu être validés. Renvoyez-les.", "Tinda lisusu mikanda."))
            : t("Une seule étape avant votre premier prêt : pièce d'identité et selfie.", "Etape moko : mokanda mpe selfie.")}
        </p>
      </div>
      {!pending && <Button asChild><Link to="/verification">{rejected ? t("Renvoyer", "Tinda lisusu") : t("Commencer", "Kobanda")}</Link></Button>}
    </motion.div>
  );
}

const STEPS = ["en_attente", "approuve", "decaisse", "rembourse"] as const;

function LoanCard({ loan, loading, verified, max }: { loan: Loan | null; loading: boolean; verified: boolean; max: number }) {
  const t = useT();
  if (loading) return <div className="h-full min-h-[280px] animate-pulse rounded-3xl bg-ink/90" />;
  if (!loan) {
    return (
      <div className="relative flex h-full min-h-[280px] flex-col justify-between overflow-hidden rounded-3xl bg-ink p-7 text-ink-foreground">
        <div className="bg-brand pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-25 blur-3xl" />
        <div className="relative">
          <p className="text-sm text-ink-muted">{t("Vous pouvez emprunter jusqu'à", "Okoki kodefa kino")}</p>
          <p className="tabular mt-1 text-6xl font-bold tracking-tight">{cdf(max)}</p>
          <p className="mt-2 text-sm text-ink-muted">{t("Aucun prêt en cours.", "Nyongo moko te sikoyo.")}</p>
          <PlafondsCarrousel niveau={Math.max(1, Math.round(max / 14000))} actif={false} />
        </div>
        <div className="relative mt-8">
          {verified ? (
            <Button size="lg" variant="secondary" asChild><Link to="/demande">{t("Faire une demande", "Senga nyongo")}<ArrowRight /></Link></Button>
          ) : (
            <Button size="lg" variant="secondary" asChild><Link to="/verification">{t("Vérifier mon identité", "Talelisa bomoto")}<ArrowRight /></Link></Button>
          )}
        </div>
      </div>
    );
  }
  const total = Number(loan.total_due) + Number(loan.late_fee_amount);
  const pct = total > 0 ? Math.min(100, (Number(loan.amount_paid) / total) * 100) : 0;
  const stepIdx = STEPS.indexOf(loan.status as (typeof STEPS)[number]);
  const daysLeft = loan.due_date ? Math.ceil((new Date(loan.due_date).getTime() - Date.now()) / 86400000) : null;
  const labels = [t("Demande", "Losenga"), t("Acceptée", "Endimami"), t("Envoyée", "Etindami"), t("Remboursée", "Ezongisami")];

  return (
    <div className="h-full rounded-3xl bg-ink p-7 text-ink-foreground">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-ink-muted">{t("Prêt en cours", "Nyongo ya sikoyo")}</p>
          <p className="tabular mt-1 text-5xl font-bold tracking-tight">{cdf(loan.amount)}</p>
        </div>
        <span className="rounded-full bg-ink-foreground/10 px-3 py-1 text-xs font-semibold">{statusLabel(loan.status, t)}</span>
      </div>

      <ol className="mt-7 grid grid-cols-4 gap-2">
        {labels.map((l, i) => (
          <li key={l}>
            <div className="h-1 overflow-hidden rounded-full bg-ink-foreground/15">
              <motion.div className="h-full bg-accent" initial={{ width: 0 }} animate={{ width: i <= stepIdx ? "100%" : "0%" }} transition={{ duration: 0.8, delay: 0.2 + i * 0.15, ease }} />
            </div>
            <p className={`mt-2 flex items-center gap-1 text-[11px] font-medium ${i <= stepIdx ? "text-ink-foreground" : "text-ink-muted"}`}>
              {i < stepIdx && <Check className="h-3 w-3" />}{l}
            </p>
          </li>
        ))}
      </ol>

      {loan.status === "decaisse" ? (
        <div className="mt-7 grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
          <Ring pct={pct} />
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-ink-muted">{t("Reste à payer", "Etikali")}</span><b className="tabular">{cdf(remaining(loan))}{!loan.fee_paid && ` + ${cdf(loan.fee_cdf)}`}</b></div>
            <div className="flex justify-between"><span className="text-ink-muted">{t("Échéance", "Mokolo ya suka")}</span><b>{fmtDate(loan.due_date)}</b></div>
            {daysLeft !== null && (
              <p className={`flex items-center gap-1.5 text-xs ${loan.is_late || daysLeft < 0 ? "text-destructive" : "text-ink-muted"}`}>
                <Clock className="h-3.5 w-3.5" />
                {loan.is_late || daysLeft < 0 ? t("En retard", "Ozali na retard") : t(`${daysLeft} jours restants`, `Mikolo ${daysLeft} etikali`)}
              </p>
            )}
            <Button variant="secondary" className="mt-2" asChild><Link to="/remboursement">{t("Rembourser", "Kozongisa")}<ArrowRight /></Link></Button>
          </div>
        </div>
      ) : (
        <p className="mt-7 text-sm text-ink-muted">
          {loan.status === "en_attente" && t("Votre demande est en cours d'examen par notre équipe.", "Équipe ezali kotala losenga na yo.")}
          {loan.status === "approuve" && t("Demande acceptée ! L'argent va arriver sur votre Mobile Money.", "Endimami ! Mbongo ekoya na Mobile Money.")}
          <span className="mt-1 block">{t("Total à rembourser :", "Nyonso :")} <b className="text-ink-foreground">{cdf(total)} + {cdf(loan.fee_cdf)}</b></span>
        </p>
      )}
    </div>
  );
}

function statusLabel(status: string, t: (fr: string, ln: string) => string) {
  const m: Record<string, [string, string]> = {
    en_attente: ["En examen", "Ezali kotalama"], approuve: ["Accepté", "Endimami"], decaisse: ["En cours", "Ezali kotambola"],
    rembourse: ["Remboursé", "Ezongisami"], refuse: ["Refusé", "Eboyami"],
  };
  const v = m[status];
  return v ? t(v[0], v[1]) : status;
}

function Ring({ pct }: { pct: number }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <div className="relative h-28 w-28">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-ink-foreground/15" />
        <motion.circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-accent"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (pct / 100) * c }} transition={{ duration: 1.4, ease }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tabular text-xl font-bold">{Math.round(pct)} %</span>
        <span className="text-[10px] text-ink-muted">payé</span>
      </div>
    </div>
  );
}

function TrustCard({ level, repaid }: { level: number; repaid: number }) {
  const t = useT();
  return (
    <div className="flex h-full flex-col rounded-3xl border bg-card p-7 shadow-soft">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{t("Niveau de confiance", "Niveau ya elikya")}</p>
        <Award className="h-5 w-5 text-primary" />
      </div>
      <p className="mt-1 text-5xl font-bold tracking-tight">{level}<span className="text-2xl text-muted-foreground"> / 6</span></p>
      <div className="mt-5 flex gap-1.5">
        {LEVELS.map((_, i) => (
          <motion.div key={i} className={`h-2 flex-1 rounded-full ${i < level ? "bg-primary" : "bg-secondary"}`}
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.5, delay: 0.3 + i * 0.07, ease }} style={{ originX: 0 }} />
        ))}
      </div>
      <div className="mt-5 space-y-2 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">{t("Plafond actuel", "Ndelo sikoyo")}</span><b>{cdf(maxAmountForLevel(level))}</b></div>
        {level < 6 && <div className="flex justify-between"><span className="text-muted-foreground">{t("Prochain niveau", "Niveau elandi")}</span><b>{cdf(maxAmountForLevel(level + 1))}</b></div>}
        <div className="flex justify-between"><span className="text-muted-foreground">{t("Prêts remboursés", "Banyongo ezongisami")}</span><b>{repaid}</b></div>
      </div>
      <Link to="/confiance" className="mt-auto pt-5 text-sm font-semibold text-primary">{t("Voir mon évolution", "Tala bokoli na ngai")} →</Link>
    </div>
  );
}
