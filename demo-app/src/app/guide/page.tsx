"use client";

import { ExternalLink } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { interrailLink } from "@/features/links/external";
import { Photo } from "@/components/ui/photo";

export default function GuidePage() {
  const { t } = useI18n();
  const g = t.guidePage;
  return (
    <div>
      <header className="relative h-[60svh] min-h-[420px] overflow-hidden">
        <Photo id="hero-lagobianco" alt="Lago Bianco, Bernina" priority sizes="100vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} />
        <div className="absolute inset-0 bg-gradient-to-t from-shade via-shade/50 to-shade/20" aria-hidden />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-14 sm:px-8">
          <p className="meta text-sand">{g.kicker}</p>
          <h1 className="mt-3 max-w-3xl font-serif text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.02] text-white">{g.title}</h1>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-8 md:grid-cols-12">
        <nav className="md:col-span-3" aria-label={g.kicker}>
          <ol className="sticky top-32 space-y-2 text-sm">
            {g.sections.map((s, i) => (
              <li key={s.id}><a href={`#${s.id}`} className="flex gap-3 text-ink/80 hover:text-night"><span className="meta w-5 text-muted">0{i + 1}</span>{s.title}</a></li>
            ))}
          </ol>
        </nav>
        <div className="md:col-span-8 md:col-start-5">
          <p className="font-serif text-2xl italic leading-snug text-night md:text-3xl">{g.lead}</p>
          {g.sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-32 border-t border-line pt-8 mt-12">
              <p className="meta text-signal">0{i + 1}</p>
              <h2 className="mt-2 font-serif text-3xl text-night">{s.title}</h2>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink/85">{s.body}</p>
            </section>
          ))}
          <section className="mt-12 border-t border-line pt-8">
            <h2 className="meta text-muted">{g.links}</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {[interrailLink, { id: "seat61", label: "Seat61", url: "https://www.seat61.com" }].map((l) => (
                <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-night hover:border-night">{l.label} <ExternalLink className="size-3.5" aria-hidden /></a>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
