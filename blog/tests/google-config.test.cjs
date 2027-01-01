const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { reportingEnvironment, search, analytics } = require("../../.workspace/scripts/marketing/google.cjs");

test("Os relatórios aceitam só identificadores do arquivo local e a autorização da sessão", t => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "config-leitura-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const file = path.join(folder, ".env.local");
  assert.equal(reportingEnvironment({}, file).GSC_SITE, undefined);
  fs.writeFileSync(file, [
    "GA4_PROPERTY_ID=12345", "GSC_SITE='sc-domain:escola.example'",
    "GOOGLE_ACCESS_TOKEN=ignorar", "PRIVADO=ignorar",
  ].join("\r\n"));
  assert.deepEqual(reportingEnvironment({}, file), {
    GSC_SITE: "sc-domain:escola.example", GA4_PROPERTY_ID: "12345", GOOGLE_ACCESS_TOKEN: undefined,
  });
  const env = { GA4_PROPERTY_ID: "45678", GSC_SITE: "https://escola.example/", GOOGLE_ACCESS_TOKEN: "temporario" };
  assert.deepEqual(reportingEnvironment(env, file), env);
});

test("ID de tag, destino externo ou ausência de token interrompem a consulta antes da rede", async () => {
  const blocked = () => assert.fail("Requisição inesperada");
  await assert.rejects(analytics({}, { GA4_PROPERTY_ID: "G-12345678" }, blocked), /numérico/);
  await assert.rejects(search({}, { GSC_SITE: "sc-domain:fora.invalid" }, blocked), /domínio/);
  await assert.rejects(analytics({}, { GA4_PROPERTY_ID: "12345" }, blocked), /GOOGLE_ACCESS_TOKEN/);
});
