"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Gem, Globe2, Building2, Leaf, Lock, Moon, Mountain, PenLine, Sunrise, TrainFront, Users } from "lucide-react";
import { formatDate, useI18n } from "@/i18n/provider";
import { defineCopy, useCopy } from "@/i18n/copy";
import { countryNames, destinationById } from "@/features/destinations/data";
import { dName } from "@/features/destinations/util";
import { useTrips } from "@/features/trips/store";
import { useDemo } from "@/features/demo/store";
import { nextTrip } from "@/features/trips/select";
import { achievements, myAchievements, passportStats, type Achievement } from "@/features/passport/achievements";
import { photos } from "@/features/destinations/photos";
import type { Trip } from "@/features/trips/schema";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";

const copy = defineCopy({
  sv: {
    back: "Mina resor",
    cover: "Resepass",
    europe: "Europa · Med tåg",
    holder: "Innehavare",
    stats: { countries: "Länder", cities: "Städer", journeys: "Tågresor", km: "Km på räls", nights: "Nätter", memories: "Minnen" },
    stamps: "Stämplar",
    stampsBody: "En stämpel för varje plats du sovit på under en genomförd resa.",
    upcoming: (name: string) => `Snart i passet – ${name}`,
    memories: "Minnen",
    memoriesBody: "Höjdpunkter ur dina resedagböcker.",
    noMemories: "Inga minnen än – skriv i dagboken under en resa.",
    milestones: "Milstolpar",
    achievements: "Utmärkelser",
    earned: (n: number, total: number) => `${n} av ${total} uppnådda`,
    progress: (a: number, b: number) => `${a} / ${b}`,
    empty: "Passet är tomt än. När din första resa är genomförd fylls det med stämplar, kilometrar och minnen.",
    plan: "Planera en resa",
    ms: {
      first: (trip: string) => `Första resan med tåg genom Europa – ${trip}`,
      fifth: (country: string) => `Femte landet: ${country}`,
      tenth: (city: string) => `Tionde staden: ${city}`,
      longest: (trip: string, n: number) => `Längsta resan: ${trip}, ${n} nätter`,
      journal: (n: number) => `${n} minnen i dagboken`,
    },
    openTrip: "Öppna resan",
  },
  en: {
    back: "My trips",
    cover: "Travel passport",
    europe: "Europe · By rail",
    holder: "Holder",
    stats: { countries: "Countries", cities: "Cities", journeys: "Rail journeys", km: "Km by rail", nights: "Nights", memories: "Memories" },
    stamps: "Stamps",
    stampsBody: "One stamp for every place you slept on a completed trip.",
    upcoming: (name: string) => `Soon in the passport – ${name}`,
    memories: "Memories",
    memoriesBody: "Highlights from your travel journals.",
    noMemories: "No memories yet – write in the journal during a trip.",
    milestones: "Milestones",
    achievements: "Achievements",
    earned: (n: number, total: number) => `${n} of ${total} earned`,
    progress: (a: number, b: number) => `${a} / ${b}`,
    empty: "The passport is still empty. When your first trip is completed it fills with stamps, kilometres and memories.",
    plan: "Plan a trip",
    ms: {
      first: (trip: string) => `First rail journey across Europe – ${trip}`,
      fifth: (country: string) => `Fifth country: ${country}`,
      tenth: (city: string) => `Tenth city: ${city}`,
      longest: (trip: string, n: number) => `Longest trip: ${trip}, ${n} nights`,
      journal: (n: number) => `${n} memories in the journal`,
    },
    openTrip: "Open trip",
  },
});

