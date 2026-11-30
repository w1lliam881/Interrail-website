"use client";

import { useI18n } from "@/i18n/provider";
import { Photo } from "@/components/ui/photo";
import { Logo } from "@/components/layout/logo";
import { LanguageSwitch } from "@/components/layout/language-switch";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
      <aside className="relative h-56 overflow-hidden bg-night md:sticky md:top-0 md:h-dvh">
        <Photo id="lucerne" alt={t.auth.caption} priority sizes="(max-width: 768px) 100vw, 55vw" className="absolute inset-0" credit="overlay" creditLabel={t.photo.by} caption={t.auth.caption} />
        <div className="absolute inset-0 bg-gradient-to-b from-night/50 via-transparent to-night/40" aria-hidden />
        <div className="absolute left-4 top-4 sm:left-8 sm:top-6"><Logo light /></div>
      </aside>
      <main className="flex flex-col px-4 py-10 sm:px-12 md:py-16">
        <LanguageSwitch className="self-end" />
        <div className="mx-auto mt-6 w-full max-w-sm flex-1 md:mt-[12vh]">{children}</div>
      </main>
    </div>
  );
}
