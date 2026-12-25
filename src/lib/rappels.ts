const CLE = "fp-rappels";
const HEURE = 3_600_000;

/** Lance les rappels en arrière-plan après l'ouverture du site, au plus une fois par heure et par appareil. */
export function lancerRappels(): void {
  try {
    if (Date.now() - Number(localStorage.getItem(CLE) ?? 0) < HEURE) return;
    localStorage.setItem(CLE, String(Date.now()));
  } catch { /* stockage indisponible : la base limite de toute façon à un passage par heure */ }
  fetch("/api/rappels", { method: "POST", keepalive: true }).catch(() => {});
}
