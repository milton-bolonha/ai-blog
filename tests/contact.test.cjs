const assert = require("node:assert/strict");
const test = require("node:test");
if (!process.features.typescript) require("tsx/cjs");
const { submitContact } = require("../landing-page/src/lib/submit-contact.ts");

test("o contato usa uma única submissão e envia apenas os campos declarados", async t => {
  const message = { name: "Pessoa", email: "user@example.org", message: "E-mail & contato", extra: "interno" };
  const fetch = t.mock.method(globalThis, "fetch", async () => ({ ok: true }));
  await submitContact(message);
  assert.equal(fetch.mock.callCount(), 1);
  const [target, request] = fetch.mock.calls[0].arguments;
  assert.equal(target, "/__forms.html");
  assert.equal(request.mode, "same-origin");
  assert.equal(request.method, "POST");
  assert.deepEqual(Object.fromEntries(new URLSearchParams(request.body)), {
    "form-name": "contato", name: message.name, email: message.email, message: message.message,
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
  assert.deepEqual(JSON.parse(request.body), message);
});
