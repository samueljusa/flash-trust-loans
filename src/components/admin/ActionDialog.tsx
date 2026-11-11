import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type ActionRequest = {
  title: string;
  description?: string;
  field?: { label: string; placeholder?: string; required?: boolean; minLength?: number };
  confirm: string;
  destructive?: boolean;
  run: (value: string) => Promise<void>;
};

export function ActionDialog({ req, onClose }: { req: ActionRequest | null; onClose: () => void }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setValue(""); }, [req]);
  const min = req?.field?.required ? req.field.minLength ?? 1 : 0;
  const ok = !req?.field || value.trim().length >= min;
  return (
    <Dialog open={!!req} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="rounded-3xl sm:max-w-md">
        {req && (
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (!ok) return;
            setBusy(true);
            try { await req.run(value.trim()); onClose(); } finally { setBusy(false); }
          }}>
            <DialogHeader>
              <DialogTitle>{req.title}</DialogTitle>
              {req.description && <DialogDescription>{req.description}</DialogDescription>}
            </DialogHeader>
            {req.field && (
              <div className="mt-4 space-y-1.5">
                <Label>{req.field.label}</Label>
                <Input autoFocus value={value} maxLength={200} placeholder={req.field.placeholder} onChange={(e) => setValue(e.target.value)} />
              </div>
            )}
            <DialogFooter className="mt-6 gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Annuler</Button>
              <Button type="submit" variant={req.destructive ? "destructive" : "default"} disabled={!ok || busy}>{req.confirm}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
