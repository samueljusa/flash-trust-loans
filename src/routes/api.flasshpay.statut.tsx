import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { getCollectionStatus, type FlasshPayError } from "@/lib/flasshpay";

export const Route = createFileRoute("/api/flasshpay/statut")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const reqUrl = new URL(request.url);
          const ref = (reqUrl.searchParams.get("ref") ?? "").trim();
          if (!ref) {
            return Response.json({ error: "Paramètre ref requis." }, { status: 400 });
          }

          const data = await getCollectionStatus(ref);
          const status = data.status ?? "pending";

          if (status === "successful") {
            const url = process.env['SUPABASE_URL'] ?? process.env['FLASHPRET_DB_URL'] ?? "";
            const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? "";
            if (url && serviceKey) {
              const db = createClient(url, serviceKey, { auth: { persistSession: false } });
              await db.rpc("confirm_flasshpay_repayment", {
                p_reference: ref,
                p_flashpay_id: data.transaction_id ?? null,
              });
            }
          }

          return Response.json({
            reference: ref,
            flashpay_transaction_id: data.transaction_id ?? null,
            status,
          });
        } catch (err) {
          const e = err as FlasshPayError;
          return Response.json(
            { error: e.message || "Erreur lors de la vérification." },
            { status: e.status ?? 500 },
          );
        }
      },
    },
  },
});
