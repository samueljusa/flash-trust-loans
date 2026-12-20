// Envoi d'e-mails via Brevo (clé BREVO_API_KEY, expéditeur EMAIL_FROM : une adresse du domaine vérifié).
// Ne lève jamais d'erreur : un e-mail raté ne bloque pas l'action de l'administrateur.
export async function envoyerEmail(a: string, sujet: string, html: string): Promise<boolean> {
  const cle = process.env["BREVO_API_KEY"];
  const expediteur = process.env["EMAIL_FROM"];
  if (!cle || !expediteur || !a) return false;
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
    if (!r.ok) console.error("e-mail Flash Pret échoué", r.status, await r.text());
    return r.ok;
  } catch (e) {
    console.error("e-mail Flash Pret : erreur réseau", e);
    return false;
  }
}
