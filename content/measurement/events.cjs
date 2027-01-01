// A sessão pertence à aba. O formulário também funciona sem armazenamento ou tag.
const sessionKey = "escola:origem:v1";
const expiry = 30 * 60 * 1000;
let active = null;
let memory;
const slug = value => typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,99}$/.test(value) && !/\d{7}/.test(value) ? value : "";
const placement = value => typeof value === "string" && /^[a-z_]{1,42}$/.test(value) ? value : "";
const validPath = path => typeof path === "string" && /^\/(?:[a-z0-9-]+\/)*$/.test(path) &&
  path.length < 220 && !/\d{7}|^\/(?:blog\/)?(?:draft|admin|dashboard|login|404)\//.test(path);
const channel = value => ["form", "email", "whatsapp"].includes(value) ? value : "site";

function readSession() {
  let value = memory;
  try { value = JSON.parse(window.sessionStorage.getItem(sessionKey)) ?? memory; } catch { /* aba sem armazenamento */ }
  if (!value || !(Date.now() - value.time < expiry) || !validPath(value.source_path)) return {};
  return { source_path: value.source_path, article_slug: slug(value.article_slug),
    placement: placement(value.placement), product_id: slug(value.product_id) };
}

function remember(data) {
  memory = { ...data, time: Date.now() };
  try {
    if (data.source_path) window.sessionStorage.setItem(sessionKey, JSON.stringify(memory));
    else window.sessionStorage.removeItem(sessionKey);
  } catch { /* A navegação continua sem persistência. */ }
}

function locationPath() {
  return typeof window !== "undefined" && validPath(window.location?.pathname) ? window.location.pathname : "";
}

function contactFields(values = {}) {
  const context = active ? readSession() : {};
  return {
    source_path: context.source_path || locationPath(),
    article_slug: context.article_slug || "",
    product_id: slug(values.product_id ?? context.product_id),
    placement: placement(values.placement) || context.placement || "direct",
    channel: channel(values.channel),
    city_id: slug(values.city_id),
    service_id: slug(values.service_id),
  };
}

// Lista fechada de campos. Mensagens, endereços de contato e referências dos pedidos ficam de fora.
function track(name, values = {}) {
  const path = locationPath();
  if (!active || !path || !/^[a-z][a-z_]{1,39}$/.test(name)) return;
  const safe = {
    ...contactFields(values),
    page_location: window.location.origin + path,
    page_referrer: active.referrer,
    page_path: path,
    app_id: slug(values.app_id),
    course_id: slug(values.course_id),
    story_slug: slug(values.story_slug),
  };
  if (name === "page_view") safe.source_path = path;
  if (safe.product_id && ["select_item", "view_item"].includes(name)) {
    safe.items = [{ item_id: safe.product_id }];
  }
  try {
    if (active.container) window.dataLayer.push({ event: name, ...safe });
    else window.gtag("event", name, safe);
  } catch { /* Uma tag de terceiros nunca deve interromper um pedido. */ }
}

function activate(id) {
  if (active || !id || !locationPath()) return;
  const container = id.startsWith("GTM-");
  let referrer = "";
  try {
    const url = new URL(document.referrer);
    if (url.origin === window.location.origin && validPath(url.pathname)) referrer = url.origin + url.pathname;
  } catch { /* Entrada direta. */ }
  if (!referrer) remember({});
  active = { container, referrer, last: "" };
  window.dataLayer ||= [];
  if (container) {
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  } else {
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", id, { send_page_view: false, page_location: window.location.origin + locationPath(),
      page_referrer: referrer, allow_google_signals: false, allow_ad_personalization_signals: false });
  }
}

function deactivate() {
  active = null;
  remember({});
}

function pageView(article) {
  const path = locationPath();
  if (!active || !path || active.last === path) return;
  if (active.last) active.referrer = window.location.origin + active.last;
  active.last = path;
  active.read = false;
  const current = readSession();
  const [, section, item] = path.split("/");
  const article_slug = slug(article);
  if (article_slug || section === "cities" || !current.source_path) {
    remember({ source_path: path, article_slug });
  }
  track("page_view");
  if (article_slug) track("article_view");
  if (section === "catalogo") track(item ? "view_item" : "catalog_view", { product_id: item });
  if (section === "apps" && item) track("app_view", { app_id: item });
  if (path.startsWith("/blog/workshop/")) {
    track("workshop_view", { course_id: path.startsWith("/blog/workshop/capa-dura/") ? "capa-dura" : "pdf" });
  }
}

