import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDb, errMsg } from "@/lib/db";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/connexion")({
  head: () => seo("Connexion — Flash Pret", "Connectez-vous à votre espace Flash Pret."),
  component: SignIn,
});

function SignIn() {
  const t = useT();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const facebook = async () => {
    setBusy(true);
    try {
      const db = await getDb();
      const { error } = await db.auth.signInWithOAuth({
        provider: "facebook",
        options: { redirectTo: `${window.location.origin}/tableau-de-bord` },
      });
      if (error) throw error;
    } catch (err) { toast.error(errMsg(err)); setBusy(false); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const db = await getDb();
      const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      navigate({ to: "/tableau-de-bord" });
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <AppShell>
      <form onSubmit={submit} className="mx-auto max-w-md space-y-4 rounded-3xl border bg-card p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold">{t("Connexion", "Kokota")}</h1>
        <div><Label>E-mail</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div><Label>{t("Mot de passe", "Mot de passe")}</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        <Button className="w-full" disabled={busy}>{t("Se connecter", "Kokota")}</Button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />{t("ou", "to")}<span className="h-px flex-1 bg-border" /></div>
        <Button type="button" variant="outline" className="w-full" disabled={busy} onClick={facebook}>
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-[#1877F2]" aria-hidden="true"><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.09 24 18.1 24 12.07z"/></svg>
          {t("Continuer avec Facebook", "Kokota na Facebook")}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          {t("Pas encore de compte ?", "Ozali na compte te ?")} <Link to="/inscription" className="font-semibold text-primary">{t("S'inscrire", "Komikomisa")}</Link>
        </p>
      </form>
    </AppShell>
  );
}
