import { getDb } from "@/lib/db";

// Accepte les deux noms de variable, pour éviter une erreur de saisie dans Vercel.
export const VAPID_PUBLIC_KEY = ((import.meta.env['VITE_VAPID_PUBLIC_KEY'] ?? import.meta.env['VITE_PUBLIC_VAPID_PUBLIC_KEY']) as string | undefined)?.trim() || undefined;

/** Le navigateur sait-il envoyer des notifications push ? (faux sur Safari hors écran d'accueil) */
export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function isIOS(): boolean {
  return typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/** Le site est-il ouvert depuis l'écran d'accueil (application installée) ? */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function keyToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Vérifie que cet appareil est bien abonné ET que l'abonnement est enregistré pour ce compte. */
export async function pushEnabledFor(userId: string): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return false;
  const db = await getDb();
  const { count } = await db.from("push_subscriptions").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("endpoint", sub.endpoint);
  return (count ?? 0) > 0;
}

/** Active les notifications : demande l'autorisation, crée l'abonnement, et l'enregistre pour le compte. */
export async function enablePush(userId: string): Promise<void> {
  if (!pushSupported()) throw new Error("Votre navigateur ne permet pas les notifications ici.");
  if (!VAPID_PUBLIC_KEY) throw new Error("Notifications non configurées (clé publique manquante).");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Vous devez autoriser les notifications pour continuer.");
  const reg = (await navigator.serviceWorker.getRegistration("/sw.js")) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(VAPID_PUBLIC_KEY) });
  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.["p256dh"] || !json.keys?.["auth"]) throw new Error("Abonnement incomplet, réessayez.");
  const db = await getDb();
  const { error } = await db.from("push_subscriptions").upsert(
    { user_id: userId, endpoint: json.endpoint, p256dh: json.keys["p256dh"], auth: json.keys["auth"] },
    { onConflict: "endpoint" },
  );
  if (error) throw error;
}