function clickPosition(link) {
  const named = placement(link.closest("[data-placement]")?.dataset.placement);
  if (named) return named;
  for (const [selector, value] of [
    ["#hero", "hero"], ["#planos", "pricing"], [".trail-resources", "reading_resources"],
    [".post-article-content", "article_body"], ["footer", "footer"], ["header", "header"],
  ]) if (link.closest(selector)) return value;
  return placement(locationPath().split("/")[1]) || "landing";
}

function handleLink(link) {
  if (!active || !link?.href) return;
  let target;
  try { target = new URL(link.href, window.location.origin); } catch { return; }
  const position = clickPosition(link);
  if (target.origin === "https://wa.me" || target.origin === "https://api.whatsapp.com") {
    track("whatsapp_click", { ...contactData(link), channel: "whatsapp", placement: position });
    return;
  }
  if (target.protocol === "mailto:") {
    track("email_click", { ...contactData(link), channel: "email", placement: position });
    return;
  }
  if (target.origin !== window.location.origin) return;
  const [, section, item] = target.pathname.split("/");
  if (!["", "catalogo", "apps", "contato", "cities", "servicos"].includes(section)
      && !target.pathname.startsWith("/blog/workshop/")) return;
  const article = link.closest(".single-post:not(.single-page)");
  const product = section === "catalogo" ? slug(item) : slug(link.closest("[data-product-id]")?.dataset.productId);
  const current = readSession();
  remember({ ...current, source_path: current.article_slug ? current.source_path : locationPath(),
    placement: position, product_id: product });
  const { city_id, service_id } = contactData(link);
  track(article ? "article_cta_click" : "cta_click", { city_id, service_id, app_id: section === "apps" ? item : "" });
  if (product) track("select_item");
}

function contactData(node) {
  const data = node.closest("[data-contact]")?.dataset || {};
  return { product_id: data.productId, city_id: data.cityId, service_id: data.serviceId };
}

function observeActions() {
  const started = new WeakSet();
  const click = event => {
    const link = event.target.closest?.("a[href]");
    if (link) handleLink(link);
    if (event.target.closest?.(".app-workspace button:not(:disabled)")) appUsed(event);
  };
  function appUsed(event) {
    const workspace = event.target.closest?.(".app-workspace");
    if (!workspace || started.has(workspace)) return;
    started.add(workspace);
    track("app_used", { app_id: locationPath().split("/")[2] });
  }
  function input(event) {
    const form = event.target.closest?.("form[data-lead-form]");
    if (!form) return appUsed(event);
    if (started.has(form) || event.target.name === "bot-field") return;
    started.add(form);
    track("form_start", { ...contactData(form), channel: "form" });
  }
  document.addEventListener("click", click, true);
  document.addEventListener("input", input, true);
  return () => {
    document.removeEventListener("click", click, true);
    document.removeEventListener("input", input, true);
  };
}

// O leitor precisa percorrer o corpo e permanecer na página em primeiro plano.
function observeReading() {
  if (!active || active.read) return;
  const parts = document.querySelectorAll(".post-article-content");
  if (!parts.length) return;
  let timer;
  function check() {
    const start = parts[0].getBoundingClientRect().top;
    const end = parts[parts.length - 1].getBoundingClientRect().bottom;
    if (start + (end - start) * 0.75 > window.innerHeight) return;
    cleanup();
    if (active && !active.read) {
      active.read = true;
      track("article_read");
    }
  }
  function cleanup() {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", restart);
    window.removeEventListener("scroll", check);
  }
  function restart() {
    clearTimeout(timer);
    window.removeEventListener("scroll", check);
    if (document.hidden) return;
    timer = setTimeout(() => {
      window.addEventListener("scroll", check, { passive: true });
      check();
    }, 10000);
  }
  document.addEventListener("visibilitychange", restart);
  restart();
  return cleanup;
}

module.exports = { contactFields, activate, deactivate, pageView, track, observeActions, handleLink, observeReading, locationPath };
