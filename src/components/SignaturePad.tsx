import { useEffect, useRef } from "react";
import { RotateCcw } from "lucide-react";
import { useT } from "@/lib/i18n";

type Props = { onChange: (blob: Blob | null) => void };

/** Zone de signature tracée au doigt ou à la souris. Renvoie une image PNG. */
export function SignaturePad({ onChange }: Props) {
  const t = useT();
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const inked = useRef(false);

  const setup = () => {
    const c = ref.current;
    if (!c) return;
    const ratio = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * ratio;
    c.height = h * ratio;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111";
  };

  useEffect(() => { setup(); }, []);

  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    drawing.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = pos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = pos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    inked.current = true;
  };

  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (!inked.current || !ref.current) { onChange(null); return; }
    ref.current.toBlob((b) => onChange(b), "image/png");
  };

  const clear = () => {
    const c = ref.current;
    if (!c) return;
    c.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    inked.current = false;
    onChange(null);
  };

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl border bg-card">
        <canvas
          ref={ref}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={up}
          className="block h-40 w-full touch-none cursor-crosshair"
          aria-label={t("Zone de signature", "Esika ya kobota nkombo")}
        />
        <div className="pointer-events-none absolute inset-x-6 bottom-6 border-b border-dashed border-muted-foreground/40" />
        <button type="button" onClick={clear} className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
          <RotateCcw className="h-3 w-3" />{t("Effacer", "Longola")}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{t("Signez avec votre doigt ou la souris, dans le cadre.", "Kobota na monwa to souris.")}</p>
    </div>
  );
}
