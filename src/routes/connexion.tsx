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

// Connexion alignée sur la maquette : carte centrée, badge RDC, champs e-mail et mot de passe.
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
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            🇨🇩 {t("Congo-Kinshasa (RDC) uniquement", "Congo-Kinshasa (RDC) kaka")}
          </span>
        </div>
        <form onSubmit={submit} className="space-y-5 rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
          <div>
            <h1 className="font-display text-2xl font-bold">{t("Connexion", "Kokota")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("Accédez à votre espace Flash Pret.", "Kota na espace na yo Flash Pret.")}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ca-email">E-mail</Label>
            <Input id="ca-email" type="email" autoComplete="email" placeholder="vous@exemple.cd" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ca-pass">{t("Mot de passe", "Mot de passe")}</Label>
            <Input id="ca-pass" type="password" autoComplete="current-password" placeholder={t("Votre mot de passe", "Mot de passe na yo")} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button className="w-full" size="lg" disabled={busy}>{t("Se connecter", "Kokota")}</Button>
          <p className="text-center text-sm text-muted-foreground">
            {t("Pas encore de compte ?", "Ozali na compte te ?")}{" "}
            <Link to="/inscription" className="font-semibold text-primary">{t("Créer mon compte", "Kosala compte na ngai")}</Link>
          </p>
        </form>
      </div>
    </AppShell>
  );
}
