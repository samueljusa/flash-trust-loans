import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { envoyerEmail } from "@/lib/brevo";
import { pousserNotification } from "@/lib/push-server";

// Appelée par le bureau administrateur après une action réussie. Seul un administrateur connecté peut l'utiliser.
export const Route = createFileRoute("/api/email/evenement")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const url = process.env["SUPABASE_URL"] ?? process.env["FLASHPRET_DB_URL"] ?? "";
          const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
          const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
          if (!url || !serviceKey || !token) return Response.json({ error: "Non autorisé." }, { status: 401 });

          const db = createClient(url, serviceKey, { auth: { persistSession: false } });
          const { data: u } = await db.auth.getUser(token);
          if (!u?.user) return Response.json({ error: "Non autorisé." }, { status: 401 });
          const { data: role } = await db.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "admin").maybeSingle();
          if (!role) return Response.json({ error: "Réservé à l'administrateur." }, { status: 403 });

          const corps = (await request.json()) as { fn: string; args: Record<string, unknown> };
          const args = corps.args ?? {};
          let destinataire: string | null = null;
          let sujet = "";
          let texte = "";

          if (corps.fn === "admin_review_identity" && args["p_ok"] === true) {
            destinataire = String(args["p_user"]);
            sujet = "Votre identité est validée";
            texte = "Ton identité a été validée. Tu peux maintenant faire une demande de prêt.";
          } else if (corps.fn === "admin_review_identity" && args["p_ok"] === false) {
            destinataire = String(args["p_user"]);
            sujet = "Vérification d'identité refusée";
            texte = `Ta vérification d'identité a été refusée. Motif : ${String(args["p_note"] ?? "non précisé")}. Tu peux la renvoyer depuis l'application.`;
          } else if (corps.fn === "admin_decide_loan" && args["p_ok"] === true) {
            const { data: l } = await db.from("loans").select("user_id, amount").eq("id", args["p_loan"]).maybeSingle();
            destinataire = l?.user_id ?? null;
            sujet = "Ton prêt est approuvé";
            texte = `Ta demande de ${Number(l?.amount ?? 0).toLocaleString("fr-FR")} FC a été approuvée. Le versement est en préparation.`;
          } else if (corps.fn === "admin_disburse") {
            const { data: l } = await db.from("loans").select("user_id, amount").eq("id", args["p_loan"]).maybeSingle();
            destinataire = l?.user_id ?? null;
            sujet = "Argent envoyé";
            texte = `Le montant de ${Number(l?.amount ?? 0).toLocaleString("fr-FR")} FC a été envoyé par Mobile Money (référence ${String(args["p_reference"] ?? "")}).`;
          }

          if (!destinataire) return Response.json({ ok: true, envoye: false });
          const { data: auth } = await db.auth.admin.getUserById(destinataire);
          const adresse = auth?.user?.email;
          if (!adresse) return Response.json({ ok: true, envoye: false });

          const html = `<p>Bonjour,</p><p>${texte}</p><p>— Flash Pret</p>`;
          const envoye = await envoyerEmail(adresse, `Flash Pret : ${sujet}`, html);
          await pousserNotification(db, destinataire, sujet, texte.slice(0, 140));
          return Response.json({ ok: true, envoye });
        } catch (e) {
          console.error("api email évènement", e);
          return Response.json({ error: "Erreur serveur." }, { status: 500 });
        }
      },
    },
  },
});
