import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/app/trips/new"], disallow: ["/app/trips$", "/app/trips/", "/app/saved", "/app/profile", "/app/settings", "/app/place", "/app/assistant", "/login", "/signup", "/reset-password", "/update-password", "/auth/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
