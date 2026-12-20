import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  Zap, Loader2, LayoutGrid, HandCoins, Wallet, History, MoreHorizontal, ShieldCheck, Award, FileText, Shield, LogOut, Database, HelpCircle, Headphones, MessageCircle, Mail, Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth, SCHEMA_MISSING } from "@/lib/auth";
import { useLang, useT } from "@/lib/i18n";
import { getDb } from "@/lib/db";
import { NotifBell } from "@/components/NotifBell";
import { InstallButton } from "@/components/InstallButton";
import { SUPPORT_PHONE, SUPPORT_WHATSAPP, SUPPORT_EMAIL, SUPPORT_HOURS } from "@/lib/support";

export const ADMIN_EMAIL = "sksponsorr@gmail.com";

/** Bouton WhatsApp flottant : accessible depuis toutes les pages, sans quitter le site. */
export function WhatsAppFab({ raised = false }: { raised?: boolean }) {
  const t = useT();
  const msg = encodeURIComponent(t("Bonjour, j'ai besoin d'aide avec Flash Pret.", "Mbote, nalingi lisungi na Flash Pret."));
  return (
    <a
      href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${msg}`}
      target="_blank"
      rel="noreferrer"
      aria-label={t("Contacter le support sur WhatsApp", "Kosolola na WhatsApp")}
      className={`fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 active:scale-95 ${raised ? "bottom-24 md:bottom-6" : "bottom-6"}`}
    >
      <MessageCircle className="h-6 w-6 fill-current" />
    </a>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" aria-label="Flash Pret" className={`flex items-center gap-2.5 font-display text-[17px] font-bold tracking-tight ${className}`}>
      <img src="/logo.jpg" alt="Flash Pret" className="h-8 w-8 rounded-lg object-cover shadow-sm" />
      <span>Flash<span className="text-muted-foreground font-medium"> Pret</span></span>
    </Link>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex rounded-full bg-secondary p-0.5 text-[11px] font-semibold" role="group" aria-label="Langue">
      {(["fr", "ln"] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={`rounded-full px-2.5 py-1 transition ${lang === l ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>
          {l === "fr" ? "FR" : "Lingala"}
        </button>
      ))}
    </div>
  );
}

