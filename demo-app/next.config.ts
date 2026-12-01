import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets several local dev servers run side by side (e.g. NEXT_DIST_DIR=.next-qa next dev -p 3101).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() {
    // Paths from the main site, kept working in the demo.
    return [
      { source: "/app", destination: "/trips", permanent: false },
      { source: "/app/discover", destination: "/explore", permanent: false },
      { source: "/app/discover/:id", destination: "/destinations/:id", permanent: false },
      { source: "/app/trips/new", destination: "/plan", permanent: false },
      { source: "/app/trips/:id", destination: "/trips/:id", permanent: false },
      { source: "/app/trips", destination: "/trips", permanent: false },
      { source: "/app/saved", destination: "/explore/wishlist", permanent: false },
      { source: "/app/map", destination: "/explore?view=map", permanent: false },
    ];
  },
};

export default nextConfig;
