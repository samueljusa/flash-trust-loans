import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Check, ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Reveal } from "@/components/motion";
import { getDb, errMsg } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { PushGate } from "@/components/PushGate";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/verification")({
  head: () => seo("Vérification d'identité — Flash Pret", "Envoyez votre pièce d'identité et un selfie pour débloquer vos prêts."),
  component: () => <AppShell auth><Verification /></AppShell>,
});

const MAX = 5 * 1024 * 1024;
const CONTACTS_REQUIRED = 3;
type Contact = { name: string; phone: string; relation: string };
const EMPTY_CONTACT: Contact = { name: "", phone: "", relation: "" };
const PHONE_RE = /^\+?\d{9,13}$/;

function Verification() {
  const t = useT();
  const { user, profile, refresh, isAdmin } = useAuth();
  useEffect(() => {
    if (user && profile && (profile as any).email_verifie === false) window.location.replace("/confirmer-email");
  }, [user, profile]);
  const [step, setStep] = useState(0);
  const [idType, setIdType] = useState<"carte" | "passeport">("carte");
  const [idNumber, setIdNumber] = useState("");
  const [mm, setMm] = useState(profile?.phone ?? "");
  const [doc, setDoc] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [mmExtra, setMmExtra] = useState<string[]>([]);

  const [facebook, setFacebook] = useState("");

  // Reprise : on garde l'étape et les champs texte (les fichiers doivent être rechoisis après un rechargement).
  const cle = user ? `fp-verif-${user.id}` : null;
  const [pret, setPret] = useState(false);
  useEffect(() => {
    if (!cle) return;
    try {
      const raw = localStorage.getItem(cle);
      if (raw) {
        const d = JSON.parse(raw);
        setStep(typeof d.step === "number" ? d.step : 0);
        setIdType(d.idType === "passeport" ? "passeport" : "carte");
        setIdNumber(d.idNumber ?? "");
        setMm(d.mm ?? "");
        setMmExtra(Array.isArray(d.mmExtra) ? d.mmExtra : []);
        setContacts(Array.isArray(d.contacts) ? d.contacts : []);
        setFacebook(d.facebook ?? "");
      }
    } catch { /* stockage indisponible : on repart de zéro */ }
    setPret(true);
  }, [cle]);
  useEffect(() => {
    if (!cle || !pret) return;
    try { localStorage.setItem(cle, JSON.stringify({ step, idType, idNumber, mm, mmExtra, contacts, facebook })); } catch { /* ignore */ }
  }, [cle, pret, step, idType, idNumber, mm, mmExtra, contacts, facebook]);
  const [busy, setBusy] = useState(false);
  if (!user || !profile) return null;

  const status = profile.verification_status;
  const canSubmit = status === "non_soumis" || status === "rejete";
  const steps = [
    { label: t("Identité", "Bomoto") },
    { label: t("Notifications", "Ndinga") },
    { label: t("Dossier", "Dosiye") },
  ];

  const validateStep = (): string | null => {
    if (step === 0) {
      if (idType === "passeport" && idNumber.trim().length < 4) return t("Le numéro du passeport est obligatoire.", "Numéro ya passeport esengeli.");
      if (idNumber.trim() && idNumber.trim().length < 4) return t("Numéro de document trop court.", "Numéro mokuse mingi.");
      if (!PHONE_RE.test(mm.replace(/\s/g, ""))) return t("Numéro Mobile Money invalide.", "Numéro Mobile Money ebongi te.");
    }
    if (step === 0) {
      if (!doc || !selfie) return t("Ajoutez la photo du document et le selfie.", "Bakisa foto ya document mpe selfie.");
    }
    if (step === 0) {
      for (let i = 0; i < contacts.length; i++) {
        const c = contacts[i]!;
        if (!c.name.trim()) return t(`Indiquez le nom du contact ${i + 1}.`, `Komela kombo ya contact ${i + 1}.`);
        if (!PHONE_RE.test(c.phone.replace(/\s/g, ""))) return t(`Numéro invalide pour le contact ${i + 1}.`, `Numéro ebongi mpo na contact ${i + 1}.`);
      }
    }
    return null;
  };

  const next = () => {
    const err = validateStep();
    if (err) { toast.error(err); return; }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  };

  const acceptFile = (f: File | null | undefined, set: (f: File) => void) => {
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > MAX) { toast.error(t("Images uniquement, 5 Mo max.", "Kaka bilili, 5 Mo max.")); return; }
    set(f);
  };

  const updateContact = (i: number, patch: Partial<Contact>) =>
    setContacts((cs) => cs.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  const submit = async () => {
    const err = validateStep();
    if (err) { toast.error(err); return; }
    if (!doc || !selfie) return;
    setBusy(true);
    try {
      const db = await getDb();
      const stamp = Date.now();
      const docPath = `${user.id}/document-${stamp}`;
      const selfiePath = `${user.id}/selfie-${stamp}`;
      const u1 = await db.storage.from("identite").upload(docPath, doc, { contentType: doc.type });
      if (u1.error) throw u1.error;
      const u2 = await db.storage.from("identite").upload(selfiePath, selfie, { contentType: selfie.type });
      if (u2.error) throw u2.error;
      const { error } = await db.rpc("submit_verification", {
        p_id_type: idType, p_id_number: idNumber.trim(), p_doc_path: docPath, p_selfie_path: selfiePath, p_mm_number: mm.replace(/\s/g, ""), p_mm_numbers: [mm, ...mmExtra].map((n) => n.replace(/\s/g, "")).filter(Boolean),
        ...(facebook.trim() ? { p_facebook: facebook.trim() } : {}),
      });
      if (error) throw error;
      const rows = contacts
        .filter((c) => c.name.trim())
        .map((c) => ({ user_id: user.id, full_name: c.name.trim(), phone: c.phone.replace(/\s/g, ""), relation: c.relation.trim() || null }));
      if (rows.length) {
        const { error: cErr } = await db.from("trusted_contacts").insert(rows);
        if (cErr) throw cErr;
      }
      toast.success(t("Dossier envoyé !", "Dosiye etindami !"));
      if (cle) localStorage.removeItem(cle);
      refresh();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Reveal className="mx-auto max-w-md pb-32">
      <PageTitle title={t("Vérification d'identité", "Kotalela bomoto")}
        subtitle={t("Obligatoire avant tout prêt. Vos documents restent privés.", "Esengeli liboso ya nyongo. Ba documents na yo ebombami.")} />

      <div className="mb-6 flex items-center gap-3 rounded-2xl border bg-card p-4">
        <span className="text-sm font-medium">{t("Statut", "Ezalela")}</span>
        <StatusBadge status={status} />
        {status === "rejete" && profile.verification_note && <span className="text-sm text-destructive">{profile.verification_note}</span>}
      </div>

      {status === "en_attente" && (
        <div className="rounded-3xl border bg-card p-8 text-center shadow-soft">
          <span className="inline-flex rounded-full bg-warning/15 px-3 py-1 text-xs font-bold text-warning-foreground">{t("Étape 3 sur 3 · En cours", "Mikolo 3 sur 3 · Ezali kosala")}</span>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">{t("Dossier en cours de vérification", "Dosiye ezali kotalela")}</h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">{t("Vous ne pouvez pas encore demander de prêt tant que notre équipe n'a pas validé votre identité. Dès l'approbation, vous recevrez un e-mail et une notification push.", "Okoki kosenga nyongo te kino ekoki bayi kotalela botosi na yo.")}</p>
          {isAdmin && (
            <a href="/admin" className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#1f5eff] font-semibold text-white">{t("Ouvrir le Bureau Admin pour valider", "Fungola Bureau Admin")}</a>
          )}
        </div>
      )}
      {status === "verifie" && <p className="rounded-3xl border bg-card p-6 text-muted-foreground">{t("Votre identité est vérifiée. Vous pouvez emprunter.", "Bomoto na yo etalelami. Okoki kodefa.")}</p>}

      {canSubmit && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="rounded-[28px] border border-white/70 bg-white/55 p-6 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.35)] backdrop-blur-2xl">
          <div className="mb-5 grid grid-cols-3 gap-2" aria-hidden>
            {steps.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full ${i <= step ? "bg-[#1f5eff]" : "bg-slate-200"}`} />
            ))}
          </div>
          <span className="inline-flex rounded-full bg-[#1f5eff]/10 px-3 py-1 text-xs font-bold text-[#1f5eff]">
            {t(`Étape ${step + 1} sur 3`, `Mikolo ${step + 1} na 3`)}
          </span>

          {step === 0 && (
            <div className="mt-4 space-y-5">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">{t("Vérifiez votre identité", "Kotala bomoto na yo")}</h2>
                <p className="mt-1 text-sm text-slate-600">{t("Obligatoire avant toute demande de prêt. Jusqu'à 1 000 000 FC après validation.", "Esengeli liboso ya nyongo nyonso. Tee 1 000 000 FC sima ya kotalela.")}</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="idt">{t("Type de pièce", "Type ya document")}</Label>
                <select id="idt" value={idType} onChange={(e) => setIdType(e.target.value as "carte" | "passeport")}
                  className="flex h-12 w-full rounded-2xl border border-white/80 bg-white/80 px-4 text-sm shadow-sm backdrop-blur-xl">
                  <option value="carte">{t("Carte d'électeur", "Carte d'électeur")}</option>
                  <option value="passeport">{t("Passeport", "Passeport")}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="idn">{idType === "passeport" ? t("Numéro du passeport", "Numéro ya passeport") : t("Numéro de la pièce (facultatif)", "Numéro ya document (esengeli te)")}</Label>
                <Input id="idn" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} maxLength={40} className="h-12 rounded-2xl border-white/80 bg-white/80 backdrop-blur-xl" />
              </div>
              <FileField label={t("Photo de la pièce d'identité", "Foto ya document")} file={doc} onFile={(f) => acceptFile(f, setDoc)} />
              <FileField label={t("Selfie avec votre pièce", "Selfie elongi na document")} file={selfie} onFile={(f) => acceptFile(f, setSelfie)} />
              <div className="space-y-2">
                <Label htmlFor="mm">{t("Numéro Mobile Money principal (pour recevoir l'argent)", "Numéro Mobile Money ya liboso")}</Label>
                <Input id="mm" value={mm} onChange={(e) => setMm(e.target.value)} placeholder="+243 …" inputMode="tel" className="h-12 rounded-2xl border-white/80 bg-white/80 backdrop-blur-xl" />
                {mmExtra.map((n, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input value={n} placeholder="+243 …" inputMode="tel" onChange={(e) => setMmExtra(mmExtra.map((x, j) => (j === i ? e.target.value : x)))} className="h-12 rounded-2xl border-white/80 bg-white/80 backdrop-blur-xl" />
                    <button type="button" onClick={() => setMmExtra(mmExtra.filter((_, j) => j !== i))} className="h-12 shrink-0 rounded-2xl px-3 text-xs font-semibold text-red-600">{t("Retirer", "Kolongola")}</button>
                  </div>
                ))}
                {mmExtra.length < 2 && (
                  <button type="button" onClick={() => setMmExtra([...mmExtra, ""])} className="text-sm font-semibold text-[#1f5eff]">+ {t("Ajouter un autre numéro Mobile Money (facultatif)", "Bakisa numéro (esengeli te)")}</button>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fb">{t("Lien Facebook (facultatif)", "Lien Facebook (esengeli te)")}</Label>
                <Input id="fb" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/…" inputMode="url" maxLength={200} className="h-12 rounded-2xl border-white/80 bg-white/80 backdrop-blur-xl" />
              </div>
              <div className="space-y-3 border-t pt-5">
                <p className="font-semibold text-slate-900">{t("Contacts de référence (facultatif)", "Bapeti ya référence (esengeli te)")}</p>
                {contacts.map((c, i) => (
                  <div key={i} className="space-y-3 rounded-2xl border border-white/80 bg-white/70 p-4 backdrop-blur-xl">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">{t(`Contact ${i + 1} sur ${CONTACTS_REQUIRED}`, `Contact ${i + 1} na ${CONTACTS_REQUIRED}`)}</p>
                      <button type="button" onClick={() => setContacts(contacts.filter((_, j) => j !== i))} className="text-xs font-semibold text-red-600">{t("Retirer", "Kolongola")}</button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input placeholder={t("Nom complet", "Kombo mobimba")} value={c.name} onChange={(e) => updateContact(i, { name: e.target.value })} maxLength={80} className="h-11 rounded-xl" />
                      <Input placeholder={t("Téléphone (+243…)", "Telefone (+243…)")} value={c.phone} onChange={(e) => updateContact(i, { phone: e.target.value })} inputMode="tel" className="h-11 rounded-xl" />
                    </div>
                    <Input placeholder={t("Lien (ex. frère, ami)", "Lien (ndeko, moninga)")} value={c.relation} onChange={(e) => updateContact(i, { relation: e.target.value })} maxLength={40} className="h-11 rounded-xl" />
                  </div>
                ))}
                {contacts.length < CONTACTS_REQUIRED && (
                  <button type="button" onClick={() => setContacts([...contacts, { ...EMPTY_CONTACT }])} className="text-sm font-semibold text-[#1f5eff]">+ {t("Ajouter un contact", "Bakisa contact")}</button>
                )}
              </div>
              <Button onClick={next} className="h-12 w-full rounded-full">{t("Envoyer et continuer", "Tinda mpe kokoba")}<ArrowRight /></Button>
            </div>
          )}

          {step === 1 && (
            <div className="mt-4">
              <PushGate userId={user.id} onEnabled={() => setStep(2)} />
            </div>
          )}

          {step === 2 && (
            <div className="mt-4 space-y-5">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900">{t("Dossier prêt à être envoyé", "Dosiye ezali pret")}</h2>
                <p className="mt-1 text-sm text-slate-600">{t("Vérifiez les informations, puis envoyez. Notre équipe contrôle votre dossier avant toute demande de prêt.", "Tala botosi, sima tinda.")}</p>
              </div>
              <dl className="divide-y rounded-2xl border text-sm">
                <div className="flex justify-between gap-3 p-4"><dt className="text-slate-500">{t("Pièce d'identité", "Document")}</dt><dd className="font-semibold">{idType === "passeport" ? t("Passeport", "Passeport") : t("Carte d'électeur", "Carte d'électeur")}</dd></div>
                <div className="flex justify-between gap-3 p-4"><dt className="text-slate-500">{t("Photo du document", "Foto ya document")}</dt><dd className="font-semibold">{doc ? "✓" : "—"}</dd></div>
                <div className="flex justify-between gap-3 p-4"><dt className="text-slate-500">{t("Selfie", "Selfie")}</dt><dd className="font-semibold">{selfie ? "✓" : "—"}</dd></div>
                <div className="flex justify-between gap-3 p-4"><dt className="text-slate-500">{t("Mobile Money", "Mobile Money")}</dt><dd className="font-semibold">{mm || "—"}</dd></div>
                <div className="flex justify-between gap-3 p-4"><dt className="text-slate-500">{t("Contacts de référence", "Bapeti ya référence")}</dt><dd className="font-semibold">{contacts.filter((c) => c.name.trim()).length} / {CONTACTS_REQUIRED}</dd></div>
              </dl>
              <div className="grid grid-cols-[auto_1fr] items-center gap-3 border-t pt-5">
                <Button variant="ghost" onClick={() => setStep(0)}><ArrowLeft />{t("Retour", "Sima")}</Button>
                <Button onClick={submit} disabled={busy} className="h-12 w-full min-w-0 whitespace-normal rounded-full px-4"><ShieldCheck />{busy ? t("Envoi…", "Ezali kotinda…") : t("Envoyer pour vérification", "Tinda mpo na kotalela")}</Button>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Écran après envoi (même texte que la capture 4) */}
    </Reveal>
  );
}

function FileField({ label, file, onFile }: { label: string; file: File | null; onFile: (f: File) => void }) {
  const t = useT();
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <label className="flex h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border border-white/80 bg-white/80 px-3 text-sm shadow-sm backdrop-blur-xl hover:bg-white">
        <span className="shrink-0 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800">{t("Choisir un fichier", "Pona fisye")}</span>
        <span className="min-w-0 truncate text-slate-600">{file ? file.name : t("Aucun fichier choisi", "Fisye moko te")}</span>
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
      </label>
    </div>
  );
}
