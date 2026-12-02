import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Planera en Interrail-resa",
  description: "Välj länder på kartan, resans längd och ditt Interrail-pass – få rundresor med hemresa, resdagar och uppskattad budget.",
  alternates: { canonical: "/app/trips/new" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
