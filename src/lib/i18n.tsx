import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "fr" | "ln";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "fr", setLang: () => {} });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");
  useEffect(() => {
    const s = localStorage.getItem("fp-lang");
    if (s === "ln" || s === "fr") setLangState(s);
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("fp-lang", l);
  };
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}

/** t("Texte français", "Maloba na lingala") */
export function useT() {
  const { lang } = useContext(Ctx);
  return (fr: string, ln: string) => (lang === "ln" ? ln : fr);
}
