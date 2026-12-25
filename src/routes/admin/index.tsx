import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { motion } from "motion/react";
import { Link } from "@tanstack/react-router";
import { RefreshCw, Search, Copy, MessageCircle, MessageSquare, CalendarClock, ArrowLeft } from "lucide-react";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ActionDialog, type ActionRequest } from "@/components/admin/ActionDialog";
import { RappelsWhatsApp } from "@/components/admin/RappelsWhatsApp";
import { SmsEnvoyes } from "@/components/admin/SmsEnvoyes";
import { EcrireSms, useSmsConfigure, type CibleSms } from "@/components/admin/EcrireSms";
import { afficherRdc, normaliserRdc, numerosDuClient, numerosNonReconnus, numeroVersement, operateurRdc } from "@/lib/numeros";
import { Stagger, StaggerItem } from "@/components/motion";
import { getDb, errMsg } from "@/lib/db";
import { usd, cdf } from "@/lib/loan";
import { useSettings, invalidateSettings } from "@/lib/useSettings";
import { fmtDate, remaining, type Loan, type Repayment } from "@/lib/useLoans";
import { joursDeRetard } from "@/lib/sms-textes";
import { SUPPORT_PHONE } from "@/lib/support";
import type { Profile } from "@/lib/auth";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/")({
  head: () => ({ ...seo("Bureau administrateur — Flash Pret", "Valider les prêts, changer leur statut, confirmer les remboursements et vérifier les identités."), meta: [...seo("Bureau administrateur — Flash Pret", "Valider les prêts, changer leur statut, confirmer les remboursements et vérifier les identités.").meta, { name: "robots", content: "noindex" }] }),
  component: () => <AppShell admin><Admin /></AppShell>,
});

type P = Profile & { id_type: string | null; id_number: string | null; id_doc_path: string | null; selfie_path: string | null; created_at: string; mm_numbers?: string[] | null };
type Ev = { id: string; user_id: string | null; kind: string; detail: string | null; created_at: string };

export const LOAN_STATUSES = [
  ["en_attente", "En attente"],
  ["approuve", "Versement en cours"],
  ["decaisse", "Argent envoyé"],
  ["rembourse", "Remboursé"],
  ["refuse", "Refusé"],
] as const;

const SMS_RATE: Record<string, string> = {
  non_configure: "le service SMS n'est pas encore configuré",
  sans_numero: "aucun numéro valide pour ce client",
  refuse: "refusé par le service SMS, voir l'onglet SMS",
  inconnu: "le service SMS n'a pas répondu, ne le renvoyez pas tout de suite",
};

