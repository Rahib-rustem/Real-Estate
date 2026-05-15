/** @type {import('next').NextConfig} */
const {
  URL_ENV_DEFAULTS,
  apiOriginFromRawBaseUrl,
} = require("@apartments/shared");

// Defaults match apps/public/.env.example and `.env.development` (local dev).
// Production: set NEXT_PUBLIC_* in the host environment (do not rely on these fallbacks).
const DEFAULT_PUBLIC_BASE =
  process.env.NEXT_PUBLIC_BASE_URL || URL_ENV_DEFAULTS.devPublicSiteOrigin;
const DEFAULT_PUBLIC_API =
  process.env.NEXT_PUBLIC_API_URL ||
  URL_ENV_DEFAULTS.devPublicApiUrlWithApiPath;

const devApiPort = new URL(URL_ENV_DEFAULTS.devApiOrigin).port;
const devAdminPort = new URL(URL_ENV_DEFAULTS.devAdminOrigin).port;

const nextConfig = {
  // Transpile workspace packages for proper resolution
  transpilePackages: [
    "@apartments/ui",
    "@apartments/shared",
    "@apartments/api-client",
    "@apartments/design-system",
  ],

  // Disable StrictMode in development to prevent duplicate requests/renders
  reactStrictMode: process.env.NODE_ENV === "production",

  // Enable compression
  compress: true,

  // Completely disable source maps to prevent __nextjs_original-stack-frames requests
  productionBrowserSourceMaps: false,

  // Webpack configuration to prevent source map issues
  webpack: (config, { dev, isServer }) => {
    const path = require("path");
    const root = path.resolve(__dirname, "../..");
    // Resolve workspace packages (Next.js may not resolve them from monorepo root)
    config.resolve.alias = {
      ...config.resolve.alias,
      "@apartments/ui": path.join(root, "packages/ui"),
      "@apartments/shared": path.join(root, "packages/shared"),
      "@apartments/api-client": path.join(root, "packages/api-client"),
      "@apartments/design-system": path.join(root, "packages/design-system"),
    };
    if (dev && !isServer) {
      // Completely disable source maps in development browser
      config.devtool = false;
      // Disable Next.js error overlay source map fetching
      config.optimization = {
        ...config.optimization,
        minimize: false,
      };
    }
    return config;
  },

  // Disable Next.js error overlay to prevent __nextjs_original-stack-frames requests
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },

  // Power optimized image loading
  images: {
    formats: ["image/avif", "image/webp"], // Modern formats for better compression
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 2592000, // Cache optimized images for 30 days
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",

    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: devApiPort,
        pathname: "/api/v1/media/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: devAdminPort,
        pathname: "/**",
      },
      // Production media hostname (set MEDIA_HOSTNAME env var)
      ...(process.env.MEDIA_HOSTNAME
        ? [
            {
              protocol: "https",
              hostname: process.env.MEDIA_HOSTNAME,
              pathname: "/**",
            },
          ]
        : []),
      // bina.azstatic.com - residential complex logos (imported/migrated data)
      {
        protocol: "https",
        hostname: "bina.azstatic.com",
        pathname: "/**",
      },
      // Google Cloud Storage - building/listing images (bd-az-01 bucket)
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
        pathname: "/**",
      },
      // Mayak Residence - residential complex/product images
      {
        protocol: "https",
        hostname: "admin.mayakresidence.az",
        pathname: "/**",
      },
    ],
  },

  // Performance optimizations (serverComponentsExternalPackages moved to serverExternalPackages in Next 15)
  serverExternalPackages: [],

  // Output configuration for better performance
  output: "standalone", // Optimize for production builds

  // Ensure client bundle sees URLs during build/SSR when shell env is empty
  env: {
    NEXT_PUBLIC_BASE_URL: DEFAULT_PUBLIC_BASE,
    NEXT_PUBLIC_API_URL: DEFAULT_PUBLIC_API,
    API_URL: process.env.API_URL || DEFAULT_PUBLIC_API,
  },

  // Headers for caching and security
  async headers() {
    return [
      // Cache static assets
      {
        source: "/:all*(svg|jpg|jpeg|png|gif|ico|webp|avif|woff|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Security and performance headers
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  // Redirects (if needed)
  async redirects() {
    return [
      // Example: Redirect old URLs to new ones
      // {
      //   source: '/old-path',
      //   destination: '/new-path',
      //   permanent: true,
      // },
    ];
  },

  // Proxy API requests so browser uses same-origin (no CORS).
  async rewrites() {
    const backendOrigin = apiOriginFromRawBaseUrl(DEFAULT_PUBLIC_API);
    return [
      // Media proxy: /api/media/* -> /api/v1/media/* (API uses versioned routes)
      {
        source: "/api/media/:path*",
        destination: `${backendOrigin}/api/v1/media/:path*`,
      },
      // All other API requests
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
