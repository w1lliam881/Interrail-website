import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "On The Rail",
    short_name: "On The Rail",
    description: "Planera din Interrail-resa genom Europa – rutt, karta och resplan på ett ställe.",
    start_url: "/app/trips",
    scope: "/",
    display: "standalone",
    background_color: "#F5F0E7",
    theme_color: "#22342C",
    lang: "sv",
    categories: ["travel", "navigation"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
