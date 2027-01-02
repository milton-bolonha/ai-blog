const { parse } = require("node-html-parser");
const { siteUrl } = require("../../content/settings/business.json");
const host = new URL(siteUrl).hostname.replace(/^www\./, "");

// Routes are matched by segment. An article like /blog/login-pelo-celular/ is public.
function isCrmPath(pathname) {
  let path = pathname;
  try { path = decodeURIComponent(path); } catch { /* Keep literal percent signs. */ }
  return /^\/+(?:login|dashboard|_crm)(?:[/?#]|\.html?$|$)/i.test(path.replaceAll("\\", "/"));
}

function assertCrmShell(doc) {
  const tags = doc.querySelectorAll('head meta[name="robots"]');
  const directives = tags[0]?.getAttribute("content")?.toLowerCase().split(/\s*,\s*/) ?? [];
  if (tags.length !== 1 || !["noindex", "nofollow", "noarchive"].every(d => directives.includes(d)) ||
      directives.includes("index") || directives.includes("follow") ||
      doc.querySelector('link[rel="canonical"], link[rel="alternate"], script[type="application/ld+json"], meta[property^="og:"], meta[name^="twitter:"]') ||
      !doc.querySelector('script[type="module"]')?.getAttribute("src")?.startsWith("/_crm/assets/") ||
      doc.querySelector("#root")?.innerHTML.trim() !== "") {
    throw new Error("A tela do CRM deve estar vazia, sem dados de SEO e com noindex e nofollow.");
  }
}

function verifySeoReferences(file, source, blogExport) {
  const base = new URL((blogExport ? "/blog/" : "/") + file, siteUrl);
  function check(value) {
    if (!value) return;
    const url = URL.parse(value, base);
    if (url && url.hostname.replace(/^www\./, "") === host && isCrmPath(url.pathname)) {
      throw new Error("Referência pública ao CRM em " + file);
    }
  }
  function checkData(json) {
    JSON.parse(json, (_, value) => {
      if (typeof value === "string" && value.includes("/")) check(value);
      return value;
    });
  }
  if (/\.xml$/i.test(file)) {
    // Sitemaps, image entries, RSS, Atom and the alternate URLs in each feed.
    for (const [, value] of source.matchAll(/<(?:[\w-]+:)?(?:loc|link|id|guid|uri|url)\b[^>]*>\s*(?:<!\[CDATA\[)?([^<\]\s]+)/gi)) check(value);
    for (const [, value] of source.matchAll(/\b(?:href|src|url)\s*=\s*["']([^"']+)["']/gi)) check(value);
  } else if (/(?:^|\/)llms\.txt$/i.test(file)) {
    for (const [, value] of source.matchAll(/\]\(([^)\s]+)\)/g)) check(value);
  } else if (/(?:^|\/)robots\.txt$/i.test(file)) {
    // Do not hide the noindex directive behind Disallow.
    for (const match of source.matchAll(/^[ \t]*(?:sitemap|allow|disallow):[ \t]*(\S+)/gim)) check(match[1]);
  } else if (/\.webmanifest$|(?:^|\/)_next\/data\/.+\.json$/i.test(file)) {
    checkData(source);
  } else if (/\.html?$/i.test(file)) {
    const doc = parse(source);
    if (!blogExport && /^(?:login|dashboard)\/index\.html$/.test(file)) {
      assertCrmShell(doc);
      return;
    }
    if (isCrmPath(base.pathname)) throw new Error("HTML inesperado em rota do CRM.");
    // Only crawlable URLs and metadata. The home has a necessary Identity callback
    // inside an ordinary script, which must not be treated as a navigation link.
    for (const node of doc.querySelectorAll("[href], [src], [action], meta[content]")) {
      check(node.getAttribute("href") || node.getAttribute("src") || node.getAttribute("action"));
      const content = node.getAttribute("content");
      if (content?.includes("/")) check(content.replace(/^\d+;\s*url=/i, ""));
    }
    for (const node of doc.querySelectorAll('script[type="application/ld+json"]')) checkData(node.rawText);
  }
}

module.exports = { isCrmPath, assertCrmShell, verifySeoReferences };
