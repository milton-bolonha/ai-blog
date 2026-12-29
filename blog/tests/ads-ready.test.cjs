const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { ready, run } = require("../../.github/scripts/ads-ready.cjs");
const { settings, scheduled } = require("../src/lib/ads-post/settings.cjs");

const now = new Date("2030-06-03T11:17:00Z");
const weekly = { ...settings, enabled: true, scheduleEnabled: true, manualEnabled: true,
  frequency: "weekly", weekday: "monday", time: "08:17" };

function fixture(t, event = "schedule") {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "ads-ready-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const env = { GITHUB_EVENT_NAME: event, GITHUB_RUN_ID: "391", GITHUB_OUTPUT: path.join(base, "output") };
  function write(file, data) {
    const target = path.join(base, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, typeof data === "string" ? data : JSON.stringify(data));
  }
  return { base, env, now, config: weekly, write };
}

test("a verificação do cron funciona antes de npm ci com apenas os módulos nativos", t => {
  const data = fixture(t);
  const script = require.resolve("../../.github/scripts/ads-ready.cjs");
  const code = [
    'const Module = require("node:module");',
    "const load = Module._load;",
    "Module._load = function (name, ...rest) {",
    '  if (!Module.isBuiltin(name) && !name.startsWith(".") && !require("node:path").isAbsolute(name)) throw new Error(name);',
    "  return load.call(this, name, ...rest);",
    "};",
    "const { run, ready } = require(process.argv[1]);",
    "const options = JSON.parse(process.argv[2]);",
    "options.now = new Date(options.now);",
    "if (ready({ ...options, now: new Date(options.now - 1) })) throw new Error('Preflight não avaliou a janela');",
    "run(options);",
  ];
  execFileSync(process.execPath, ["-e", code.join("\n"), script, JSON.stringify(data)]);
  assert.equal(fs.readFileSync(data.env.GITHUB_OUTPUT, "utf8"), "ready=true\n");
});

test("interruptores independentes e reexecução manual com ou sem ID do Decap", t => {
  const data = fixture(t, "workflow_dispatch");
  for (const config of [{ enabled: false }, { manualEnabled: false }, { enabled: "true" }]) {
    run({ ...data, config: { ...weekly, ...config } });
  }
  run({ ...data, env: { ...data.env, GITHUB_EVENT_NAME: "push" } });
  assert.equal(fs.existsSync(data.env.GITHUB_OUTPUT), false);
  assert.equal(ready({ ...data, config: { ...weekly, scheduleEnabled: false } }), true);
  data.write(".build/ads/usage/recibo.json", { id: "run-391", day: "2030-06-03", charged: false });
  assert.equal(ready(data), false);
  const id = "84596026-2686-4dc8-b422-8caf4e889200";
  data.env.ADS_REQUEST_ID = id;
  data.write("content/posts/cor.md", "---\ntitle: Cor\n---\nadsRequest: " + id + "\n");
  assert.equal(ready(data), true);
  data.write("content/posts/acervo/corte.md", "---\r\nadsRequest: '" + id + "'\r\ndraft: true\r\n---\r\nTexto");
  run(data);
  assert.equal(fs.existsSync(data.env.GITHUB_OUTPUT), false);
});

test("mesma janela local da CLI na semana, em cada dia e no intervalo com virada de mês", t => {
  const data = fixture(t);
  assert.equal(ready({ ...data, config: { ...weekly, scheduleEnabled: false } }), false);
  for (const frequency of ["daily", "weekly", "interval"]) {
    const config = { ...weekly, frequency, intervalStart: "2030-05-31", intervalDays: 3 };
    for (const offset of [-1, 0, 86399999, 86400000, 3 * 86400000, 7 * 86400000]) {
      const time = new Date(now.getTime() + offset);
      assert.equal(ready({ ...data, now: time, config }), !!scheduled(config, time, new Set()));
    }
  }
  data.write("content/posts/agenda.md", "---\nadsRequest: agenda-20300603-0817\n---\nTexto");
  assert.equal(ready(data), false);
  assert.equal(ready({ ...data, now: new Date("2030-06-04T11:16:59Z") }), false);
});

test("uma pauta vencida abre a rodada mesmo com recibo da recorrência e uma pauta futura", t => {
  const data = fixture(t);
  data.write(".build/ads/usage/recibo.json", { id: "agenda-20300603-0817", charged: true, day: "2030-06-03" });
  data.write("content/ads-pautas/a.json", { requestId: "a", state: "ready", generateAt: "2030-06-03T08:18:00-03:00" });
  assert.equal(ready(data), false);
  data.write("content/ads-pautas/b.json", { requestId: "b", state: "ready", generateAt: "2030-06-03T08:17:00-03:00" });
  assert.equal(ready(data), true);
  data.write(".build/ads/usage/b.json", { id: "pauta-b", charged: false, day: "2030-06-03" });
  assert.equal(ready(data), false);
  data.write("content/ads-pautas/c.json", "{");
  assert.equal(ready(data), true, "a CLI precisa sinalizar o JSON inválido");
});
