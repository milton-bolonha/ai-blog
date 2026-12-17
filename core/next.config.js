const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});
/** @type {import('next').NextConfig} */
// Expose only the fields needed by public pages. The full settings document is editorial.
const { googleIntegration = {} } = require("../content/settings/integrations.json");
const nextConfig = {
  env: {
    PUBLIC_GOOGLE_ADS_CLIENT: googleIntegration.adsClientID || "",
    PUBLIC_GOOGLE_ADS_SLOT: googleIntegration.adsSlot || "",
    PUBLIC_GOOGLE_ANALYTICS_ID: googleIntegration.gaID || "",
    PUBLIC_GOOGLE_ADS_ACCOUNT: googleIntegration.adsAccount || "",
  },
  reactStrictMode: false,
  output: "export",
  basePath: "/blog",
  trailingSlash: true,

  images: {
    unoptimized: true,
    deviceSizes: [350, 480, 640, 768, 960, 1250, 2048],
    loader: "custom",
    loaderFile: "./src/lib/imgLoader.js",
    formats: ["image/webp"],
  },
};

module.exports = withBundleAnalyzer(nextConfig);