function Admin() {
  const [profiles, setProfiles] = useState<P[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [reps, setReps] = useState<Repayment[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [urls, setUrls] = useState<Record<string, { doc?: string | undefined; selfie?: string | undefined }>>({});
  const [contacts, setContacts] = useState<Record<string, { full_name: string; phone: string; relation: string | null }[]>>({});
  const [req, setReq] = useState<ActionRequest | null>(null);
  const [cibleSms, setCibleSms] = useState<CibleSms | null>(null);
  const [smsVersion, setSmsVersion] = useState(0);
  const [onglet, setOnglet] = useState("vue");
  const listeOnglets = useRef<HTMLDivElement>(null);
  const [indic, setIndic] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const actif = listeOnglets.current?.querySelector<HTMLElement>('[data-state="active"]');
    if (actif) setIndic({ left: actif.offsetLeft, width: actif.offsetWidth });
  }, [onglet]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const db = await getDb();
      await db.rpc("admin_apply_late_fees"); // retards et pénalités à jour, sans rien cliquer
      const [p, l, r, e] = await Promise.all([
        db.from("profiles").select("*").order("created_at", { ascending: false }),
        db.from("loans").select("*").order("requested_at", { ascending: false }),
        db.from("repayments").select("*"),
        db.from("security_events").select("*").order("created_at", { ascending: false }).limit(50),
      ]);
      const ps = (p.data as P[]) ?? [];
      setProfiles(ps); setLoans((l.data as Loan[]) ?? []); setReps((r.data as Repayment[]) ?? []); setEvents((e.data as Ev[]) ?? []);
      const map: Record<string, { doc?: string | undefined; selfie?: string | undefined }> = {};
      await Promise.all(ps.filter((x) => x.verification_status === "en_attente").map(async (x) => {
        const [d, s] = await Promise.all([
          x.id_doc_path ? db.storage.from("identite").createSignedUrl(x.id_doc_path, 900) : null,
          x.selfie_path ? db.storage.from("identite").createSignedUrl(x.selfie_path, 900) : null,
        ]);
        map[x.id] = { doc: d?.data?.signedUrl, selfie: s?.data?.signedUrl };
      }));
      setUrls(map);
      const { data: tc } = await db.from("trusted_contacts").select("user_id, full_name, phone, relation");
      const byUser: Record<string, { full_name: string; phone: string; relation: string | null }[]> = {};
      for (const c of (tc ?? []) as { user_id: string; full_name: string; phone: string; relation: string | null }[]) {
        (byUser[c.user_id] ??= []).push({ full_name: c.full_name, phone: c.phone, relation: c.relation });
      }
      setContacts(byUser);
    } catch (e) { toast.error(errMsg(e)); } finally { setRefreshing(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const rpc = useCallback(async (fn: string, args: Record<string, unknown>, okMsg: string) => {
    try {
      const db = await getDb();
      const { data, error } = await db.rpc(fn, args);
      if (error) throw error;
      // E-mail au client (KYC, approbation, argent envoyé) : envoyé par le serveur, sans bloquer l'action.
      const evenements = ["admin_review_identity", "admin_decide_loan", "admin_disburse"];
      if (fn === "admin_set_loan_status" && ["approuve", "refuse", "decaisse"].includes(String(args["p_status"]))) evenements.push(fn);
      const { data: sess } = await db.auth.getSession();
      const jeton = sess.session?.access_token;
      if (jeton && evenements.includes(fn)) {
        fetch("/api/email/evenement", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${jeton}` },
          body: JSON.stringify({ fn, args }),
        })
          .then(async (r) => {
            const d = await r.json().catch(() => null);
            if (!r.ok) toast.warning(`E-mail non envoyé (serveur ${r.status}) : ${d?.error ?? "erreur"}`);
            else if (d && d.envoye === false) toast.warning(`E-mail non envoyé au client : ${d.raison ?? "erreur inconnue"}.`);
            else if (d?.envoye) toast.success("E-mail envoyé au client.");
            if (r.ok && d?.sms) {
              if (d.sms.statut === "envoye") toast.success(`SMS transmis à ${d.sms.transmis} numéro${d.sms.transmis > 1 ? "s" : ""} du client.`);
              else if (d.sms.statut !== "deja") toast.warning(`SMS non confirmé : ${SMS_RATE[d.sms.statut] ?? "erreur du service SMS, voir l'onglet SMS"}.`);
            }
          })
          .catch(() => toast.warning("E-mail non envoyé : serveur e-mail injoignable."));
      }
      toast.success(typeof data === "number" ? `${okMsg} (${data})` : okMsg);
      await load();
    } catch (e) { toast.error(errMsg(e)); throw e; }
  }, [load]);
  const safe = (p: Promise<void>) => p.catch(() => {});

  const people = useMemo(() => Object.fromEntries(profiles.map((p) => [p.id, p])), [profiles]);
  const pendingLoans = loans.filter((l) => l.status === "en_attente");
  const toSend = loans.filter((l) => l.status === "approuve");
  const pendingReps = reps.filter((r) => r.status === "en_attente");
  const pendingIds = profiles.filter((p) => p.verification_status === "en_attente");
  const lent = loans.filter((l) => ["decaisse", "rembourse"].includes(l.status));

  const loanProps = { people, setReq, rpc, safe, ecrireSms: setCibleSms };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <Link to="/profil" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/80 px-3 text-xs font-bold text-slate-800 shadow-sm"><ArrowLeft className="h-3.5 w-3.5" />Profil</Link>
        <Button variant="outline" size="sm" onClick={load} disabled={refreshing}><RefreshCw className={refreshing ? "animate-spin" : ""} />Actualiser</Button>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle eyebrow="Administration" title="Bureau Admin" subtitle="admin · Vue d'ensemble à partir des données réelles." />
        {/* Vue d'ensemble : uniquement des valeurs calculées depuis les données Supabase */}
        <div className="mt-2 grid w-full grid-cols-2 gap-3">
          {[
            { k: "Clients inscrits", v: String(profiles.length) },
            { k: "Capital dû", v: cdf(loans.filter((l) => l.status === "decaisse").reduce((s, l) => s + Math.max(0, Number(l.total_due) + Number(l.late_fee_amount || 0) - Number(l.amount_paid || 0)), 0)) },
            { k: "En attente KYC", v: String(pendingIds.length) },
            { k: "Frais encaissés", v: cdf(loans.filter((l) => l.fee_paid).reduce((s, l) => s + Number(l.fee_cdf || 0), 0)) },
          ].map((c) => (
            <div key={c.k} className="rounded-3xl bg-white/80 p-5 shadow-sm backdrop-blur-xl">
              <p className="text-sm text-slate-500">{c.k}</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{c.v}</p>
            </div>
          ))}
        </div>
        <div className="w-full"><ReglesActives /></div>
      </div>


      <Tabs value={onglet} onValueChange={setOnglet} className="mt-4 flex flex-col gap-5 pb-32">
        <TabsList ref={listeOnglets} className="relative flex h-auto w-full shrink-0 flex-row gap-1 overflow-x-auto rounded-full border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-white/80 p-1.5 backdrop-blur-xl">
          <span aria-hidden className="pointer-events-none absolute top-1.5 bottom-1.5 rounded-full bg-white shadow-sm transition-all duration-300 ease-out" style={{ left: indic.left, width: indic.width }} />
            <Tab value="vue" label="Vue" count={pendingLoans.length + toSend.length} />
            <Tab value="clients" label="Clients" count={events.length} />
            <Tab value="kyc" label="KYC" count={pendingIds.length} />
            <Tab value="sms" label="SMS" />
            <Tab value="support" label="Support" />
            <Tab value="regles" label="Règles" />
        </TabsList>
        <div className="min-w-0 flex-1">

        <TabsContent value="vue" className="mt-0 space-y-8">
          {loans.filter((l) => l.status === "refuse").length > 0 && (
            <div className="rounded-3xl bg-card p-5 shadow-soft">
              <p className="font-semibold">Demandes refusées (motif)</p>
              <ul className="mt-2 space-y-1 text-sm">
                {loans.filter((l) => l.status === "refuse").map((l) => (
                  <li key={l.id}><span className="font-medium">{people[l.user_id]?.first_name} {people[l.user_id]?.last_name} · {usd(l.amount)}</span> · {afficherRdc(numeroVersement(l, people[l.user_id]))} · <span className="text-muted-foreground">{l.decision_note || "Aucun motif renseigné"}</span></li>
                ))}
              </ul>
            </div>
          )}
          {profiles.filter((p) => p.verification_status === "rejete").length > 0 && (
            <div className="rounded-3xl bg-card p-5 shadow-soft">
              <p className="font-semibold">Vérifications refusées (motif)</p>
              <ul className="mt-2 space-y-1 text-sm">
                {profiles.filter((p) => p.verification_status === "rejete").map((p) => (
                  <li key={p.id}><span className="font-medium">{p.first_name} {p.last_name}</span> · <span className="text-muted-foreground">{p.verification_note || "Aucun motif renseigné"}</span></li>
                ))}
              </ul>
            </div>
          )}
          <Group title="À valider" hint="Acceptez ou refusez chaque demande." empty="Aucune demande en attente.">
            {pendingLoans.map((l) => <LoanRow key={l.id} loan={l} {...loanProps} />)}
          </Group>
          <Group title="À envoyer par Mobile Money" hint="Envoyez l'argent, puis enregistrez la référence de l'envoi." empty="Aucun prêt à envoyer.">
            {toSend.map((l) => <LoanRow key={l.id} loan={l} {...loanProps} />)}
          </Group>
        </TabsContent>

        <TabsContent value="vue" className="mt-0"><AllLoans loans={loans} {...loanProps} /></TabsContent>

        <TabsContent value="vue" className="mt-0">
          <Group title="À confirmer" hint="Vérifiez la réception sur votre compte Mobile Money avant de confirmer." empty="Aucun remboursement en attente.">
            {pendingReps.map((r) => {
              const l = loans.find((x) => x.id === r.loan_id);
              const p = people[r.user_id];
              return (
                <Card key={r.id}>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{p ? `${p.first_name} ${p.last_name}` : "—"}</p>
                      <p className="text-sm text-muted-foreground">Réf. <b className="text-foreground">{r.reference}</b> · {fmtDate(r.created_at)}{l && <> · reste {usd(remaining(l))}</>}</p>
                      <p className="text-sm text-muted-foreground">Numéro du client : <b className="tabular text-foreground">{afficherRdc(numeroVersement(l, p))}</b></p>
                    </div>
                    <p className="tabular text-2xl font-bold">{usd(r.amount)}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => safe(rpc("admin_confirm_repayment", { p_rep: r.id, p_ok: true, p_fee_paid: false }, "Remboursement confirmé"))}>Confirmer</Button>
                    {l && !l.fee_paid && <Button size="sm" variant="secondary" onClick={() => safe(rpc("admin_confirm_repayment", { p_rep: r.id, p_ok: true, p_fee_paid: true }, "Confirmé avec frais"))}>Confirmer + frais {cdf(l.fee_cdf)} reçus</Button>}
                    <Button size="sm" variant="outline" className="text-destructive" onClick={() => safe(rpc("admin_confirm_repayment", { p_rep: r.id, p_ok: false, p_fee_paid: false }, "Marqué non reçu"))}>Non reçu</Button>
                  </div>
                </Card>
              );
            })}
          </Group>
          <h3 className="mb-3 mt-10 text-lg font-semibold">Historique</h3>
          <Table head={["Date", "Client", "Montant", "Référence", "Statut"]}>
            {reps.filter((r) => r.status !== "en_attente").map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-3">{fmtDate(r.created_at)}</td><td className="p-3">{people[r.user_id]?.first_name} {people[r.user_id]?.last_name}</td>
                <td className="tabular p-3">{usd(r.amount)}</td><td className="p-3">{r.reference}</td><td className="p-3"><StatusBadge status={r.status} /></td>
              </tr>
            ))}
          </Table>
        </TabsContent>

        <TabsContent value="support" className="mt-0 space-y-6"><SupportMessages /><RappelsWhatsApp /></TabsContent>

        <TabsContent value="sms" className="mt-0 space-y-6"><OngletSms profiles={profiles} loans={loans} ecrireSms={setCibleSms} /><SmsEnvoyes noms={people} version={smsVersion} /></TabsContent>

        <TabsContent value="kyc" className="mt-0">
          <Group title="Vérifications en attente" hint="Comparez le visage du selfie avec la photo du document." empty="Aucune vérification en attente." grid>
            {pendingIds.map((p) => (
              <Card key={p.id}>
                <p className="font-semibold">{p.first_name} {p.last_name} <span className="ml-1 rounded-full bg-secondary px-2 py-0.5 text-xs">Risque {scoreRisque(p, events)}/100</span> {p.flagged && <span className="ml-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs text-destructive">Alerte</span>}</p>
                <p className="text-xs text-muted-foreground">{p.email}</p>
                <Numeros p={p} />
                <p className="mt-1 text-xs">{p.id_type === "passeport" ? "Passeport" : "Carte d'identité"} n° {p.id_number}</p>
                <div className="mt-3 rounded-xl bg-secondary/60 p-3">
                  <p className="mb-2 text-xs font-semibold">Contacts de référence ({(contacts[p.id] ?? []).length}/3)</p>
                  {(contacts[p.id] ?? []).length === 0 ? <p className="text-xs text-destructive">Aucun contact enregistré</p> : (
                    <ul className="space-y-1 text-xs">
                      {(contacts[p.id] ?? []).map((c, i) => (
                        <li key={i}><span className="font-medium">{c.full_name}</span> · <span className="tabular">{c.phone}</span>{c.relation ? ` · ${c.relation}` : ""}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {[["Document", urls[p.id]?.doc], ["Selfie", urls[p.id]?.selfie]].map(([k, u]) => (
                    u ? <a key={k} href={u} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-secondary"><img src={u} alt={k} className="h-40 w-full object-cover transition hover:scale-105" /></a>
                      : <div key={k} className="flex h-40 items-center justify-center rounded-xl bg-secondary text-xs text-muted-foreground">{k} indisponible</div>
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" onClick={() => safe(rpc("admin_review_identity", { p_user: p.id, p_ok: true, p_note: null }, "Identité validée"))}>Valider</Button>
                  <Button size="sm" variant="outline" className="text-destructive" onClick={() => setReq({
                    title: "Refuser la vérification", description: `${p.first_name} ${p.last_name} recevra ce motif.`, destructive: true, confirm: "Refuser",
                    field: { label: "Motif du refus", placeholder: "Ex. : photo floue", required: true, minLength: 3 },
                    run: (v) => rpc("admin_review_identity", { p_user: p.id, p_ok: false, p_note: v }, "Identité refusée"),
                  })}>Refuser</Button>
                </div>
              </Card>
            ))}
          </Group>
        </TabsContent>

        <TabsContent value="clients" className="mt-0"><Clients profiles={profiles} loans={loans} rpc={rpc} safe={safe} events={events} /></TabsContent>

        <TabsContent value="clients" className="mt-0">
          <Table head={["Date", "Type", "Client", "Détail", ""]}>
            {events.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Aucune alerte.</td></tr>}
            {events.map((e) => {
              const p = e.user_id ? people[e.user_id] : undefined;
              return (
                <tr key={e.id} className="border-t">
                  <td className="p-3">{fmtDate(e.created_at)}</td><td className="p-3 font-semibold">{e.kind.replace(/_/g, " ")}</td>
                  <td className="p-3">{p ? `${p.first_name} ${p.last_name}` : "—"}</td><td className="p-3 text-muted-foreground">{e.detail}</td>
                  <td className="p-3">{p && <Button size="sm" variant="outline" onClick={() => safe(rpc("admin_set_flag", { p_user: p.id, p_flag: !p.flagged }, "Mis à jour"))}>{p.flagged ? "Débloquer" : "Bloquer"}</Button>}</td>
                </tr>
              );
            })}
          </Table>
        </TabsContent>

        <TabsContent value="regles" className="mt-0"><SettingsForm rpc={rpc} safe={safe} /></TabsContent>
        </div>
      </Tabs>

      <ActionDialog req={req} onClose={() => setReq(null)} />
      <EcrireSms cible={cibleSms} onClose={() => setCibleSms(null)} onEnvoye={() => setSmsVersion((v) => v + 1)} />
    </div>
  );
}

type Rpc = (fn: string, args: Record<string, unknown>, okMsg: string) => Promise<void>;
type LoanProps = { people: Record<string, P>; setReq: (r: ActionRequest) => void; rpc: Rpc; safe: (p: Promise<void>) => Promise<void>; ecrireSms: (c: CibleSms) => void };

function Tab({ value, label, count }: { value: string; label: string; count?: number | undefined }) {
  return (
    <TabsTrigger value={value} className="relative z-10 flex flex-1 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none">
      <span>{label}</span>{!!count && <span className="tabular rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">{count}</span>}
    </TabsTrigger>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border bg-card p-5">{children}</motion.div>;
}

function Group({ title, hint, empty, children, grid }: { title: string; hint?: string; empty: string; children: React.ReactNode[]; grid?: boolean }) {
  return (
    <section>
      <h3 className="text-lg font-semibold">{title} <span className="text-muted-foreground">({children.length})</span></h3>
      {hint && <p className="mb-3 text-sm text-muted-foreground">{hint}</p>}
      {children.length === 0 ? <p className="rounded-3xl border border-dashed p-8 text-center text-sm text-muted-foreground">{empty}</p>
        : <div className={grid ? "grid gap-4 md:grid-cols-2" : "space-y-3"}>{children}</div>}
    </section>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-secondary/60 text-left text-xs tracking-wide text-muted-foreground"><tr>{head.map((h, i) => <th key={i} className="p-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function LoanRow({ loan: l, people, setReq, rpc, safe, ecrireSms }: { loan: Loan } & LoanProps) {
  const p = people[l.user_id];
  const name = p ? `${p.first_name} ${p.last_name}` : "—";
  const versement = numeroVersement(l, p);
  const mm = versement ? `${afficherRdc(versement)}${operateurRdc(versement) ? ` (${operateurRdc(versement)})` : ""}` : numerosNonReconnus(p)[0] ?? "numéro manquant";
  const [next, setNext] = useState<string>(l.status);
  useEffect(() => setNext(l.status), [l.status]);

  const accept = () => safe(rpc("admin_decide_loan", { p_loan: l.id, p_ok: true, p_note: null }, "Prêt accepté"));
  const refuse = () => setReq({
    title: "Refuser la demande", description: `${name} — ${usd(l.amount)}`, destructive: true, confirm: "Refuser",
    field: { label: "Motif (visible par le client)", placeholder: "Ex. : informations incomplètes", required: true, minLength: 3 },
    run: (v) => rpc("admin_decide_loan", { p_loan: l.id, p_ok: false, p_note: v }, "Prêt refusé"),
  });
  const disburse = () => setReq({
    title: "Confirmer l'envoi", description: `Envoyez ${usd(l.amount)} par Mobile Money au ${mm}, puis saisissez la référence de la transaction.`, confirm: "Confirmer l'envoi",
    field: { label: "Référence Mobile Money", placeholder: "Ex. : MP240611.1234.A12345", required: true, minLength: 3 },
    run: (v) => rpc("admin_disburse", { p_loan: l.id, p_reference: v.slice(0, 60) }, "Envoi enregistré"),
  });
  const applyStatus = () => {
    const label = LOAN_STATUSES.find(([v]) => v === next)?.[1] ?? next;
    const needsRef = next === "decaisse" && !l.payout_reference;
    setReq({
      title: `Passer le prêt à « ${label} »`,
      description: next === "rembourse" ? "Le prêt sera soldé et le niveau de confiance du client mis à jour." : `${name} sera notifié du changement.`,
      confirm: "Changer le statut", destructive: next === "refuse",
      field: needsRef ? { label: "Référence Mobile Money de l'envoi", required: true, minLength: 3 } : { label: "Note (facultatif)" },
      run: (v) => rpc("admin_set_loan_status", { p_loan: l.id, p_status: next, p_note: needsRef ? null : v || null, p_reference: needsRef ? v : null }, "Statut mis à jour"),
    });
  };

  return (
    <Card>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-base font-semibold">{name}</p>
            <StatusBadge status={l.status} />
            {l.is_late && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">{l.status === "decaisse" && l.due_date ? `En retard de ${joursDeRetard(l.due_date)} j` : "En retard"}</span>}
            {p?.flagged && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">Compte signalé</span>}
          </div>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>Niveau {p?.trust_level ?? "—"}</span>
            <span className="flex items-center gap-1"><CalendarClock className="h-3 w-3" />Demandé le {fmtDate(l.requested_at)}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="tabular text-2xl font-bold tracking-tight">{usd(l.amount)}</p>
          <p className="text-xs text-muted-foreground">Total {usd(l.total_due)} + {cdf(l.fee_cdf)}{l.fee_paid ? " ✓" : ""}</p>
        </div>
      </div>

      <Versement loan={l} p={p} setReq={setReq} rpc={rpc} />
      <Contrat loan={l} />

      {["decaisse", "rembourse"].includes(l.status) && (
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-secondary p-3 text-xs sm:grid-cols-4">
          <Info k="Payé" v={usd(l.amount_paid)} />{Number(l.late_fee_amount) > 0 && <Info k="Pénalités" v={usd(l.late_fee_amount)} />}<Info k="Reste" v={usd(remaining(l))} />
          <Info k="Échéance" v={fmtDate(l.due_date)} /><Info k="Réf. envoi" v={l.payout_reference ?? "—"} />
        </div>
      )}
      {l.decision_note && <p className="mt-3 text-xs text-muted-foreground">Note : {l.decision_note}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
        {l.status === "en_attente" && <><Button size="sm" onClick={accept}>Accepter</Button><Button size="sm" variant="outline" className="text-destructive" onClick={refuse}>Refuser</Button></>}
        {l.status === "approuve" && <Button size="sm" onClick={disburse}>Marquer comme envoyé</Button>}
        {p && <Button size="sm" variant="outline" onClick={() => ecrireSms({ client: p, pret: l })}><MessageSquare />Envoyer un SMS</Button>}
        <div className="ml-auto flex items-center gap-2">
          <Select value={next} onValueChange={setNext}>
            <SelectTrigger className="h-8 w-[170px] rounded-full text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>{LOAN_STATUSES.map(([v, k]) => <SelectItem key={v} value={v}>{k}</SelectItem>)}</SelectContent>
          </Select>
          <Button size="sm" variant="outline" disabled={next === l.status} onClick={applyStatus}>Appliquer</Button>
        </div>
      </div>
    </Card>
  );
}

/** Le seul numéro sur lequel envoyer l'argent, bien séparé des autres numéros du client. */
function Versement({ loan: l, p, setReq, rpc }: { loan: Loan; p: P | undefined; setReq: LoanProps["setReq"]; rpc: Rpc }) {
  const n = numeroVersement(l, p);
  const autres = numerosDuClient(p).filter((x) => x !== n);
  const bruts = numerosNonReconnus(p);
  const nom = p?.first_name?.trim() || "";
  const question = `Bonjour ${nom}, ici Flash Pret. Avant d'envoyer votre prêt de ${usd(l.amount)}, confirmez le numéro Mobile Money qui doit recevoir l'argent${n ? ` : ${afficherRdc(n)} ?` : "."} Répondez avec le bon numéro et le nom du compte. Support : ${SUPPORT_PHONE}`;
  // On écrit au téléphone du compte : c'est le client lui-même qui confirme.
  const joindre = normaliserRdc(p?.phone) ?? n;
  const corriger = () => setReq({
    title: "Numéro de versement", description: "Écrivez le numéro confirmé par le client. L'argent et les SMS iront sur ce numéro.", confirm: "Enregistrer",
    field: { label: "Numéro Mobile Money", placeholder: "+243 84 000 0000", required: true, minLength: 9 },
    run: (v) => rpc("admin_set_payout_number", { p_loan: l.id, p_numero: v }, "Numéro enregistré"),
  });
  const nouveau = !!l.payout_number && !!n && !numerosDuClient(p).includes(n);
  const aEnvoyer = ["en_attente", "approuve"].includes(l.status);
  const copier = async () => {
    if (!n) return;
    try { await navigator.clipboard.writeText("0" + n.slice(3)); toast.success("Numéro copié."); } catch { toast.error("Copie impossible sur cet appareil."); }
  };
  return (
    <div className={`mt-4 rounded-2xl border p-4 ${aEnvoyer ? "border-emerald-500/30 bg-emerald-500/10" : "bg-secondary/60"}`}>
      <p className="text-xs font-bold text-emerald-800">{aEnvoyer ? "Versement : envoyer l'argent sur ce numéro" : l.status === "refuse" ? "Numéro indiqué pour le versement" : "Argent envoyé sur ce numéro"}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="tabular text-xl font-bold">{n ? afficherRdc(n) : bruts[0] ?? "Aucun numéro enregistré"}</p>
        {n && <span className="rounded-full bg-card px-2.5 py-1 text-xs font-semibold">{operateurRdc(n) ?? "Opérateur inconnu"}</span>}
        {!n && bruts[0] && <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">Pas un numéro RDC : à confirmer</span>}
        {n && <Button size="sm" variant="outline" onClick={copier}><Copy />Copier</Button>}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        {l.payout_number ? "Numéro enregistré pour cette demande." : "Ancienne demande : c'est le numéro Mobile Money principal du dossier. Faites-le confirmer par le client avant l'envoi."}
        {nouveau && <b className="text-destructive"> Ce numéro n'était pas dans son dossier : appelez le client avant d'envoyer.</b>}
      </p>
      {aEnvoyer && (
        <div className="mt-3 flex flex-wrap gap-2">
          {joindre && <Button asChild size="sm" variant="outline"><a href={`https://wa.me/${joindre}?text=${encodeURIComponent(question)}`} target="_blank" rel="noreferrer"><MessageCircle />Faire confirmer sur WhatsApp</a></Button>}
          <Button size="sm" variant="outline" onClick={corriger}>Changer le numéro</Button>
        </div>
      )}
      {autres.length > 0 && (
        <p className="mt-2 border-t pt-2 text-xs text-muted-foreground">
          Autres numéros du client, pas pour ce versement : {autres.map((x) => `${afficherRdc(x)} (${roleNumero(x, p)})`).join(", ")}
        </p>
      )}
    </div>
  );
}

/** Preuve d'accord du client : date, version du contrat et signature. */
function Contrat({ loan: l }: { loan: Loan }) {
  const [url, setUrl] = useState<string | null>(null);
  if (!l.contrat_accepte_le) return null;
  const voir = async () => {
    const db = await getDb();
    const { data, error } = await db.storage.from("identite").createSignedUrl(l.signature_path ?? "", 900);
    if (error || !data) { toast.error("Signature introuvable."); return; }
    setUrl(data.signedUrl);
  };
  return (
    <div className="mt-3 text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-2">
        <span>Contrat accepté le {fmtDate(l.contrat_accepte_le)} (version {l.contrat_version}).</span>
        {l.signature_path && !url && <button type="button" onClick={voir} className="font-semibold text-primary">Voir la signature</button>}
      </div>
      {url && <img src={url} alt="Signature du client" className="mt-2 h-24 rounded-xl border bg-white object-contain" />}
    </div>
  );
}

function roleNumero(n: string, p: P | undefined): string {
  if (n === normaliserRdc(p?.mobile_money_number)) return "Mobile Money principal";
  if (n === normaliserRdc(p?.phone)) return "téléphone du compte";
  return "autre Mobile Money";
}

function Numeros({ p }: { p: P }) {
  const liste = numerosDuClient(p);
  const bruts = numerosNonReconnus(p);
  if (liste.length + bruts.length === 0) return <p className="mt-1 text-xs text-destructive">Aucun numéro enregistré</p>;
  return (
    <ul className="mt-2 space-y-1 text-xs">
      {liste.map((n) => (
        <li key={n} className="flex flex-wrap gap-x-2"><span className="tabular font-semibold">{afficherRdc(n)}</span><span className="text-muted-foreground">{operateurRdc(n) ?? "Opérateur inconnu"} · {roleNumero(n, p)}</span></li>
      ))}
      {bruts.map((n) => <li key={n} className="flex flex-wrap gap-x-2"><span className="tabular font-semibold">{n}</span><span className="text-destructive">pas un numéro RDC, à confirmer</span></li>)}
    </ul>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return <div><p className="text-muted-foreground">{k}</p><p className="tabular font-semibold">{v}</p></div>;
}

function AllLoans({ loans, ...props }: { loans: Loan[] } & LoanProps) {
  const [filter, setFilter] = useState<string>("tous");
  const [q, setQ] = useState("");
  const shown = loans.filter((l) => {
    if (filter === "retard" ? !(l.status === "decaisse" && l.is_late) : filter !== "tous" && l.status !== filter) return false;
    if (!q.trim()) return true;
    const p = props.people[l.user_id];
    return `${p?.first_name} ${p?.last_name} ${p?.phone} ${p?.mobile_money_number} ${l.payout_number ?? ""}`.toLowerCase().includes(q.toLowerCase());
  });
  const filters: [string, string][] = [["tous", "Tous"], ...LOAN_STATUSES.map(([v, k]) => [v, k] as [string, string]), ["retard", "En retard"]];
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou téléphone" className="rounded-full pl-9" />
        </div>
        {filters.map(([v, k]) => (
          <button key={v} onClick={() => setFilter(v)} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${filter === v ? "bg-ink text-ink-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>{k}</button>
        ))}
      </div>
      <div className="space-y-3">
        {shown.length === 0 && <p className="rounded-3xl border border-dashed p-8 text-center text-sm text-muted-foreground">Aucun prêt.</p>}
        {shown.map((l) => <LoanRow key={l.id} loan={l} {...props} />)}
      </div>
    </div>
  );
}

/** Choix d'un client pour lui écrire, avec l'état du service SMS. */
function OngletSms({ profiles, loans, ecrireSms }: { profiles: P[]; loans: Loan[]; ecrireSms: (c: CibleSms) => void }) {
  const pret = useSmsConfigure();
  const [q, setQ] = useState("");
  const chiffres = q.replace(/\D/g, "").replace(/^(243|0)/, "");
  const trouves = profiles.filter((p) => {
    if (!q.trim()) return loans.some((l) => l.user_id === p.id && l.status === "decaisse");
    return `${p.first_name} ${p.last_name} ${p.email}`.toLowerCase().includes(q.trim().toLowerCase()) || (chiffres.length >= 3 && numerosDuClient(p).some((n) => n.includes(chiffres)));
  });
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft">
      <p className="font-semibold">Envoyer un SMS</p>
      {pret === false && <p className="mt-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">Le service SMS n'est pas encore configuré. Ajoutez SMS_API_URL, SMS_CLIENT_ID, SMS_API_KEY et SMS_SENDER dans Vercel, puis Redeploy.</p>}
      <div className="relative mt-3">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, e-mail ou numéro" className="rounded-full pl-9" />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{q.trim() ? `${trouves.length} client(s) trouvé(s)` : "Clients avec un prêt en cours"}</p>
      {trouves.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Aucun client.</p>}
      <ul className="mt-1 divide-y">
        {trouves.slice(0, 20).map((p) => {
          const l = loans.find((x) => x.user_id === p.id && ["approuve", "decaisse"].includes(x.status)) ?? null;
          const retard = l?.status === "decaisse" && l.due_date ? joursDeRetard(l.due_date) : 0;
          return (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{`${p.first_name} ${p.last_name}`.trim() || p.email}</p>
                <p className="text-xs text-muted-foreground">{l ? `${usd(l.amount)} · ${retard > 0 ? `en retard de ${retard} j` : l.status === "approuve" ? "à envoyer" : "en cours"}` : "Aucun prêt en cours"}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => ecrireSms({ client: p, pret: l })}><MessageSquare />Écrire</Button>
            </li>
          );
        })}
      </ul>
      {trouves.length > 20 && <p className="mt-2 text-xs text-muted-foreground">Précisez la recherche pour voir les autres.</p>}
    </div>
  );
}

// Score de risque simple : alerte antifraude (+50) et événements de sécurité (+15 chacun), plafonné à 100.
function scoreRisque(p: P, events: Ev[]): number {
  const n = events.filter((e) => e.user_id === p.id).length;
  return Math.min(100, (p.flagged ? 50 : 0) + n * 15);
}

function Clients({ profiles, loans, rpc, safe, events }: { profiles: P[]; loans: Loan[]; rpc: Rpc; safe: (p: Promise<void>) => Promise<void>; events: Ev[] }) {
  const [q, setQ] = useState("");
  const shown = profiles.filter((p) => `${p.first_name} ${p.last_name} ${p.email} ${p.phone}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="relative mb-4 w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un client" className="rounded-full pl-9" />
      </div>
      <Table head={["Client", "Numéros", "Niveau", "Identité", "Risque", "Prêts", "Inscrit", ""]}>
        {shown.map((p) => (
          <tr key={p.id} className="border-t">
            <td className="p-3"><p className="font-semibold">{p.first_name} {p.last_name}</p><p className="text-xs text-muted-foreground">{p.email}</p></td>
            <td className="min-w-56 p-3"><Numeros p={p} /></td><td className="p-3">{p.trust_level} / 6</td><td className="p-3 font-semibold">{scoreRisque(p, events)} / 100</td>
            <td className="p-3"><StatusBadge status={p.verification_status} /></td>
            <td className="p-3">{loans.filter((l) => l.user_id === p.id).length}</td>
            <td className="p-3">{fmtDate(p.created_at)}</td>
            <td className="p-3"><Button size="sm" variant="ghost" className={p.flagged ? "text-success" : "text-destructive"} onClick={() => safe(rpc("admin_set_flag", { p_user: p.id, p_flag: !p.flagged }, p.flagged ? "Client débloqué" : "Client bloqué"))}>{p.flagged ? "Débloquer" : "Bloquer"}</Button></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

function SettingsForm({ rpc, safe }: { rpc: Rpc; safe: (p: Promise<void>) => Promise<void> }) {
  const s = useSettings();
  const [v, setV] = useState({ rate: "", fee: "", days: "", late: "" });
  useEffect(() => setV({ rate: String(s.interest_rate), fee: String(s.fee_cdf), days: String(s.duration_days), late: String(s.late_fee_rate) }), [s]);
  const fields: [keyof typeof v, string][] = [["rate", "Taux d'intérêt (%)"], ["fee", "Frais de dossier (FC)"], ["days", "Durée du prêt (jours)"], ["late", "Pénalité par jour de retard (% du capital)"]];
  return (
    <div className="max-w-2xl rounded-2xl border bg-card p-6">
      <h3 className="text-lg font-semibold">Paramètres des prêts</h3>
      <p className="mb-5 text-sm text-muted-foreground">Taux, frais et durée : nouvelles demandes uniquement. Pénalité : nouvelles demandes, et anciens prêts signés avant ce contrat.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([k, label]) => (
          <div key={k} className="space-y-1.5"><Label>{label}</Label><Input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>
        ))}
      </div>
      <Button className="mt-6" onClick={() => safe(rpc("admin_update_settings", { p_rate: Number(v.rate), p_fee: Number(v.fee), p_days: Number(v.days), p_late: Number(v.late) }, "Paramètres enregistrés").then(invalidateSettings))}>Enregistrer</Button>
    </div>
  );
}

// Messages clients (lecture seule ici ; la réponse se fait sur la page Support).
function SupportMessages() {
  const [msgs, setMsgs] = useState<{ id: string; sujet: string; message: string; traite: boolean; reponse: string | null; created_at: string; profiles: { first_name: string; last_name: string } | null }[]>([]);
  useEffect(() => {
    (async () => {
      const db = await getDb();
      const { data } = await db.from("support_messages").select("id, sujet, message, traite, reponse, created_at, profiles(first_name, last_name)").order("created_at", { ascending: false }).limit(50);
      setMsgs((data ?? []) as any);
    })();
  }, []);
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft">
      <p className="font-semibold">Messages clients</p>
      {msgs.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Aucun message.</p>}
      <ul className="mt-3 space-y-3">
        {msgs.map((m) => (
          <li key={m.id} className="rounded-2xl border p-3 text-sm">
            <p className="font-semibold">{m.sujet} <span className="text-xs text-muted-foreground">· {m.profiles ? `${m.profiles.first_name} ${m.profiles.last_name}` : "Client"} · {m.traite ? "Traité" : "À traiter"}</span></p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">{m.message}</p>
            {m.reponse && <p className="mt-2 border-l-2 border-primary pl-2"><span className="font-semibold">Réponse :</span> {m.reponse}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReglesActives() {
  const [r, setR] = useState<{ interest_rate: number; fee_cdf: number; duration_days: number; late_fee_rate: number } | null>(null);
  useEffect(() => {
    (async () => {
      const db = await getDb();
      const { data } = await db.from("settings").select("interest_rate, fee_cdf, duration_days, late_fee_rate").eq("id", 1).maybeSingle();
      if (data) setR(data as any);
    })();
  }, []);
  const ligne = (k: string, v: string) => (
    <div className="flex items-center justify-between gap-3 border-t py-3 text-sm first:border-t-0"><span className="text-slate-600">{k}</span><span className="text-right font-bold text-slate-900">{v}</span></div>
  );
  return (
    <div className="mt-4 rounded-3xl bg-white/80 p-5 shadow-sm backdrop-blur-xl">
      <p className="font-extrabold text-slate-900">Règles actives</p>
      {ligne("Pays autorisé", "Congo-Kinshasa (RDC)")}
      {r ? (<>
        {ligne("Taux d'intérêt", `${r.interest_rate} %`)}
        {ligne("Frais de dossier", cdf(Number(r.fee_cdf)))}
        {ligne("Durée", `${r.duration_days} jours`)}
        {ligne("Pénalité retard", `${r.late_fee_rate} % / jour`)}
      </>) : <p className="py-3 text-sm text-slate-500">Chargement des règles…</p>}
    </div>
  );
}
