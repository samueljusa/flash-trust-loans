import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck, Smartphone } from "lucide-react";
import { getDb, errMsg } from "@/lib/db";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/inscription")({
  head: () => seo("Créer un compte — Flash Pret", "Inscription réservée aux résidents de la RDC (+243)."),
  component: SignUp,
});

function detectRdcOperator(raw: string): { valid: boolean; normalized: string; operator: string | null; color: string } {
  const digits = raw.replace(/\D/g, "");
  let local = "";
  if (digits.startsWith("243") && digits.length >= 12) local = digits.slice(3, 12);
  else if (digits.startsWith("0") && digits.length >= 10) local = digits.slice(1, 10);
  else if (/^[89]/.test(digits)) local = digits.slice(0, 9);

  if (local.length !== 9) return { valid: false, normalized: "", operator: null, color: "slate" };
  const p = local.slice(0, 2);
  if (["81", "82", "83"].includes(p)) return { valid: true, normalized: "+243" + local, operator: "Vodacom M-Pesa", color: "emerald" };
  if (["97", "98", "99"].includes(p)) return { valid: true, normalized: "+243" + local, operator: "Airtel Money", color: "red" };
  if (["84", "85", "89"].includes(p)) return { valid: true, normalized: "+243" + local, operator: "Orange Money", color: "orange" };
  if (p === "90") return { valid: true, normalized: "+243" + local, operator: "Africell Money", color: "purple" };
  return { valid: false, normalized: "", operator: null, color: "slate" };
}

function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (/[A-Z]/.test(pw)) s += 1;
  if (/\d/.test(pw)) s += 1;
  if (/[^A-Za-z0-9]/.test(pw)) s += 1;
  return s;
}

function SignUp() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "+243 ", password: "" });
  const [resident, setResident] = useState(true);
  const [busy, setBusy] = useState(false);

  const phoneInfo = useMemo(() => detectRdcOperator(form.phone), [form.phone]);
  const pwScore = useMemo(() => passwordScore(form.password), [form.password]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.first_name.trim().length < 2 || form.last_name.trim().length < 2) {
      toast.error("Veuillez renseigner votre prénom et votre nom.");
      return;
    }
    if (!phoneInfo.valid) {
      toast.error("Numéro RDC invalide. Utilisez un préfixe Vodacom (81-83), Airtel (97-99), Orange (84-85, 89) ou Africell (90).");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Mot de passe trop court (8 caractères minimum).");
      return;
    }
    if (!resident) {
      toast.error("Flash Pret est réservé aux résidents de la RDC.");
      return;
    }
    setBusy(true);
    try {
      const db = await getDb();
      const { error } = await db.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          emailRedirectTo: window.location.origin + "/confirmer-email",
          data: { first_name: form.first_name.trim(), last_name: form.last_name.trim(), phone: phoneInfo.normalized },
        },
      });
      if (error) throw error;
      toast.success("Compte créé ! Saisissez le code reçu par e-mail ou par notification.");
      navigate({ to: "/confirmer-email" });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen px-4 py-8 text-slate-900"
      style={{
        background:
          "radial-gradient(circle at 12% 10%, rgba(56,189,248,0.22), transparent 38%), radial-gradient(circle at 88% 12%, rgba(31,94,255,0.16), transparent 40%), #eef2ff",
      }}
    >
      <div className="mx-auto max-w-md">
        <div className="mb-5 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-700 backdrop-blur-xl">
            <ArrowLeft className="h-3.5 w-3.5" /> Accueil
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> RDC uniquement
          </span>
        </div>

        <form onSubmit={submit} className="space-y-4 rounded-[28px] border border-white/85 bg-white/80 p-6 shadow-[0_24px_50px_-24px_rgba(15,23,42,0.25)] backdrop-blur-2xl sm:p-7">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Créer mon compte</h1>
            <p className="mt-1 text-sm text-slate-500">Uniquement pour les résidents de la République démocratique du Congo.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700">Prénom</label>
              <input
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                placeholder="Samuel"
                className="mt-1 h-11 w-full rounded-2xl border border-slate-200 bg-white/90 px-3.5 text-sm outline-none focus:border-[#1f5eff]"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700">Nom</label>
              <input
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                placeholder="Matondo"
                className="mt-1 h-11 w-full rounded-2xl border border-slate-200 bg-white/90 px-3.5 text-sm outline-none focus:border-[#1f5eff]"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Adresse e-mail</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="vous@exemple.com"
              className="mt-1 h-11 w-full rounded-2xl border border-slate-200 bg-white/90 px-3.5 text-sm outline-none focus:border-[#1f5eff]"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">Téléphone Mobile Money (RDC)</label>
              {phoneInfo.operator && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <Smartphone className="h-3 w-3" /> {phoneInfo.operator}
                </span>
              )}
            </div>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+243 84 000 0000"
              className="mt-1 h-11 w-full rounded-2xl border border-slate-200 bg-white/90 px-3.5 text-sm outline-none focus:border-[#1f5eff]"
              required
            />
            <p className="mt-1 text-[11px] text-slate-500">
              {phoneInfo.valid
                ? `Numéro valide : ${phoneInfo.normalized}`
                : "Préfixes acceptés : Vodacom (81-83), Airtel (97-99), Orange (84-85, 89), Africell (90)."}
            </p>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700">Mot de passe (8 caractères min.)</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="mt-1 h-11 w-full rounded-2xl border border-slate-200 bg-white/90 px-3.5 text-sm outline-none focus:border-[#1f5eff]"
              required
            />
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className={`h-1.5 flex-1 rounded-full transition ${
                    pwScore >= n ? (pwScore >= 3 ? "bg-emerald-500" : "bg-amber-400") : "bg-slate-200"
                  }`}
                />
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-slate-200/70 bg-white/70 p-3 text-xs text-slate-600">
            <input type="checkbox" checked={resident} onChange={(e) => setResident(e.target.checked)} className="mt-0.5 accent-[#1f5eff]" />
            <span>Je confirme être majeur(e) et résider en République démocratique du Congo.</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-slate-900 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-60"
          >
            {busy ? "Création en cours…" : <><CheckCircle2 className="h-4 w-4" /> Créer mon compte</>}
          </button>

          <p className="text-center text-xs text-slate-500">
            Déjà inscrit ? <Link to="/connexion" className="font-bold text-[#1f5eff] hover:underline">Se connecter</Link>
          </p>
          <p className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
            <Lock className="h-3 w-3" /> Données chiffrées et protégées
          </p>
        </form>
      </div>
    </div>
  );
}
