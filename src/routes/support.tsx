import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { MessageCircle, Globe, ChevronLeft, Send } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getDb, errMsg } from "@/lib/db";
import { useAuth } from "@/lib/auth";
import { SUPPORT_WHATSAPP } from "@/lib/support";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/support")({
  head: () => seo("Support — Flash Pret", "Contactez le support par WhatsApp ou par le formulaire du site."),
  component: () => <AppShell auth><Support /></AppShell>,
});

function Support() {
  const { user } = useAuth();
  const [canal, setCanal] = useState<null | "site">(null);
  const [sujet, setSujet] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      const db = await getDb();
      const { error } = await db.from("support_messages").insert({ auteur_id: user.id, sujet: sujet.trim(), message: message.trim() });
      if (error) throw error;
      setSujet(""); setMessage(""); setCanal(null);
      toast.success("Message envoyé au support.");
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const carte = "flex w-full items-center gap-4 rounded-[28px] border border-white/85 bg-white/85 p-5 text-left shadow-[0_18px_40px_-24px_rgba(15,23,42,0.25)] backdrop-blur-xl transition active:scale-[0.99]";

  return (
    <div className="mx-auto max-w-md pb-32">
      <Link to="/profil" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-slate-600"><ChevronLeft className="h-4 w-4" />Profil</Link>
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-extrabold text-slate-900">Support</motion.h1>
      <p className="mt-1 text-sm text-slate-600">Comment voulez-vous nous écrire ?</p>

      <AnimatePresence mode="wait">
        {canal === null ? (
          <motion.div key="choix" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 space-y-3">
            <motion.a
              href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noreferrer"
              whileHover={{ y: -2 }} className={carte}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white"><MessageCircle className="h-6 w-6" /></span>
              <span><span className="block font-extrabold text-slate-900">Par WhatsApp</span><span className="text-xs text-slate-500">Ouvre directement la conversation avec le support</span></span>
            </motion.a>
            <motion.button type="button" onClick={() => setCanal("site")} whileHover={{ y: -2 }} className={carte}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1f5eff] text-white"><Globe className="h-6 w-6" /></span>
              <span><span className="block font-extrabold text-slate-900">Depuis le site</span><span className="text-xs text-slate-500">Envoyez un message, nous vous répondons ici</span></span>
            </motion.button>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={envoyer} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-6 space-y-4 rounded-[28px] border border-white/85 bg-white/85 p-6 shadow-sm backdrop-blur-xl">
            <div className="space-y-1.5">
              <label htmlFor="sj" className="text-xs font-semibold text-slate-600">Sujet</label>
              <input id="sj" value={sujet} onChange={(e) => setSujet(e.target.value)} required maxLength={120} className="h-12 w-full rounded-2xl border bg-white px-4 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="msg" className="text-xs font-semibold text-slate-600">Votre message</label>
              <textarea id="msg" value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={2000} rows={5} className="w-full rounded-2xl border bg-white px-4 py-3 text-sm" />
            </div>
            <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1f5eff] text-sm font-bold text-white disabled:opacity-60"><Send className="h-4 w-4" />Envoyer au support</button>
            <button type="button" onClick={() => setCanal(null)} className="w-full text-center text-xs font-semibold text-slate-500">Retour au choix</button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
