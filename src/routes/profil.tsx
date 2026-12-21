import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { getDb, errMsg } from "@/lib/db";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/profil")({
  component: ProfilPage,
});

const WHATSAPP = "https://wa.me/243808782440";

const STATUT: Record<string, { label: string; cls: string }> = {
  verifie: { label: "Identité vérifiée", cls: "bg-emerald-100 text-emerald-700" },
  en_attente: { label: "Dossier en cours", cls: "bg-amber-100 text-amber-700" },
  rejete: { label: "Vérification refusée", cls: "bg-red-100 text-red-700" },
  non_soumis: { label: "Identité à vérifier", cls: "bg-orange-100 text-orange-700" },
};

// Page Profil dédiée (remplace le tiroir Menu).
function ProfilPage() {
  const { user, profile, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [sujet, setSujet] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [canal, setCanal] = useState<"site" | "whatsapp" | null>(null);

  if (loading) return <AppShell><p className="p-6 text-sm text-slate-500">Chargement…</p></AppShell>;
  if (!user || !profile) {
    return (
      <AppShell>
        <div className="mx-auto max-w-md p-6 pb-32 text-center text-sm text-slate-600">
          Connectez-vous pour voir votre profil.
          <div className="mt-4"><Link to="/connexion" className="font-semibold text-[#1f5eff]">Connexion</Link></div>
        </div>
      </AppShell>
    );
  }

  const initiales = `${profile.first_name?.[0] ?? ""}${profile.last_name?.[0] ?? ""}`.toUpperCase() || "?";
  const nom = `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || "Mon profil";
  const statut = STATUT[profile.verification_status] ?? STATUT['non_soumis']!;

  const envoyerSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const db = await getDb();
      const { error } = await db.from("support_messages").insert({ auteur_id: user.id, sujet: sujet.trim(), message: message.trim() });
      if (error) throw error;
      setSujet(""); setMessage("");
      toast.success("Message envoyé au support.");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const deconnexion = async () => {
    const db = await getDb();
    await db.auth.signOut();
    navigate({ to: "/" });
  };

  const carte = "rounded-3xl border border-white/85 bg-white/80 p-5 shadow-sm backdrop-blur-xl";
  const lien = "flex items-center justify-between py-3 text-sm font-semibold text-slate-900";

  return (
    <AppShell>
      <div className="mx-auto max-w-xl space-y-4 p-4 pb-32">
        <div className={`${carte} flex items-center gap-4`}>
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1f5eff] to-[#38bdf8] text-xl font-extrabold text-white">{initiales}</div>
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold text-slate-900">{nom}</p>
            <p className="text-sm text-slate-600">{profile.phone ? `RDC (${profile.phone})` : "Téléphone non renseigné"}</p>
            <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${statut.cls}`}>{statut.label}</span>
          </div>
        </div>

        <div className={carte}>
          <Link to="/verification" className={lien}>Vérification d'identité (KYC)<span>›</span></Link>
        </div>

        <div className={carte}>
          <Link to="/confiance" className={lien}>À propos de Flash Pret<span>›</span></Link>
          <Link to="/mentions-legales" className={lien}>Confidentialité<span>›</span></Link>
          <Link to="/faq" className={lien}>Questions fréquentes<span>›</span></Link>
        </div>

        <div className={`${carte} space-y-3`}>
          <p className="font-extrabold text-slate-900">Support</p>
          <p className="text-sm text-slate-600">Comment voulez-vous nous écrire ?</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setCanal("site")} className={`h-11 rounded-full text-sm font-bold ${canal === "site" ? "bg-[#1f5eff] text-white" : "border bg-white text-slate-800"}`}>Depuis le site</button>
            <button type="button" onClick={() => setCanal("whatsapp")} className={`h-11 rounded-full text-sm font-bold ${canal === "whatsapp" ? "bg-emerald-600 text-white" : "border bg-white text-slate-800"}`}>Par WhatsApp</button>
          </div>
          {canal === "site" && (
            <form onSubmit={envoyerSupport} className="space-y-3">
              <input value={sujet} onChange={(e) => setSujet(e.target.value)} required maxLength={120} placeholder="Sujet" className="h-11 w-full rounded-xl border bg-white px-3 text-sm" />
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={2000} rows={3} placeholder="Votre message" className="w-full rounded-xl border bg-white px-3 py-2 text-sm" />
              <button type="submit" disabled={busy} className="h-11 w-full rounded-full bg-[#1f5eff] text-sm font-bold text-white disabled:opacity-60">Envoyer au support</button>
            </form>
          )}
          {canal === "whatsapp" && (
            <a href={WHATSAPP} target="_blank" rel="noreferrer" className="flex h-11 w-full items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">Ouvrir WhatsApp</a>
          )}
        </div>

        {isAdmin && (
          <div className={carte}>
            <Link to="/admin" className={lien}>Bureau admin<span>›</span></Link>
          </div>
        )}

        <button type="button" onClick={deconnexion} className="h-12 w-full rounded-full border border-red-200 bg-white/80 text-sm font-bold text-red-600">Déconnexion</button>
      </div>
    </AppShell>
  );
}
