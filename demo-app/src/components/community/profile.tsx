"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Award, BookOpen, Heart, MapPin, Pencil, Stamp } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { useCopy } from "@/i18n/copy";
import { demo, useDemo } from "@/features/demo/store";
import { userById, ME } from "@/features/demo/content/users";
import { stories } from "@/features/demo/content/stories";
import { resolveItem } from "@/features/demo/items";
import type { AchievementId, Post, UserId } from "@/features/demo/types";
import type { Tag } from "@/features/destinations/data";
import { countryNames, destinationById } from "@/features/destinations/data";
import { achievements, myAchievements, passportStats } from "@/features/passport/achievements";
import { useTrips } from "@/features/trips/store";
import { toast } from "@/features/ui/toast";
import { SaveButton } from "@/components/actions/item-actions";
import { Avatar } from "@/components/ui/avatar";
import { Photo } from "@/components/ui/photo";
import { cn } from "@/lib/utils";
import { communityCopy } from "./copy";
import { CopyRouteButton, FollowButton, RouteLine } from "./bits";
import { useAllPosts, useFollowerCount } from "./use-feed";

const TAGS: Tag[] = ["city", "coast", "mountains", "culture", "food", "nightlife", "nature", "scenic"];

type Model = {
  id: UserId;
  name: string;
  handle: string;
  bio: string;
  homeCity: string;
  cc: string;
  cover: string;
  interests: Tag[];
  countries: string[];
  cities: string[];
  railJourneys: number;
  followers: number;
  following: number;
  achievements: { id: AchievementId; earned: boolean; progress?: number; goal?: number }[];
  recommends: string[]; // item keys
  posts: Post[];
};

export function ProfilePage({ id }: { id: string }) {
  return id === ME ? <MyProfile /> : <UserProfile id={id} />;
}

function UserProfile({ id }: { id: UserId }) {
  const u = userById[id];
  const { locale } = useI18n();
  const all = useAllPosts();
  const followers = useFollowerCount(id);
  const posts = useMemo(() => all.filter((p) => p.authorId === id), [all, id]);
  if (!u) return null;
  const model: Model = {
    id, name: u.name, handle: u.handle, bio: u.bio[locale], homeCity: u.homeCity, cc: u.cc, cover: u.cover, interests: u.interests,
    countries: u.countries, cities: u.cities, railJourneys: u.railJourneys, followers, following: u.following,
    achievements: achievements.map((a) => ({ id: a.id, earned: u.achievements.includes(a.id) })),
    recommends: u.recommends.map((r) => (r.startsWith("dest:") ? `destination:${r.slice(5)}` : r)),
    posts,
  };
  return <ProfileView m={model} />;
}

function MyProfile() {
  const c = useCopy(communityCopy);
  const profile = useDemo((s) => s.profile);
  const saved = useDemo((s) => s.saved);
  const follows = useDemo((s) => s.follows);
  const mine = useDemo((s) => s.myPosts);
  const trips = useTrips();
  const me = userById[ME];
  const stats = useMemo(() => passportStats(trips ?? []), [trips]);
  const ach = useMemo(() => myAchievements(trips ?? [], { saved }), [trips, saved]);
  const [editing, setEditing] = useState(false);
  const model: Model = {
    id: ME, name: profile.name, handle: profile.handle, bio: profile.bio, homeCity: profile.homeCity, cc: me?.cc ?? "SE", cover: me?.cover ?? "hero-landwasser",
    interests: profile.interests, countries: stats.countries, cities: stats.cities, railJourneys: stats.journeys, followers: me?.followers ?? 0,
    following: follows.length, achievements: ach, recommends: saved.filter((s) => s.key.startsWith("destination:") || s.key.startsWith("gem:")).slice(0, 6).map((s) => s.key), posts: mine,
  };
  return (
    <ProfileView
      m={model}
      me
      actions={
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setEditing((v) => !v)} aria-expanded={editing} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-sm text-night hover:border-night"><Pencil className="size-4" aria-hidden /> {c.edit}</button>
          <Link href="/trips/passport" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-sm text-night hover:border-night"><Stamp className="size-4" aria-hidden /> {c.passport}</Link>
          <Link href="/explore/wishlist" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-sm text-night hover:border-night"><Heart className="size-4" aria-hidden /> {c.wishlist}</Link>
        </div>
      }
      editor={editing ? <ProfileEditor onDone={() => setEditing(false)} /> : null}
    />
  );
}

