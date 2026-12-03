import type { Metadata } from "next";

/** Personal settings – never indexed. */
export const metadata: Metadata = { title: "Inställningar", robots: { index: false, follow: true } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
