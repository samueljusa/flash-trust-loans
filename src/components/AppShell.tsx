import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Zap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useLang, useT } from "@/lib/i18n";
import { getDb } from "@/lib/db";

export function AppShell({ children, auth, admin }: { children: ReactNode; auth?: boolean; admin?: boolean }) {
  const { user, isAdmin, loading, configError } = useAuth();
  const { lang, setLang } = useLang();
  const t = useT();
  const navigate = useNavigate();

  const logout = async () => {
    const db = await getDb();
    await db.auth.signOut();
    navigate({ to: "/" });
  };

  const navCls = "whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground";
  const active = { className: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" };

  let body: ReactNode = children;
  if ((auth || admin) && loading) {
    body = <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  } else if ((auth || admin) && configError) {
    body = <Notice>{t("La base de données n'est pas encore prête.", "Base ya ba données ezali naino prêt te.")}</Notice>;
  } else if ((auth || admin) && !user) {
    body = (
      <Notice>
        <p className="mb-4">{t("Connectez-vous pour accéder à cette page.", "Kota na compte na yo mpo na komona lokasa oyo.")}</p>
        <Button asChild><Link to="/connexion">{t("Se connecter", "Kokota")}</Link></Button>
      </Notice>
    );
  } else if (admin && !isAdmin) {
    body = <Notice>{t("Accès réservé aux administrateurs.", "Kaka ba administrateurs.")}</Notice>;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Zap className="h-4 w-4" /></span>
            Flash Pret
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex rounded-full border p-0.5 text-xs font-semibold">
              {(["fr", "ln"] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)}
                  className={`rounded-full px-2.5 py-1 uppercase ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                  {l}
                </button>
              ))}
            </div>
            {user ? (
              <Button size="sm" variant="ghost" onClick={logout}>{t("Déconnexion", "Kobima")}</Button>
            ) : (
              <Button size="sm" asChild><Link to="/connexion">{t("Connexion", "Kokota")}</Link></Button>
            )}
          </div>
        </div>
        {user && (
          <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
            <Link to="/tableau-de-bord" className={navCls} activeProps={active}>{t("Tableau de bord", "Etando")}</Link>
            <Link to="/demande" className={navCls} activeProps={active}>{t("Emprunter", "Kodefa")}</Link>
            <Link to="/remboursement" className={navCls} activeProps={active}>{t("Rembourser", "Kozongisa")}</Link>
            <Link to="/historique" className={navCls} activeProps={active}>{t("Historique", "Lisolo")}</Link>
            <Link to="/confiance" className={navCls} activeProps={active}>{t("Confiance", "Elikya")}</Link>
            <Link to="/verification" className={navCls} activeProps={active}>{t("Identité", "Bomoto")}</Link>
            <Link to="/conditions" className={navCls} activeProps={active}>{t("Conditions", "Mibeko")}</Link>
            {isAdmin && (
              <>
                <Link to="/admin" activeOptions={{ exact: true }} className={navCls} activeProps={active}>Admin</Link>
                <Link to="/admin/prets" className={navCls} activeProps={active}>{t("Gestion des prêts", "Ba nyongo")}</Link>
              </>
            )}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{body}</main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Flash Pret — RDC
      </footer>
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-md rounded-2xl border bg-card p-8 text-center">{children}</div>;
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const t = useT();
  const map: Record<string, [string, string, string]> = {
    en_attente: ["En attente", "Ezali kozela", "bg-accent/30 text-foreground"],
    approuve: ["Accepté", "Endimami", "bg-primary/15 text-primary"],
    decaisse: ["En cours", "Ezali kotambola", "bg-primary/15 text-primary"],
    rembourse: ["Remboursé", "Ezongisami", "bg-success/15 text-success"],
    refuse: ["Refusé", "Eboyami", "bg-destructive/15 text-destructive"],
    confirme: ["Confirmé", "Endimami", "bg-success/15 text-success"],
    rejete: ["Rejeté", "Eboyami", "bg-destructive/15 text-destructive"],
    verifie: ["Vérifiée", "Etalelami", "bg-success/15 text-success"],
    non_soumis: ["Non soumise", "Etindami te", "bg-muted text-muted-foreground"],
  };
  const [fr, ln, cls] = map[status] ?? [status, status, "bg-muted"];
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{t(fr, ln)}</span>;
}
