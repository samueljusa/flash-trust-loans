import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createHash, randomInt } from "crypto";
import { envoyerEmail } from "@/lib/brevo";
import { pousserNotification } from "@/lib/push-server";

// Code à 6 chiffres pour confirmer l'adresse e-mail. Valable 10 minutes, 5 essais.
// Un seul code à la fois : ouvrir ou recharger la page n'en envoie pas un deuxième tant que le premier est valable,
// et « Renvoyer le code » attend une minute. Rien ne part si l'adresse est déjà confirmée.
const VALIDITE = 10 * 60 * 1000;
const ATTENTE = 60 * 1000;
const empreinte = (code: string, userId: string) => createHash("sha256").update(`${userId}:${code}`).digest("hex");

export const Route = createFileRoute("/api/email/code")({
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
          const userId = u.user.id;
          const corps = (await request.json()) as { action: "envoyer" | "verifier"; code?: string; renvoyer?: boolean };

          if (corps.action === "envoyer") {
            const { data: p, error: pErr } = await db.from("profiles").select("email_verifie").eq("id", userId).maybeSingle();
            if (pErr) throw pErr;
            if (p?.email_verifie === true) return Response.json({ ok: true, deja_verifie: true });

            const code = String(randomInt(100000, 1000000));
            const maintenant = Date.now();
            const ligne = { code_hash: empreinte(code, userId), expire_at: new Date(maintenant + VALIDITE).toISOString(), essais: 0 };
            // Remplacement en une seule opération : deux demandes en même temps ne donnent qu'un seul code.
            const limite = new Date(corps.renvoyer === true ? maintenant + VALIDITE - ATTENTE : maintenant).toISOString();
            const { data: remplace, error: majErr } = await db.from("codes_email").update(ligne).eq("user_id", userId).lte("expire_at", limite).select("user_id");
            if (majErr) throw majErr;
            if (!remplace?.length) {
              const { error: insErr } = await db.from("codes_email").insert({ user_id: userId, ...ligne });
              if (insErr?.code === "23505") return Response.json({ ok: true, deja_envoye: true });
              if (insErr) throw insErr;
            }

            const adresse = u.user.email;
            let emailOk = false;
            if (adresse) {
              emailOk = await envoyerEmail(adresse, "Flash Pret : votre code de confirmation",
                `<p>Bonjour,</p><p>Votre code de confirmation est : <strong style="font-size:20px;letter-spacing:3px">${code}</strong></p><p>Il expire dans 10 minutes.</p><p>— Flash Pret</p>`);
            }
            // La notification ne sert que de secours, si l'e-mail n'a pas pu partir : le client ne reçoit qu'un seul message.
            const pushOk = !emailOk && (await pousserNotification(
              db, userId, "Code de confirmation Flash Pret",
              `Votre code est ${code} (valable 10 minutes).`, "/confirmer-email",
            ).then((n) => n > 0).catch(() => false));
            if (!emailOk && !pushOk) {
              await db.from("codes_email").delete().eq("user_id", userId);
              return Response.json({ error: "Envoi impossible pour le moment." }, { status: 502 });
            }
            return Response.json({ ok: true, email: emailOk, push: pushOk });
          }

          if (corps.action === "verifier") {
            const { data: c } = await db.from("codes_email").select("code_hash, expire_at, essais").eq("user_id", userId).maybeSingle();
            if (!c) return Response.json({ error: "Demandez un nouveau code." }, { status: 400 });
            if (new Date(c.expire_at).getTime() < Date.now()) return Response.json({ error: "Code expiré. Demandez-en un nouveau." }, { status: 400 });
            if (c.essais >= 5) return Response.json({ error: "Trop d'essais. Demandez un nouveau code." }, { status: 429 });
            if (empreinte(String(corps.code ?? "").trim(), userId) !== c.code_hash) {
              await db.from("codes_email").update({ essais: c.essais + 1 }).eq("user_id", userId);
              return Response.json({ error: "Code incorrect." }, { status: 400 });
            }
            await db.from("profiles").update({ email_verifie: true }).eq("id", userId);
            await db.from("codes_email").delete().eq("user_id", userId);
            return Response.json({ ok: true });
          }
          return Response.json({ error: "Action inconnue." }, { status: 400 });
        } catch (e) {
          console.error("api email code", e);
          return Response.json({ error: "Erreur serveur." }, { status: 500 });
        }
      },
    },
  },
});
