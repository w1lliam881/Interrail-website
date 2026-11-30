"use client";

import { Hourglass } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { LinkButton } from "@/components/ui/button";

export function ComingSoon({ variant = "site" }: { variant?: "site" | "app" }) {
  const { t } = useI18n();
  const copy = variant === "app" ? t.app.placeholder : t.placeholderPage;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-mint text-forest">
        <Hourglass className="size-6" aria-hidden />
      </span>
      <h1 className="mt-6 font-serif text-3xl text-forest">{copy.title}</h1>
      <p className="mt-3 text-ink/75">{copy.body}</p>
      <LinkButton href={variant === "app" ? "/app" : "/"} variant="secondary" className="mt-8">{copy.back}</LinkButton>
    </div>
  );
}
