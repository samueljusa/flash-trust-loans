import { isStandalone } from "@/lib/push";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Capturé dès le chargement de la page (avant le montage React), sinon l'événement peut être perdu.
let deferred: PromptEvent | null = null;
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    prevenir();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    prevenir();
  });
}

export function abonnerInstallation(f: () => void): () => void {
  abonnes.add(f);
  return () => { abonnes.delete(f); };
}

export function invitationDisponible(): boolean {
  return deferred !== null;
}

// Lance l'installation native (Android). Retourne true si l'utilisateur accepte.
export async function lancerInstallation(): Promise<boolean> {
  if (!deferred) return false;
  const evt = deferred;
  await evt.prompt();
  const choix = await evt.userChoice;
  deferred = null;
  prevenir();
  return choix.outcome === "accepted";
}

// Vrai si l'app est déjà installée : ouverte en mode application, ou détectée par Chrome.
export async function appDejaInstallee(): Promise<boolean> {
  if (isStandalone()) return true;
  const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
  try {
    const apps = await nav.getInstalledRelatedApps?.();
    return !!apps && apps.length > 0;
  } catch {
    return false;
  }
}
