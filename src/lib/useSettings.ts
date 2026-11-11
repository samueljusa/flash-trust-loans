import { useEffect, useState } from "react";
import { getDb } from "./db";

export type Settings = { interest_rate: number; fee_cdf: number; duration_days: number; late_fee_rate: number };
export const DEFAULT_SETTINGS: Settings = { interest_rate: 25, fee_cdf: 560, duration_days: 30, late_fee_rate: 0 };

let cache: Promise<Settings | null> | null = null;
function fetchSettings(): Promise<Settings | null> {
  if (!cache) {
    cache = getDb()
      .then((db) => db.from("settings").select("*").eq("id", 1).maybeSingle())
      .then(({ data }) => data ? {
        interest_rate: Number(data.interest_rate), fee_cdf: Number(data.fee_cdf),
        duration_days: Number(data.duration_days), late_fee_rate: Number(data.late_fee_rate),
      } : null)
      .catch(() => null);
  }
  return cache;
}
/** Call after admins change settings so every page reads the new values. */
export function invalidateSettings() { cache = null; }

export function useSettings() {
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => {
    let alive = true;
    fetchSettings().then((v) => { if (alive && v) setS(v); });
    return () => { alive = false; };
  }, []);
  return s;
}
