/**
 * Analyse anti-fraude côté serveur (IP, multi-comptes, vitesse de saisie, e-mail jetable).
 * À appeler depuis les routes API TanStack Start avant validation KYC ou décaissement.
 */
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "yopmail.com", "tempmail.com", "temp-mail.org",
  "guerrillamail.com", "10minutemail.com", "trashmail.com", "sharklasers.com",
]);

export interface FraudInput {
  ip: string;
  email: string;
  phone: string;
  durationSec: number;
  pasteCount?: number;
  existingIpsWithActiveAccount?: string[];
  existingPhones?: string[];
}

export interface FraudResult {
  score: number; // 0 = fiable, 100 = risque maximal
  level: "fiable" | "a_verifier" | "risque_eleve";
  autoReject: boolean;
  reasons: string[];
}

export function evaluateFraudRisk(input: FraudInput): FraudResult {
  const reasons: string[] = [];
  let score = 0;

  const ip = (input.ip || "").trim();
  if (ip && input.existingIpsWithActiveAccount?.includes(ip)) {
    score += 65;
    reasons.push("Même adresse IP déjà utilisée par un autre compte actif");
  }

  const phone = (input.phone || "").replace(/\D/g, "");
  if (phone && input.existingPhones?.includes(phone)) {
    score += 70;
    reasons.push("Numéro Mobile Money déjà associé à un autre compte");
  }

  const domain = (input.email || "").split("@")[1]?.toLowerCase() ?? "";
  if (domain && DISPOSABLE_DOMAINS.has(domain)) {
    score += 45;
    reasons.push("Adresse e-mail jetable détectée");
  }

  if (input.durationSec > 0 && input.durationSec < 10) {
    score += 30;
    reasons.push(`Soumission anormalement rapide (${input.durationSec} s)`);
  }

  if ((input.pasteCount ?? 0) >= 3) {
    score += 20;
    reasons.push("Multiples copier-coller détectés dans le formulaire");
  }

  const capped = Math.min(100, score);
  const level = capped >= 60 ? "risque_eleve" : capped >= 30 ? "a_verifier" : "fiable";
  const autoReject = capped >= 65;

  return { score: capped, level, autoReject, reasons };
}

export function getClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "unknown";
  return "unknown";
}
