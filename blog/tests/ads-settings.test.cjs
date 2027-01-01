const test = require("node:test");
const assert = require("node:assert/strict");
const {
  settings, markets, marketName, validateSettings, scheduled, EditorialError,
} = require("../src/lib/ads-post/settings.cjs");

const agenda = { ...settings, enabled: true, scheduleEnabled: true, time: "08:17", weekday: "monday" };
const interval = { ...agenda, frequency: "interval", intervalStart: "2027-12-30", intervalDays: 3 };
const due = (config, now, done = [], queue = []) => scheduled(config, new Date(now), new Set(done), queue);

test("Ads Post aceita país ISO e idioma da mesma região e preserva configurações anteriores", () => {
  assert.equal(new Set(markets).size, 249);
  assert.equal(marketName("BR"), "Brasil");
  assert.equal(settings.autoPublish, false);
  const previous = { ...settings };
  delete previous.autoPublish;
  delete previous.intervalStart;
  delete previous.intervalDays;
  assert.equal(validateSettings(previous), previous);
  for (const language of ["pt-BR", "pt-PT", "es-MX", "en-US", "en-GB"]) {
    const config = { ...settings, market: language.slice(-2), language };
    assert.equal(validateSettings(config), config);
  }
  for (const [market, language] of [["ZZ", "pt-ZZ"], ["br", "pt-br"], ["BR", "pt-PT"], ["MX", "es"],
    ["FR", "fr-FR"], ["BR", ["pt-BR"]], ["BR", "pt-BR\n"]]) {
    assert.throws(() => validateSettings({ ...settings, market, language }), EditorialError);
  }
});

test("Ads Post exige data local real e limites válidos e recusa interruptores em texto", () => {
  validateSettings(interval);
  for (const invalid of [
    { intervalDays: 0 }, { intervalDays: 366 }, { intervalDays: 1.5 }, { intervalDays: "3" },
    { intervalStart: "2027-02-29" }, { intervalStart: "2028-01-01T00:00:00Z" }, { intervalStart: "" },
    { autoPublish: "true" }, { autoPublish: null }, { time: "24:00" }, { frequency: "other" },
  ]) assert.throws(() => validateSettings({ ...interval, ...invalid }), EditorialError);
});

test("a cada X dias respeita a primeira data de São Paulo, viradas de ano e ano bissexto", () => {
  assert.equal(due(interval, "2027-12-27T11:17:00Z"), null);
  assert.equal(due(interval, "2027-12-30T11:16:59Z"), null);
  assert.equal(due(interval, "2027-12-30T11:17:00Z").id, "agenda-20271230-0817");
  assert.equal(due(interval, "2027-12-31T11:17:00Z"), null);
  assert.equal(due(interval, "2028-01-01T11:17:00Z"), null);
  const next = due(interval, "2028-01-03T00:00:00Z");
  assert.equal(next.id, "agenda-20280102-0817");
  assert.equal(next.recurring, true);
  assert.equal(next.at.toISOString(), "2028-01-02T11:17:00.000Z");
  assert.equal(due(interval, "2028-01-03T00:00:00Z", [next.id]), null);
  const leap = { ...interval, intervalStart: "2028-02-27" };
  assert.equal(due(leap, "2028-02-29T11:17:00Z"), null);
  assert.equal(due(leap, "2028-03-01T11:17:00Z").id, "agenda-20280301-0817");
});

test("somente a recorrência tem recurring mesmo com publicação automática habilitada", () => {
  const now = "2030-06-03T11:17:00Z";
  const queue = [{ state: "ready", generateAt: now, requestId: "livro", recurring: true }];
  for (const frequency of ["weekly", "daily", "interval"]) {
    const config = { ...interval, intervalStart: "2030-06-03", autoPublish: true, frequency };
    assert.equal(due({ ...config, scheduleEnabled: false }, now, [], queue), null);
    const manual = due(config, now, [], queue);
    assert.equal(manual.id, "pauta-livro");
    assert.equal(manual.recurring, false);
    const next = due(config, now, [manual.id], queue);
    assert.equal(next.id, "agenda-20300603-0817");
    assert.equal(next.recurring, true);
    assert.equal(due(config, now, [next.id, manual.id], queue), null);
    const tomorrow = due(config, "2030-06-04T11:17:00Z");
    assert.equal(tomorrow?.id, frequency === "daily" ? "agenda-20300604-0817" : undefined);
  }
});
