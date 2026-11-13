import { createServerFn } from "@tanstack/react-start";

// Returns only the public URL + publishable key (safe for browsers). The secret key never leaves the server.
// Accepts the Flash Pret names first, then the standard Supabase names, so either set of variables works.
const pick = (...names: string[]) => {
  for (const n of names) {
    const v = process.env[n];
    if (v && v.trim()) return v;
  }
  return "";
};

export const getPublicDbConfig = createServerFn({ method: "GET" }).handler(async () => {
  const url = pick("FLASHPRET_DB_URL", "SUPABASE_URL", "VITE_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL");
  const key = pick(
    "FLASHPRET_DB_PUBLISHABLE_KEY",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_ANON_KEY",
    "VITE_SUPABASE_PUBLISHABLE_KEY",
    "VITE_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  );
  return { url: url.trim().replace(/\/+$/, ""), key: key.trim() };
});
