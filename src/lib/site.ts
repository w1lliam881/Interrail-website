/** Canonical site origin for metadata, sitemap and structured data. Set NEXT_PUBLIC_SITE_URL for a custom domain. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://interrail-website.vercel.app")
).replace(/\/$/, "");