const icons: Record<Achievement["icon"], typeof Gem> = { train: TrainFront, globe: Globe2, moon: Moon, gem: Gem, mountain: Mountain, city: Building2, users: Users, pen: PenLine, sunrise: Sunrise, leaf: Leaf };
const inks = ["text-signal", "text-alpine", "text-sand", "text-forest-light", "text-sage"];
const hash = (s: string) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** A digital travel passport, derived live from completed trips, journals and saved items. */
export function PassportView() {
  const trips = useTrips();
  const saved = useDemo((s) => s.saved);
  const profile = useDemo((s) => s.profile);
  const { locale } = useI18n();
  const c = useCopy(copy);
  const stats = useMemo(() => passportStats(trips ?? []), [trips]);
  const ach = useMemo(() => myAchievements(trips ?? [], { saved }), [trips, saved]);
  const next = useMemo(() => (trips ? nextTrip(trips) : null), [trips]);
  if (trips === null) return <div className="h-[70vh]" aria-busy="true" />;

  const memories = stats.travelled.flatMap((t) => t.journal.filter((j) => j.photos.length).map((j) => ({ j, t }))).sort((a, b) => Number(b.j.highlight) - Number(a.j.highlight));
  const earned = ach.filter((a) => a.earned).length;
  const nf = (n: number) => n.toLocaleString(locale === "sv" ? "sv-SE" : "en-GB");

  // Milestones, in order.
  const ms: { date: string; text: string; tripId: string }[] = [];
  const first = stats.travelled[0];
  if (first) ms.push({ date: first.startDate, text: c.ms.first(first.name), tripId: first.id });
  const seenCc: string[] = [], seenCity: string[] = [];
  for (const s of stats.stamps) {
    if (!seenCc.includes(s.cc)) {
      seenCc.push(s.cc);
      if (seenCc.length === 5) ms.push({ date: s.date, text: c.ms.fifth(countryNames[s.cc]?.[locale] ?? s.cc), tripId: s.tripId });
    }
    if (!seenCity.includes(s.destinationId)) {
      seenCity.push(s.destinationId);
      if (seenCity.length === 10) ms.push({ date: s.date, text: c.ms.tenth(dName(destinationById[s.destinationId], locale)), tripId: s.tripId });
    }
  }
  const longest = [...stats.travelled].sort((a, b) => nightsOf(b) - nightsOf(a))[0];
  if (longest && stats.travelled.length > 1) ms.push({ date: longest.startDate, text: c.ms.longest(longest.name, nightsOf(longest)), tripId: longest.id });
  ms.sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="pb-20">
      {/* Cover */}
      <section className="border-b border-line bg-pine">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-8 md:grid-cols-[18rem_1fr] md:py-14">
          <div className="relative mx-auto aspect-[3/4] w-56 rounded-sm border border-sand/40 bg-deep p-6 text-center shadow-lift md:w-full">
            <div className="absolute inset-2 rounded-sm border border-sand/25" aria-hidden />
            <p className="meta mt-4 text-sand">{c.europe}</p>
            <svg viewBox="0 0 64 64" className="mx-auto mt-8 size-20 text-sand" aria-hidden>
              <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 3" />
              <path d="M18 26h28M18 38h28M24 20v24M32 20v24M40 20v24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <p className="mt-8 font-serif text-3xl text-night">{c.cover}</p>
            <p className="meta mt-auto pt-10 text-muted">On The Rail</p>
          </div>
          <div className="flex flex-col justify-end">
            <Link href="/trips" className="text-sm text-muted hover:text-night">← {c.back}</Link>
            <p className="meta mt-6 text-muted">{c.holder}</p>
            <h1 className="font-serif text-5xl leading-tight text-night md:text-6xl">{profile.name}</h1>
            <dl className="mt-8 grid grid-cols-3 gap-x-6 gap-y-6 border-t border-line pt-6 sm:grid-cols-6">
              {([
                ["countries", stats.countries.length], ["cities", stats.cities.length], ["journeys", stats.journeys],
                ["km", stats.km], ["nights", stats.nights], ["memories", stats.memories],
              ] as const).map(([k, v]) => (
                <div key={k}>
                  <dd className="font-serif text-3xl tabular-nums text-night" data-stat={k}>{nf(v)}</dd>
                  <dt className="mt-1 text-xs text-muted">{c.stats[k]}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        {stats.travelled.length === 0 && (
          <div className="mt-12 max-w-lg">
            <p className="font-serif text-2xl text-night">{c.empty}</p>
            <Link href="/plan" className="mt-5 inline-block rounded-sm bg-rail px-4 py-2.5 text-sm font-medium text-white hover:bg-rail-dark">{c.plan}</Link>
          </div>
        )}

        {/* Stamps */}
        {stats.travelled.length > 0 && (
          <section className="mt-14" aria-labelledby="stamps-h">
            <h2 id="stamps-h" className="font-serif text-3xl text-night">{c.stamps}</h2>
            <p className="mt-1 text-sm text-muted">{c.stampsBody}</p>
            {[...stats.travelled].reverse().map((t) => (
              <div key={t.id} className="mt-8 border-t border-line pt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link href={`/trips/${t.id}?tab=journal`} className="font-serif text-xl text-night hover:text-signal">{t.name}</Link>
                  <span className="meta text-muted">{formatDate(t.startDate, locale, { month: "short", year: "numeric" })}</span>
                </div>
                <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-8 px-2">
                  {stats.stamps.filter((s) => s.tripId === t.id).map((s, i) => <Stamp key={`${s.destinationId}-${i}`} id={s.destinationId} cc={s.cc} date={s.date} seed={`${t.id}${i}`} />)}
                </ul>
              </div>
            ))}
            {next && (
              <div className="mt-8 border-t border-dashed border-line pt-5">
                <p className="text-sm text-muted">{c.upcoming(next.name)}</p>
                <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-8 px-2 opacity-60">
                  {next.stops.slice(0, 8).map((s, i) => destinationById[s.destinationId] && (
                    <Stamp key={s.id} id={s.destinationId} cc={destinationById[s.destinationId].cc} date="" seed={`${next.id}${i}`} pending />
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Memories */}
        <section className="mt-16" aria-labelledby="mem-h">
          <h2 id="mem-h" className="font-serif text-3xl text-night">{c.memories}</h2>
          <p className="mt-1 text-sm text-muted">{c.memoriesBody}</p>
          {memories.length === 0 ? (
            <p className="mt-6 text-sm text-ink/80">{c.noMemories}</p>
          ) : (
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
              {memories.slice(0, 8).map(({ j, t }, i) => (
                <li key={j.id} className={cn(i === 0 && "col-span-2 row-span-2")}>
                  <Link href={`/trips/${t.id}?tab=journal`} className="group block">
                    {photos[j.photos[0]] ? (
                      <Photo id={j.photos[0]} alt={j.title} className={cn("[&>div]:rounded-sm", i === 0 ? "aspect-[4/3]" : "aspect-square")} imgClassName="transition-transform duration-700 group-hover:scale-[1.03]" sizes="(max-width: 768px) 50vw, 25vw" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={j.photos[0]} alt={j.title} className={cn("w-full rounded-sm object-cover", i === 0 ? "aspect-[4/3]" : "aspect-square")} />
                    )}
                    <p className="mt-2 text-xs text-muted">{j.date && formatDate(j.date, locale, { day: "numeric", month: "short", year: "numeric" })}{j.destinationId && destinationById[j.destinationId] && ` · ${dName(destinationById[j.destinationId], locale)}`}</p>
                    <p className={cn("font-serif leading-snug text-night group-hover:text-signal", i === 0 ? "text-2xl" : "text-lg")}>{j.title}</p>
                    {i === 0 && j.text && <p className="mt-1 line-clamp-3 text-sm text-ink/80">{j.text}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Milestones */}
        {ms.length > 0 && (
          <section className="mt-16" aria-labelledby="ms-h">
            <h2 id="ms-h" className="font-serif text-3xl text-night">{c.milestones}</h2>
            <ol className="mt-6 border-l border-line pl-6">
              {ms.map((m, i) => (
                <li key={i} className="relative pb-6 last:pb-0">
                  <span className="absolute -left-[29px] top-1.5 size-2.5 rounded-full bg-rail" aria-hidden />
                  <time className="text-xs text-muted">{formatDate(m.date, locale, { day: "numeric", month: "long", year: "numeric" })}</time>
                  <p className="text-night"><Link href={`/trips/${m.tripId}`} className="hover:text-signal">{m.text}</Link></p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Achievements */}
        <section className="mt-16" aria-labelledby="ach-h">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="ach-h" className="font-serif text-3xl text-night">{c.achievements}</h2>
            <p className="text-sm text-muted">{c.earned(earned, ach.length)}</p>
          </div>
          <ul className="mt-6 grid border-t border-line sm:grid-cols-2 lg:grid-cols-3">
            {ach.map((a) => {
              const def = achievements.find((x) => x.id === a.id)!;
              const Icon = icons[def.icon];
              return (
                <li key={a.id} data-achievement={a.id} data-earned={a.earned} className="flex gap-4 border-b border-line py-5 sm:pr-6">
                  <span className={cn("grid size-12 shrink-0 place-items-center rounded-full border", a.earned ? "border-sand text-sand" : "border-line text-muted")}>
                    {a.earned ? <Icon className="size-5" strokeWidth={1.5} aria-hidden /> : <Lock className="size-4" strokeWidth={1.5} aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("font-serif text-lg leading-snug", a.earned ? "text-night" : "text-ink/70")}>{def.title[locale]}</p>
                    <p className="text-sm text-muted">{def.body[locale]}</p>
                    {!a.earned && (
                      <p className="mt-2 flex items-center gap-2 text-xs text-muted">
                        <span className="h-1 w-24 overflow-hidden rounded-full bg-line"><span className="block h-full bg-sand" style={{ width: `${(a.progress / a.goal) * 100}%` }} /></span>
                        {c.progress(a.progress, a.goal)}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

const nightsOf = (t: Trip) => t.stops.reduce((a, s) => a + s.nights, 0);

/** A passport stamp: ink colour, shape and tilt derived from the place, so it stays the same on every visit. */
function Stamp({ id, cc, date, seed, pending = false }: { id: string; cc: string; date: string; seed: string; pending?: boolean }) {
  const { locale } = useI18n();
  const d = destinationById[id];
  if (!d) return null;
  const h = hash(seed + id);
  const ink = pending ? "text-muted" : inks[h % inks.length];
  const rot = ((h >> 3) % 15) - 7;
  const round = (h >> 5) % 3 === 0;
  const name = dName(d, locale);
  return (
    <li className={cn("list-none", ink)} style={{ transform: `rotate(${rot}deg)` }} data-stamp={id}>
      <div
        className={cn(
          "grid place-items-center text-center opacity-90",
          round ? "size-32 rounded-full border-[3px] p-3" : "min-h-24 w-40 rounded-sm border-[3px] px-3 py-2.5",
          pending ? "border-dashed" : "border-double",
          "border-current",
        )}
      >
        <span className="font-mono text-[10px] tracking-[0.25em]">{(() => { const n = countryNames[cc]?.[locale] ?? ""; return n && n.length <= 10 ? `${cc} · ${n.toUpperCase()}` : cc; })()}</span>
        <span className="mt-1 font-serif text-xl leading-tight">{name}</span>
        <span className="mt-1 font-mono text-[10px] tracking-widest">{date ? formatDate(date, locale, { day: "2-digit", month: "short", year: "numeric" }).toUpperCase() : "— — —"}</span>
      </div>
    </li>
  );
}
