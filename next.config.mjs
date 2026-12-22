import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
if (process.platform === 'win32' && !process.env.VERCEL) {
  const readlinkShimPath = path.resolve(process.cwd(), 'scripts', 'fix-exfat-readlink.cjs');
  require(readlinkShimPath);
  if (!String(process.env.NODE_OPTIONS || '').includes('fix-exfat-readlink.cjs')) {
    process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS || ''} --require ${readlinkShimPath}`.trim();
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  compress: true,
  serverExternalPackages: ['pg'],
  webpack: (config) => {
    config.resolve.symlinks = false;
    return config;
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: '/home.html' },
        { source: '/home', destination: '/home.html' },
        { source: '/promo', destination: '/home.html' },
        { source: '/app', destination: '/index.html' },
        { source: '/dashboard', destination: '/index.html' },
        { source: '/login', destination: '/login.html' },
        { source: '/signup', destination: '/signup.html' },
        { source: '/register', destination: '/signup.html' }
      ]
    };
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'"
          }
        ]
      },
      {
        source: '/fonts/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]
      },
      {
        source: '/images/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }]
      },
      {
        source: '/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }]
      },
      {
        source: '/(styles.css|styles.min.css|app.js|app.min.js)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=604800' }]
      }
    ];
  }
};

export default nextConfig;
