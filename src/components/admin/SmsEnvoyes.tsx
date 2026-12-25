import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { appelSms } from "@/components/admin/EcrireSms";
import { getDb } from "@/lib/db";
import { afficherRdc } from "@/lib/numeros";

type Sms = { id: string; cle: string; created_at: string; user_id: string; type: string; telephone: string; message: string; statut: string; detail: string | null };

const TYPE: Record<string, string> = { versement: "Argent envoyé", rappel: "Rappel d'échéance", retard: "Retard" };
const STATUT: Record<string, [string, string]> = {
  envoye: ["Transmis", "bg-blue-500/15 text-blue-700"],
  refuse: ["Refusé", "bg-red-500/15 text-red-700"],
  inconnu: ["Sans réponse", "bg-amber-500/15 text-amber-700"],
  en_cours: ["Interrompu", "bg-amber-500/15 text-amber-700"],
};

const LIVRAISON: Record<string, [string, string]> = {
  arrive: ["Arrivé", "bg-emerald-500/15 text-emerald-700"],
  echec: ["Pas arrivé", "bg-red-500/15 text-red-700"],
  en_route: ["En attente du téléphone", "bg-amber-500/15 text-amber-700"],
};

/** Journal des SMS, automatiques ou écrits à la main (lecture seule). */
export function SmsEnvoyes({ noms, version = 0 }: { version?: number; noms: Record<string, { first_name: string; last_name: string } | undefined> }) {
  const [liste, setListe] = useState<Sms[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const [montrer, setMontrer] = useState(10);
  const [enCours, setEnCours] = useState<string | null>(null);
  const verifies = useRef(new Set<string>());
  const verifier = async (id: string) => {
    setEnCours(id);
    try {
      const r = await appelSms(undefined, id);
      if (!r.ok || !r.json.detail) toast.warning(r.json.error ?? "Vérification impossible.");
      else setListe((l) => (l ?? []).map((s) => (s.id === id ? { ...s, detail: r.json.detail! } : s)));
    } catch { toast.error("Connexion impossible."); } finally { setEnCours(null); }
  };
  useEffect(() => {
    getDb()
      .then((db) => db.from("sms_envois").select("id, cle, created_at, user_id, type, telephone, message, statut, detail").order("created_at", { ascending: false }).limit(50))
      .then(({ data, error }) => { setErreur(!!error); setListe((data as Sms[]) ?? []); })
      .catch(() => { setErreur(true); setListe([]); });
  }, [version]);
  // Les SMS encore en route sont revérifiés tout seuls à l'ouverture de l'onglet (les 8 plus récents, sans message d'erreur).
  useEffect(() => {
    const attente = (liste ?? []).slice(0, montrer).filter((s) => s.statut === "envoye" && s.detail?.startsWith("id:") && !/\|(arrive|echec)\|/.test(s.detail) && !verifies.current.has(s.id)).slice(0, 8);
    attente.forEach((s) => verifies.current.add(s.id));
    void (async () => {
      for (const s of attente) {
        const r = await appelSms(undefined, s.id).catch(() => null);
        if (r?.ok && r.json.detail) setListe((l) => (l ?? []).map((x) => (x.id === s.id ? { ...x, detail: r.json.detail! } : x)));
      }
    })();
  }, [liste, montrer]);
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft">
      <p className="font-semibold">SMS envoyés</p>
      <p className="mt-0.5 text-sm text-muted-foreground">Automatiques : argent envoyé, 2 jours avant l'échéance, le jour même, puis à 1, 2, 3, 5, 7, 14, 21 et 30 jours de retard. « Transmis » veut dire accepté par le service SMS, pas encore reçu par le téléphone.</p>
      {liste === null ? <p className="mt-3 text-sm text-muted-foreground">Chargement…</p>
        : erreur ? <p className="mt-3 text-sm text-destructive">La liste des SMS n'est pas encore installée dans Supabase. Aucun SMS ne peut partir avant.</p>
        : liste.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Aucun SMS envoyé pour le moment.</p>}
      <ul className="mt-3 space-y-2">
        {(liste ?? []).slice(0, montrer).map((s) => {
          const [, etat, code] = s.detail?.startsWith("id:") ? s.detail.split("|") : [];
          const suivi = s.statut === "envoye" && s.detail?.startsWith("id:");
          const [label, cls] = (etat && LIVRAISON[etat]) || STATUT[s.statut] || [s.statut, "bg-slate-200 text-slate-700"];
          const n = noms[s.user_id];
          return (
            <li key={s.id} className="rounded-2xl border p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{n ? `${n.first_name} ${n.last_name}`.trim() : "Client"}</p>
                <span className="text-xs text-muted-foreground">{s.cle.startsWith("manuel:") ? "Envoyé par vous" : TYPE[s.type] ?? s.type} · {afficherRdc(s.telephone)} · {new Date(s.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
                <span className={`ml-auto rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{label}</span>
              </div>
              <p className="mt-1 text-muted-foreground">{s.message}</p>
              {suivi && etat !== "arrive" && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" disabled={enCours === s.id} onClick={() => void verifier(s.id)}>{enCours === s.id ? "Vérification…" : "Vérifier l'arrivée"}</Button>
                  {code && <span className="text-xs text-muted-foreground">Réponse de l'opérateur : {code}</span>}
                </div>
              )}
              {s.statut !== "envoye" && s.detail && <p className="mt-1 text-xs text-destructive">{s.detail}</p>}
            </li>
          );
        })}
      </ul>
      {(liste?.length ?? 0) > montrer && <Button className="mt-3 w-full" variant="outline" onClick={() => setMontrer((m) => m + 10)}>Voir plus</Button>}
    </div>
  );
}
