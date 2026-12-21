import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Download, Share, PlusSquare, MoreVertical } from "lucide-react";
import { isIOS, isStandalone } from "@/lib/push";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Bouton « Installer Flash Pret » animé, visible tant que l'app n'est pas installée.
// Android : déclenche l'invite native. iPhone : ouvre le guide « Partager → Sur l'écran d'accueil ».
export function InstallCTA({ compact = false }: { compact?: boolean }) {
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as PromptEvent); };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  const cliquer = async () => {
    if (evt) {
      await evt.prompt();
      await evt.userChoice;
      setEvt(null);
      return;
    }
    setGuide((v) => !v);
  };

  const ios = isIOS();
  const cls = compact
    ? "inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1f5eff] px-3.5 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(31,94,255,0.8)]"
    : "flex w-full items-center justify-center gap-2 rounded-full bg-[#1f5eff] px-5 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(31,94,255,0.7)]";

  return (
    <div className={compact ? "" : "w-full"}>
      <motion.button
        type="button"
        onClick={cliquer}
        aria-label="Installer Flash Pret"
        animate={{ scale: [1, 1.04, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        className={cls}
      >
        <Download className={compact ? "h-4 w-4" : "h-5 w-5"} />
        Installer Flash Pret
      </motion.button>

      {guide && (
        <div className="mt-3 space-y-3 rounded-2xl border bg-white/90 p-4 text-sm text-slate-700 shadow-sm">
          {ios ? (
            <>
              <p className="font-semibold text-slate-900">Sur iPhone (Safari) :</p>
              <p className="flex items-center gap-2"><Share className="h-4 w-4 shrink-0" /> Touchez le bouton Partager.</p>
              <p className="flex items-center gap-2"><PlusSquare className="h-4 w-4 shrink-0" /> Choisissez « Sur l'écran d'accueil », puis « Ajouter ».</p>
            </>
          ) : (
            <>
              <p className="font-semibold text-slate-900">Sur Android (Chrome) :</p>
              <p className="flex items-center gap-2"><MoreVertical className="h-4 w-4 shrink-0" /> Touchez les 3 points, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
