import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, LogIn } from "lucide-react";
import { getDb, errMsg } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/connexion")({
  head: () => seo("Connexion — Flash Pret", "Connectez-vous à votre espace Flash Pret."),
  component: SignIn,
});

function SignIn() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const db = await getDb();
      const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      // Le code n'est demandé qu'aux comptes dont l'e-mail n'a jamais été confirmé.
      const { data: p } = await db.from("profiles").select("email_verifie").eq("id", data.user.id).maybeSingle();
      await refresh();
      navigate({ to: p?.email_verifie === false ? "/confirmer-email" : "/tableau-de-bord" });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-8 text-slate-900"
      style={{
        background:
          "radial-gradient(circle at 12% 10%, rgba(56,189,248,0.22), transparent 38%), radial-gradient(circle at 88% 12%, rgba(31,94,255,0.16), transparent 40%), #eef2ff",
      }}
    >
      <div className="w-full max-w-md">
        <div className="mb-5">
          <Link to="/" className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-700 backdrop-blur-xl">
            <ArrowLeft className="h-3.5 w-3.5" /> Accueil
          </Link>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-[28px] border border-white/85 bg-white/80 p-6 shadow-[0_24px_50px_-24px_rgba(15,23,42,0.25)] backdrop-blur-2xl sm:p-7">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Flash Pret" className="h-10 w-10 rounded-xl object-cover shadow-sm" />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Connexion</h1>
              <p className="text-xs text-slate-500">Accédez à votre espace Flash Pret</p>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Adresse e-mail</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              className="mt-1 h-11 w-full rounded-2xl border border-slate-200 bg-white/90 px-3.5 text-sm outline-none focus:border-[#1f5eff]"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 h-11 w-full rounded-2xl border border-slate-200 bg-white/90 px-3.5 text-sm outline-none focus:border-[#1f5eff]"
              required
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-900 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-60"
          >
            {busy ? "Connexion…" : <><LogIn className="h-4 w-4" /> Se connecter</>}
          </button>

          <p className="text-center text-xs text-slate-500">
            Pas encore de compte ? <Link to="/inscription" className="font-bold text-[#1f5eff] hover:underline">Créer un compte</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
