import crypto from "node:crypto";

const BASE_URL = "https://flasshpay.my/api/v1";

/**
 * Une seule variable d'environnement pour la clé API dans tout le projet : FLASHPAY_KEY.
 * Ne jamais exposer côté client / navigateur.
 */
function getApiKey(): string {
  const key = (process.env['FLASHPAY_KEY'] ?? "").trim();
  if (!key) {
    throw new Error("Variable FLASHPAY_KEY manquante côté serveur.");
  }
  return key;
}

export type FlasshPayMethod = {
  code: string;
  name?: string;
  label?: string;
  [k: string]: unknown;
};

export type DirectCollectionInput = {
  amount: number;
  transaction_id: string;
  payment_method: string;
  name: string;
  mobile: string;
  description?: string;
  email?: string;
};

export type FlasshPayError = Error & { status?: number };

async function fpFetch(path: string, init: RequestInit = {}) {
  const key = getApiKey();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "X-FlashPay-Key": key,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text };
  }

  if (!res.ok) {
    const msg =
      typeof json["message"] === "string" && json["message"]
        ? json["message"]
        : `Erreur flasshpay (${res.status})`;
    const err: FlasshPayError = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return json;
}

/** Récupère les codes payment_method officiels pour la RDC (country_code = "CD"). */
export async function listRdcPaymentMethods(): Promise<FlasshPayMethod[]> {
  const res = await fpFetch("/payment-methods?country_code=CD", { method: "GET" });
  const data = (res["data"] ?? res["payment_methods"] ?? res) as unknown;
  if (Array.isArray(data)) return data as FlasshPayMethod[];
  return [];
}

/**
 * Crée une collecte directe mobile money (RDC) sans redirection hosted.
 * Le client valide directement sur son téléphone (Orange Money / Airtel Money).
 */
export async function createDirectCollection(input: DirectCollectionInput) {
  if (!(input.amount >= 800)) {
    const err: FlasshPayError = new Error("Le montant minimum en RDC est de 800 FC.");
    err.status = 400;
    throw err;
  }
  const res = await fpFetch("/collections", {
    method: "POST",
    body: JSON.stringify({
      country_code: "CD",
      amount: Math.round(input.amount),
      transaction_id: input.transaction_id,
      payment_method: input.payment_method,
      name: input.name,
      mobile: input.mobile,
      ...(input.description ? { description: input.description } : {}),
      ...(input.email ? { email: input.email } : {}),
      // Frais Flash Pay et opérateur à la charge du marchand : le client paie exactement le montant demandé.
      // (docs.flasshpay.my/integration/frais : pass_digital_charge=false déduit les frais du montant reçu.)
      pass_digital_charge: false,
    }),
  });
  return (res["data"] ?? res) as {
    transaction_id?: string;
    status?: string;
    platform_fee?: number;
    net_payable?: number;
    [k: string]: unknown;
  };
}

/** Vérifie le statut réel d'une collecte (votre référence ou identifiant FP-…). */
export async function getCollectionStatus(referenceOrFpId: string) {
  const res = await fpFetch(`/collections/${encodeURIComponent(referenceOrFpId)}`, {
    method: "GET",
  });
  return (res["data"] ?? res) as {
    transaction_id?: string; // Identifiant FP-… retourné par GET statut
    status?: "pending" | "successful" | "failed" | "cancelled" | "expired";
    amount?: number;
    currency_code?: string;
    country_code?: string;
    payment_method?: string;
    [k: string]: unknown;
  };
}

/**
 * Vérification HMAC-SHA256 sur le corps brut avant parsing JSON.
 * Tolérance d'horodatage : 300 secondes.
 */
export function verifyFlasshpaySignature(
  rawBody: string,
  timestamp: string | null,
  signature: string | null,
  secret: string,
): boolean {
  if (!timestamp || !signature || !secret) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 300) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
