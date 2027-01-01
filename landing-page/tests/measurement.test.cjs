const test = require("node:test");
const assert = require("node:assert/strict");
if (!process.features.typescript) require("tsx/cjs");
const { measurementSettings } = require("../../content/measurement/settings.cjs");
const { activate, deactivate, pageView, track, contactFields, handleLink, observeActions } =
  require("../../content/measurement/events.cjs");
const { submitContact } = require("../src/lib/submit-contact.ts");

function browser(t, pathname = "/blog/cores/") {
  const session = new Map();
  const listeners = new Map();
  globalThis.window = {
    location: { origin: "https://example.org", pathname, search: "?nome=privado", hash: "#privado" },
    sessionStorage: {
      getItem: key => session.get(key) ?? null,
      setItem: (key, value) => session.set(key, value),
      removeItem: key => session.delete(key),
    },
  };
  globalThis.document = {
    referrer: "https://example.org/contato/?email=privado",
    addEventListener: (event, handler) => listeners.set(event, handler),
    removeEventListener: event => listeners.delete(event),
  };
  t.after(() => { deactivate(); delete globalThis.window; delete globalThis.document; });
  return { session, listeners };
}

test("um único destino de medição, sem ativar placeholders", () => {
  const configured = (gaID, gtmID, env) => measurementSettings({ gaID, gtmID }, env).PUBLIC_MEASUREMENT_ID;
  assert.equal(configured("G-XXXXXXXXX", "GTM-XXXXXX"), "");
  assert.equal(configured("G-ABCDEF1234", "GTM-A12345"), "GTM-A12345");
  assert.equal(configured("", "", { NEXT_PUBLIC_GA_ID: "G-ABCDEF1234" }), "G-ABCDEF1234");
  assert.equal(configured("G-ABCDEF1234?x", "GTM-A12345&ip=1"), "");
});

test("sem consentimento ou em área reservada não há medição", t => {
  const { session } = browser(t);
  pageView("cores");
  track("form_start");
  window.location.pathname = "/blog/admin/";
  activate("GTM-A12345");
  pageView();
  assert.equal(window.dataLayer, undefined);
  assert.equal(session.size, 0);
});

test("origem acompanha CTA e envio confirmado, sem identificadores pessoais na tag", async t => {
  browser(t);
  activate("GTM-A12345");
  pageView("cores");
  pageView("cores");
  handleLink({
    href: "/contato/?produto=kit-premium&email=privado",
    closest: selector => ({
      "[data-placement]": { dataset: { placement: "reading_resources" } },
      "[data-product-id]": { dataset: { productId: "kit-premium" } },
      ".single-post:not(.single-page)": {},
    })[selector],
  });
  window.location.pathname = "/contato/";
  pageView();
  assert.equal(window.dataLayer.at(-1).source_path, "/contato/");
  const payload = { name: "privado", email: "privado@example.org", message: "privado", product: "kit-premium" };
  const fetch = t.mock.method(globalThis, "fetch", async () => ({ ok: false }));
  await assert.rejects(submitContact(payload));
  assert.equal(window.dataLayer.some(item => item.event === "generate_lead"), false);
  fetch.mock.mockImplementation(async () => ({ ok: true }));
  await submitContact(payload);
  const posted = Object.fromEntries(new URLSearchParams(fetch.mock.calls[1].arguments[1].body));
  assert.deepEqual(window.dataLayer.map(item => item.event),
    ["gtm.js", "page_view", "article_view", "article_cta_click", "select_item", "page_view", "generate_lead"]);
  for (const [key, value] of Object.entries({ article_slug: "cores", product_id: "kit-premium", placement: "reading_resources",
    channel: "form", source_path: "/blog/cores/" })) {
    assert.equal(posted[key], value);
    assert.equal(window.dataLayer.at(-1)[key], value);
  }
  assert.doesNotMatch(JSON.stringify(window.dataLayer), /privado|lead_id/);
  deactivate();
  assert.equal(contactFields().article_slug, "");
});

test("GA direto registra um início de formulário e ignora dados livres", t => {
  const { listeners } = browser(t, "/cities/cidade/");
  activate("G-ABCDEF1234");
  pageView();
  const cleanup = observeActions();
  const form = { closest: () => ({ dataset: { cityId: "cidade", serviceId: "livro" } }) };
  const field = { closest: () => form, name: "bot-field", value: "privado" };
  listeners.get("input")({ target: field });
  field.name = "email";
  listeners.get("input")({ target: field });
  listeners.get("input")({ target: field });
  cleanup();
  assert.equal(listeners.size, 0);
  const events = window.dataLayer.filter(args => args[0] === "event");
  assert.deepEqual(events.map(args => args[1]), ["page_view", "form_start"]);
  assert.equal(events[1][2].city_id, "cidade");
  assert.equal(events[1][2].service_id, "livro");
  assert.equal(contactFields({ product_id: "privado@example.org" }).product_id, "");
  assert.doesNotMatch(JSON.stringify(window.dataLayer), /privado/);
});

test("WhatsApp e e-mail contam como cliques sem expor o destinatário nem simular vendas", t => {
  browser(t, "/");
  activate("GTM-A12345");
  for (const href of ["https://wa.me/5555555555?text=privado", "mailto:privado@example.org?body=privado"]) {
    handleLink({ href, closest: () => null });
  }
  assert.deepEqual(window.dataLayer.map(item => item.event), ["gtm.js", "whatsapp_click", "email_click"]);
  assert.doesNotMatch(JSON.stringify(window.dataLayer), /privado|5555555555/);
});
