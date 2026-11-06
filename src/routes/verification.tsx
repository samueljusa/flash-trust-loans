import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDb, errMsg } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/verification")({
  head: () => seo("Vérification d'identité — Flash Pret", "Envoyez votre pièce d'identité et un selfie pour débloquer vos prêts."),
  component: () => <AppShell auth><Verification /></AppShell>,
});

const MAX = 5 * 1024 * 1024;

function Verification() {
  const t = useT();
  const { user, profile, refresh } = useAuth();
  const [idType, setIdType] = useState<"carte" | "passeport">("carte");
  const [idNumber, setIdNumber] = useState("");
  const [mm, setMm] = useState(profile?.phone ?? "");
  const [doc, setDoc] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user || !profile) return null;

  const status = profile.verification_status;
  const canSubmit = status === "non_soumis" || status === "rejete";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc || !selfie) { toast.error(t("Ajoutez le document et le selfie.", "Bakisa document mpe selfie.")); return; }
    for (const f of [doc, selfie]) {
      if (!f.type.startsWith("image/") || f.size > MAX) { toast.error(t("Images uniquement, 5 Mo max.", "Kaka bilili, 5 Mo max.")); return; }
    }
    if (!/^\+?\d{9,13}$/.test(mm.replace(/\s/g, ""))) { toast.error(t("Numéro Mobile Money invalide", "Numéro Mobile Money ebongi te")); return; }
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
        p_id_type: idType, p_id_number: idNumber, p_doc_path: docPath, p_selfie_path: selfiePath, p_mm_number: mm.replace(/\s/g, ""),
      });
      if (error) throw error;
      toast.success(t("Documents envoyés !", "Ba documents etindami !"));
      refresh();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle title={t("Vérification d'identité", "Kotalela bomoto")}
        subtitle={t("Obligatoire avant tout prêt. Vos documents restent privés.", "Esengeli liboso ya nyongo. Ba documents na yo ebombami.")} />
      <div className="mb-6 flex items-center gap-3 rounded-2xl border bg-card p-4">
        <span className="text-sm font-medium">{t("Statut :", "Ezalela :")}</span>
        <StatusBadge status={status} />
        {status === "rejete" && profile.verification_note && <span className="text-sm text-destructive">{profile.verification_note}</span>}
      </div>
      {status === "en_attente" && <p className="text-muted-foreground">{t("Nos équipes examinent vos documents. Vous serez notifié.", "Tozali kotala ba documents na yo. Tokoyebisa yo.")}</p>}
      {status === "verifie" && <p className="text-muted-foreground">{t("Votre identité est vérifiée. Vous pouvez emprunter.", "Bomoto na yo etalelami. Okoki kodefa.")}</p>}
      {canSubmit && (
        <form onSubmit={submit} className="space-y-4 rounded-3xl border bg-card p-6">
          <div>
            <Label>{t("Type de document", "Lolenge ya document")}</Label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(["carte", "passeport"] as const).map((v) => (
                <button type="button" key={v} onClick={() => setIdType(v)}
                  className={`rounded-xl border p-3 text-sm font-semibold ${idType === v ? "border-primary bg-primary/10 text-primary" : ""}`}>
                  {v === "carte" ? t("Carte d'identité", "Carte d'identité") : t("Passeport", "Passeport")}
                </button>
              ))}
            </div>
          </div>
          <div><Label>{t("Numéro du document", "Numéro ya document")}</Label><Input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} maxLength={40} required /></div>
          <div><Label>{t("Numéro Mobile Money (pour recevoir l'argent)", "Numéro Mobile Money (mpo na kozwa mbongo)")}</Label><Input value={mm} onChange={(e) => setMm(e.target.value)} placeholder="+243..." required /></div>
          <div><Label>{t("Photo du document", "Foto ya document")}</Label><Input type="file" accept="image/*" onChange={(e) => setDoc(e.target.files?.[0] ?? null)} required /></div>
          <div><Label>{t("Selfie (visage bien visible)", "Selfie (elongi emonana malamu)")}</Label><Input type="file" accept="image/*" capture="user" onChange={(e) => setSelfie(e.target.files?.[0] ?? null)} required /></div>
          <Button className="w-full" disabled={busy}>{busy ? t("Envoi…", "Ezali kotinda…") : t("Envoyer pour vérification", "Tinda mpo na kotalela")}</Button>
        </form>
      )}
    </div>
  );
}
