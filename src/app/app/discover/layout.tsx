import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Upptäck Europa med tåg",
  description: "245 utvalda platser för en Interrail-resa – städer, kust, berg och små orter, med tågförbindelser, karta och idéer.",
  alternates: { canonical: "/app/discover" },
  openGraph: { title: "Upptäck Europa med tåg", description: "245 utvalda platser för en Interrail-resa – städer, kust, berg och små orter, med tågförbindelser, karta och idéer.", url: "/app/discover", type: "website" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