function ProfileEditor({ onDone }: { onDone: () => void }) {
  const c = useCopy(communityCopy);
  const { t } = useI18n();
  const profile = useDemo((s) => s.profile);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [interests, setInterests] = useState<Tag[]>(profile.interests);
  const field = "mt-1.5 block w-full rounded-md border border-line bg-paper px-3 py-2.5 text-sm text-night outline-none focus:border-night";
  return (
    <form
      className="mt-6 space-y-4 border-y border-line py-6"
      onSubmit={(e) => {
        e.preventDefault();
        demo.setProfile({ name: name.trim().slice(0, 60) || profile.name, bio: bio.slice(0, 300), interests });
        toast(c.profileSaved);
        onDone();
      }}
    >
      <label className="block text-sm text-muted">{c.name}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={field} /></label>
      <label className="block text-sm text-muted">{c.bio}<textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} rows={3} placeholder={c.bioPh} className={cn(field, "placeholder:text-muted")} /></label>
      <fieldset>
        <legend className="text-sm text-muted">{c.interests}</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TAGS.map((tag) => {
            const on = interests.includes(tag);
            return (
              <button key={tag} type="button" aria-pressed={on} onClick={() => setInterests((x) => (on ? x.filter((y) => y !== tag) : [...x, tag]))} className={cn("h-9 rounded-md border px-3 text-sm", on ? "border-night bg-night text-deep" : "border-line text-night hover:border-night")}>
                {t.tags[tag]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="flex gap-2">
        <button className="h-10 rounded-full bg-rail px-5 text-sm font-medium text-white hover:bg-rail-dark">{c.save}</button>
        <button type="button" onClick={onDone} className="h-10 rounded-full px-4 text-sm text-muted hover:text-night">{c.cancel}</button>
      </div>
    </form>
  );
}

function ProfileView({ m, me = false, actions, editor }: { m: Model; me?: boolean; actions?: React.ReactNode; editor?: React.ReactNode }) {
  const c = useCopy(communityCopy);
  const { t, locale } = useI18n();
  const nf = (n: number) => new Intl.NumberFormat(locale === "sv" ? "sv-SE" : "en-GB").format(n);
  const home = destinationById[m.homeCity];
  const routePosts = m.posts.filter((p) => p.route);
  const userStories = stories.filter((s) => s.authorId === m.id);
  const recs = m.recommends.map((k) => resolveItem(k, locale)).filter((x): x is NonNullable<typeof x> => !!x);
  const earned = m.achievements.filter((a) => a.earned).length;

  return (
    <div className="pb-16">
      <header className="relative h-56 overflow-hidden md:h-80">
        <Photo id={m.cover} alt="" className="absolute inset-0" sizes="100vw" priority credit="overlay" />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-shade/30 to-shade/10" aria-hidden />
      </header>
      <div className="mx-auto max-w-5xl px-4 sm:px-8">
        <div className="-mt-14 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <Avatar userId={m.id} size={104} name={m.name} className="ring-4 ring-deep" />
            <div className="pb-1">
              <h1 className="font-serif text-3xl leading-tight text-night md:text-5xl">{m.name}</h1>
              <p className="text-sm text-muted">@{m.handle}{home && <> · <MapPin className="inline size-3.5" aria-hidden /> {home.name[locale]}, {countryNames[m.cc]?.[locale] ?? m.cc}</>}</p>
            </div>
          </div>
          {me ? actions : <FollowButton userId={m.id} size="md" />}
        </div>

        {editor}

        {m.bio && <p className="mt-6 max-w-2xl font-serif text-xl leading-relaxed text-ink">{m.bio}</p>}

        <dl className="mt-8 grid grid-cols-3 border-y border-line sm:grid-cols-5">
          {([
            [c.followers, nf(m.followers)],
            [c.followingCount, nf(m.following)],
            [c.railJourneys, nf(m.railJourneys)],
            [c.countries, nf(m.countries.length)],
            [c.cities, nf(m.cities.length)],
          ] as const).map(([k, v]) => (
            <div key={k} className="py-4 pr-3">
              <dt className="meta text-muted">{k}</dt>
              <dd className="mt-1 font-serif text-2xl text-night tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 grid gap-12 md:grid-cols-[1fr_300px]">
          <div className="min-w-0 space-y-12">
            {/* Shared journeys */}
            {(routePosts.length > 0 || userStories.length > 0) && (
              <section aria-labelledby="pf-journeys">
                <h2 id="pf-journeys" className="font-serif text-2xl text-night">{c.sharedJourneys}</h2>
                <ul className="mt-4 space-y-6">
                  {routePosts.map((p) => (
                    <li key={p.id} className="border-t border-line pt-4">
                      <Link href={`/community/p/${p.id}`} className="font-serif text-xl text-night hover:text-signal">{p.route!.name[locale]}</Link>
                      <RouteLine route={p.route!} className="mt-3" />
                      <CopyRouteButton route={p.route!} name={p.route!.name} className="mt-3" />
                    </li>
                  ))}
                  {userStories.map((s) => (
                    <li key={s.id} className="border-t border-line pt-4">
                      <Link href={`/stories/${s.id}`} className="group flex items-center gap-4">
                        <span className="relative h-20 w-28 shrink-0 overflow-hidden rounded-sm"><Photo id={s.cover} alt="" className="absolute inset-0" sizes="112px" /></span>
                        <span className="min-w-0">
                          <span className="meta flex items-center gap-1.5 text-sand"><BookOpen className="size-3.5" aria-hidden /> {c.kinds.story}</span>
                          <span className="block font-serif text-xl text-night group-hover:text-signal">{s.title[locale]}</span>
                          <span className="block truncate text-sm text-muted">{s.dek[locale]}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Posts grid */}
            <section aria-labelledby="pf-posts">
              <h2 id="pf-posts" className="font-serif text-2xl text-night">{c.postsTitle} <span className="font-mono text-sm text-muted">{m.posts.length}</span></h2>
              {m.posts.length === 0 ? (
                <p className="mt-3 text-muted">{c.noPosts}{me && <> <Link href="/community" className="text-signal hover:underline">{c.composerPrompt}</Link></>}</p>
              ) : (
                <ul className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {m.posts.map((p) => (
                    <li key={p.id}>
                      <Link href={`/community/p/${p.id}`} className="group relative block aspect-square overflow-hidden rounded-sm bg-paper">
                        {p.photos[0] ? (
                          <>
                            <Photo id={p.photos[0]} alt="" className="absolute inset-0" imgClassName="transition-transform duration-500 group-hover:scale-105" sizes="240px" />
                            <span className="meta absolute left-2 top-2 rounded-sm bg-shade/60 px-1.5 py-0.5 text-white">{c.kinds[p.kind]}</span>
                          </>
                        ) : (
                          <span className="absolute inset-0 flex items-end border border-line p-3 font-serif text-base leading-snug text-night">
                            <span className="line-clamp-5">{p.caption[locale]}</span>
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-10">
            {m.interests.length > 0 && (
              <section aria-labelledby="pf-int">
                <h2 id="pf-int" className="meta text-muted">{c.interests}</h2>
                <p className="mt-2 text-night">{m.interests.map((x) => t.tags[x]).join(" · ")}</p>
              </section>
            )}
            <section aria-labelledby="pf-c">
              <h2 id="pf-c" className="meta text-muted">{c.countries} · {m.countries.length}</h2>
              {me && <p className="text-xs text-muted">{c.countriesFromTrips}</p>}
              <p className="mt-2 text-sm leading-relaxed text-ink">{m.countries.map((cc) => countryNames[cc]?.[locale] ?? cc).join(", ") || "—"}</p>
              <h2 className="meta mt-5 text-muted">{c.cities} · {m.cities.length}</h2>
              <p className="mt-2 text-sm leading-relaxed">
                {m.cities.length ? m.cities.filter((id) => destinationById[id]).map((id, i) => (
                  <span key={id}>{i > 0 && ", "}<Link href={`/destinations/${id}`} className="text-ink hover:text-signal hover:underline">{destinationById[id].name[locale]}</Link></span>
                )) : "—"}
              </p>
            </section>
            {recs.length > 0 && (
              <section aria-labelledby="pf-rec">
                <h2 id="pf-rec" className="meta text-muted">{c.recommends}</h2>
                <ul className="mt-3 divide-y divide-line border-y border-line">
                  {recs.map((r) => (
                    <li key={r.key} className="flex items-center gap-3 py-2.5">
                      <Link href={r.href} className="group flex min-w-0 flex-1 items-center gap-3">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-sm"><Photo id={r.photo} alt="" className="absolute inset-0" sizes="48px" /></span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-night group-hover:text-signal">{r.title}</span>
                          <span className="block truncate text-xs text-muted">{r.subtitle}</span>
                        </span>
                      </Link>
                      <SaveButton item={r.ref} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section aria-labelledby="pf-ach">
              <h2 id="pf-ach" className="meta text-muted">{c.achievements} · {earned}/{m.achievements.length}</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {m.achievements.map((a) => {
                  const def = achievements.find((x) => x.id === a.id)!;
                  return (
                    <li key={a.id} title={def.body[locale]} className={cn("rounded-md border p-3", a.earned ? "border-sand/50" : "border-line opacity-50")}>
                      <Award className={cn("size-4", a.earned ? "text-sand" : "text-muted")} aria-hidden />
                      <p className="mt-1.5 text-xs leading-snug text-night">{def.title[locale]}</p>
                      {!a.earned && a.goal !== undefined && <p className="mt-0.5 font-mono text-[10px] text-muted">{c.progress(a.progress ?? 0, a.goal)}</p>}
                      <span className="sr-only">{a.earned ? "✓" : ""}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
            {me && (
              <Link href="/trips/passport" className="inline-flex items-center gap-1 text-sm text-signal hover:underline">{c.passport} <ArrowUpRight className="size-4" aria-hidden /></Link>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
