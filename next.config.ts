import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // Home and Map now live inside "My trips" / the trip view.
    return [
      { source: "/app", destination: "/app/trips", permanent: false },
      { source: "/app/map", destination: "/app/trips", permanent: false },
    ];
  },
};

export default nextConfig;
