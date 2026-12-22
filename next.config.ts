import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  cacheOnFrontEndNav: false,
  cacheStartUrl: false,
  // Étend le cache par défaut : nos entrées ci-dessous écrasent celles de même cacheName
  extendDefaultRuntimeCaching: true,
  workboxOptions: {
    // NB : les urlPattern sont sérialisés tels quels dans le SW servi au navigateur.
    // Toute logique doit donc être AUTONOME (pas de variable/fonction externe, sinon
    // le SW référence un symbole non défini et plante à l'exécution).
    runtimeCaching: [
      // Réponses API (créneaux, checkout, webhooks) : jamais de cache
      {
        urlPattern: ({ url }) => url.pathname.startsWith("/api/"),
        handler: "NetworkOnly",
        options: { cacheName: "apis" },
      },
      // Pages publiques : NetworkFirst, en excluant les espaces internes du cache
      {
        urlPattern: ({ request, url }) =>
          request.mode === "navigate" &&
          !["/admin", "/dispo", "/login", "/success", "/forbidden"].some(
            (p) => url.pathname === p || url.pathname.startsWith(p + "/")
          ),
        handler: "NetworkFirst",
        options: { cacheName: "pages", networkTimeoutSeconds: 2 },
      },
      // Payloads RSC (App Router) : même exclusion
      {
        urlPattern: ({ request, url }) =>
          (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) &&
          !["/admin", "/dispo", "/login", "/success", "/forbidden"].some(
            (p) => url.pathname === p || url.pathname.startsWith(p + "/")
          ),
        handler: "NetworkFirst",
        options: { cacheName: "pages-rsc", networkTimeoutSeconds: 2 },
      },
    ],
  },
});

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {},
  experimental: {
    // Les photos de téléphone dépassent souvent 1 Mo (limite par défaut des Server Actions)
    serverActions: {
      bodySizeLimit: '8mb',
    },
  },
  
  // Optimisation images pour performance mobile
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co', pathname: '/storage/v1/object/public/**' },
    ],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000, // 1 an de cache
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840], // Tailles optimisées mobile-first
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384], // Tailles d'icônes et thumbnails
    qualities: [70, 75, 80], // Couvre les quality= utilisés (carrousel hero à 80)
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  
  // Compression pour les assets statiques
  compress: true,
  
  // Optimisation du build
  poweredByHeader: false, // Masquer header X-Powered-By
  // Fix workspace root detection warning
  outputFileTracingRoot: process.cwd(),
  
  // Headers de sécurité
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'; connect-src 'self' https://*.supabase.co https://api.stripe.com https://*.resend.dev; frame-src https://checkout.stripe.com https://js.stripe.com; object-src 'none'; base-uri 'self'; form-action 'self';",
          },
        ],
      },
    ];
  },
};

export default withPWA(nextConfig);
