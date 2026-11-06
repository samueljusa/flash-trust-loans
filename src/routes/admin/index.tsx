import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDb, errMsg } from "@/lib/db";
import { usd } from "@/lib/loan";
import { useSettings } from "@/lib/useSettings";
import { fmtDate, type Loan } from "@/lib/useLoans";
import type { Profile } from "@/lib/auth";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/")({
  head: () => seo("Administration — Flash Pret", "Clients, vérifications d'identité, statistiques et paramètres."),
  component: () => <AppShell admin><Admin /></AppShell>,
});

type P = Profile & { id_type: string | null; id_number: string | null; id_doc_path: string | null; selfie_path: string | null; created_at: string };
type Ev = { id: string; user_id: string | null; kind: string; detail: string | null; created_at: string };

function Admin() {
  const [profiles, setProfiles] = useState<P[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [urls, setUrls] = useState<Record<string, { doc?: string | undefined; selfie?: string | undefined }>>({});

  const load = useCallback(async () => {
    const db = await getDb();
    const [p, l, e] = await Promise.all([
      db.from("profiles").select("*").order("created_at", { ascending: false }),
      db.from("loans").select("*"),
      db.from("security_events").select("*").order("created_at", { ascending: false }).limit(30),
    ]);
    const ps = (p.data as P[]) ?? [];
    setProfiles(ps); setLoans((l.data as Loan[]) ?? []); setEvents((e.data as Ev[]) ?? []);
    const pend = ps.filter((x) => x.verification_status === "en_attente");
    const map: Record<string, { doc?: string | undefined; selfie?: string | undefined }> = {};
    for (const x of pend) {
      const [d, s] = await Promise.all([
        x.id_doc_path ? db.storage.from("identite").createSignedUrl(x.id_doc_path, 600) : null,
        x.selfie_path ? db.storage.from("identite").createSignedUrl(x.selfie_path, 600) : null,
      ]);
      map[x.id] = { doc: d?.data?.signedUrl, selfie: s?.data?.signedUrl };
    }
    setUrls(map);
  }, []);
  useEffect(() => { load(); }, [load]);

  const call = async (fn: string, args: Record<string, unknown>, okMsg: string) => {
    try {
      const db = await getDb();
      const { error } = await db.rpc(fn, args);
      if (error) throw error;
      toast.success(okMsg); load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const lent = loans.filter((l) => ["decaisse", "rembourse"].includes(l.status));
  const stats = [
    ["Clients", profiles.length],
    ["Identités vérifiées", profiles.filter((p) => p.verification_status === "verifie").length],
    ["Prêts en cours", loans.filter((l) => l.status === "decaisse").length],
    ["En retard", loans.filter((l) => l.status === "decaisse" && l.is_late).length],
    ["Capital prêté", usd(lent.reduce((s, l) => s + Number(l.amount), 0))],
    ["Intérêts générés", usd(lent.reduce((s, l) => s + Number(l.interest_amount), 0))],
    ["Remboursé", usd(lent.reduce((s, l) => s + Number(l.amount_paid), 0))],
    ["Demandes en attente", loans.filter((l) => l.status === "en_attente").length],
  ];
  const pending = profiles.filter((p) => p.verification_status === "en_attente");

  return (
    <div>
      <PageTitle title="Tableau de bord administrateur" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k as string} className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="font-display text-2xl font-bold">{v}</p></div>
        ))}
      </div>

      <h2 className="mb-3 mt-8 font-display text-xl font-bold">Vérifications d'identité ({pending.length})</h2>
      {pending.length === 0 && <p className="text-sm text-muted-foreground">Aucune vérification en attente.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {pending.map((p) => (
          <div key={p.id} className="rounded-2xl border bg-card p-4">
            <p className="font-semibold">{p.first_name} {p.last_name} {p.flagged && <span className="ml-1 rounded bg-destructive/15 px-1.5 text-xs text-destructive">ALERTE</span>}</p>
            <p className="text-xs text-muted-foreground">{p.email} · {p.phone} · MM {p.mobile_money_number}</p>
            <p className="text-xs">{p.id_type} n° {p.id_number}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {urls[p.id]?.doc && <a href={urls[p.id]?.doc} target="_blank" rel="noreferrer"><img src={urls[p.id]?.doc} alt="Document" className="h-32 w-full rounded-lg object-cover" /></a>}
              {urls[p.id]?.selfie && <a href={urls[p.id]?.selfie} target="_blank" rel="noreferrer"><img src={urls[p.id]?.selfie} alt="Selfie" className="h-32 w-full rounded-lg object-cover" /></a>}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Comparez le visage du selfie avec la photo du document.</p>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => call("admin_review_identity", { p_user: p.id, p_ok: true, p_note: null }, "Identité validée")}>Valider</Button>
              <Button size="sm" variant="destructive" onClick={() => {
                const note = window.prompt("Motif du refus ?") ?? "";
                call("admin_review_identity", { p_user: p.id, p_ok: false, p_note: note.slice(0, 200) }, "Identité refusée");
              }}>Refuser</Button>
            </div>
          </div>
        ))}
      </div>

      <SettingsForm onSaved={load} call={call} />

      <h2 className="mb-3 mt-8 font-display text-xl font-bold">Alertes de sécurité</h2>
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <tbody>
            {events.length === 0 && <tr><td className="p-3 text-muted-foreground">Aucune alerte.</td></tr>}
            {events.map((e) => {
              const p = profiles.find((x) => x.id === e.user_id);
              return (
                <tr key={e.id} className="border-t">
                  <td className="p-3">{fmtDate(e.created_at)}</td><td className="p-3 font-semibold">{e.kind}</td>
                  <td className="p-3">{p ? `${p.first_name} ${p.last_name}` : "—"}</td><td className="p-3 text-muted-foreground">{e.detail}</td>
                  <td className="p-3">{p && <Button size="sm" variant="outline" onClick={() => call("admin_set_flag", { p_user: p.id, p_flag: !p.flagged }, "Mis à jour")}>{p.flagged ? "Débloquer" : "Bloquer"}</Button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 mt-8 font-display text-xl font-bold">Clients</h2>
      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground"><tr><th className="p-3">Nom</th><th className="p-3">Téléphone</th><th className="p-3">Niveau</th><th className="p-3">Identité</th><th className="p-3">Inscrit</th></tr></thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3">{p.first_name} {p.last_name}{p.flagged && " ⚠"}</td><td className="p-3">{p.phone}</td>
                <td className="p-3">{p.trust_level}</td><td className="p-3">{p.verification_status}</td><td className="p-3">{fmtDate(p.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SettingsForm({ call }: { onSaved: () => void; call: (fn: string, a: Record<string, unknown>, m: string) => Promise<void> }) {
  const s = useSettings();
  const [v, setV] = useState({ rate: "", fee: "", days: "", late: "" });
  useEffect(() => setV({ rate: String(s.interest_rate), fee: String(s.fee_cdf), days: String(s.duration_days), late: String(s.late_fee_rate) }), [s]);
  return (
    <div className="mt-8 rounded-2xl border bg-card p-5">
      <h2 className="mb-3 font-display text-xl font-bold">Paramètres des prêts</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div><Label>Taux d'intérêt (%)</Label><Input value={v.rate} onChange={(e) => setV({ ...v, rate: e.target.value })} /></div>
        <div><Label>Frais (FC)</Label><Input value={v.fee} onChange={(e) => setV({ ...v, fee: e.target.value })} /></div>
        <div><Label>Durée (jours)</Label><Input value={v.days} onChange={(e) => setV({ ...v, days: e.target.value })} /></div>
        <div><Label>Pénalité retard (%)</Label><Input value={v.late} onChange={(e) => setV({ ...v, late: e.target.value })} /></div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">S'applique aux nouvelles demandes uniquement.</p>
      <Button className="mt-3" onClick={() => call("admin_update_settings", { p_rate: Number(v.rate), p_fee: Number(v.fee), p_days: Number(v.days), p_late: Number(v.late) }, "Paramètres enregistrés")}>Enregistrer</Button>
    </div>
  );
}
