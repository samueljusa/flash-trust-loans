import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { verifyFlasshpaySignature } from "@/lib/flasshpay";

export const Route = createFileRoute("/api/flasshpay/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = (process.env['FLASHPAY_WEBHOOK_SECRET'] ?? "").trim();
        if (!secret) {
          return new Response("FLASHPAY_WEBHOOK_SECRET manquant", { status: 500 });
        }

        // 1. Lire le corps brut AVANT de parser le JSON
        const rawBody = await request.text();
        const timestamp = request.headers.get("X-FlashPay-Timestamp");
        const signature = request.headers.get("X-FlashPay-Signature");

        if (!verifyFlasshpaySignature(rawBody, timestamp, signature, secret)) {
          return new Response("Signature invalide", { status: 401 });
        }

        let payload: {
          event?: string;
          data?: {
            transaction_id?: string;          // NOTRE référence (ex. FP-REP-...)
            flashpay_transaction_id?: string; // Identifiant FP-…
            status?: string;
            amount?: number;
          };
        };

        try {
          payload = JSON.parse(rawBody);
        } catch {
          return new Response("JSON invalide", { status: 400 });
        }

        if (payload.event === "transaction.successful" && payload.data?.status === "successful") {
          const ref = payload.data.transaction_id;
          const fpId = payload.data.flashpay_transaction_id ?? null;

          const url = process.env['SUPABASE_URL'] ?? process.env['FLASHPRET_DB_URL'] ?? "";
          const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? "";
          if (ref && url && serviceKey) {
            const db = createClient(url, serviceKey, { auth: { persistSession: false } });
            await db.rpc("confirm_flasshpay_repayment", {
              p_reference: ref,
              p_flashpay_id: fpId,
            });
          }
        }

        // 2. Répondre 200 dès validation
        return Response.json({ received: true });
      },
    },
  },
});
