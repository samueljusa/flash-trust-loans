import { useEffect, useState } from "react";
import { BellRing, Share, PlusSquare, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { enablePush, isIOS, isStandalone, pushSupported, VAPID_PUBLIC_KEY } from "@/lib/push";
import { errMsg } from "@/lib/db";

/** Bloque la demande de prêt tant que les notifications ne sont pas activées sur cet appareil. */
export function PushGate({ userId, onEnabled }: { userId: string; onEnabled: () => void }) {
  const [busy, setBusy] = useState(false);
  const ios = isIOS();
  const standalone = isStandalone();
  // Sur iPhone, les notifications ne marchent que depuis l'écran d'accueil.
  const needsHomeScreen = ios && !standalone;
  const browserUnsupported = !pushSupported();
  const keyMissing = !VAPID_PUBLIC_KEY;

  const activate = async () => {
    setBusy(true);
    try {
      await enablePush(userId);
      toast.success("Notifications activées.");
      onEnabled();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const [plateforme, setPlateforme] = useState<"android" | "ios">(ios ? "ios" : "android");
  const dejaActivees = typeof Notification !== "undefined" && Notification.permission === "granted";

  useEffect(() => {
    if (dejaActivees) onEnabled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (dejaActivees) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border bg-card p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <p className="mt-3 font-semibold text-slate-900">Notifications déjà activées sur cet appareil</p>
        <p className="mt-1 text-sm text-muted-foreground">Vous pouvez continuer.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl rounded-3xl border bg-card p-6 sm:p-8">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><BellRing className="h-6 w-6" /></div>
      <h2 className="text-xl font-semibold tracking-tight">Activez les notifications</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Pour demander un prêt, vous devez accepter les notifications. Nous les utilisons uniquement pour vos rappels d'échéance
        et la confirmation des versements. Aucune publicité.
      </p>

      <div className="mt-6 grid grid-cols-2 rounded-full bg-secondary p-1 text-sm font-semibold" role="tablist">
        {([["android", "Android"], ["ios", "iPhone (iOS)"]] as const).map(([v, label]) => (
          <button key={v} type="button" role="tab" aria-selected={plateforme === v} onClick={() => setPlateforme(v)}
            className={`rounded-full py-2 transition ${plateforme === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}>
            {label}
          </button>
        ))}
      </div>

      <p className="mt-4 rounded-2xl border p-4 text-sm text-muted-foreground">
        {plateforme === "android" ? (
          <>Sur Android : appuyez sur <b className="text-foreground">Activer</b> ci-dessous puis choisissez <b className="text-foreground">Autoriser</b> dans Chrome.</>
        ) : (
          <>Sur iPhone : ajoutez d'abord Flash Pret à l'écran d'accueil, ouvrez-la depuis l'icône, puis appuyez sur <b className="text-foreground">Activer</b>.</>
        )}
      </p>

      {plateforme === "ios" && needsHomeScreen ? (
        <IosGuide />
      ) : browserUnsupported ? (
        <p className="mt-6 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
          Ce navigateur ne permet pas les notifications. Essayez avec Chrome sur Android, ou ajoutez le site à votre écran d'accueil.
        </p>
      ) : keyMissing ? (
        <p className="mt-6 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
          Les notifications ne sont pas encore configurées sur le site (clé publique absente). Contactez le support.
        </p>
      ) : (
        <div className="mt-6">
          <Button className="w-full rounded-full" size="lg" disabled={busy} onClick={activate}>
            <CheckCircle2 />{busy ? "Activation…" : "Activer les notifications"}
          </Button>
        </div>
      )}
    </div>
  );
}

function IosGuide() {
  const steps = [
    { icon: Share, title: "Touchez le bouton Partager", text: "En bas de Safari, l'icône carrée avec une flèche vers le haut." },
    { icon: PlusSquare, title: "Choisissez « Sur l'écran d'accueil »", text: "Faites défiler la liste si nécessaire, puis touchez « Ajouter »." },
    { icon: BellRing, title: "Ouvrez Flash Pret depuis l'icône", text: "Fermez Safari et ouvrez l'application depuis votre écran d'accueil." },
    { icon: CheckCircle2, title: "Revenez ici et activez", text: "Autorisez les notifications quand iPhone vous le demande." },
  ];
  return (
    <div className="mt-6 space-y-4">
      <p className="rounded-2xl bg-secondary/60 p-4 text-sm">
        Sur iPhone, les notifications ne fonctionnent que si le site est installé sur l'écran d'accueil. Suivez ces étapes (iOS 16.4 ou plus récent) :
      </p>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-2xl border p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span>
            <div>
              <p className="font-semibold">{s.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
