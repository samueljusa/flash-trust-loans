import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicDbConfig } from "./config.functions";

let clientPromise: Promise<SupabaseClient> | null = null;

function clientEnvFallback() {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const url = (env["VITE_SUPABASE_URL"] ?? env["NEXT_PUBLIC_SUPABASE_URL"] ?? "").trim().replace(/\/+$/, "");
  const key = (
    env["VITE_SUPABASE_ANON_KEY"] ??
    env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ??
    ""
  ).trim();
  return { url, key };
}

export function getDb(): Promise<SupabaseClient> {
  if (!clientPromise) {
    clientPromise = getPublicDbConfig()
      .catch(() => ({ url: "", key: "" }))
      .then(({ url, key }) => {
        const fb = clientEnvFallback();
        const finalUrl = url || fb.url;
        const finalKey = key || fb.key;
        if (!finalUrl || !finalKey) {
          throw new Error("Base de données non configurée");
        }
        return createClient(finalUrl, finalKey, {
          auth: { persistSession: true, autoRefreshToken: true },
        });
      });
    clientPromise.catch(() => (clientPromise = null));
  }
  return clientPromise;
}

export function errMsg(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) {
    return String((e as { message: unknown }).message);
  }
  return "Erreur inattendue";
}
