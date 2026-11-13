import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { getDb } from "@/lib/db";

type Notif = { id: string; message: string; read: boolean; created_at: string };

/** Cloche dans l'en-tête : nombre de notifications non lues et liste déroulante. */
export function NotifBell({ userId }: { userId: string }) {
  const [items, setItems] = useState<Notif[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    const db = await getDb();
    const { data } = await db.from("notifications").select("id, message, read, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(15);
    setItems((data ?? []) as Notif[]);
  };

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 60000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const unread = items.filter((n) => !n.read).length;

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      const db = await getDb();
      await db.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false);
      setItems((xs) => xs.map((n) => ({ ...n, read: true })));
    }
  };

  return (
    <div ref={boxRef} className="relative">
      <button type="button" onClick={toggle} aria-label="Notifications" className="relative flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary">
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{unread}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border bg-card shadow-lg">
          <p className="border-b px-4 py-3 text-sm font-semibold">Notifications</p>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Rien de nouveau pour le moment.</p>
          ) : (
            <ul className="max-h-96 divide-y overflow-y-auto">
              {items.map((n) => (
                <li key={n.id} className="px-4 py-3">
                  <p className={`text-sm ${n.read ? "text-muted-foreground" : "font-medium"}`}>{n.message}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{new Date(n.created_at).toLocaleDateString("fr-FR")}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
