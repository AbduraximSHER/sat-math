import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Wrangler bindings (D1 and so on) for `next dev` only. During `next build` several
// workers would each start a local database and lock each other out.
if (process.env.NODE_ENV === "development") initOpenNextCloudflareForDev();

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

/**
 * No script-src: Next.js pages run inline scripts. The MCP consent page sends its own,
 * stricter policy, and on Workers (OpenNext) a header set here overrides a route's
 * own header of the same name, so that page is left out.
 */
const contentSecurityPolicy = [{ key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    // The level test replaced the separate diagnostic test.
    return [{ source: "/diagnostika", destination: "/daraja", permanent: true }];
  },
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/icon" }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/((?!mcp/authorize).*)", headers: contentSecurityPolicy },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
