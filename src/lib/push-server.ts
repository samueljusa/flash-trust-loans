import webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

// Envoie une notification push à tous les appareils d'un utilisateur. Supprime les abonnements expirés.
// Rend le nombre d'appareils servis.
export async function pousserNotification(db: SupabaseClient, userId: string, titre: string, corps: string, url = "/tableau-de-bord"): Promise<number> {
  const pub = (process.env["VAPID_PUBLIC_KEY"] ?? process.env["VITE_PUBLIC_VAPID_PUBLIC_KEY"] ?? process.env["VITE_VAPID_PUBLIC_KEY"] ?? "").trim();
  const priv = process.env["VAPID_PRIVATE_KEY"];
  const sujet = process.env["VAPID_SUBJECT"] ?? "mailto:support@flashpret.cd";
  if (!pub || !priv) return 0;
  webpush.setVapidDetails(sujet, pub, priv);
  const { data: abonnements } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", userId);
  let servis = 0;
  for (const a of abonnements ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
        JSON.stringify({ title: titre, body: corps, url }),
      );
      servis++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_subscriptions").delete().eq("id", a.id);
    }
  }
  return servis;
}
