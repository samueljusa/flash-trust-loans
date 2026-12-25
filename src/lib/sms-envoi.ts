import type { SupabaseClient } from "@supabase/supabase-js";
import { envoyerSms, smsPret, type ResultatSms } from "./sms";

export type SmsAEnvoyer = { cle: string; userId: string; pretId: string | null; type: "versement" | "rappel" | "retard"; numero: string | null; texte: string };
export type StatutSms = ResultatSms["statut"] | "deja" | "non_configure" | "sans_numero" | "erreur";

/**
 * Envoie un SMS UNE SEULE FOIS par clé. La ligne est réservée dans sms_envois avant l'envoi : deux appels en même temps,
 * ou une tâche relancée, ne donnent jamais deux SMS. Ne lève jamais d'erreur.
 */
export async function envoyerSmsUnique(db: SupabaseClient, s: SmsAEnvoyer): Promise<StatutSms> {
  try {
    if (!smsPret()) return "non_configure";
    if (!s.numero) return "sans_numero";
    const { data: ligne, error } = await db.from("sms_envois")
      .insert({ cle: s.cle, user_id: s.userId, loan_id: s.pretId, type: s.type, telephone: s.numero, message: s.texte })
      .select("id").single();
    if (error?.code === "23505") return "deja";
    if (error || !ligne) { console.error("[sms] réservation", error?.message); return "erreur"; }
    const r = await envoyerSms(s.numero, s.texte);
    const { error: maj } = await db.from("sms_envois").update({ statut: r.statut, detail: r.id ? `id:${r.id}` : r.detail }).eq("id", ligne.id);
    if (maj) console.error("[sms] suivi", maj.message);
    return r.statut;
  } catch (e) {
    console.error("[sms]", e instanceof Error ? e.message : "erreur");
    return "erreur";
  }
}

/** Même SMS sur plusieurs numéros du client. Chaque numéro a sa clé : il ne le reçoit qu'une fois. */
export async function envoyerSmsAuxNumeros(db: SupabaseClient, s: Omit<SmsAEnvoyer, "numero">, numeros: string[]): Promise<{ statut: StatutSms; transmis: number; total: number }> {
  if (!numeros.length) return { statut: "sans_numero", transmis: 0, total: 0 };
  const res = await Promise.all(numeros.map((numero, i) => envoyerSmsUnique(db, { ...s, numero, cle: i === 0 ? s.cle : `${s.cle}:${numero}` })));
  const transmis = res.filter((r) => r === "envoye").length;
  return { statut: res.find((r) => r !== "envoye" && r !== "deja") ?? (transmis ? "envoye" : "deja"), transmis, total: numeros.length };
}
