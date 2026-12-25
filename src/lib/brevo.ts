// Envoi d'e-mails via Brevo (clé BREVO_API_KEY, expéditeur EMAIL_FROM : une adresse du domaine vérifié).
// Ne lève jamais d'erreur : un e-mail raté ne bloque pas l'action de l'administrateur.
export async function envoyerEmail(a: string, sujet: string, html: string): Promise<boolean> {
  return (await envoyerEmailDetail(a, sujet, html)) === null;
}

/** Null si Brevo a accepté l'e-mail, sinon la raison, à montrer à l'administrateur. */
export async function envoyerEmailDetail(a: string, sujet: string, html: string): Promise<string | null> {
  const cle = process.env["BREVO_API_KEY"];
  const expediteur = process.env["EMAIL_FROM"];
  if (!a) return "ce client n'a pas d'adresse e-mail";
  if (!cle || !expediteur) return "BREVO_API_KEY ou EMAIL_FROM manque dans Vercel";
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": cle, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { email: expediteur, name: "Flash Pret" },
        to: [{ email: a }],
        subject: sujet,
        htmlContent: html,
      }),
    });
    if (r.ok) return null;
    const detail = await r.text();
    console.error("e-mail Flash Pret échoué", r.status, detail);
    let motif = `erreur ${r.status}`;
    try { motif = String((JSON.parse(detail) as { message?: unknown }).message ?? motif).slice(0, 150); } catch { /* réponse sans JSON */ }
    return `Brevo a refusé (${motif})`;
  } catch (e) {
    console.error("e-mail Flash Pret : erreur réseau", e);
    return "Brevo ne répond pas";
  }
}
