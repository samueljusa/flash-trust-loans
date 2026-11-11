import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { getDb } from "./db";

export type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  mobile_money_number: string | null;
  trust_level: number;
  verification_status: "non_soumis" | "en_attente" | "verifie" | "rejete";
  verification_note: string | null;
  flagged: boolean;
};

type AuthState = {
  user: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  configError: string | null;
  refresh: () => Promise<void>;
};

const Ctx = createContext<AuthState>({
  user: null, profile: null, isAdmin: false, loading: true, configError: null, refresh: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const db = await getDb();
      const { data } = await db.auth.getUser();
      const u = data.user ?? null;
      setUser(u);
      if (u) {
        const [{ data: p, error: pErr }, { data: roles }] = await Promise.all([
          db.from("profiles").select("*").eq("id", u.id).maybeSingle(),
          db.from("user_roles").select("role").eq("user_id", u.id),
        ]);
        if (pErr && isSchemaMissing(pErr)) setConfigError(SCHEMA_MISSING);
        else setConfigError(null);
        setProfile((p as Profile) ?? null);
        setIsAdmin(!!roles?.some((r) => r.role === "admin"));
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
    } catch (e) {
      setConfigError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    load();
    getDb().then((db) => {
      const { data } = db.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") load();
      });
      unsub = () => data.subscription.unsubscribe();
    }).catch(() => {});
    return () => unsub?.();
  }, [load]);

  return (
    <Ctx.Provider value={{ user, profile, isAdmin, loading, configError, refresh: load }}>
      {children}
    </Ctx.Provider>
  );
}

export const SCHEMA_MISSING = "schema_missing";
function isSchemaMissing(e: { code?: string; message?: string }) {
  return e.code === "PGRST205" || e.code === "42P01" || /schema cache|does not exist/i.test(e.message ?? "");
}

export function useAuth() {
  return useContext(Ctx);
}
