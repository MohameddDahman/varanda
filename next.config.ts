import type { NextConfig } from "next";

// Photos uploaded in the admin are served from Convex file storage.
const convex = process.env.NEXT_PUBLIC_CONVEX_URL ? new URL(process.env.NEXT_PUBLIC_CONVEX_URL) : null;
// The account-free local backend (scripts/convex-local.mjs) serves from 127.0.0.1.
const localConvex = convex && ["127.0.0.1", "localhost"].includes(convex.hostname) ? convex : null;

/**
 * An Accept-Language header that ranks Arabic above English: Arabic comes
 * before any English entry (browsers list languages best first), e.g.
 * "ar-EG,ar;q=0.9,en;q=0.8" or "fr-FR,fr;q=0.9,ar;q=0.8" - not "en-US,ar".
 */
const ARABIC_FIRST = "(?:\\s*(?!en)(?!ar)[^,]*,)*\\s*ar(?:[-;,].*)?";

// Cache Components / Partial Prefetching are left off on purpose: every page is
// static content, and keeping hidden routes mounted (Activity) would fight the
// GSAP scroll scenes and the door page transition.
const nextConfig: NextConfig = {
  images: {
    // Resized by our own /api/img route (cached by the CDN), not Vercel's paid optimizer.
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    qualities: [60, 75, 85],
    remotePatterns: [
      { protocol: "https", hostname: "*.convex.cloud", pathname: "/api/storage/**" },
      ...(localConvex ? [{ protocol: "http" as const, hostname: localConvex.hostname, port: localConvex.port, pathname: "/api/storage/**" }] : []),
    ],
    // The optimizer refuses private addresses unless told otherwise; only ever for the local backend.
    dangerouslyAllowLocalIP: Boolean(localConvex),
  },
  async redirects() {
    // The bare domain, sent to a language by Vercel's routing instead of the
    // proxy - a server function on every first visit. Same choice as the
    // proxy: the saved language (LANG_COOKIE, src/i18n/config.ts), else Arabic
    // when the browser ranks it above English, else English.
    return [
      { source: "/", has: [{ type: "cookie", key: "lang", value: "ar" }], destination: "/ar", permanent: false },
      { source: "/", has: [{ type: "cookie", key: "lang", value: "en" }], destination: "/en", permanent: false },
      { source: "/", has: [{ type: "header", key: "accept-language", value: ARABIC_FIRST }], destination: "/ar", permanent: false },
      { source: "/", destination: "/en", permanent: false },
    ];
  },
};

export default nextConfig;
