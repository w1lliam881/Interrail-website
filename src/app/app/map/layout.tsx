import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Europas järnvägar på karta",
  description: "Se Europas järnvägsnät, våra tågförbindelser och alla destinationer på en karta – och lägg till platser i din resa.",
  alternates: { canonical: "/app/map" },
  openGraph: { title: "Europas järnvägar på karta", description: "Se Europas järnvägsnät, våra tågförbindelser och alla destinationer på en karta – och lägg till platser i din resa.", url: "/app/map", type: "website" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
