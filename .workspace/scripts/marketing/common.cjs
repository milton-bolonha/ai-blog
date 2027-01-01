const fs = require("node:fs");
const path = require("node:path");
const { DateTime } = require("luxon");
const { root, business, settings } = require("../../../blog/src/lib/ads-post/host.cjs");
const { check } = require("../../../blog/src/lib/ads-post/settings.cjs");
const { directory } = require("../editorial-output.cjs");

const site = new URL(business.siteUrl).origin;
function workspace(base = root) {
  return directory(directory(base, ".build"), "marketing");
}

function read(folder, name) {
  const file = path.join(folder, name);
  const info = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!info) return null;
  check(info.isFile() && info.size <= 32 * 1024 * 1024, "Arquivo local inválido ou maior que 32 MB.");
  return fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
}

function publicPath(value) {
  if (typeof value !== "string" || value.length > 500 || /[\\?#\s]|\d{7}/.test(value)) return null;
  const raw = value.startsWith(site + "/") ? value.slice(site.length) : value;
  if (!/^\/(?:[a-z0-9_-]+\/)*(?:[a-z0-9_-]+(?:\.stories\.amp\.html)?)?$/.test(raw) ||
      /\/(?:drafts?|login|api|admin|dashboard|preview|404)(?:\/|$)/.test(raw)) return null;
  return raw.endsWith("/") || raw.endsWith(".html") ? raw : raw + "/";
}

const interval = (start, end) => ({ startDate: start.toISODate(), endDate: end.toISODate() });
function periods(month, now = new Date()) {
  const today = DateTime.fromJSDate(now, { zone: "America/Los_Angeles" }).startOf("day");
  const cutoff = today.minus({ days: 3 });
  if (month !== undefined) {
    const first = DateTime.fromISO(month + "-01", { zone: today.zoneName });
    const last = first.plus({ months: 1 }).minus({ days: 1 });
    check(/^\d{4}-\d\d$/.test(month) && first.isValid && last <= cutoff, "Use --mes AAAA-MM com um mês encerrado há pelo menos três dias.");
    return { current: interval(first, last), prior: interval(first.minus({ months: 1 }), first.minus({ days: 1 })) };
  }
  return { current: interval(cutoff.minus({ days: 27 }), cutoff),
    prior: interval(cutoff.minus({ days: 55 }), cutoff.minus({ days: 28 })) };
}

function queryText(value) {
  if (typeof value !== "string") return "";
  const term = value.normalize("NFC").trim().replace(/\s+/g, " ");
  return /^[\p{L}\d %?,ºª-]{3,100}$/u.test(term) && !/(?:\D*\d){7}/.test(term) ? term : "";
}

module.exports = { check, read, workspace, publicPath, queryText, site, settings, periods };
