import { createFileRoute } from "@tanstack/react-router";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { smsPret, suivreSms } from "@/lib/sms";
import { envoyerSmsAuxNumeros } from "@/lib/sms-envoi";
import { SMS_MAX, smsSimple } from "@/lib/sms-textes";
import { normaliserRdc, numerosDuClient } from "@/lib/numeros";

// SMS écrit par l'administrateur depuis son bureau, à un client à la fois.
// GET : le service SMS est-il configuré ? Avec ?suivi=<id> : le SMS est-il arrivé ? POST : envoi. Les numéros doivent appartenir au client choisi.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function admin(request: Request): Promise<SupabaseClient | Response> {
  const url = process.env["SUPABASE_URL"] ?? process.env["FLASHPRET_DB_URL"] ?? "";
  const cle = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
  const jeton = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!url || !cle || !jeton) return Response.json({ error: "Non autorisé." }, { status: 401 });
  const db = createClient(url, cle, { auth: { persistSession: false } });
  const { data: u } = await db.auth.getUser(jeton);
  if (!u?.user) return Response.json({ error: "Non autorisé." }, { status: 401 });
  const { data: role } = await db.from("user_roles").select("role").eq("user_id", u.user.id).eq("role", "admin").maybeSingle();
  return role ? db : Response.json({ error: "Réservé à l'administrateur." }, { status: 403 });
}

export const Route = createFileRoute("/api/sms/envoyer")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const db = await admin(request);
        if (db instanceof Response) return db;
        const suivi = new URL(request.url).searchParams.get("suivi");
        if (!suivi) return Response.json({ pret: smsPret() });
        if (!UUID.test(suivi)) return Response.json({ error: "Demande invalide." }, { status: 400 });
        const { data: ligne } = await db.from("sms_envois").select("detail").eq("id", suivi).maybeSingle();
        const id = /^id:([^|]+)/.exec(ligne?.detail ?? "")?.[1];
        if (!id) return Response.json({ error: "Pas de numéro de suivi pour ce SMS." }, { status: 404 });
        const livraison = await suivreSms(id);
        if (!livraison) return Response.json({ error: "Le service SMS ne donne pas encore de réponse. Réessayez dans quelques minutes." }, { status: 502 });
        const detail = `id:${id}|${livraison.etat}|${livraison.code}`;
        await db.from("sms_envois").update({ detail }).eq("id", suivi);
        return Response.json({ detail });
      },
      POST: async ({ request }) => {
        try {
          const db = await admin(request);
          if (db instanceof Response) return db;
          const c = (await request.json().catch(() => ({}))) as { id?: string; userId?: string; pretId?: string | null; numeros?: unknown; texte?: string };
          if (!UUID.test(c.id ?? "") || !UUID.test(c.userId ?? "") || (c.pretId && !UUID.test(c.pretId))) return Response.json({ error: "Demande invalide." }, { status: 400 });
          const texte = smsSimple(String(c.texte ?? "")).trim();
          if (texte.length < 5) return Response.json({ error: "Écrivez un message." }, { status: 400 });
          if (texte.length > SMS_MAX) return Response.json({ error: `Message trop long : ${SMS_MAX} caractères au maximum.` }, { status: 400 });

          const { data: p } = await db.from("profiles").select("*").eq("id", c.userId!).maybeSingle();
          if (!p) return Response.json({ error: "Client introuvable." }, { status: 404 });
          const { data: prets } = await db.from("loans").select("*").eq("user_id", c.userId!);
          if (c.pretId && !prets?.some((l) => l.id === c.pretId)) return Response.json({ error: "Ce prêt n'est pas à ce client." }, { status: 400 });
          const numeros = [...new Set((Array.isArray(c.numeros) ? c.numeros : []).map((n) => normaliserRdc(String(n))))].filter((n): n is string => !!n).slice(0, 2);
          const connus = [...numerosDuClient(p), ...(prets ?? []).map((l) => normaliserRdc(l.payout_number))];
          if (!numeros.length || numeros.some((n) => !connus.includes(n))) return Response.json({ error: "Ce numéro n'est pas dans le dossier du client." }, { status: 400 });

          // L'identifiant vient de la fenêtre ouverte : deux touches sur « Envoyer » ne donnent qu'un SMS.
          const sms = await envoyerSmsAuxNumeros(db, { cle: `manuel:${c.id}`, userId: c.userId!, pretId: c.pretId ?? null, type: "rappel", texte }, numeros);
          return Response.json({ sms });
        } catch (e) {
          console.error("[sms] envoi manuel", e instanceof Error ? e.message : "erreur");
          return Response.json({ error: "Erreur serveur." }, { status: 500 });
        }
      },
    },
  },
});
