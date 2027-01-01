const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});
const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");
/** @type {import('next').NextConfig} */
// Expose only the fields needed by public pages. The full settings document is editorial.
const { googleIntegration = {} } = require("../content/settings/integrations.json");
const { measurementSettings } = require("../content/measurement/settings.cjs");
const nextConfig = {
  experimental: { externalDir: true },
  env: {
    PUBLIC_GOOGLE_ADS_CLIENT: googleIntegration.adsClientID || "",
    PUBLIC_GOOGLE_ADS_SLOT: googleIntegration.adsSlot || "",
    ...measurementSettings(googleIntegration, process.env),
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

module.exports = phase => withBundleAnalyzer(phase === PHASE_DEVELOPMENT_SERVER ? {
  ...nextConfig,
  output: undefined,
  async redirects() {
    // Links in Markdown and the covers shared with the landing use origin-relative URLs.
    // Published builds mount both applications on one domain. Locally the landing owns them.
    const landingRoutes = [
      { source: "/", path: "/" },
      { source: "/:section(contato|contatos|servicos|sobre)", path: "/:section/" },
      { source: "/apps/:path*", path: "/apps/:path*/" },
      { source: "/catalogo/:path*", path: "/catalogo/:path*/" },
      { source: "/:asset(box-[1-5]\\.jpg|bg-fundo-white\\.jpg|bg-section\\.jpg|3d-mark-[23](?:-[de])?\\.png)", path: "/:asset" },
    ];
    return landingRoutes.map(({ source, path }) => ({
      source, destination: "http://localhost:3000" + path,
      basePath: false, permanent: false,
    }));
  },
} : nextConfig);
