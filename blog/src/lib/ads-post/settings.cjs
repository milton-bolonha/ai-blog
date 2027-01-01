const fs = require("node:fs");
const path = require("node:path");
const { sources } = require("./source-catalog.cjs");
const { root, content, settings, region: { markets, validRegion } } = require("./host.cjs");
const weekdays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const regions = new Intl.DisplayNames("pt-BR", { type: "region" });

function marketName(market) {
  check(markets.includes(market), "Escolha um país da lista em Ads Post.");
  return regions.of(market);
}

class EditorialError extends Error {}

function check(ok, message) {
  if (!ok) throw new EditorialError(message);
}

function line(value, max = 180) {
  check(typeof value === "string" && value.length <= max &&
    !/[\p{Cc}\p{Cf}<>]|https?:|www\.|[@]/iu.test(value), "Use texto simples dentro do limite editorial.");
  return value.trim();
}

function dateOf(value, message = "Use data ISO com fuso, como 2030-06-01T10:17:00-03:00.") {
  const { DateTime } = require("luxon");
  const time = typeof value === "string" && /T.*(Z|[+-]\d\d:\d\d)$/.test(value) &&
    DateTime.fromISO(value, { setZone: true });
  check(time?.isValid, message);
  return time.toJSDate();
}

function intervalStart(config) {
  check(Number.isInteger(config.intervalDays) && config.intervalDays >= 1 && config.intervalDays <= 365,
    "Informe um intervalo de 1 a 365 dias.");
  const date = config.intervalStart;
  const start = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date) : NaN;
  check(Number.isFinite(start) && new Date(start).toISOString().slice(0, 10) === date,
    "Escolha uma data inicial válida para a agenda por intervalo.");
  return start;
}

function validateSettings(config) {
  const country = marketName(config.market);
  const language = config.language;
  check(validRegion(language, config.market),
    "Use pt, es ou en com o código de " + country + " (-" + config.market + ").");
  check(config.output === "draft" &&
    config.maxDraftsPerRun === 1 && config.timezone === "America/Sao_Paulo", "Confira a saída em rascunho, o limite por rodada e o fuso.");
  for (const key of ["enabled", "manualEnabled", "publishEnabled", "scheduleEnabled"]) {
    check(typeof config[key] === "boolean", "Interruptor editorial inválido.");
  }
  check(config.autoPublish === undefined || typeof config.autoPublish === "boolean", "Publicação automática inválida.");
  for (const [key, min, max] of [["maxThemes", 1, 4], ["maxCandidates", 1, 3], ["maxDaily", 0, 20], ["maxMonthly", 0, 200]]) {
    check(Number.isInteger(config[key]) && config[key] >= min && config[key] <= max, "Limite inválido em " + key + ".");
  }
  check(Array.isArray(config.themes) && config.themes.length && config.themes.length <= 50 &&
    config.themes.every(t => line(t, 100)), "Informe os temas do projeto.");
  const flags = config.sources;
  check(flags === undefined || (flags && typeof flags === "object" && !Array.isArray(flags) &&
    Object.entries(flags).every(([key, active]) => sources.includes(key) && typeof active === "boolean")),
    "Revise os interruptores das fontes.");
  check(weekdays.includes(config.weekday) && ["daily", "weekly", "interval"].includes(config.frequency) &&
    typeof config.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(config.time), "Agenda inválida. Confira dia, frequência e hora.");
  if (config.frequency === "interval") intervalStart(config);
  return config;
}

function brief(config, override = {}) {
  const mode = override.mode || config.mode;
  const title = line(override.title ?? config.title ?? "", 140);
  const theme = line(override.theme ?? config.theme ?? "", 100);
  check(["auto", "theme", "fixedTitle", "suggestOnly"].includes(mode), "Modo editorial inválido.");
  check(mode !== "fixedTitle" || title.length >= 5, "Informe um título de pelo menos cinco caracteres.");
  check(mode !== "theme" || theme.length >= 3, "Informe o tema da pauta.");
  const list = name => {
    const values = override[name] ?? [];
    check(Array.isArray(values) && values.length <= 20 && values.every(v => line(v, 70)), "Lista de termos inválida.");
    return values;
  };
  const disabled = list("sourcesDisabled");
  check(disabled.every(name => sources.includes(name)), "Fonte desconhecida.");
  return {
    mode, title: mode === "fixedTitle" ? title : "",
    theme: mode === "auto" ? "" : theme,
    requiredTerms: list("requiredTerms"), excludedTerms: list("excludedTerms"),
    sourcesDisabled: disabled, publishAt: override.publishAt ? dateOf(override.publishAt).toISOString() : null,
  };
}

function queueFiles(directory = path.join(content, "ads-pautas")) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".json"))
    .map(entry => JSON.parse(fs.readFileSync(path.join(directory, entry.name), "utf8")));
}

// A Action decide se vale instalar dependências pelo mesmo calendário da CLI.
// No preflight só importa a data civil candidata. A CLI também confere o instante.
function scheduleCandidate(config, now, done, queue = [], parseDate = dateOf) {
  if (!config.enabled || !config.scheduleEnabled) return null;
  const pending = queue.filter(item => item.state === "ready").map(item => {
    check(/^[a-zA-Z0-9-]{1,80}$/.test(item.requestId), "Identificador de pauta inválido.");
    const id = "pauta-" + item.requestId;
    const at = parseDate(item.generateAt);
    check(!item.publishAt || parseDate(item.publishAt) > at, "A publicação deve ser posterior à geração.");
    return { id, at, item, recurring: false };
  }).filter(entry => entry.at <= now && !done.has(entry.id)).sort((a, b) => a.at - b.at);
  if (pending.length) return pending[0];

  const format = new Intl.DateTimeFormat("en", {
    timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const local = Object.fromEntries(format.formatToParts(now).map(part => [part.type, part.value]));
  // UTC aqui é apenas uma régua de datas civis, sem o efeito de dias de 23 ou 25 horas.
  const day = new Date(Date.UTC(+local.year, +local.month - 1, +local.day));
  if (local.hour + ":" + local.minute < config.time) day.setUTCDate(day.getUTCDate() - 1);
  if (config.frequency === "weekly") {
    if (weekdays[(day.getUTCDay() + 6) % 7] !== config.weekday) return null;
  } else if (config.frequency === "interval") {
    const elapsed = (day.getTime() - intervalStart(config)) / 86400000;
    if (elapsed < 0 || elapsed % config.intervalDays !== 0) return null;
  } else if (config.frequency !== "daily") {
    return null;
  }
  const date = day.toISOString().slice(0, 10);
  const id = "agenda-" + date.replaceAll("-", "") + "-" + config.time.replace(":", "");
  return done.has(id) ? null : { id, date, recurring: true };
}

function scheduled(config, now, done, queue = []) {
  const candidate = scheduleCandidate(config, now, done, queue);
  if (!candidate?.recurring) return candidate;
  const { DateTime } = require("luxon");
  const at = DateTime.fromISO(candidate.date + "T" + config.time, { zone: config.timezone }).toJSDate();
  if (at > now || now - at >= 86400000) return null;
  return { id: candidate.id, at, item: {}, recurring: true };
}

module.exports = { root, content, settings, markets, marketName, EditorialError, check, line, dateOf,
  validateSettings, brief, scheduleCandidate, scheduled, queueFiles };
