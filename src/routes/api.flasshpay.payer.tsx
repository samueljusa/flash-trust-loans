import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createDirectCollection, listRdcPaymentMethods, type FlasshPayError } from "@/lib/flasshpay";
import { MIN_REPAYMENT_CDF } from "@/lib/loan";

const ALLOWED_PROVIDERS = new Set(["orange", "airtel"]);

export const Route = createFileRoute("/api/flasshpay/payer")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const authHeader = request.headers.get("authorization") ?? "";
          const token = authHeader.replace(/^Bearer\s+/i, "").trim();
          const url = process.env['SUPABASE_URL'] ?? process.env['FLASHPRET_DB_URL'] ?? "";
          const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? "";
          if (!url || !serviceKey) {
            return Response.json({ error: "Configuration serveur incomplète." }, { status: 500 });
          }

          const raw = (await request.json()) as Record<string, unknown>;
          // Accepte les deux formes d'appel (page remboursement : loan_id / phone / network).
          const body = {
            loanId: (raw["loanId"] ?? raw["loan_id"]) as string | undefined,
            amount: raw["amount"] as number | undefined,
            provider: (raw["provider"] ?? raw["network"]) as "orange" | "airtel" | "vodacom" | undefined,
            mobile: (raw["mobile"] ?? raw["phone"]) as string | undefined,
          };

          if (body.provider === "vodacom") {
            return Response.json(
              { error: "Vodacom M-Pesa est bientôt disponible. Utilisez Orange Money ou Airtel Money." },
              { status: 400 },
            );
          }

          const loanId = String(body.loanId ?? "").trim();
          const provider = String(body.provider ?? "").toLowerCase();
          const amount = Math.round(Number(body.amount ?? 0));
          const mobile = String(body.mobile ?? "").trim();

          if (!loanId || !ALLOWED_PROVIDERS.has(provider) || !mobile) {
            return Response.json({ error: "Paramètres invalides." }, { status: 400 });
          }
          if (!(amount >= MIN_REPAYMENT_CDF)) {
            return Response.json(
              { error: `Le montant minimum en RDC est de ${MIN_REPAYMENT_CDF} FC.` },
              { status: 400 },
            );
          }

          const db = createClient(url, serviceKey, { auth: { persistSession: false } });
          if (!token) {
            return Response.json({ error: "Session requise." }, { status: 401 });
          }
          const { data: userRes, error: authErr } = await db.auth.getUser(token);
          if (authErr || !userRes?.user) {
            return Response.json({ error: "Session invalide." }, { status: 401 });
          }
          const user = userRes.user;

          await db.rpc("maj_penalites", { p_user: user.id });
          const { data: loan, error: loanErr } = await db
            .from("loans")
            .select("*")
            .eq("id", loanId)
            .eq("user_id", user.id)
            .maybeSingle();

          if (loanErr || !loan || loan.status !== "decaisse") {
            return Response.json({ error: "Prêt introuvable ou non remboursable." }, { status: 404 });
          }

          // Solde = capital + intérêts + pénalités + frais de dossier (tant qu'ils ne sont pas payés).
          const fraisDossier = loan.fee_paid ? 0 : Number(loan.fee_cdf ?? 0);
          const remaining = Math.max(
            0,
            Number(loan.total_due) + Number(loan.late_fee_amount ?? 0) + fraisDossier - Number(loan.amount_paid ?? 0),
          );
          if (amount > remaining + 1) {
            return Response.json({ error: "Le montant dépasse le solde restant." }, { status: 400 });
          }

          const { data: profile } = await db
            .from("profiles")
            .select("first_name, last_name, email")
            .eq("id", user.id)
            .maybeSingle();

          const fullName = `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() || "Client Flash Pret";

          // On lit toujours le code officiel depuis GET /api/v1/payment-methods?country_code=CD
          const methods = await listRdcPaymentMethods();
          // Recherche par nom (Airtel Congo / Airtel Money, Orange Money / Orange Congo...), puis code tolérant.
          const lire = (m: Record<string, unknown>) => {
            const cands = [m["code"], m["payment_method"], m["value"], m["id"], m["slug"]];
            const v = cands.find((x) => typeof x === "string" && x.trim());
            return typeof v === "string" ? v.trim() : null;
          };
          const correspondances = methods.filter((m) => {
            const r = m as unknown as Record<string, unknown>;
            const hay = `${r["code"] ?? ""} ${r["name"] ?? ""} ${r["label"] ?? ""}`.toLowerCase();
            return hay.includes(provider);
          });
          // Préférences RDC (catalogue) : Airtel Congo avant Airtel Money ; Orange Money avant Orange Congo.
          const PREFERENCES: Record<string, string[]> = {
            airtel: ["airtel congo", "airtel money"],
            orange: ["orange money", "orange congo"],
          };
          const nomDe = (m: unknown) => {
            const r = m as Record<string, unknown>;
            return `${r["name"] ?? ""} ${r["label"] ?? ""}`.toLowerCase();
          };
          const rang = (m: unknown) => {
            const liste = PREFERENCES[provider] ?? [];
            const idx = liste.findIndex((p) => nomDe(m).includes(p));
            return idx === -1 ? liste.length : idx;
          };
          const ordonnees = [...correspondances].sort((a, b) => rang(a) - rang(b));
          const code = ordonnees.map((m) => lire(m as unknown as Record<string, unknown>)).find((c) => !!c) ?? null;
          if (!code) {
            const diag = correspondances.length
              ? `Opérateur ${provider} trouvé mais sans code exploitable (champs : ${Object.keys(correspondances[0] as object).join(", ")}).`
              : `Opérateur ${provider} indisponible actuellement sur flasshpay.`;
            return Response.json({ error: diag }, { status: 503 });
          }
          const matched = { code };

          // Référence unique par tentative (ne jamais réutiliser pour éviter 409)
          const txRef = `FP-REP-${loan.id.slice(0, 8)}-${Date.now()}`;

          const collection = await createDirectCollection({
            amount,
            transaction_id: txRef,
            payment_method: String(matched.code),
            name: fullName,
            mobile,
            email: profile?.email ?? undefined,
            description: `Remboursement prêt ${loan.id.slice(0, 8)}`,
          });

          const { error: repErr } = await db.from("repayments").insert({
            loan_id: loan.id,
            user_id: user.id,
            amount,
            reference: txRef,
            status: "en_attente",
          });
          if (repErr) {
            console.error("enregistrement remboursement échoué", repErr);
            return Response.json({ error: "Paiement lancé mais non enregistré : contactez le support avec la référence " + txRef + "." }, { status: 500 });
          }
          await db.from("notifications").insert({
            user_id: user.id,
            message: `Paiement de ${amount} FC lancé sur votre Mobile Money. Référence ${txRef}. Il sera confirmé après vérification.`,
          });

          return Response.json({
            ok: true,
            reference: txRef,
            status: collection.status ?? "pending",
            payment_method: matched.code,
          });
        } catch (err) {
          const e = err as FlasshPayError;
          const status = e.status && [400, 401, 403, 404, 409, 429, 502, 503].includes(e.status) ? e.status : 500;
          return Response.json({ error: e.message || "Erreur lors du paiement." }, { status });
        }
      },
    },
  },
});
