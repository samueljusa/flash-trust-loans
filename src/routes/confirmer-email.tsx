import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { getDb } from "@/lib/db";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/confirmer-email")({
  component: ConfirmerEmail,
});

// Saisie du code envoyé par e-mail. Après validation, l'utilisateur continue vers la vérification d'identité.
function ConfirmerEmail() {
  const envoye = useRef(false);
  useEffect(() => {
    if (envoye.current) return;
    envoye.current = true;
    appeler({ action: "envoyer" }).then((r) => setInfo(r.ok ? "Code envoyé par e-mail et par notification." : "Envoi impossible, appuyez sur « Renvoyer le code »."));
  }, []);
  const { user, profile, refresh } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const appeler = async (corps: Record<string, unknown>) => {
    const db = await getDb();
    const { data } = await db.auth.getSession();
    const jeton = data.session?.access_token;
    const r = await fetch("/api/email/code", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${jeton ?? ""}` },
      body: JSON.stringify(corps),
    });
    return { ok: r.ok, json: (await r.json()) as { error?: string } };
  };

  if (!user) return <main className="p-6">Connectez-vous pour continuer.</main>;
  if ((profile as any)?.email_verifie === true) {
    navigate({ to: "/verification" });
    return null;
  }

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Confirmez votre e-mail</h1>
      <p className="text-muted-foreground">Saisissez le code à 6 chiffres envoyé à {user.email}.</p>
      {erreur && <p className="text-sm text-destructive">{erreur}</p>}
      {info && <p className="text-sm text-emerald-600">{info}</p>}
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setErreur(null); setInfo(null);
          try {
            const r = await appeler({ action: "verifier", code });
            if (!r.ok) throw new Error(r.json.error ?? "Code incorrect.");
            await refresh();
            navigate({ to: "/verification" });
          } catch (err) {
            setErreur(err instanceof Error ? err.message : "Erreur.");
          } finally { setBusy(false); }
        }}
      >
        <input
          inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          placeholder="000000" autoComplete="one-time-code"
          className="h-12 w-full rounded-md border px-3 text-center text-2xl tracking-[0.4em]"
        />
        <button type="submit" disabled={busy || code.length !== 6} className="h-11 w-full rounded-md bg-primary font-medium text-primary-foreground disabled:opacity-60">
          Valider
        </button>
      </form>
      <button
        type="button"
        className="text-sm underline"
        onClick={async () => {
          setErreur(null);
          const r = await appeler({ action: "envoyer" });
          setInfo(r.ok ? "Un nouveau code a été envoyé." : "Envoi impossible, réessayez.");
        }}
      >
        Renvoyer le code
      </button>
    </main>
  );
}
