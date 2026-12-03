import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Färdiga Interrail-rutter",
  description: "Sexton kuraterade tågresor genom Europa – från Atlantkusten till Balkan – kontrollerade mot tågnätet och klara att göra till din egen.",
  alternates: { canonical: "/app/journeys" },
  openGraph: { title: "Färdiga Interrail-rutter", description: "Sexton kuraterade tågresor genom Europa – från Atlantkusten till Balkan – kontrollerade mot tågnätet och klara att göra till din egen.", url: "/app/journeys", type: "website" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
