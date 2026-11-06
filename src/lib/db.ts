import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicDbConfig } from "./config.functions";

let clientPromise: Promise<SupabaseClient> | null = null;

export function getDb(): Promise<SupabaseClient> {
  if (!clientPromise) {
    clientPromise = getPublicDbConfig().then(({ url, key }) => {
      if (!url || !key) throw new Error("Base de données non configurée");
      return createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
    });
    clientPromise.catch(() => (clientPromise = null));
  }
  return clientPromise;
}

export function errMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Erreur inattendue";
}
