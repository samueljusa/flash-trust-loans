import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";

// Tâche planifiée (Vercel Cron) : envoie une notification push aux clients
// dont l'échéance est dans 3 jours ou dépassée, avec un solde restant.
// Protégée par CRON_SECRET : seul Vercel (ou vous, avec ce secret) peut la lancer.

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
        const pub = (process.env['VAPID_PUBLIC_KEY'] ?? process.env['VITE_PUBLIC_VAPID_PUBLIC_KEY'] ?? process.env['VITE_VAPID_PUBLIC_KEY'] ?? "").trim();
        const priv = process.env['VAPID_PRIVATE_KEY'] ?? "";
        const subject = process.env['VAPID_SUBJECT'] ?? "mailto:support@flashpret.cd";
        if (!url || !serviceKey || !pub || !priv) {
          return new Response("Configuration incomplète", { status: 500 });
        }

        const db = createClient(url, serviceKey, { auth: { persistSession: false } });
        webpush.setVapidDetails(subject, pub, priv);

        const { data: loans, error } = await db
          .from("loans")
          .select("user_id, total_due, amount_paid, due_date")
          .eq("status", "decaisse");
        if (error) return new Response(error.message, { status: 500 });

        const now = Date.now();
        const DAY = 86400000;
        // Un message par client, même s'il a plusieurs prêts.
        const toRemind = new Map<string, { late: boolean; remaining: number }>();
        for (const l of loans ?? []) {
          const remaining = Number(l.total_due) - Number(l.amount_paid);
          if (remaining <= 0.001 || !l.due_date) continue;
          const daysLeft = Math.ceil((new Date(l.due_date).getTime() - now) / DAY);
          if (daysLeft <= 3) {
            const prev = toRemind.get(l.user_id);
            toRemind.set(l.user_id, {
              late: daysLeft < 0 || !!prev?.late,
              remaining: (prev?.remaining ?? 0) + remaining,
            });
          }
        }
        if (toRemind.size === 0) return Response.json({ envoyes: 0 });

        const { data: subs } = await db
          .from("push_subscriptions")
          .select("id, user_id, endpoint, p256dh, auth")
          .in("user_id", [...toRemind.keys()]);

        let envoyes = 0;
        for (const sub of subs ?? []) {
          const info = toRemind.get(sub.user_id);
          if (!info) continue;
          const body = info.late
            ? `Votre prêt est en retard. Reste à payer : ${Math.round(info.remaining).toLocaleString("fr-FR")} FC. Ouvrez l'application pour rembourser.`
            : `Rappel : votre échéance approche. Reste à payer : ${Math.round(info.remaining).toLocaleString("fr-FR")} FC.`;
          try {
            await webpush.sendNotification(
              { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
              JSON.stringify({ title: "Flash Pret", body, url: "/tableau-de-bord" }),
            );
            envoyes++;
          } catch (err) {
            // Abonnement expiré ou supprimé par le navigateur : on le retire.
            const code = (err as { statusCode?: number }).statusCode;
            if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("id", sub.id);
          }
        }
        return Response.json({ envoyes });
      },
    },
  },
});
