import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sharper photos at smaller file sizes (served from our own files – no external image service).
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 85], deviceSizes: [640, 828, 1080, 1280, 1600, 1920, 2048] },
  async redirects() {
    // Home and Map now live inside "My trips" / the trip view.
    return [
      { source: "/app", destination: "/app/trips", permanent: false },
    ];
  },
};

export default nextConfig;
