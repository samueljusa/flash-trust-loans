import { useRef, useState, type ReactNode } from "react";

// Bouton « maintenir pour confirmer » : la barre se remplit pendant l'appui, puis valide le formulaire.
// Relâcher avant la fin annule l'action.
export function HoldButton({
  children,
  disabled,
  duree = 900,
  className = "",
}: {
  children: ReactNode;
  disabled?: boolean;
  duree?: number;
  className?: string;
}) {
  const [progres, setProgres] = useState(0);
  const timer = useRef<number | null>(null);
  const debut = useRef(0);
  const btn = useRef<HTMLButtonElement | null>(null);

  const arreter = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    setProgres(0);
  };

  const demarrer = () => {
    if (disabled) return;
    debut.current = Date.now();
    timer.current = window.setInterval(() => {
      const p = Math.min(100, ((Date.now() - debut.current) / duree) * 100);
      setProgres(p);
      if (p >= 100) {
        arreter();
        btn.current?.closest("form")?.requestSubmit();
      }
    }, 16);
  };

  return (
    <button
      ref={btn}
      type="button"
      disabled={disabled}
      onPointerDown={demarrer}
      onPointerUp={arreter}
      onPointerLeave={arreter}
      onPointerCancel={arreter}
      className={`relative overflow-hidden select-none touch-manipulation ${className}`}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-white/25 pointer-events-none"
        style={{ width: `${progres}%` }}
      />
      <span className="relative inline-flex items-center justify-center gap-2 w-full">{children}</span>
    </button>
  );
}
