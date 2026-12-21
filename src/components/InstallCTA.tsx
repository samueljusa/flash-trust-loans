import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Download, Share, PlusSquare, MoreVertical, CheckCircle2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { isIOS, isStandalone } from "@/lib/push";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Bouton « Installer Flash Pret ».
// Android : l'invite d'installation se lance directement, sans consigne.
// iPhone : iOS n'autorise pas l'installation par bouton ; une feuille guide l'utilisateur pas à pas.
export function InstallCTA({ compact = false }: { compact?: boolean }) {
  const [evt, setEvt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [guide, setGuide] = useState(false);
  const ios = isIOS();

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
    if (!ios && evt) {
      await evt.prompt();
      const choix = await evt.userChoice;
      if (choix.outcome === "accepted") setInstalled(true);
      setEvt(null);
      return;
    }
    setGuide(true);
  };

  const cls = compact
    ? "inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1f5eff] px-3.5 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(31,94,255,0.8)]"
    : "flex w-full items-center justify-center gap-2 rounded-full bg-[#1f5eff] px-5 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(31,94,255,0.7)]";

  return (
    <>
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

      <Sheet open={guide} onOpenChange={setGuide}>
        <SheetContent side="bottom" className="rounded-t-[30px] border-0 bg-white/95 px-5 pb-8 backdrop-blur-2xl">
          <SheetHeader>
            <SheetTitle className="text-lg font-extrabold text-slate-900">{ios ? "Installer sur iPhone" : "Installer Flash Pret"}</SheetTitle>
          </SheetHeader>
          {ios ? (
            <ol className="mt-4 space-y-3">
              {[
                { icon: Share, t: "Ouvrez le site dans Safari", d: "L'installation ne fonctionne que depuis Safari." },
                { icon: Share, t: "Touchez le bouton Partager", d: "L'icône carrée avec une flèche vers le haut, en bas de l'écran." },
                { icon: PlusSquare, t: "Choisissez « Sur l'écran d'accueil »", d: "Faites défiler la liste si nécessaire, puis touchez « Ajouter »." },
                { icon: CheckCircle2, t: "Ouvrez Flash Pret depuis l'icône", d: "Puis activez les notifications quand iPhone vous le demande." },
              ].map((s, i) => (
                <motion.li key={s.t} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="flex gap-3 rounded-2xl border p-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1f5eff] text-xs font-bold text-white">{i + 1}</span>
                  <div>
                    <p className="font-semibold text-slate-900">{s.t}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{s.d}</p>
                  </div>
                </motion.li>
              ))}
            </ol>
          ) : (
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <p className="flex items-center gap-2"><MoreVertical className="h-4 w-4 shrink-0" /> Touchez les 3 points du navigateur.</p>
              <p className="flex items-center gap-2"><Download className="h-4 w-4 shrink-0" /> Choisissez « Installer l'application ».</p>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
