const assert = require("node:assert/strict");
const test = require("node:test");
if (!process.features.typescript) require("tsx/cjs");
const { submitContact } = require("../src/lib/submit-contact.ts");
const expectedOrigin = { source_path: "", article_slug: "", product_id: "", channel: "form", placement: "direct",
  city_id: "", service_id: "" };
function checkLead(fields, expected) {
  const { lead_id, ...rest } = fields;
  assert.match(lead_id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.deepEqual(rest, { ...expectedOrigin, ...expected });
}
const { ACQUISITION_URL, WHATSAPP_URL, purchaseMessage, purchaseUrl } = require("../src/lib/contacts.ts");

test("a compra abre o contato com uma mensagem específica para cada produto", () => {
  assert.equal(WHATSAPP_URL, "https://wa.me/5512981062959");
  assert.equal(ACQUISITION_URL, purchaseUrl("arte-final-para-designers"));
  const products = {
    "arte-final-para-designers": "Arte-Final para Designers",
    "kit-completo": "Kit Completo",
    "kit-premium": "Kit Premium",
    empresarial: "Empresarial",
  };
  for (const [slug, name] of Object.entries(products)) {
    const url = new URL(purchaseUrl(slug), "https://example.org");
    assert.equal(url.pathname, "/contato/");
    assert.ok(purchaseMessage(url.searchParams.get("produto")).includes(name));
  }
  for (const invalid of [undefined, "retirado", ["kit-completo", "kit-premium"]]) {
    assert.equal(purchaseMessage(invalid), "");
  }
});

test("o contato usa uma única submissão e envia apenas os campos declarados", async t => {
  const message = { name: "Pessoa", email: "user@example.org", message: "E-mail & contato", extra: "interno" };
  const fetch = t.mock.method(globalThis, "fetch", async () => ({ ok: true }));
  await assert.rejects(submitContact({ ...message, honeypot: "preenchido" }));
  assert.equal(fetch.mock.callCount(), 0);
  await submitContact(message);
  assert.equal(fetch.mock.callCount(), 1);
  const [target, request] = fetch.mock.calls[0].arguments;
  assert.equal(target, "/__forms.html");
  assert.equal(request.mode, "same-origin");
  assert.equal(request.method, "POST");
  const fields = Object.fromEntries(new URLSearchParams(request.body));
  const html = require("node:fs").readFileSync(require.resolve("../public/__forms.html"), "utf8");
  for (const field of Object.keys(fields)) assert.ok(html.includes('name="' + field + '"'), field);
  checkLead(fields, {
    "form-name": "contato", "bot-field": "", name: message.name, email: message.email, message: message.message,
  });
  fetch.mock.mockImplementation(async () => ({ ok: false }));
  await assert.rejects(submitContact(message));
});

test("o endpoint de e-mail configurado pode receber JSON somente na origem do site", async t => {
  globalThis.window = { location: { origin: "https://example.org" } };
  t.after(() => { delete globalThis.window; });
  const fetch = t.mock.method(globalThis, "fetch", async () => ({ ok: true }));
  const message = { name: "Pessoa", email: "user@example.org", message: "Contato" };
  await assert.rejects(submitContact(message, "https://other.example.org/form"));
  assert.equal(fetch.mock.callCount(), 0);
  await submitContact(message, "/.netlify/functions/send-email");
  const [target, request] = fetch.mock.calls[0].arguments;
  assert.equal(target, "https://example.org/.netlify/functions/send-email");
  checkLead(JSON.parse(request.body), message);
});
