import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { IdCard, BookUser, Camera, Upload, Check, ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CameraCapture } from "@/components/CameraCapture";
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
  const [camera, setCamera] = useState<null | "doc" | "selfie">(null);
  const [contacts, setContacts] = useState<Contact[]>(() => Array.from({ length: CONTACTS_REQUIRED }, () => ({ ...EMPTY_CONTACT })));
  const [facebook, setFacebook] = useState("");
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
        p_id_type: idType, p_id_number: idNumber.trim(), p_doc_path: docPath, p_selfie_path: selfiePath, p_mm_number: mm.replace(/\s/g, ""),
        ...(facebook.trim() ? { p_facebook: facebook.trim() } : {}),
      });
      if (error) throw error;
      const rows = contacts
        .map((c) => ({ user_id: user.id, full_name: c.name.trim(), phone: c.phone.replace(/\s/g, ""), relation: c.relation.trim() || null }));
      if (rows.length) {
        const { error: cErr } = await db.from("trusted_contacts").insert(rows);
        if (cErr) throw cErr;
      }
      toast.success(t("Dossier envoyé !", "Dosiye etindami !"));
      refresh();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Reveal className="mx-auto max-w-xl pb-32">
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
        <div className="rounded-3xl border bg-card p-6 sm:p-8">
          {/* Indicateur d'étapes : barres + pastille, comme la maquette */}
          <div className="mb-5">
            <div className="grid grid-cols-3 gap-2" aria-label={t("Étapes", "Mikolo")}>
              {steps.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full ${i <= step ? "bg-[#1f5eff]" : "bg-slate-200"}`} />
              ))}
            </div>
            <span className="mt-4 inline-flex rounded-full bg-[#1f5eff]/10 px-3 py-1 text-xs font-bold text-[#1f5eff]">
              {t(`Étape ${step + 1} sur 3`, `Mikolo ${step + 1} na 3`)}
            </span>
          </div>

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{t("Activez les notifications", "Pesa notifications")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("Pour être prévenu dès que votre dossier est approuvé.", "Mpo na koyeba ntango dosiye ekosimbama.")}</p>
              </div>
              <PushGate userId={user.id} onEnabled={() => setStep(2)} />
              <Button variant="ghost" onClick={() => setStep(2)}>{t("Plus tard", "Sima")}</Button>
            </div>
          )}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{t("Vérifiez votre identité", "Kotala bomoto na yo")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("Obligatoire avant toute demande de prêt. Jusqu'à 1 000 000 FC après validation.", "Esengeli liboso ya nyongo nyonso. Tee 1 000 000 FC sima ya kotalela.")}</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="idt">{t("Type de pièce", "Type ya document")}</Label>
                <select id="idt" value={idType} onChange={(e) => setIdType(e.target.value as "carte" | "passeport")}
                  className="flex h-11 w-full rounded-xl border border-input bg-white px-3 text-sm">
                  <option value="carte">{t("Carte d'électeur", "Carte d'électeur")}</option>
                  <option value="passeport">{t("Passeport", "Passeport")}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="idn">{idType === "passeport" ? t("Numéro du passeport", "Numéro ya passeport") : t("Numéro de la carte (facultatif)", "Numéro ya carte (esengeli te)")}</Label>
                <Input id="idn" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} maxLength={40} required={idType === "passeport"} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mm">{t("Numéro Mobile Money pour recevoir l'argent", "Numéro Mobile Money mpo na kozwa mbongo")}</Label>
                <Input id="mm" value={mm} onChange={(e) => setMm(e.target.value)} placeholder="+243 …" inputMode="tel" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fb">{t("Lien de votre profil Facebook (facultatif)", "Lien ya profil Facebook (esengeli te)")}</Label>
                <Input id="fb" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/…" inputMode="url" maxLength={200} />
              </div>
            </div>
          )}

          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{t("Photos", "Mifofa")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("Prenez les photos directement ici, avec une lumière claire.", "Pesa mifofa awa, na mwinda malamu.")}</p>
              </div>
              <PhotoTile label={t("Photo du document", "Foto ya document")} hint={t("Recto, sans reflet, bien cadré", "Mbele, pe na mwinda te")}
                file={doc} onCamera={() => setCamera("doc")} onFile={(f) => acceptFile(f, setDoc)} />
              <PhotoTile label={t("Selfie", "Selfie")} hint={t("Visage face à la caméra, bien éclairé", "Elongi na kamera")}
                file={selfie} onCamera={() => setCamera("selfie")} onFile={(f) => acceptFile(f, setSelfie)} round />
            </div>
          )}

          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{t("Contacts de référence", "Bapeti ya référence")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t(`Trois personnes de confiance que nous pouvons appeler si nécessaire.`, `Bato misato ya elikya.`)}
                </p>
              </div>
              {contacts.map((c, i) => (
                <div key={i} className="space-y-3 rounded-2xl border p-4">
                  <p className="text-sm font-semibold">{t(`Contact ${i + 1} sur ${CONTACTS_REQUIRED}`, `Contact ${i + 1} na ${CONTACTS_REQUIRED}`)}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input placeholder={t("Nom complet", "Kombo mobimba")} value={c.name} onChange={(e) => updateContact(i, { name: e.target.value })} maxLength={80} />
                    <Input placeholder={t("Téléphone (+243…)", "Telefone (+243…)")} value={c.phone} onChange={(e) => updateContact(i, { phone: e.target.value })} inputMode="tel" />
                  </div>
                  <Input placeholder={t("Lien (ex. frère, ami)", "Lien (ndeko, moninga)")} value={c.relation} onChange={(e) => updateContact(i, { relation: e.target.value })} maxLength={40} />
                </div>
              ))}

            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{t("Dossier prêt à être envoyé", "Dosiye ezali pret")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("Vérifiez les informations, puis envoyez. Notre équipe contrôle votre dossier avant toute demande de prêt.", "Tala botosi, sima tinda. Biso tokotala dosiye na yo liboso ya nyongo.")}</p>
              </div>
              <dl className="divide-y rounded-2xl border text-sm">
                <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">{t("Pièce d'identité", "Document")}</dt><dd className="font-semibold">{idType === "passeport" ? t("Passeport", "Passeport") : t("Carte d'électeur", "Carte d'électeur")}</dd></div>
                <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">{t("Photo du document", "Foto ya document")}</dt><dd className="font-semibold">{doc ? "✓" : "—"}</dd></div>
                <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">{t("Selfie", "Selfie")}</dt><dd className="font-semibold">{selfie ? "✓" : "—"}</dd></div>
                <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">{t("Mobile Money", "Mobile Money")}</dt><dd className="font-semibold">{mm || "—"}</dd></div>
                <div className="flex justify-between gap-3 p-4"><dt className="text-muted-foreground">{t("Contacts de référence", "Bapeti ya référence")}</dt><dd className="font-semibold">{contacts.filter((c) => c.name.trim()).length} / {CONTACTS_REQUIRED}</dd></div>
              </dl>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
            {step > 0 ? (
              <Button variant="ghost" onClick={() => setStep((s) => s - 1)}><ArrowLeft />{t("Retour", "Sima")}</Button>
            ) : <span />}
            {step < steps.length - 1 ? (
              <Button onClick={next}>{t("Continuer", "Kobanda")}<ArrowRight /></Button>
            ) : (
              <Button onClick={submit} disabled={busy} className="w-full min-w-0 whitespace-normal"><ShieldCheck />{busy ? t("Envoi…", "Ezali kotinda…") : t("Envoyer pour vérification", "Tinda mpo na kotalela")}</Button>
            )}
          </div>
        </div>
      )}

      {camera && (
        <CameraCapture
          facing={camera === "selfie" ? "user" : "environment"}
          title={camera === "selfie" ? t("Selfie", "Selfie") : t("Photo du document", "Foto ya document")}
          onClose={() => setCamera(null)}
          onCapture={(f) => {
            if (camera === "doc") setDoc(f); else setSelfie(f);
            setCamera(null);
          }}
        />
      )}
    </Reveal>
  );
}

function PhotoTile({ label, hint, file, onCamera, onFile, round = false }: {
  label: string; hint: string; file: File | null; onCamera: () => void; onFile: (f: File) => void; round?: boolean;
}) {
  const t = useT();
  const [url, setUrl] = useState<string | null>(null);
  const [prev, setPrev] = useState<File | null>(null);
  if (file !== prev) {
    setPrev(file);
    if (url) URL.revokeObjectURL(url);
    setUrl(file ? URL.createObjectURL(file) : null);
  }
  return (
    <div className="rounded-2xl border p-4">
      <div className="flex items-center gap-4">
        <div className={`flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden bg-secondary ${round ? "rounded-full" : "rounded-2xl"}`}>
          {url ? <img src={url} alt={label} className="h-full w-full object-cover" /> : <Camera className="h-6 w-6 text-muted-foreground" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{label}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={onCamera}><Camera />{file ? t("Reprendre", "Kozonga") : t("Prendre la photo", "Pesa foto")}</Button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-3.5 py-1.5 text-xs font-semibold hover:bg-secondary">
              <Upload className="h-4 w-4" />{t("Galerie", "Galerie")}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0] as File)} />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
