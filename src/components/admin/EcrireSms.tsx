import { useEffect, useMemo, useState } from "react";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getDb } from "@/lib/db";
import { afficherRdc, normaliserRdc, numerosDuClient, numerosSms, numeroVersement, operateurRdc } from "@/lib/numeros";
import { joursDeRetard, nombreSms, SMS_MAX, smsSimple, texteAccepte, texteLibre, texteRappel, texteVersement } from "@/lib/sms-textes";
import { remaining, type Loan } from "@/lib/useLoans";

type Client = { id: string; first_name: string; last_name: string; phone: string | null; mobile_money_number: string | null; mm_numbers?: string[] | null };
export type CibleSms = { client: Client; pret?: Loan | null };

const RESULTAT: Record<string, string> = {
  non_configure: "Le service SMS n'est pas encore configuré dans Vercel.",
  refuse: "Le service SMS a refusé l'envoi. Le motif est dans l'onglet SMS.",
  inconnu: "Pas de réponse du service SMS. Le SMS est peut-être parti : ne le renvoyez pas tout de suite.",
  erreur: "La liste des SMS manque dans Supabase : rien n'est parti.",
  deja: "Ce SMS a déjà été envoyé.",
};

export async function appelSms(init?: RequestInit, suivi?: string): Promise<{ ok: boolean; json: { error?: string; sms?: { statut: string; transmis: number }; pret?: boolean; detail?: string } }> {
  const db = await getDb();
  const { data } = await db.auth.getSession();
  const r = await fetch(`/api/sms/envoyer${suivi ? `?suivi=${suivi}` : ""}`, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
  return { ok: r.ok, json: await r.json().catch(() => ({})) };
}

/** null pendant la vérification. */
export function useSmsConfigure(): boolean | null {
  const [pret, setPret] = useState<boolean | null>(null);
  useEffect(() => { appelSms().then((r) => { if (r.ok) setPret(r.json.pret === true); }).catch(() => {}); }, []);
  return pret;
}

function modeles({ client, pret }: CibleSms): [string, string][] {
  const prenom = client.first_name;
  const liste: [string, string][] = [];
  if (pret?.status === "decaisse") {
    const retard = pret.due_date ? joursDeRetard(pret.due_date) : 0;
    const reste = remaining(pret);
    const versement: [string, string] = ["Argent envoyé", texteVersement({ prenom, montant: Number(pret.amount), reference: pret.payout_reference, reste, echeance: pret.due_date, numero: numeroVersement(pret, client) })];
    const rappel: [string, string][] = pret.due_date ? [[retard > 0 ? "Retard" : "Rappel", texteRappel({ prenom, reste, echeance: pret.due_date, retard })]] : [];
    liste.push(...(retard > 0 ? [...rappel, versement] : [versement, ...rappel]));
  }
  if (pret?.status === "approuve") liste.push(["Prêt accepté", texteAccepte({ prenom, montant: Number(pret.amount) })]);
  liste.push(["Message libre", texteLibre(prenom)]);
  return liste;
}

/** Fenêtre d'envoi d'un SMS à un client : modèle, numéro, texte modifiable. */
export function EcrireSms({ cible, onClose, onEnvoye }: { cible: CibleSms | null; onClose: () => void; onEnvoye?: () => void }) {
  return (
    <Dialog open={!!cible} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-md">
        {cible && <Formulaire key={`${cible.client.id}:${cible.pret?.id ?? ""}`} cible={cible} onClose={onClose} onEnvoye={onEnvoye} />}
      </DialogContent>
    </Dialog>
  );
}

function Formulaire({ cible, onClose, onEnvoye }: { cible: CibleSms; onClose: () => void; onEnvoye?: (() => void) | undefined }) {
  const { client, pret } = cible;
  const [id] = useState(() => crypto.randomUUID());
  const choix = useMemo(() => modeles(cible), [cible]);
  const [modele, setModele] = useState(choix[0]![0]);
  const [texte, setTexte] = useState(choix[0]![1]);
  const numeros = useMemo(() => {
    const n = [normaliserRdc(pret?.payout_number), numeroVersement(pret, client), ...numerosDuClient(client)].filter((x): x is string => !!x);
    return [...new Set(n)];
  }, [client, pret]);
  const deux = useMemo(() => numerosSms(pret, client), [client, pret]);
  const [choixNumero, setChoixNumero] = useState(deux.length > 1 ? "deux" : numeros[0] ?? "");
  const cibles = choixNumero === "deux" ? deux : choixNumero ? [choixNumero] : [];
  const [busy, setBusy] = useState(false);
  const final = smsSimple(texte).trim();

  const envoyer = async () => {
    setBusy(true);
    try {
      const r = await appelSms({ method: "POST", body: JSON.stringify({ id, userId: client.id, pretId: pret?.id ?? null, numeros: cibles, texte: final }) });
      if (!r.ok) { toast.error(r.json.error ?? "Envoi impossible."); return; }
      const s = r.json.sms;
      if (s?.statut === "envoye") toast.success(`SMS transmis à ${s.transmis} numéro${s.transmis > 1 ? "s" : ""}. Vérifiez l'arrivée dans l'onglet SMS.`);
      else toast.warning(`${s?.transmis ? "Un seul numéro servi. " : ""}${RESULTAT[s?.statut ?? ""] ?? "SMS non envoyé : erreur du service."}`);
      if (s?.statut !== "non_configure") { onEnvoye?.(); onClose(); }
    } catch { toast.error("Connexion impossible. Vérifiez la liste des SMS avant de recommencer."); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); void envoyer(); }} className="space-y-4">
      <DialogHeader>
        <DialogTitle>SMS à {`${client.first_name} ${client.last_name}`.trim() || "ce client"}</DialogTitle>
        <DialogDescription>Choisissez un modèle, puis modifiez le texte si besoin.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Modèle">
        {choix.map(([nom, t]) => (
          <button key={nom} type="button" aria-pressed={modele === nom} onClick={() => { setModele(nom); setTexte(t); }}
            className={`min-h-9 rounded-full px-3.5 text-sm font-semibold ${modele === nom ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>{nom}</button>
        ))}
      </div>
      {numeros.length === 0 ? <p className="text-sm text-destructive">Ce client n'a aucun numéro RDC valide.</p> : (
        <label className="block text-sm font-semibold">Envoyer au
          <select value={choixNumero} onChange={(e) => setChoixNumero(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border bg-card px-3 text-sm font-normal">
            {deux.length > 1 && <option value="deux">Les deux : {deux.map((n) => `0${n.slice(3)}`).join(" et ")}</option>}
            {numeros.map((n) => <option key={n} value={n}>{afficherRdc(n)}{operateurRdc(n) ? ` · ${operateurRdc(n)}` : ""}</option>)}
          </select>
        </label>
      )}
      <label className="block text-sm font-semibold">Message
        <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={6} className="mt-1.5 w-full rounded-xl border bg-card p-3 text-base font-normal sm:text-sm" />
      </label>
      <p className={`text-xs ${final.length > SMS_MAX ? "text-destructive" : "text-muted-foreground"}`}>
        {final.length} caractères · {nombreSms(final) * Math.max(1, cibles.length)} SMS facturé{nombreSms(final) * cibles.length > 1 ? "s" : ""}{final.length > SMS_MAX ? ` · ${SMS_MAX} au maximum` : ""}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={busy}>Annuler</Button>
        <Button type="submit" className="flex-1" disabled={busy || !cibles.length || final.length < 5 || final.length > SMS_MAX}><MessageSquare />{busy ? "Envoi…" : "Envoyer"}</Button>
      </div>
    </form>
  );
}
