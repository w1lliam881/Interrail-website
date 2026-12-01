"use client";

import { useState } from "react";
import { Link2 } from "lucide-react";
import { useCopy } from "@/i18n/copy";
import { demo } from "@/features/demo/store";
import { friends } from "@/features/demo/content/users";
import type { Trip } from "@/features/trips/schema";
import { toast } from "@/features/ui/toast";
import { Dialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { wsCopy } from "./workspace-copy";

/** Share a trip: copy its link, or "send" it to a (fictional) friend – demo only, recorded locally. */
export function ShareTripDialog({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  const c = useCopy(wsCopy).sh;
  const [sent, setSent] = useState<string[]>([]);
  const url = typeof window !== "undefined" ? `${window.location.origin}/trips/${trip.id}` : `/trips/${trip.id}`;
  return (
    <Dialog open={open} onClose={onClose} title={c.title} description={c.body}>
      <div className="flex items-stretch gap-2">
        <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-sm border border-line bg-surface px-3 py-2 font-mono text-xs text-ink" aria-label={c.copy} />
        <button
          onClick={() => navigator.clipboard?.writeText(url).then(() => toast(c.copied), () => toast(c.copied))}
          className="inline-flex items-center gap-1.5 rounded-sm bg-night px-3.5 text-sm font-medium text-deep hover:opacity-90"
        >
          <Link2 className="size-4" aria-hidden /> {c.copy}
        </button>
      </div>
      <p className="meta mt-6 text-muted">{c.send}</p>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {friends.slice(0, 6).map((f) => {
          const done = sent.includes(f.id);
          return (
            <li key={f.id} className="flex items-center gap-3 py-2.5">
              <Avatar userId={f.id} size={30} />
              <span className="flex-1 text-sm text-night">{f.name}</span>
              <button
                disabled={done}
                onClick={() => {
                  demo.recordShare(`trip:${trip.id}`, f.id);
                  setSent((x) => [...x, f.id]);
                  toast(c.sent(f.name.split(" ")[0]));
                }}
                className="rounded-sm border border-line px-3 py-1 text-sm text-night hover:border-night/50 disabled:border-transparent disabled:text-forest-light"
              >
                {done ? `✓ ${c.sentBtn}` : c.sendBtn}
              </button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
