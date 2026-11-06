import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, AlertTriangle } from "lucide-react";
import { AppShell, PageTitle, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { getDb } from "@/lib/db";
import { maxAmountForLevel, usd, cdf } from "@/lib/loan";
import { useMyLoans, remaining, fmtDate } from "@/lib/useLoans";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/tableau-de-bord")({
  head: () => seo("Mon tableau de bord — Flash Pret", "Suivez votre prêt, votre niveau de confiance et vos notifications."),
  component: () => <AppShell auth><Dashboard /></AppShell>,
});

type Notif = { id: string; message: string; read: boolean; created_at: string };

function Dashboard() {
  const t = useT();
  const { user, profile } = useAuth();
  const { active } = useMyLoans(user?.id);
  const [notifs, setNotifs] = useState<Notif[]>([]);

  useEffect(() => {
    if (!user) return;
    getDb().then(async (db) => {
      const { data } = await db.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10);
      setNotifs((data as Notif[]) ?? []);
      await db.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    });
  }, [user]);

  if (!profile) return null;
  const verified = profile.verification_status === "verifie";

  return (
    <div>
      <PageTitle title={`${t("Bonjour", "Mbote")}, ${profile.first_name} 👋`} />
      {!verified && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-accent bg-accent/20 p-4">
          <AlertTriangle className="h-5 w-5" />
          <p className="flex-1 text-sm">{t("Vérifiez votre identité pour pouvoir emprunter.", "Talelisa bomoto na yo mpo okoka kodefa.")}</p>
          <Button size="sm" asChild><Link to="/verification">{t("Vérifier", "Kotalela")}</Link></Button>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-primary p-5 text-primary-foreground">
          <p className="text-sm opacity-80">{t("Niveau de confiance", "Niveau ya elikya")}</p>
          <p className="font-display text-4xl font-extrabold">{profile.trust_level} / 6</p>
          <p className="mt-1 text-sm">{t("Plafond actuel :", "Ndelo sikoyo :")} <b>{usd(maxAmountForLevel(profile.trust_level))}</b></p>
        </div>
        <div className="rounded-2xl border bg-card p-5 md:col-span-2">
          <p className="text-sm text-muted-foreground">{t("Prêt en cours", "Nyongo ya sikoyo")}</p>
          {active ? (
            <div className="mt-2 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-display text-2xl font-bold">{usd(active.amount)}</p><StatusBadge status={active.status} />
              </div>
              {active.status === "decaisse" && (
                <>
                  <Progress value={(Number(active.amount_paid) / (Number(active.total_due) + Number(active.late_fee_amount))) * 100} />
                  <p className="text-sm">{t("Reste à payer :", "Etikali :")} <b>{usd(remaining(active))}</b>{!active.fee_paid && <> + {cdf(active.fee_cdf)}</>} · {t("Échéance", "Mokolo ya suka")} {fmtDate(active.due_date)}</p>
                  {active.is_late && <p className="text-sm font-semibold text-destructive">{t("En retard", "Ozali na retard")}</p>}
                  <Button size="sm" asChild><Link to="/remboursement">{t("Rembourser", "Kozongisa")}</Link></Button>
                </>
              )}
            </div>
          ) : (
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-muted-foreground">{t("Aucun prêt en cours.", "Nyongo moko te.")}</p>
              {verified && <Button asChild><Link to="/demande">{t("Emprunter", "Kodefa")}</Link></Button>}
            </div>
          )}
        </div>
      </div>
      <div className="mt-6 rounded-2xl border bg-card p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Bell className="h-4 w-4" /> {t("Notifications", "Ba sango")}</h2>
        {notifs.length === 0 ? <p className="text-sm text-muted-foreground">{t("Aucune notification.", "Sango moko te.")}</p> : (
          <ul className="divide-y">
            {notifs.map((n) => (
              <li key={n.id} className="flex justify-between gap-3 py-2 text-sm">
                <span className={n.read ? "" : "font-semibold"}>{n.message}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{fmtDate(n.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
