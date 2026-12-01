"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { demo, useDemo } from "@/features/demo/store";
import { ME, userById } from "@/features/demo/content/users";
import type { Comment } from "@/features/demo/types";
import { Dialog } from "@/components/ui/dialog";
import { Avatar } from "@/components/ui/avatar";
import { exploreCopy } from "./copy";

const EMPTY: Comment[] = [];

/** Seed comments (from the content) plus the visitor's own (demo store), oldest first. */
export function useComments(itemKey: string, seed: Comment[] = EMPTY) {
  const mine = useDemo((s) => s.comments[itemKey]) ?? EMPTY;
  return useMemo(() => [...seed, ...mine].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [seed, mine]);
}

export function relTime(iso: string, locale: "sv" | "en") {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", { numeric: "auto", style: "short" });
  if (diff < 60) return rtf.format(0, "minute");
  if (diff < 3600) return rtf.format(-Math.round(diff / 60), "minute");
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  if (diff < 86400 * 30) return rtf.format(-Math.round(diff / 86400), "day");
  return new Date(iso).toLocaleDateString(locale === "sv" ? "sv-SE" : "en-GB", { day: "numeric", month: "short" });
}

export function CommentsSheet({ itemKey, seed, open, onClose, title }: { itemKey: string; seed?: Comment[]; open: boolean; onClose: () => void; title?: string }) {
  const c = useCopy(exploreCopy);
  const { locale } = useI18n();
  const list = useComments(itemKey, seed);
  const myName = useDemo((s) => s.profile.name);
  const [text, setText] = useState("");
  return (
    <Dialog open={open} onClose={onClose} title={c.comments} description={title} closeLabel={c.close}>
      {list.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{c.noComments}</p>
      ) : (
        <ul className="space-y-4">
          {list.map((cm) => {
            const mine = cm.authorId === ME;
            const name = mine ? myName : userById[cm.authorId]?.name ?? "?";
            return (
              <li key={cm.id} className="flex gap-3">
                <Avatar userId={cm.authorId} size={32} name={name} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ink">
                    {mine ? <span className="font-medium text-night">{name}</span> : <Link href={`/community/u/${cm.authorId}`} className="font-medium text-night hover:text-signal">{name}</Link>}{" "}
                    <span className="whitespace-pre-line">{cm.text}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{relTime(cm.createdAt, locale)}</p>
                </div>
                {mine && (
                  <button onClick={() => demo.removeComment(itemKey, cm.id)} aria-label={c.removeComment} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-signal">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <form
        className="sticky bottom-0 -mx-5 mt-5 flex gap-2 border-t border-line bg-paper px-5 pt-4 sm:-mx-7 sm:px-7"
        onSubmit={(e) => {
          e.preventDefault();
          if (demo.addComment(itemKey, text)) setText("");
        }}
      >
        <Avatar userId={ME} size={36} name={myName} />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={c.commentPh} aria-label={c.commentPh} maxLength={600} className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-2 text-sm text-night outline-none focus:border-night" />
        <button disabled={!text.trim()} className="rounded-full bg-night px-4 py-2 text-sm font-medium text-paper disabled:opacity-40">{c.post}</button>
      </form>
    </Dialog>
  );
}
