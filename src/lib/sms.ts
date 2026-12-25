// Envoi d'un SMS par wsms.tech (POST /api/v2/SendSMS). Seul fichier qui connaît le prestataire. Côté serveur uniquement.
// envoye : accepté. refuse : refus clair, rien n'est parti. inconnu : pas de réponse nette, le SMS est peut-être parti
// (il n'est donc jamais renvoyé tout seul).
export type ResultatSms = { statut: "envoye" | "refuse" | "inconnu"; detail: string };

const config = () => ({
  url: (process.env["SMS_API_URL"] ?? "").trim().replace(/\/+$/, ""),
  clientId: (process.env["SMS_CLIENT_ID"] ?? "").trim(),
  cle: (process.env["SMS_API_KEY"] ?? "").trim(),
  expediteur: (process.env["SMS_SENDER"] ?? "").trim(),
});

/** https obligatoire : la clé et les numéros des clients ne circulent jamais en clair. */
export function smsPret(): boolean {
  const c = config();
  return c.url.startsWith("https://") && !!c.clientId && !!c.cle && !!c.expediteur;
}

const lire = (o: unknown, nom: string): unknown =>
  o && typeof o === "object" ? Object.entries(o).find(([k]) => k.toLowerCase() === nom)?.[1] : undefined;

export async function envoyerSms(numero: string, texte: string): Promise<ResultatSms> {
  if (!smsPret()) return { statut: "refuse", detail: "Service SMS non configuré." };
  const c = config();
  try {
    const r = await fetch(`${c.url}/api/v2/SendSMS`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ SenderId: c.expediteur, Is_Unicode: false, Is_Flash: false, Message: texte, MobileNumbers: numero, ApiKey: c.cle, ClientId: c.clientId }),
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    const json: unknown = await r.json().catch(() => null);
    const code = lire(json, "errorcode");
    const data = lire(json, "data");
    const ligne = Array.isArray(data) ? data[0] : data;
    const codeLigne = lire(ligne, "messageerrorcode");
    const detail = String(lire(ligne, "messageerrordescription") ?? lire(json, "errordescription") ?? `réponse ${r.status}`).slice(0, 200);
    const mauvais = (x: unknown) => x !== undefined && x !== null && Number(x) !== 0;
    if (r.ok && code !== undefined && !mauvais(code) && !mauvais(codeLigne)) return { statut: "envoye", detail };
    console.error("[sms]", r.status, detail);
    return { statut: (r.status >= 400 && r.status < 500) || mauvais(code) || mauvais(codeLigne) ? "refuse" : "inconnu", detail };
  } catch (e) {
    console.error("[sms] réseau", e instanceof Error ? e.name : "erreur");
    return { statut: "inconnu", detail: "Le service SMS n'a pas répondu." };
  }
}
