import { useEffect, useState } from "react";
import { getDb } from "./db";

export type Settings = { interest_rate: number; fee_cdf: number; duration_days: number; late_fee_rate: number };
export const DEFAULT_SETTINGS: Settings = { interest_rate: 25, fee_cdf: 560, duration_days: 30, late_fee_rate: 0 };

export function useSettings() {
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => {
    getDb()
      .then((db) => db.from("settings").select("*").eq("id", 1).maybeSingle())
      .then(({ data }) => data && setS({
        interest_rate: Number(data.interest_rate), fee_cdf: Number(data.fee_cdf),
        duration_days: Number(data.duration_days), late_fee_rate: Number(data.late_fee_rate),
      }))
      .catch(() => {});
  }, []);
  return s;
}
