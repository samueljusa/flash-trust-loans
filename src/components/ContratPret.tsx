import { clausesContrat, CONTRACT_TITLE, type TermesPret } from "@/lib/contract";

/** Texte complet du contrat, avec les chiffres du prêt. */
export function ContratPret({ termes, version }: { termes: TermesPret; version: string }) {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-slate-700">
      <div>
        <p className="text-base font-extrabold text-slate-900">{CONTRACT_TITLE}</p>
        <p className="text-xs text-slate-500">Version {version}</p>
      </div>
      {clausesContrat(termes).map((c) => (
        <section key={c.titre}>
          <h3 className="font-bold text-slate-900">{c.titre}</h3>
          {c.texte.map((t) => <p key={t} className="mt-1">{t}</p>)}
        </section>
      ))}
    </div>
  );
}
