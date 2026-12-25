import { useCallback, useEffect, useState } from "react";
import { getDb } from "./db";

export type Loan = {
  id: string; user_id: string; amount: number; interest_rate: number; interest_amount: number; fee_cdf: number; fee_paid: boolean;
  total_due: number; amount_paid: number; late_fee_amount: number; is_late: boolean; duration_days: number;
  status: string; decision_note: string | null; payout_reference: string | null; payout_number?: string | null;
  late_fee_rate?: number | null; contrat_version?: string | null; contrat_accepte_le?: string | null; signature_path?: string | null;
  requested_at: string; disbursed_at: string | null; due_date: string | null; repaid_at: string | null;
};
export type Repayment = { id: string; loan_id: string; user_id: string; amount: number; reference: string; status: string; created_at: string };

/** Frais de dossier encore dus (tant qu'ils ne sont pas payés). */
export const feeDue = (l: Loan) => {
  const x = l as unknown as { fee_paid?: boolean | null; fee_cdf?: number | string | null };
  return x.fee_paid ? 0 : Number(x.fee_cdf ?? 0);
};
export const remaining = (l: Loan) =>
  Math.max(0, Number(l.total_due) + Number(l.late_fee_amount) + feeDue(l) - Number(l.amount_paid));

export function useMyLoans(userId?: string) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [repayments, setRepayments] = useState<Repayment[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!userId) return;
    const db = await getDb();
    await db.rpc("mes_penalites"); // pénalités à jour avant d'afficher ce qui est dû (sans effet s'il n'y a pas de retard)
    const [l, r] = await Promise.all([
      db.from("loans").select("*").eq("user_id", userId).order("requested_at", { ascending: false }),
      db.from("repayments").select("*").eq("user_id", userId),
    ]);
    setLoans((l.data as Loan[]) ?? []);
    setRepayments((r.data as Repayment[]) ?? []);
    setLoading(false);
  }, [userId]);
  useEffect(() => { load(); }, [load]);
  const active = loans.find((l) => ["en_attente", "approuve", "decaisse"].includes(l.status)) ?? null;
  return { loans, repayments, active, loading, reload: load };
}

export const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");
