import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'cdn.myanimelist.net',
      },
      {
        protocol: 'https',
        hostname: 'media.kitsu.app',
      },
      {
        protocol: 'https',
        hostname: 'static.tvmaze.com',
      },
    ],
  },
};

export default nextConfig;
