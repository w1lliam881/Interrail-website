import type { Metadata } from "next";
import { JsonLd } from "@/lib/jsonld";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Interrail-guide: pass, resdagar, platsbokning och nattåg",
  description: "Så fungerar Interrail-passet och resdagarna, när du behöver platsbokning, hur nattåg fungerar och hur du planerar tempot – med länkar till officiella källor.",
  alternates: { canonical: "/guide" },
  openGraph: { type: "article", title: "Interrail-guide", url: "/guide" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: "Interrail-guide: pass, resdagar, platsbokning och nattåg", inLanguage: "sv", url: `${SITE_URL}/guide`, publisher: { "@type": "Organization", name: "On The Rail" } }} />
      {children}
    </>
  );
}
