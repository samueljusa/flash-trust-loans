import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { pousserNotification } from "@/lib/push-server";
import { envoyerSmsUnique } from "@/lib/sms-envoi";
import { etapeRappel, joursDeRetard, texteRappel } from "@/lib/sms-textes";
import { numeroVersement } from "@/lib/numeros";
import { remaining, type Loan } from "@/lib/useLoans";

// Tâche planifiée (Vercel Cron, une fois par jour) : prévient les clients dont l'échéance approche ou est dépassée.
// Notification push chaque jour à partir de 3 jours avant ; SMS seulement aux étapes de ETAPES_RAPPEL, une fois chacune.
// Protégée par CRON_SECRET : seul Vercel (ou vous, avec ce secret) peut la lancer.

type Pret = Loan & { profiles: { first_name: string | null; phone: string | null; mobile_money_number: string | null; mm_numbers: string[] | null } | null };
const PAGE = 1000;

export const Route = createFileRoute("/api/cron/rappels")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = process.env['CRON_SECRET'];
        if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
          return new Response("Non autorisé", { status: 401 });
        }

        const url = process.env['SUPABASE_URL'] ?? process.env['FLASHPRET_DB_URL'] ?? "";
        const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? "";
        if (!url || !serviceKey) return new Response("Configuration incomplète", { status: 500 });
        const db = createClient(url, serviceKey, { auth: { persistSession: false } });

        const prets: Pret[] = [];
        for (let de = 0; ; de += PAGE) {
          const { data, error } = await db.from("loans")
            .select("*, profiles(first_name, phone, mobile_money_number, mm_numbers)")
            .eq("status", "decaisse").not("due_date", "is", null).order("id").range(de, de + PAGE - 1);
          if (error) return new Response(error.message, { status: 500 });
          prets.push(...((data ?? []) as unknown as Pret[]));
          if ((data ?? []).length < PAGE) break;
        }

        const maintenant = new Date();
        const aPrevenir = prets
          .map((l) => ({ l, reste: remaining(l), retard: joursDeRetard(l.due_date!, maintenant) }))
          .filter((x) => x.reste > 1 && x.retard >= -3);

        const bilan: Record<string, number> = {};
        let push = 0;
        const traiter = async ({ l, reste, retard }: (typeof aPrevenir)[number]) => {
          const montant = `${Math.round(reste).toLocaleString("fr-FR")} FC`;
          push += await pousserNotification(db, l.user_id, "Flash Pret", retard > 0
            ? `Votre prêt est en retard. Reste à payer : ${montant}. Ouvrez l'application pour rembourser.`
            : `Rappel : votre échéance approche. Reste à payer : ${montant}.`).catch(() => 0);

          const etape = etapeRappel(retard);
          if (etape === null) return;
          const r = await envoyerSmsUnique(db, {
            // L'échéance fait partie de la clé : si elle est repoussée, les rappels repartent sur la nouvelle date.
            cle: `rappel:${l.id}:${l.due_date!.slice(0, 10)}:${etape}`,
            userId: l.user_id, pretId: l.id, type: retard > 0 ? "retard" : "rappel", numero: numeroVersement(l, l.profiles),
            texte: texteRappel({ prenom: l.profiles?.first_name ?? null, reste, echeance: l.due_date!, retard }),
          });
          bilan[r] = (bilan[r] ?? 0) + 1;
        };
        for (let i = 0; i < aPrevenir.length; i += 5) await Promise.all(aPrevenir.slice(i, i + 5).map(traiter));

        return Response.json({ prets: aPrevenir.length, notifications: push, sms: bilan });
      },
    },
  },
});