export function AppShell({ children, auth, admin, wide }: { children: ReactNode; auth?: boolean; admin?: boolean; wide?: boolean }) {
  const { user, isAdmin, loading, configError } = useAuth();
  const t = useT();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [more, setMore] = useState(false);
  const [support, setSupport] = useState(false);
  // The landing page is public: it must never show the signed-in app navigation.
  const appMode = !!user && !wide;

  const logout = async () => {
    const db = await getDb();
    await db.auth.signOut();
    navigate({ to: "/" });
  };

  const navCls = "rounded-full px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition hover:text-foreground";
  const active = { className: "!text-foreground bg-secondary" };

  let body: ReactNode = children;
  if ((auth || admin) && loading) {
    body = <div className="flex justify-center py-32"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  } else if ((auth || admin) && configError) {
    body = <SetupNotice isOwner={user?.email?.toLowerCase() === ADMIN_EMAIL} schema={configError === SCHEMA_MISSING} />;
  } else if ((auth || admin) && !user) {
    body = (
      <Notice icon={<Shield className="h-6 w-6" />} title={t("Espace sécurisé", "Esika ya kobatelama")}>
        <p className="mb-6 text-muted-foreground">{t("Connectez-vous pour accéder à cette page.", "Kota na compte na yo mpo na komona lokasa oyo.")}</p>
        <div className="flex justify-center gap-2">
          <Button asChild><Link to="/connexion">{t("Se connecter", "Kokota")}</Link></Button>
          <Button variant="outline" asChild><Link to="/inscription">{t("Créer un compte", "Komikomisa")}</Link></Button>
        </div>
      </Notice>
    );
  } else if (admin && !isAdmin) {
    body = <Notice icon={<Shield className="h-6 w-6" />} title={t("Accès réservé", "Kaka ba administrateurs")}><p className="text-muted-foreground">{t("Cette page est réservée aux administrateurs.", "Lokasa oyo ezali kaka mpo na ba administrateurs.")}</p></Notice>;
  }

  const appLinks = [
    { to: "/tableau-de-bord", label: t("Accueil", "Ebandeli"), icon: LayoutGrid },
    { to: "/demande", label: t("Emprunter", "Kodefa"), icon: HandCoins },
    { to: "/remboursement", label: t("Rembourser", "Kozongisa"), icon: Wallet },
    { to: "/historique", label: t("Historique", "Lisolo"), icon: History },
  ] as const;
  const moreLinks = [
    { to: "/confiance", label: t("Niveau de confiance", "Niveau ya elikya"), icon: Award },
    { to: "/verification", label: t("Vérification d'identité", "Bomoto"), icon: ShieldCheck },
    { to: "/conditions", label: t("Tarifs et conditions", "Mibeko"), icon: FileText },
    { to: "/faq", label: t("Questions fréquentes", "Mituna"), icon: HelpCircle },
  ] as const;

  return (
    <div className="min-h-screen bg-background">
      <header className="glass sticky top-0 z-40 border-b border-border/60">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Logo />
          <nav className="hidden items-center gap-0.5 md:flex">
            {appMode ? (
              <>
                {appLinks.map((l) => <Link key={l.to} to={l.to} className={navCls} activeProps={active}>{l.label}</Link>)}
                <Link to="/confiance" className={navCls} activeProps={active}>{t("Confiance", "Elikya")}</Link>
                <Link to="/verification" className={navCls} activeProps={active}>{t("Identité", "Bomoto")}</Link>
                {isAdmin && <Link to="/admin" className={`${navCls} !text-primary`} activeProps={active}>{t("Bureau admin", "Bureau admin")}</Link>}
              </>
            ) : (
              <>
                <Link to="/" activeOptions={{ exact: true }} className={navCls} activeProps={active}>{t("Accueil", "Ebandeli")}</Link>
                <Link to="/conditions" className={navCls} activeProps={active}>{t("Tarifs", "Ntalo")}</Link>
                <Link to="/faq" className={navCls} activeProps={active}>FAQ</Link>
              </>
            )}
          </nav>
          <div className="flex items-center gap-2">
            <InstallButton />
            {appMode && user && <NotifBell userId={user.id} />}
            
            {appMode ? (
              <Button size="sm" variant="ghost" onClick={logout} className="hidden md:inline-flex">{t("Déconnexion", "Kobima")}</Button>
            ) : user ? (
              <Button size="sm" asChild><Link to="/tableau-de-bord">{t("Mon espace", "Esika na ngai")}</Link></Button>
            ) : (
              <Button size="sm" asChild><Link to="/connexion">{t("Connexion", "Kokota")}</Link></Button>
            )}
          </div>
        </div>
      </header>

      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className={`mx-auto ${wide ? "max-w-none px-0 py-0" : "max-w-6xl px-4 py-8 sm:py-12"} ${appMode ? "pb-28 md:pb-12" : ""}`}
      >
        {body}
      </motion.main>

      
      <Footer minimal={!wide} />

      {appMode && (
        <nav className="pointer-events-none fixed inset-x-3 bottom-3 z-40 pb-[env(safe-area-inset-bottom)] md:hidden">
          <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 items-center rounded-full border border-white/85 bg-white/82 p-1.5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.32)] backdrop-blur-2xl">
            {appLinks.map((l) => {
              const isActive = pathname === l.to || (l.to !== "/" && pathname.startsWith(l.to));
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`relative flex flex-col items-center gap-0.5 rounded-full py-2 text-[10px] font-bold transition-colors ${
                    isActive ? "text-white" : "text-slate-600"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="bottom-dock-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-slate-900 shadow-md"
                    />
                  )}
                  <l.icon className="h-[18px] w-[18px]" />
                  <span>{l.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMore(true)}
              className="relative flex flex-col items-center gap-0.5 rounded-full py-2 text-[10px] font-bold text-slate-600"
            >
              <MoreHorizontal className="h-[18px] w-[18px]" />
              <span>{t("Plus", "Mosusu")}</span>
            </button>
          </div>
        </nav>
      )}

      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" className="rounded-t-3xl">
          <SheetHeader><SheetTitle>{t("Menu", "Menu")}</SheetTitle></SheetHeader>
          <div className="grid gap-1 px-4 pb-6">
            {moreLinks.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setMore(false)} className="flex items-center gap-3 rounded-2xl px-3 py-3 font-medium hover:bg-secondary">
                <l.icon className="h-5 w-5 text-muted-foreground" />{l.label}
              </Link>
            ))}
            {isAdmin && (
              <Link to="/admin" onClick={() => setMore(false)} className="flex items-center gap-3 rounded-2xl px-3 py-3 font-medium text-primary hover:bg-secondary">
                <Shield className="h-5 w-5" />{t("Bureau admin", "Bureau admin")}
              </Link>
            )}
            <button onClick={() => setSupport((v) => !v)} aria-expanded={support} className="flex items-center gap-3 rounded-2xl px-3 py-3 text-left font-medium hover:bg-secondary">
              <Headphones className="h-5 w-5 text-muted-foreground" />{t("Support", "Support")}
            </button>
            {support && (
              <div className="mx-1 mb-2 grid gap-2 rounded-2xl bg-secondary/60 p-3 text-sm">
                <p className="text-xs text-muted-foreground">{SUPPORT_HOURS}</p>
                <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl bg-card px-3 py-2.5 font-medium">
                  <MessageCircle className="h-4 w-4 text-success" />WhatsApp
                </a>
                <a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="flex items-center gap-2 rounded-xl bg-card px-3 py-2.5 font-medium">
                  <Phone className="h-4 w-4 text-primary" />{SUPPORT_PHONE}
                </a>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="flex items-center gap-2 rounded-xl bg-card px-3 py-2.5 font-medium">
                  <Mail className="h-4 w-4 text-primary" />{SUPPORT_EMAIL}
                </a>
              </div>
            )}
            <button onClick={() => { setMore(false); logout(); }} className="flex items-center gap-3 rounded-2xl px-3 py-3 text-left font-medium text-destructive hover:bg-secondary">
              <LogOut className="h-5 w-5" />{t("Déconnexion", "Kobima")}
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Footer({ minimal = false }: { minimal?: boolean }) {
  const t = useT();
  if (minimal) {
    return (
      <footer className="mx-auto max-w-6xl px-4 pb-28 pt-2 text-center text-xs text-muted-foreground md:pb-6">
        © {new Date().getFullYear()} Flash Pret · Kinshasa, RDC · <Link to="/mentions-legales" className="underline-offset-4 hover:underline">Mentions légales</Link>
      </footer>
    );
  }
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            {t("Microcrédit simple et transparent pour les particuliers en République démocratique du Congo, versé et remboursé par Mobile Money.",
               "Nyongo ya moke, pete mpe polele mpo na bato na RDC, na Mobile Money.")}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("Produit", "Produit")}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/conditions" className="hover:text-primary">{t("Tarifs et conditions", "Mibeko")}</Link></li>
            <li><Link to="/faq" className="hover:text-primary">{t("Questions fréquentes", "Mituna")}</Link></li>
            <li><Link to="/inscription" className="hover:text-primary">{t("Ouvrir un compte", "Komikomisa")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("Compte", "Compte")}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/connexion" className="hover:text-primary">{t("Connexion", "Kokota")}</Link></li>
            <li><Link to="/tableau-de-bord" className="hover:text-primary">{t("Mon espace", "Esika na ngai")}</Link></li>
            <li><Link to="/verification" className="hover:text-primary">{t("Vérifier mon identité", "Talelisa bomoto")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Flash Pret · Kinshasa, RDC · <Link to="/mentions-legales" className="underline-offset-4 hover:underline">Mentions légales</Link></p>
          <p>{t("Empruntez de façon responsable. Un prêt engage à rembourser.", "Defa na bokebi. Nyongo esengeli kozongisama.")}</p>
        </div>
      </div>
    </footer>
  );
}

function SetupNotice({ isOwner, schema }: { isOwner: boolean; schema: boolean }) {
  const t = useT();
  return (
    <Notice icon={<Database className="h-6 w-6" />} title={t("Installation en cours", "Ezali kobongisama")}>
      <p className="text-muted-foreground">
        {schema
          ? t("La base de données de Flash Pret n'est pas encore installée. Cette page fonctionnera dès qu'elle le sera.", "Base ya Flash Pret etiyami naino te.")
          : t("La base de données n'est pas joignable pour le moment.", "Base ezali kokoma te sikoyo.")}
      </p>
      {isOwner && schema && (
        <ol className="mt-5 space-y-2 rounded-2xl bg-secondary p-4 text-left text-sm">
          <li>1. Ouvrez votre Supabase → <b>SQL Editor</b> → <b>New query</b>.</li>
          <li>2. Collez tout le fichier <b>schema.sql</b> fourni dans la conversation.</li>
          <li>3. Cliquez sur <b>Run</b>, puis rechargez cette page.</li>
        </ol>
      )}
    </Notice>
  );
}

export function Notice({ children, icon, title }: { children: ReactNode; icon?: ReactNode; title?: string }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border bg-card p-8 text-center shadow-soft sm:p-10">
      {icon && <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">{icon}</div>}
      {title && <h1 className="mb-2 text-xl font-semibold">{title}</h1>}
      {children}
    </div>
  );
}

export function PageTitle({ title, subtitle, eyebrow }: { title: string; subtitle?: string; eyebrow?: string }) {
  return (
    <motion.div className="mb-8" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
      {eyebrow && <p className="mb-2 text-sm font-semibold text-primary">{eyebrow}</p>}
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 text-muted-foreground sm:text-lg">{subtitle}</p>}
    </motion.div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const t = useT();
  const map: Record<string, [string, string, string]> = {
    en_attente: ["En attente", "Ezali kozela", "bg-warning/15 text-foreground"],
    approuve: ["Accepté", "Endimami", "bg-primary/10 text-primary"],
    decaisse: ["En cours", "Ezali kotambola", "bg-primary/10 text-primary"],
    rembourse: ["Remboursé", "Ezongisami", "bg-success/15 text-success"],
    refuse: ["Refusé", "Eboyami", "bg-destructive/10 text-destructive"],
    confirme: ["Confirmé", "Endimami", "bg-success/15 text-success"],
    rejete: ["Rejeté", "Eboyami", "bg-destructive/10 text-destructive"],
    verifie: ["Vérifiée", "Etalelami", "bg-success/15 text-success"],
    non_soumis: ["Non soumise", "Etindami te", "bg-muted text-muted-foreground"],
  };
  const [fr, ln, cls] = map[status] ?? [status, status, "bg-muted"];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{t(fr, ln)}
    </span>
  );
}
