import { useRef, type ReactNode } from "react";

// Enveloppe qui attire légèrement le bouton vers le curseur (effet magnétique).
export function Magnetic({ children, force = 0.25 }: { children: ReactNode; force?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className="inline-block transition-transform duration-200 ease-out"
      onPointerMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r || !ref.current) return;
        const x = (e.clientX - (r.left + r.width / 2)) * force;
        const y = (e.clientY - (r.top + r.height / 2)) * force;
        ref.current.style.transform = `translate(${x}px, ${y}px)`;
      }}
      onPointerLeave={() => { if (ref.current) ref.current.style.transform = "translate(0,0)"; }}
    >
      {children}
    </div>
  );
}
