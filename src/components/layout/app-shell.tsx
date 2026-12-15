"use client";

import { usePathname } from "next/navigation";
import { Toaster } from "@/components/ui/toaster";
import { SiteHeader } from "./site-header";

/**
 * The app's frame: the same header as the rest of the site – one navigation everywhere, on every screen size.
 * The planner is a focused flow with its own docked step bar, so it brings its own bottom spacing.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const focusFlow = pathname === "/app/trips/new";
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main id="main" className={focusFlow ? undefined : "pb-16"}>{children}</main>
      <Toaster />
    </div>
  );
}
