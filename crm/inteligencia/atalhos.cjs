const { start, dashboard } = require("./servidor.cjs");
const loopback = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

function localNavigation(req) {
  const { headers, socket } = req;
  if (req.method !== "GET" || !loopback.has(socket.remoteAddress)) return false;
  if (!/^(?:localhost|127\.0\.0\.1|\[::1\]):3000$/.test(headers.host)) return false;
  if (headers.origin && headers.origin !== "http://" + headers.host) return false;
  if (headers["x-forwarded-host"] && headers["x-forwarded-host"] !== headers.host) return false;
  const forwarded = headers["x-forwarded-for"];
  if (forwarded && !String(forwarded).split(",").every(ip => loopback.has(ip.trim()))) return false;
  if (headers["sec-fetch-dest"] && headers["sec-fetch-dest"] !== "document") return false;
  return !headers["sec-fetch-mode"] || headers["sec-fetch-mode"] === "navigate";
}

// Uma instância por processo da landing, inclusive para abas abertas em paralelo.
let preview;
async function openLocalDashboard(req, res, route) {
  if (process.env.NODE_ENV !== "development" || !localNavigation(req) ||
      !dashboard.test(route)) return { notFound: true };
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  preview ??= start().catch(error => {
    preview = undefined;
    throw error;
  });
  const { link } = await preview;
  const destination = new URL(link);
  destination.pathname = route;
  res.writeHead(302, { Location: destination.href }).end();
  return { props: {} };
}

if (require.main === module) start().then(({ link }) => {
  console.log("CRM · prévia local. Ctrl+C encerra o acesso.\n" + link.replace('/#', '/dashboard#'));
  console.log("Centro de Inteligência\n" + link.replace('/#', '/dashboard/inteligencia#'));
  console.log("Imagens para redes\n" + link.replace('/#', '/dashboard/redes#'));
  console.log("Ads → Ads · pesquisas e criação de anúncios\n" + link.replace('/#', '/dashboard/ads#'));
}).catch(() => {
  console.error("Confira o Node, os cadastros da edição e as dependências instaladas na raiz.");
  process.exitCode = 1;
});
async function closePreview() {
  const active = await preview;
  active?.server.close();
  preview = undefined;
}
module.exports = { start, openLocalDashboard, localNavigation, closePreview };
