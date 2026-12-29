"use strict";

// Executado antes de npm ci, sem segredos. Esta etapa não reserva nem publica.
const fs = require("node:fs");
const path = require("node:path");
const { root, settings, queueFiles, scheduleCandidate, validateSettings } = require("../../blog/src/lib/ads-post/settings.cjs");

function processed(base) {
  const receipts = queueFiles(path.join(base, ".build", "ads", "usage"));
  const done = new Set(receipts.map(entry => entry.id));
  const posts = path.join(base, "content", "posts");
  if (!fs.existsSync(posts)) return done;
  for (const entry of fs.readdirSync(posts, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const raw = fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8").replaceAll("\r\n", "\n");
    if (!raw.startsWith("---\n")) continue;
    const end = raw.indexOf("\n---\n", 4);
    if (end < 0) continue;
    // Apenas o escalar simples que o gerador escreve no cabeçalho. A CLI relê o YAML completo.
    const field = /^adsRequest:[ \t]+(['"]?)([a-zA-Z0-9-]{1,90})\1[ \t]*$/m.exec(raw.slice(4, end));
    if (field) done.add(field[2]);
  }
  return done;
}

function queueDate(value) {
  const date = new Date(value);
  if (typeof value !== "string" || !/T.*(Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(date.getTime())) {
    throw new Error("A CLI deve validar a data da pauta.");
  }
  return date;
}

function ready({ env = process.env, config = settings, base = root, now = new Date() } = {}) {
  const manual = env.GITHUB_EVENT_NAME === "workflow_dispatch";
  if (!manual && env.GITHUB_EVENT_NAME !== "schedule") return false;
  if (config.enabled !== true || (manual ? config.manualEnabled : config.scheduleEnabled) !== true) return false;
  try {
    validateSettings(config);
    const done = processed(base);
    if (manual) return !done.has(env.ADS_REQUEST_ID || "run-" + env.GITHUB_RUN_ID);
    const queue = queueFiles(path.join(base, "content", "ads-pautas"));
    return Boolean(scheduleCandidate(config, now, done, queue, queueDate));
  } catch {
    // Em caso de dúvida, delegar a validação à CLI em vez de perder a rodada.
    return true;
  }
}

function run(options = {}) {
  if (ready(options)) fs.appendFileSync((options.env || process.env).GITHUB_OUTPUT, "ready=true\n");
}

if (require.main === module) run();
module.exports = { ready, run };
