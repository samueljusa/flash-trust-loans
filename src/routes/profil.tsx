import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Camera } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getDb, errMsg } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { cdf, LEVELS } from "@/lib/loan";

export const Route = createFileRoute("/profil")({
  component: ProfilPage,
});

const PROVINCES = ["Kinshasa", "Haut-Katanga", "Nord-Kivu", "Kongo-Central", "Lualaba", "Sud-Kivu", "Kasaï-Oriental", "Tshopo"];

const STATUT: Record<string, { label: string; cls: string }> = {
  verifie: { label: "Identité vérifiée", cls: "bg-emerald-100 text-emerald-700" },
  en_attente: { label: "Dossier en cours", cls: "bg-amber-100 text-amber-700" },
  rejete: { label: "Vérification refusée", cls: "bg-red-100 text-red-700" },
  non_soumis: { label: "Identité à vérifier", cls: "bg-orange-100 text-orange-700" },
};

function ProfilPage() {
  const { user, profile, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [prov, setProv] = useState("Kinshasa");
  const [avatarLocal, setAvatarLocal] = useState<string | null>(null);
  const [nom, setNom] = useState<string | null>(null);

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

  const fullName = `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim();
  const initiale = (profile.first_name?.[0] ?? profile.last_name?.[0] ?? "?").toUpperCase();
  const statut = STATUT[profile.verification_status] ?? STATUT["non_soumis"]!;
  const niveau = Math.min(Math.max(profile.trust_level ?? 1, 1), LEVELS.length);
  const plafond = LEVELS[niveau - 1] ?? LEVELS[0];

  const changerPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !user) return;
    if (!f.type.startsWith("image/") || f.size > 5 * 1024 * 1024) { toast.error("Image uniquement, 5 Mo max."); return; }
    try {
      const db = await getDb();
      const chemin = `${user.id}/avatar-${Date.now()}`;
      const up = await db.storage.from("avatars").upload(chemin, f, { contentType: f.type });
      if (up.error) throw up.error;
      const url = db.storage.from("avatars").getPublicUrl(chemin).data.publicUrl;
      const { error } = await db.rpc("set_profile_avatar", { p_url: url });
      if (error) throw error;
      setAvatarLocal(url);
      toast.success("Photo mise à jour.");
    } catch (err) { toast.error(errMsg(err)); }
  };

  const enregistrer = async () => {
    const [prenom, ...reste] = (nom ?? fullName).trim().split(/\s+/);
    try {
      const db = await getDb();
      const { error } = await db.rpc("set_profile_name", { p_first: prenom ?? "", p_last: reste.join(" ") });
      if (error) throw error;
      toast.success("Profil enregistré !");
    } catch (e) { toast.error(errMsg(e)); }
  };

  const deconnexion = async () => {
    const db = await getDb();
    await db.auth.signOut();
    navigate({ to: "/" });
  };

  const field = "h-11 w-full rounded-xl border bg-white px-3 text-sm";
  const sec = "mt-6 mb-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-500";
  const list = "overflow-hidden rounded-3xl border border-white/85 bg-white/80 shadow-sm backdrop-blur-xl divide-y";
  const row = "flex w-full items-center justify-between px-5 py-4 text-left";

  return (
    <AppShell>
      <div className="mx-auto max-w-xl px-1 pb-32">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Profil</h1>
            <p className="text-sm text-slate-500">Tes informations et paramètres</p>
          </div>
          {isAdmin && (
            <Link to="/admin" aria-label="Bureau d'administration" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-slate-800 shadow-sm">⚙</Link>
          )}
        </div>

        <div className="flex items-center gap-4 rounded-3xl border border-white/85 bg-white/80 p-5 shadow-sm backdrop-blur-xl">
          <label className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#1f5eff] to-[#38bdf8] text-xl font-extrabold text-white" aria-label="Changer la photo">
            {(avatarLocal ?? (profile as unknown as { avatar_url?: string | null }).avatar_url) ? (
              <img src={avatarLocal ?? (profile as unknown as { avatar_url?: string | null }).avatar_url ?? ""} alt="" className="h-full w-full object-cover" />
            ) : initiale}
            <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-800 shadow"><Camera className="h-3.5 w-3.5" /></span>
            <input type="file" accept="image/*" className="sr-only" onChange={changerPhoto} />
          </label>
          <div className="min-w-0">
            <p className="truncate text-[17px] font-extrabold text-slate-900">{fullName || "Nouveau visiteur"}</p>
            <p className="text-sm text-slate-500">{profile.phone ? `RDC (${profile.phone})` : "RDC (+243)"}</p>
            <span className={`mt-1.5 inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${statut.cls}`}>{statut.label}</span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-3xl border border-white/85 bg-white/80 p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Niveau</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">Niveau {niveau}</p>
            <p className="text-xs text-slate-500">Plafond actif</p>
            <p className="text-xs font-semibold text-slate-700">{cdf(plafond)} · 5 j</p>
          </div>
          <div className="rounded-3xl border border-white/85 bg-white/80 p-4 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">CDF</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">{cdf(0)}</p>
            <p className="text-xs text-slate-500">Reste à rembourser</p>
            <p className="text-xs font-semibold text-slate-700">Jusqu'à 1 000 000 FC</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="pf-country" className="text-xs font-semibold text-slate-600">Pays (disponibilité exclusive)</label>
            <input id="pf-country" readOnly value="Congo-Kinshasa (RDC)" className={`${field} opacity-80`} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="pf-prov" className="text-xs font-semibold text-slate-600">Province</label>
            <select id="pf-prov" value={prov} onChange={(e) => setProv(e.target.value)} className={field}>
              {PROVINCES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="pf-name" className="text-xs font-semibold text-slate-600">Nom complet</label>
            <input id="pf-name" value={nom ?? fullName} onChange={(e) => setNom(e.target.value)} placeholder="Votre nom complet" maxLength={80} className={field} />
          </div>
          <button type="button" onClick={enregistrer} className="h-11 w-full rounded-full border border-slate-300 bg-white text-sm font-bold text-slate-800">Enregistrer</button>
        </div>

        <p className={sec}>Compte</p>
        <div className={list}>
          <Link to="/historique" className={row}><span><span className="block font-semibold text-slate-900">Historique &amp; Reçus</span><span className="text-xs text-slate-500">Vos prêts et paiements</span></span><span>›</span></Link>
          <Link to="/verification" className={row}><span><span className="block font-semibold text-slate-900">Vérification d'identité</span><span className="text-xs text-slate-500">Carte d'électeur ou passeport</span></span><span>›</span></Link>
          {isAdmin && (
            <Link to="/admin" className={row}><span><span className="block font-semibold text-[#1f5eff]">Bureau d'administration</span><span className="text-xs text-slate-500">Clients, KYC, messages, WhatsApp &amp; règles</span></span><span>›</span></Link>
          )}
        </div>

        <p className={sec}>Aide &amp; Informations</p>
        <div className={list}>
          <Link to="/support" className={row}><span><span className="block font-semibold text-slate-900">Centre d'aide &amp; WhatsApp</span><span className="text-xs text-slate-500">Écrire au support</span></span><span>›</span></Link>
          <Link to="/a-propos" className={row}><span className="font-semibold text-slate-900">À propos de Flash Pret</span><span>›</span></Link>
          <Link to="/confidentialite" className={row}><span className="font-semibold text-slate-900">Politique de confidentialité</span><span>›</span></Link>
        </div>

        <button type="button" onClick={deconnexion} className="mt-4 h-12 w-full rounded-full border border-red-200 bg-white/80 text-sm font-bold text-red-600">Se déconnecter</button>
      </div>
    </AppShell>
  );
}
