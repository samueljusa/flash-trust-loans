import { useEffect, useState } from "react";
import { MessageCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDb, errMsg } from "@/lib/db";
import { usd } from "@/lib/loan";
import { SUPPORT_PHONE } from "@/lib/support";
import { toast } from "sonner";

type Row = {
  id: string;
  amount_paid: number;
  total_due: number;
  due_date: string | null;
  is_late: boolean;
  profiles: { first_name: string; last_name: string; mobile_money_number: string | null } | null;
};

const DAY = 24 * 60 * 60 * 1000;

/** Chiffres WhatsApp uniquement, avec l'indicatif 243 (RDC). */
function waNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "243" + d.slice(1);
  return d.length >= 10 ? d : null;
}

function buildMessage(name: string, due: Date | null, remaining: number, late: boolean) {
  const dateTxt = due ? due.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "";
  if (late) {
    return `Bonjour ${name}, votre prêt Flash Pret est en retard (échéance du ${dateTxt}). Montant restant : ${usd(remaining)}. Merci de rembourser dès que possible par Mobile Money et d'indiquer la référence dans votre espace. Support : ${SUPPORT_PHONE}`;
  }
  return `Bonjour ${name}, rappel : votre échéance Flash Pret est le ${dateTxt}. Montant restant : ${usd(remaining)}. Vous pouvez rembourser par Mobile Money. Support : ${SUPPORT_PHONE}`;
}

export function RappelsWhatsApp() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const db = await getDb();
      const { data, error } = await db
        .from("loans")
        .select("id, amount_paid, total_due, due_date, is_late, profiles(first_name, last_name, mobile_money_number)")
        .eq("status", "decaisse");
      if (error) throw error;
      setRows((data ?? []) as unknown as Row[]);
    } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  if (!rows) return <p className="text-sm text-muted-foreground">Chargement…</p>;

  const now = Date.now();
  const list = rows
    .map((r) => {
      const due = r.due_date ? new Date(r.due_date) : null;
      const daysLeft = due ? Math.ceil((due.getTime() - now) / DAY) : null;
      const remaining = Math.max(0, Number(r.total_due) - Number(r.amount_paid));
      return { r, due, daysLeft, remaining };
    })
    .filter((x) => x.remaining > 0.001 && (x.r.is_late || (x.daysLeft !== null && x.daysLeft <= 3)))
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Prêts en retard ou dont l'échéance est dans les 3 prochains jours.</p>
        <Button size="sm" variant="outline" onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" />Actualiser</Button>
      </div>

      {list.length === 0 && <p className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">Aucun rappel à envoyer aujourd'hui.</p>}

      {list.map(({ r, due, daysLeft, remaining }) => {
        const name = r.profiles ? `${r.profiles.first_name} ${r.profiles.last_name}`.trim() || "client" : "client";
        const num = waNumber(r.profiles?.mobile_money_number);
        const msg = buildMessage(name.split(" ")[0] || name, due, remaining, r.is_late || (daysLeft ?? 0) < 0);
        const late = r.is_late || (daysLeft ?? 0) < 0;
        return (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
            <div className="min-w-0">
              <p className="font-semibold">{name}</p>
              <p className="text-xs text-muted-foreground">
                {late ? "En retard" : daysLeft === 0 ? "Échéance aujourd'hui" : `Échéance dans ${daysLeft} jour(s)`} · reste {usd(remaining)}
              </p>
            </div>
            {num ? (
              <Button asChild size="sm">
                <a href={`https://wa.me/${num}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4" />Envoyer sur WhatsApp
                </a>
              </Button>
            ) : (
              <span className="text-xs text-destructive">Numéro Mobile Money invalide</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
