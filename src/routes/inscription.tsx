import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDb, errMsg } from "@/lib/db";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/inscription")({
  head: () => seo("Inscription — Flash Pret", "Créez votre compte Flash Pret en quelques minutes."),
  component: SignUp,
});

const schema = z.object({
  first_name: z.string().trim().min(2).max(60),
  last_name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().regex(/^\+?243\d{9}$|^0\d{9}$/, "Numéro RDC invalide"),
  password: z.string().min(8).max(72),
});

function SignUp() {
  const t = useT();
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [resident, setResident] = useState(false);
  const rdc = /^(\+?243|0)\d{8,9}$/.test(form.phone.replace(/\s/g, ""));
  const force = (() => { const p = form.password; let n = 0; if (p.length >= 8) n++; if (/[A-Z]/.test(p) && /[a-z]/.test(p)) n++; if (/\d/.test(p)) n++; if (/[^A-Za-z0-9]/.test(p)) n++; return n; })();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) { const i = r.error.issues[0]; toast.error(`${String(i?.path[0] ?? "")} : ${i?.message ?? ""}`); return; }
    setBusy(true);
    try {
      const db = await getDb();
      const phone = r.data.phone.startsWith("0") ? "+243" + r.data.phone.slice(1) : r.data.phone.replace(/^243/, "+243");
      const { data, error } = await db.auth.signUp({
        email: r.data.email, password: r.data.password,
        options: { emailRedirectTo: window.location.origin + "/tableau-de-bord", data: { first_name: r.data.first_name, last_name: r.data.last_name, phone } },
      });
      if (error) throw error;
      if (!data.session) setDone(true);
      else {
        // Code envoyé à l'adresse, puis confirmation avant la vérification d'identité.
        await fetch("/api/email/code", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
          body: JSON.stringify({ action: "envoyer" }),
        }).catch(() => {});
        window.location.href = "/confirmer-email";
      }
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const f = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }) });

  return (
    <AppShell>
      <div className="mx-auto max-w-md rounded-3xl border bg-card p-6 sm:p-8">
        {done ? (
          <div className="text-center">
            <h1 className="font-display text-2xl font-bold">{t("Vérifiez votre e-mail", "Tala e-mail na yo")}</h1>
            <p className="mt-2 text-muted-foreground">{t("Cliquez sur le lien reçu pour activer votre compte.", "Finá lien oyo otindelami mpo na kofungola compte.")}</p>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <h1 className="font-display text-2xl font-bold">{t("Créer un compte", "Kosala compte")}</h1>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>{t("Prénom", "Kombo")}</Label><Input {...f("first_name")} required /></div>
              <div><Label>{t("Nom", "Nkombo ya libota")}</Label><Input {...f("last_name")} required /></div>
            </div>
            <div><Label>E-mail</Label><Input type="email" {...f("email")} required /></div>
            <div><Label>{t("Téléphone", "Telefone")}</Label><Input placeholder="+243 81 234 5678" {...f("phone")} required />
              <p className={`mt-1 text-xs ${rdc ? "text-success" : "text-muted-foreground"}`}>{rdc ? t("Réseau RDC détecté (+243)", "Reseau RDC (+243)") : t("Saisissez un numéro RDC (+243 ou 0)", "Tiká nimero RDC")}</p></div>
            <div><Label>{t("Mot de passe (8 caractères min.)", "Mot de passe (ba lettres 8)")}</Label><Input type="password" {...f("password")} required /></div>
            <div className="flex gap-1">{[0,1,2,3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < force ? "bg-success" : "bg-muted"}`} />)}</div>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={resident} onChange={(e) => setResident(e.target.checked)} className="mt-1" />{t("Je réside en République démocratique du Congo", "Nazali kofanda na RDC")}</label>
            <Button className="w-full" disabled={busy || !resident || !rdc}>{t("S'inscrire", "Komikomisa")}</Button>
            <p className="text-center text-sm text-muted-foreground">
              {t("Déjà inscrit ?", "Ozali na compte ?")} <Link to="/connexion" className="font-semibold text-primary">{t("Se connecter", "Kokota")}</Link>
            </p>
          </form>
        )}
      </div>
    </AppShell>
  );
}
