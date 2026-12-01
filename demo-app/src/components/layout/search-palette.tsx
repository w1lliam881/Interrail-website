"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MapPin, Search, X } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { destinations } from "@/features/destinations/data";
import { searchPlaces, photonAttribution, type Place } from "@/features/places/photon";
import { Photo } from "@/components/ui/photo";
import { Avatar } from "@/components/ui/avatar";
import { useCopy } from "@/i18n/copy";
import { gems } from "@/features/demo/content/gems";
import { stories } from "@/features/demo/content/stories";
import { users } from "@/features/demo/content/users";
import { shellCopy } from "./shell-copy";

/** Global search: our curated destinations instantly, plus any town in Europe via Photon (OpenStreetMap). */
export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, locale } = useI18n();
  const s = t.search;
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [remote, setRemote] = useState<Place[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    if (!open) return;
    setTimeout(() => input.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const needle = q.trim().toLocaleLowerCase(locale);
  const curated = useMemo(
    () => (needle ? destinations.filter((d) => [d.name.sv, d.name.en, d.country.sv, d.country.en].some((x) => x.toLocaleLowerCase(locale).includes(needle))).slice(0, 6) : []),
    [needle, locale],
  );
  const sc = useCopy(shellCopy);
  const extra = useMemo(() => {
    if (needle.length < 2) return { gems: [], stories: [], people: [] };
    const has = (...xs: string[]) => xs.some((x) => x.toLocaleLowerCase(locale).includes(needle));
    return {
      gems: gems.filter((g) => has(g.name.sv, g.name.en, g.station, g.description[locale])).slice(0, 5),
      stories: stories.filter((x) => has(x.title.sv, x.title.en, x.dek[locale])).slice(0, 3),
      people: users.filter((u) => u.id !== "me" && has(u.name, u.handle)).slice(0, 4),
    };
  }, [needle, locale]);
  const pages = useMemo(() => {
    const all = [
      { href: "/", label: sc.nav.home },
      { href: "/explore", label: sc.nav.explore },
      { href: "/plan", label: sc.nav.plan },
      { href: "/trips", label: sc.nav.trips },
      { href: "/hub", label: sc.nav.hub },
      { href: "/community", label: sc.nav.community },
      { href: "/explore/wishlist", label: sc.saved },
      { href: "/trips/passport", label: sc.passport },
      { href: "/journeys", label: t.nav.journeys },
      { href: "/guide", label: sc.guide },
    ];
    return needle ? all.filter((p) => p.label.toLocaleLowerCase(locale).includes(needle)) : all;
  }, [needle, t, locale, sc]);

  useEffect(() => {
    if (needle.length < 2) return setRemote([]);
    const ctrl = new AbortController();
    const id = setTimeout(() => {
      setState("loading");
      searchPlaces(q, locale, ctrl.signal)
        .then((r) => {
          const curatedNames = new Set(curated.map((d) => d.name.en.toLowerCase()));
          setRemote(r.filter((p) => !curatedNames.has(p.name.toLowerCase())).slice(0, 6));
          setState("idle");
        })
        .catch((e) => e.name !== "AbortError" && setState("error"));
    }, 320);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [q, needle, locale, curated]);

  const go = (href: string) => {
    onClose();
    setQ("");
    router.push(href);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] bg-shade/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.search}
            onClick={(e) => e.stopPropagation()}
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-4 w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-line bg-paper shadow-lift sm:mt-20"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-5 text-muted" aria-hidden />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={s.placeholder}
                aria-label={s.placeholder}
                className="h-14 flex-1 bg-transparent text-lg text-night outline-none placeholder:text-muted"
              />
              <button onClick={onClose} aria-label={s.close} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-night"><X className="size-4" aria-hidden /></button>
            </div>
            <div className="max-h-[65svh] overflow-y-auto p-2">
              {curated.length > 0 && (
                <Section title={s.curated}>
                  {curated.map((d) => (
                    <button key={d.id} onClick={() => go(`/destinations/${d.id}`)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-surface">
                      <Photo id={d.id} alt="" className="size-11 shrink-0 [&>div]:rounded" sizes="44px" />
                      <span className="flex-1"><span className="block font-serif text-lg text-night">{d.name[locale]}</span><span className="text-xs text-muted">{d.country[locale]}</span></span>
                      <ArrowRight className="size-4 text-muted" aria-hidden />
                    </button>
                  ))}
                </Section>
              )}
              {extra.gems.length > 0 && (
                <Section title="Hidden Gems">
                  {extra.gems.map((g) => (
                    <button key={g.id} onClick={() => go(`/gems/${g.id}`)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-surface">
                      <Photo id={g.photo} alt="" className="size-11 shrink-0 [&>div]:rounded" sizes="44px" />
                      <span className="flex-1"><span className="block text-night">{g.name[locale]}</span><span className="text-xs text-muted">{g.station}</span></span>
                      <ArrowRight className="size-4 text-muted" aria-hidden />
                    </button>
                  ))}
                </Section>
              )}
              {extra.stories.length > 0 && (
                <Section title={locale === "sv" ? "Reseberättelser" : "Travel stories"}>
                  {extra.stories.map((x) => (
                    <button key={x.id} onClick={() => go(`/stories/${x.id}`)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-surface">
                      <Photo id={x.cover} alt="" className="size-11 shrink-0 [&>div]:rounded" sizes="44px" />
                      <span className="flex-1 font-serif text-lg text-night">{x.title[locale]}</span>
                    </button>
                  ))}
                </Section>
              )}
              {extra.people.length > 0 && (
                <Section title={locale === "sv" ? "Resenärer" : "Travellers"}>
                  {extra.people.map((u) => (
                    <button key={u.id} onClick={() => go(`/community/u/${u.id}`)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-surface">
                      <Avatar userId={u.id} size={40} />
                      <span className="flex-1"><span className="block text-night">{u.name}</span><span className="text-xs text-muted">@{u.handle}</span></span>
                    </button>
                  ))}
                </Section>
              )}
              {needle.length >= 2 && (
                <Section title={s.anywhere}>
                  {state === "loading" && !remote.length && <p className="px-2 py-2 text-sm text-muted">{s.loading}</p>}
                  {state === "error" && <p className="px-2 py-2 text-sm text-signal">{s.error}</p>}
                  {remote.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => go(`/place?${new URLSearchParams({ id: p.id, name: p.name, country: p.country, cc: p.cc, lat: String(p.lat), lon: String(p.lon) })}`)}
                      className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-surface"
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded bg-surface text-sand"><MapPin className="size-4" aria-hidden /></span>
                      <span className="flex-1"><span className="block text-night">{p.name}</span><span className="text-xs text-muted">{[p.region, p.country].filter(Boolean).join(", ")}</span></span>
                    </button>
                  ))}
                  {state === "idle" && !remote.length && !curated.length && !extra.gems.length && !extra.people.length && <p className="px-2 py-2 text-sm text-muted">{s.none}</p>}
                  <p className="px-2 pb-1 pt-2 text-[11px] text-muted">{s.hint} · {photonAttribution}</p>
                </Section>
              )}
              {pages.length > 0 && (
                <Section title={s.pages}>
                  <div className="flex flex-wrap gap-1.5 px-2 pb-2">
                    {pages.map((p) => (
                      <Link key={p.href} href={p.href} onClick={onClose} className="rounded-full border border-line px-3 py-1.5 text-sm text-ink hover:border-night hover:text-night">{p.label}</Link>
                    ))}
                  </div>
                </Section>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="py-1">
      <p className="meta px-2 pb-1 pt-2 text-muted">{title}</p>
      {children}
    </div>
  );
}
