const nextConfig = {
  poweredByHeader: false,
  compress: true,
  experimental: {
    optimizePackageImports: ['@supabase/supabase-js', '@supabase/ssr'],
    staleTimes: {
      dynamic: 30,    // Cache dynamic pages for 30s on the client
      static: 300,    // Cache static pages for 5 min on the client
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'irdlflbcugzmxazeuyod.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  webpack(config, { isServer }) {
    // Keep Next's Link runtime in a named browser chunk. Some desktop content
    // blockers falsely reject the deterministic numeric chunk URL, which can
    // leave otherwise healthy pages blank while mobile continues to work.
    if (!isServer && config.optimization?.splitChunks?.cacheGroups) {
      config.optimization.splitChunks.cacheGroups.nextLinkRuntime = {
        test: /[\\/]next[\\/]dist[\\/]client[\\/]link\.js$/,
        name: 'next-link-runtime',
        chunks: 'all',
        enforce: true,
        priority: 100,
      };
    }

    return config;
  },
  async headers() {
    return [
      {
        source: '/admin/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, proxy-revalidate',
          },
          {
            key: 'CDN-Cache-Control',
            value: 'no-store',
          },
          {
            key: 'Vercel-CDN-Cache-Control',
            value: 'no-store',
          },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: process.env.NODE_ENV === 'development'
              ? 'no-store, no-cache, must-revalidate'
              : 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(.*)\\.(woff2?|ttf|eot|otf)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(.*)\\.(jpg|jpeg|png|gif|webp|svg|ico)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''} https://cdn.jsdelivr.net https://checkout.razorpay.com https://cdn.razorpay.com/static/widget/subscription-button.js https://www.googletagmanager.com`,
              "style-src 'self' 'unsafe-inline'",
              "font-src 'self'",
              `img-src 'self' data: blob: https://*.supabase.co https://*.supabase.in https://*.razorpay.com https://www.googletagmanager.com https://www.google-analytics.com${process.env.NODE_ENV === 'development' ? ' http://localhost:54321 http://127.0.0.1:54321' : ''}`,
              `connect-src 'self' https://*.supabase.co https://*.supabase.in wss://*.supabase.co wss://*.supabase.in${process.env.NODE_ENV === 'development' ? ' http://localhost:54321 http://127.0.0.1:54321 ws://localhost:54321 ws://127.0.0.1:54321' : ''} https://openrouter.ai https://*.razorpay.com https://api.razorpay.com https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com`,
              "frame-src 'self' https://*.razorpay.com https://api.razorpay.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};
export default nextConfig;
