const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");
const { googleIntegration } = require("../content/settings/integrations.json");
const { measurementSettings } = require("../content/measurement/settings.cjs");

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { externalDir: true },
  env: measurementSettings(googleIntegration, process.env),
  reactStrictMode: true,
  trailingSlash: true,
  images: {
    unoptimized: true,
    qualities: [75, 100],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
        port: "",
        pathname: "/u/**",
      },
      {
        protocol: "https",
        hostname: "i.imgur.com",
        port: "",
        pathname: "**",
      },
    ],
  },
};

module.exports = phase => {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return { ...nextConfig, output: "export" };
  return {
    ...nextConfig,
    async redirects() {
      // Leave the landing origin when opening an editorial page in development.
      return [{
        source: "/blog/:path*",
        destination: "http://localhost:3001/blog/:path*/",
        permanent: false,
      }];
    },
  };
};
