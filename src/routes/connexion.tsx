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
        <p className="text-center text-sm text-muted-foreground">
          {t("Pas encore de compte ?", "Ozali na compte te ?")} <Link to="/inscription" className="font-semibold text-primary">{t("S'inscrire", "Komikomisa")}</Link>
        </p>
      </form>
    </AppShell>
  );
}
