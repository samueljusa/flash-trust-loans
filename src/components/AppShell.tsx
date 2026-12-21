import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  Home, Zap, FileText, User, Shield, ShieldCheck, Award, HelpCircle, Headphones, LogOut, MessageCircle, Mail, Phone, X,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { NotifBell } from "@/components/NotifBell";
import { InstallCTA } from "@/components/InstallCTA";
import { SUPPORT_PHONE, SUPPORT_WHATSAPP, SUPPORT_EMAIL, SUPPORT_HOURS } from "@/lib/support";

export const ADMIN_EMAIL = "sksponsorr@gmail.com";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" aria-label="Flash Pret" className={`flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-slate-900 ${className}`}>
      <img src="/logo.jpg" alt="Flash Pret" className="h-8 w-8 rounded-xl object-cover shadow-sm" />
      <span>Flash Pret</span>
    </Link>
  );
}

export function AppShell({ children, wide = false, auth = false, admin = false }: { children: ReactNode; wide?: boolean; auth?: boolean; admin?: boolean }) {
  const { user, profile, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const logout = async () => {
    const db = await getDb();
    await db.auth.signOut();
    navigate({ to: "/" });
  };

  const dockItems = [
    { to: "/tableau-de-bord", label: "Espace", icon: Home },
    { to: "/remboursement", label: "Payer", icon: Zap },
    { to: "/historique", label: "Reçus", icon: FileText },
  ];

  const isDockActive = (to: string) =>
    pathname === to || (to === "/tableau-de-bord" && pathname.startsWith("/demande"));

  return (
    <div
      className="min-h-screen w-full max-w-full overflow-x-hidden text-slate-900"
      style={{
        background:
          "radial-gradient(circle at 12% 8%, rgba(56,189,248,0.22), transparent 38%), radial-gradient(circle at 88% 12%, rgba(31,94,255,0.16), transparent 40%), #eef2ff",
      }}
    >
      {/* En-tête verre clair épuré */}
      <header className="sticky top-0 z-40 border-b border-slate-900/5 bg-[#f4f7ff]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            {loading ? null : !user ? (
              <>
                <InstallCTA compact />
                <Link
                  to="/connexion"
                  className="inline-flex h-9 items-center justify-center rounded-full bg-slate-900 px-4 text-xs font-bold text-white shadow-sm"
                >
                  Connexion
                </Link>
              </>
            ) : (
              <>
                {user && <NotifBell userId={user.id} />}
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  className="hidden h-9 items-center gap-1.5 rounded-full border border-white/80 bg-white/80 px-3 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-xl md:inline-flex"
                >
                  <User className="h-3.5 w-3.5" />
                  {profile?.first_name || "Profil"}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {user && !loading && (
        <div className="mx-auto max-w-lg px-4 pt-4 md:max-w-3xl">
          <InstallCTA />
        </div>
      )}

      <main className={`mx-auto ${wide ? "max-w-none" : "min-w-0 max-w-lg px-4 pt-5 pb-32 md:max-w-3xl md:pb-32"}`}>
        {children}
      </main>

      {/* Dock sombre flottant EXACT de l'aperçu [Espace | Payer | Reçus] + bouton rond Profil */}
      {user && (
        <nav className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex items-center justify-center gap-2.5 px-4 pb-[env(safe-area-inset-bottom)]">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="pointer-events-auto flex items-center rounded-full border border-white/25 bg-slate-900/55 p-1.5 shadow-[0_22px_45px_-14px_rgba(15,23,42,0.45)] backdrop-blur-2xl">
            {dockItems.map((item) => {
              const active = isDockActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative flex min-w-[78px] flex-col items-center justify-center gap-0.5 rounded-full px-3.5 py-2 text-[11px] font-bold transition-colors ${
                    active ? "text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="fp-dark-dock-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-gradient-to-br from-[#2970ff] to-[#1f5eff] shadow-[0_8px_20px_-6px_rgba(31,94,255,0.8)]"
                    />
                  )}
                  <item.icon className="h-[18px] w-[18px]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </motion.div>

          <motion.button
            type="button"
            onClick={() => window.location.assign("/profil")}
            aria-label="Profil"
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }} className="pointer-events-auto flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full border border-white/25 bg-slate-900/55 text-white shadow-[0_22px_45px_-14px_rgba(15,23,42,0.45)] backdrop-blur-2xl transition hover:scale-105 active:scale-95"
          >
            <User className="h-5 w-5" />
          </motion.button>
        </nav>
      )}

      {/* Feuille Profil & Menu */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" className="rounded-t-[30px] border-0 bg-white/95 px-5 pb-8 backdrop-blur-2xl">
          <SheetHeader className="flex flex-row items-center justify-between pb-2">
            <SheetTitle className="text-lg font-extrabold text-slate-900">
              {profile ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "Mon profil" : "Menu"}
            </SheetTitle>
          </SheetHeader>

          <div className="mt-2 grid gap-1.5 text-sm">
            <Link to="/verification" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl px-3.5 py-3 font-semibold text-slate-800 hover:bg-slate-100">
              <ShieldCheck className="h-5 w-5 text-[#1f5eff]" /> Vérification d&apos;identité (KYC)
            </Link>
            <Link to="/confiance" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl px-3.5 py-3 font-semibold text-slate-800 hover:bg-slate-100">
              <Award className="h-5 w-5 text-emerald-600" /> Niveau de confiance
            </Link>
            <Link to="/conditions" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl px-3.5 py-3 font-semibold text-slate-800 hover:bg-slate-100">
              <FileText className="h-5 w-5 text-slate-500" /> Conditions
            </Link>
            <Link to="/mentions-legales" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl px-3.5 py-3 font-semibold text-slate-800 hover:bg-slate-100">
              <Shield className="h-5 w-5 text-slate-500" /> Confidentialité
            </Link>
            <Link to="/faq" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl px-3.5 py-3 font-semibold text-slate-800 hover:bg-slate-100">
              <HelpCircle className="h-5 w-5 text-slate-500" /> Questions fréquentes
            </Link>
            {isAdmin && (
              <Link to="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-2xl bg-[#1f5eff]/10 px-3.5 py-3 font-bold text-[#1f5eff]">
                <Shield className="h-5 w-5" /> Bureau admin
              </Link>
            )}
            <button type="button" onClick={() => setSupportOpen((v) => !v)} className="flex items-center gap-3 rounded-2xl px-3.5 py-3 text-left font-semibold text-slate-800 hover:bg-slate-100">
              <Headphones className="h-5 w-5 text-slate-500" /> Support
            </button>
            {supportOpen && (
              <div className="mx-1 mb-1 grid gap-2 rounded-2xl bg-slate-100/80 p-3 text-xs">
                <p className="text-slate-500">{SUPPORT_HOURS}</p>
                <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 font-bold text-slate-900">
                  <MessageCircle className="h-4 w-4 text-emerald-600" /> WhatsApp
                </a>
                <a href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 font-bold text-slate-900">
                  <Phone className="h-4 w-4 text-[#1f5eff]" /> {SUPPORT_PHONE}
                </a>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 font-bold text-slate-900">
                  <Mail className="h-4 w-4 text-[#1f5eff]" /> {SUPPORT_EMAIL}
                </a>
              </div>
            )}
            <button type="button" onClick={() => { setMenuOpen(false); logout(); }} className="flex items-center gap-3 rounded-2xl px-3.5 py-3 text-left font-bold text-red-600 hover:bg-red-50">
              <LogOut className="h-5 w-5" /> Déconnexion
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}


export function Notice({ children, icon, title }: { children: ReactNode; icon?: ReactNode; title?: string }) {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-900">
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div>{title && <p className="font-bold">{title}</p>}{children}</div>
    </div>
  );
}

export function PageTitle({ title, subtitle, eyebrow }: { title: string; subtitle?: string; eyebrow?: string }) {
  return (
    <motion.div className="mb-6" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      {eyebrow && <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#1f5eff]">{eyebrow}</p>}
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>}
    </motion.div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    en_attente: ["En attente", "bg-amber-500/15 text-amber-700"],
    approuve: ["Versement en cours", "bg-blue-500/15 text-blue-700"],
    decaisse: ["Argent envoyé", "bg-emerald-500/15 text-emerald-700"],
    rembourse: ["Remboursé", "bg-slate-200 text-slate-700"],
    refuse: ["Refusé", "bg-red-500/15 text-red-700"],
    confirme: ["Confirmé", "bg-emerald-500/15 text-emerald-700"],
    rejete: ["Rejeté", "bg-red-500/15 text-red-700"],
    verifie: ["Vérifiée", "bg-emerald-500/15 text-emerald-700"],
    non_soumis: ["Non soumise", "bg-slate-200 text-slate-600"],
  };
  const entry = map[status];
  const label = entry ? entry[0] : status;
  const cls = entry ? entry[1] : "bg-slate-200 text-slate-700";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{label}
    </span>
  );
}
