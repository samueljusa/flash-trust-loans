import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { pousserNotification } from "@/lib/push-server";
import { envoyerSmsAuxNumeros } from "@/lib/sms-envoi";
import { etapeRappel, joursDeRetard, texteRappel } from "@/lib/sms-textes";
import { numerosSms } from "@/lib/numeros";
import { remaining, type Loan } from "@/lib/useLoans";

// Rappels d'échéance et de retard, sans tâche planifiée : chaque visite du site appelle cette adresse (src/lib/rappels.ts)
// et la base n'accepte qu'un passage par heure, de 8 h à 20 h à Kinshasa. L'appel ne reçoit ni ne rend aucune donnée de client.
// Notification push une fois par jour à partir de 3 jours avant ; SMS seulement aux étapes de ETAPES_RAPPEL, une fois chacune.

type Pret = Loan & { profiles: { first_name: string | null; phone: string | null; mobile_money_number: string | null; mm_numbers: string[] | null } | null };
const PAGE = 1000;

export const Route = createFileRoute("/api/rappels")({
  server: {
    handlers: {
      POST: async () => {
        const url = process.env['SUPABASE_URL'] ?? process.env['FLASHPRET_DB_URL'] ?? "";
        const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? "";
        if (!url || !serviceKey) return new Response("Configuration incomplète", { status: 500 });
        const db = createClient(url, serviceKey, { auth: { persistSession: false } });

        const { data: passage, error: resErr } = await db.rpc("reserver_rappels");
        if (resErr) { console.error("[rappels] réservation", resErr.message); return new Response(null, { status: 500 }); }
        if (!passage) return new Response(null, { status: 204 });
        const { error: penErr } = await db.rpc("maj_penalites", { p_user: null });
        if (penErr) console.error("[rappels] pénalités", penErr.message);

        const prets: Pret[] = [];
        for (let de = 0; ; de += PAGE) {
          const { data, error } = await db.from("loans")
            .select("*, profiles(first_name, phone, mobile_money_number, mm_numbers)")
            .eq("status", "decaisse").not("due_date", "is", null).order("id").range(de, de + PAGE - 1);
          if (error) { console.error("[rappels] prêts", error.message); return new Response(null, { status: 500 }); }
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
          if (passage === "jour") push += await pousserNotification(db, l.user_id, "Flash Pret", retard > 0
            ? `Votre prêt est en retard. Reste à payer : ${montant}. Ouvrez l'application pour rembourser.`
            : `Rappel : votre échéance approche. Reste à payer : ${montant}.`).catch(() => 0);

          const etape = etapeRappel(retard);
          if (etape === null) return;
          const { statut: r } = await envoyerSmsAuxNumeros(db, {
            // L'échéance fait partie de la clé : si elle est repoussée, les rappels repartent sur la nouvelle date.
            cle: `rappel:${l.id}:${l.due_date!.slice(0, 10)}:${etape}`,
            userId: l.user_id, pretId: l.id, type: retard > 0 ? "retard" : "rappel",
            texte: texteRappel({ prenom: l.profiles?.first_name ?? null, reste, echeance: l.due_date!, retard }),
          }, numerosSms(l, l.profiles));
          bilan[r] = (bilan[r] ?? 0) + 1;
        };
        for (let i = 0; i < aPrevenir.length; i += 5) await Promise.all(aPrevenir.slice(i, i + 5).map(traiter));

        console.log("[rappels]", JSON.stringify({ prets: aPrevenir.length, notifications: push, sms: bilan }));
        return new Response(null, { status: 204 });
      },
    },
  },
});
