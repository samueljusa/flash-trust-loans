import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicDbConfig } from "./config.functions";

let clientPromise: Promise<SupabaseClient> | null = null;

export function getDb(): Promise<SupabaseClient> {
  if (!clientPromise) {
    clientPromise = getPublicDbConfig().then((cfg) => {
      // Repli : variables VITE_ injectées au build, si le serveur ne renvoie rien.
      const url = (cfg.url || import.meta.env['VITE_SUPABASE_URL'] || "").trim();
      const key = (cfg.key || import.meta.env['VITE_SUPABASE_ANON_KEY'] || import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] || "").trim();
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
