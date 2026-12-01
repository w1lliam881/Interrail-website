"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, RotateCcw } from "lucide-react";
import { useCopy } from "@/i18n/copy";
import { resetDemo } from "@/features/demo/reset";
import { toast } from "@/features/ui/toast";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { shellCopy } from "./shell-copy";

/** Always-visible "Demo" marker with an explanation and the reset action. */
export function DemoBadge({ light = false, className }: { light?: boolean; className?: string }) {
  const c = useCopy(shellCopy);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={cn("meta inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-colors", light ? "border-white/40 text-white hover:bg-white/10" : "border-rail/40 text-signal hover:bg-rail/10", className)}
      >
        <FlaskConical className="size-3.5" aria-hidden /> {c.demo}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={c.demoTitle} size="sm" closeLabel={c.close}>
        <p className="text-sm leading-relaxed text-ink">{c.demoBody}</p>
        <p className="mt-4 text-sm text-muted">{c.resetConfirm}</p>
        <div className="mt-5 flex gap-2">
          <button
            onClick={() => {
              resetDemo();
              setOpen(false);
              router.push("/");
              toast(c.resetDone);
            }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-rail py-2.5 text-sm font-medium text-white hover:bg-rail-dark"
          >
            <RotateCcw className="size-4" aria-hidden /> {c.reset}
          </button>
          <button onClick={() => setOpen(false)} className="flex-1 rounded-full border border-line py-2.5 text-sm text-night hover:border-night">{c.cancel}</button>
        </div>
      </Dialog>
    </>
  );
}
