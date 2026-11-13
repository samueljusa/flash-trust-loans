import { useEffect, useRef, useState } from "react";
import { Camera, Check, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

type Props = {
  facing: "environment" | "user";
  title: string;
  onCapture: (file: File) => void;
  onClose: () => void;
};

/** Caméra intégrée à l'application : la personne reste sur la page, sans quitter le site. */
export function CameraCapture({ facing, title, onCapture, onClose }: Props) {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ url: string; blob: Blob } | null>(null);

  useEffect(() => {
    let alive = true;
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
      setError(t("Caméra non disponible sur cet appareil. Choisissez une photo.", "Kamera ezali te. Fungola foto."));
      return;
    }
    media.getUserMedia({ video: { facingMode: facing }, audio: false })
      .then((s) => {
        if (!alive) { s.getTracks().forEach((x) => x.stop()); return; }
        streamRef.current = s;
        if (videoRef.current) { videoRef.current.srcObject = s; void videoRef.current.play().catch(() => {}); }
      })
      .catch(() => {
        if (alive) setError(t("Autorisez la caméra dans les réglages du navigateur, ou choisissez une photo.", "Pesa kamera permission, to fungola foto."));
      });
    return () => {
      alive = false;
      streamRef.current?.getTracks().forEach((x) => x.stop());
    };
    // La caméra ne doit être démarrée qu'une fois par ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing]);

  const take = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    if (facing === "user") { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(v, 0, 0);
    c.toBlob((blob) => {
      if (!blob) return;
      if (preview) URL.revokeObjectURL(preview.url);
      setPreview({ url: URL.createObjectURL(blob), blob });
    }, "image/jpeg", 0.9);
  };

  const retake = () => {
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  const use = () => {
    if (!preview) return;
    onCapture(new File([preview.blob], `${facing}-${Date.now()}.jpg`, { type: "image/jpeg" }));
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink text-ink-foreground">
      <div className="flex items-center justify-between px-4 py-3">
        <p className="font-semibold">{title}</p>
        <button type="button" onClick={onClose} aria-label={t("Fermer", "Kokima")} className="rounded-full p-2 hover:bg-ink-foreground/10">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4">
        {error ? (
          <p className="max-w-sm text-center text-sm text-ink-muted">{error}</p>
        ) : preview ? (
          <img src={preview.url} alt={title} className="max-h-full max-w-full rounded-3xl object-contain" />
        ) : (
          <>
            <video ref={videoRef} playsInline muted className={`max-h-full max-w-full rounded-3xl object-cover ${facing === "user" ? "-scale-x-100" : ""}`} />
            {facing === "environment" && <div className="pointer-events-none absolute inset-8 rounded-3xl border-2 border-dashed border-ink-foreground/50" />}
          </>
        )}
      </div>

      <div className="flex items-center justify-center gap-3 px-4 py-6">
        {error ? (
          <Button variant="secondary" onClick={onClose}>{t("Choisir une photo", "Fungola foto")}</Button>
        ) : preview ? (
          <>
            <Button variant="outline" onClick={retake}><RotateCcw />{t("Reprendre", "Kozonga")}</Button>
            <Button onClick={use}><Check />{t("Utiliser cette photo", "Salela foto oyo")}</Button>
          </>
        ) : (
          <button type="button" onClick={take} aria-label={t("Prendre la photo", "Pesa foto")}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-ink-foreground text-ink transition active:scale-95">
            <Camera className="h-7 w-7" />
          </button>
        )}
      </div>
    </div>
  );
}
