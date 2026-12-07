/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://portfolio-ms-2026.firebasestorage.app https://mohanasundaram-portfolio-2026-v3.vercel.app https://mohanasundaram.site https://www.mohanasundaram.site https://mohanasundaram.dev",
  "connect-src 'self' https://api.emailjs.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.firebasedatabase.app wss://*.firebasedatabase.app",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverComponentsExternalPackages: ['firebase-admin', 'mongodb'],
  },
  images: {
    formats: ['image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'portfolio-ms-2026.firebasestorage.app',
      },
      {
        protocol: 'https',
        hostname: 'mohanasundaram-portfolio-2026-v3.vercel.app',
      },
      {
        protocol: 'https',
        hostname: 'mohanasundaram.site',
      },
      {
        protocol: 'https',
        hostname: 'www.mohanasundaram.site',
      },
      {
        protocol: 'https',
        hostname: 'mohanasundaram.dev',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/certificates',
        destination: '/achievements',
        permanent: true,
      },
      {
        source: '/certificates/:slug*',
        destination: '/achievements/:slug*',
        permanent: true,
      },
      {
        source: '/patents',
        destination: '/achievements#intellectual-property',
        permanent: true,
      },
      {
        source: '/work',
        destination: '/projects',
        permanent: true,
      },
      {
        source: '/portfolio',
        destination: '/projects',
        permanent: true,
      },
    ];
  },
  async headers() {
    const commonSecurityHeaders = [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
      { key: 'Content-Security-Policy', value: cspDirectives },
      ...(process.env.NODE_ENV === 'production'
        ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
        : []),
    ];

    return [
      {
        source: '/:path*',
        headers: commonSecurityHeaders,
      },
      {
        source: '/admin/:path*',
        headers: [
          ...commonSecurityHeaders,
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, private' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
      {
        source: '/api/admin/:path*',
        headers: [
          ...commonSecurityHeaders,
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, private' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        ],
      },
    ];
  },
};

export default nextConfig;
