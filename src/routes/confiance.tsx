import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Lock } from "lucide-react";
import { AppShell, PageTitle } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { getDb } from "@/lib/db";
import { LEVELS, cdf } from "@/lib/loan";
import { fmtDate } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/confiance")({
  head: () => seo("Niveau de confiance — Flash Pret", "Votre niveau de confiance et son évolution selon vos remboursements."),
  component: () => <AppShell auth><Trust /></AppShell>,
});

type H = { id: string; old_level: number; new_level: number; reason: string; created_at: string };

function Trust() {
  const t = useT();
  const { user, profile } = useAuth();
  const [hist, setHist] = useState<H[]>([]);
  useEffect(() => {
    if (!user) return;
    getDb().then((db) => db.from("trust_history").select("*").eq("user_id", user.id).order("created_at", { ascending: false }))
      .then(({ data }) => setHist((data as H[]) ?? []));
  }, [user]);
  if (!profile) return null;
  const lvl = profile.trust_level;

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={t("Niveau de confiance", "Niveau ya elikya")} subtitle={t("Remboursez à temps pour monter de niveau. Un retard vous fait descendre.", "Zongisa na tango mpo na komata. Retard ekokitisa yo.")} />
      <ol className="space-y-2">
        {LEVELS.map((a, i) => {
          const n = i + 1;
          const state = n < lvl ? "done" : n === lvl ? "current" : "locked";
          return (
            <li key={a} className={`flex items-center gap-4 rounded-2xl border p-4 ${state === "current" ? "border-primary bg-primary text-primary-foreground" : "bg-card"} ${state === "locked" ? "opacity-60" : ""}`}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent font-bold text-accent-foreground">{n}</span>
              <span className="flex-1 font-semibold">{t("Jusqu'à", "Kino")} {cdf(a)}</span>
              {state === "done" && <Check className="h-5 w-5" />}
              {state === "locked" && <Lock className="h-4 w-4" />}
              {state === "current" && <span className="text-xs font-bold uppercase">{t("Vous êtes ici", "Ozali awa")}</span>}
            </li>
          );
        })}
      </ol>
      <h2 className="mb-2 mt-8 font-semibold">{t("Historique", "Lisolo")}</h2>
      {hist.length === 0 ? <p className="text-sm text-muted-foreground">{t("Pas encore de changement.", "Mbongwana naino te.")}</p> : (
        <ul className="divide-y rounded-2xl border bg-card text-sm">
          {hist.map((h) => (
            <li key={h.id} className="flex justify-between p-3"><span>{h.old_level} → <b>{h.new_level}</b> · {h.reason}</span><span className="text-muted-foreground">{fmtDate(h.created_at)}</span></li>
          ))}
        </ul>
      )}
    </div>
  );
}
