const { DateTime } = require("luxon");
const { tableRows, normalize, SourceInputError } = require("../../../blog/src/lib/ads-post/sources-import.cjs");
const { directory } = require("../../../landing-page/src/lib/city-directory.cjs");
const { pricingSection } = require("../../../landing-page/content/home/pricing.json");
const { read, publicPath, check } = require("./common.cjs");

const zone = "America/Sao_Paulo";
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-)4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const products = new Set([...directory.services.map(s => s.product), ...pricingSection.plans.map(p => p.slug)]);
const cities = new Set(["outra", ...directory.cities.map(city => city.id)]);
const services = new Set(directory.services.map(service => service.id));
const events = new Set(["page_view", "article_view", "article_read", "article_cta_click", "cta_click",
  "catalog_view", "view_item", "select_item", "app_view", "app_used", "workshop_view",
  "workshop_start", "workshop_complete", "story_view", "story_complete",
  "form_start", "generate_lead", "whatsapp_click", "email_click"]);

function load(folder, name, required, notes) {
  const input = read(folder, name);
  if (input === null) {
    notes.push(name + " ausente.");
    return null;
  }
  try {
    const { names, rows } = tableRows(input, false, 100000);
    const missing = required.filter(key => !names.includes(key));
    if (!missing.length) return rows;
    notes.push(name + " sem as colunas " + missing.join(", ") + ".");
  } catch (error) {
    if (!(error instanceof SourceInputError)) throw error;
    notes.push(name + " inválido. Confira as colunas, as aspas e o limite de 100 mil linhas.");
  }
  return null;
}

function pageOf(row) {
  const path = publicPath(row.source_path);
  if (path) return path;
  const slug = row.article_slug;
  return /^[a-z0-9][a-z0-9-]{0,99}$/.test(slug || "") ? publicPath("/blog/" + slug + "/") : null;
}

// Uma chave contraditória fica fora da soma mesmo se aparecer novamente.
function register(map, key, record) {
  const prior = map.get(key);
  if (prior === undefined) map.set(key, record);
  else if (prior && (!record || Object.keys(prior).some(field => prior[field] !== record[field]))) map.set(key, null);
}

function contacts(rows, dates, notes) {
  const entries = new Map();
  let invalid = 0;
  for (const row of rows) {
    const created = DateTime.fromISO(row.created_at, { zone });
    if (!created.isValid || !/^\d{4}-\d\d-\d\d/.test(row.created_at) || !uuid.test(row.lead_id) || row["bot-field"]) {
      invalid++;
      continue;
    }
    register(entries, row.lead_id.toLowerCase(), {
      date: created.toISODate(), page: pageOf(row),
      product: products.has(row.product_id) ? row.product_id : null,
      placement: /^[a-z_]{1,42}$/.test(row.placement || "") ? row.placement : null,
      city: cities.has(row.city_id) ? row.city_id : null,
      service: services.has(row.service_id) ? row.service_id : null,
    });
  }
  let conflicts = 0;
  const current = new Map();
  for (const [id, lead] of entries) {
    if (!lead) conflicts++;
    else if (lead.date >= dates.startDate && lead.date <= dates.endDate) current.set(id, lead);
  }
  if (invalid || conflicts) notes.push("Contatos excluídos · " + invalid + " linhas inválidas e " + conflicts + " IDs conflitantes.");
  return current;
}

// Valores em reais, somados em centavos inteiros. Rejeita separadores de milhar ambíguos.
function cents(value) {
  const match = /^(?:R\$\s*)?(\d{1,10})(?:[,.](\d{1,2}))?$/.exec(value);
  return match ? Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0")) : null;
}

const paid = new Set(["confirmada", "confirmado", "paga", "pago", "paid", "confirmed"]);
const cancelled = /^(cancelad[ao]|estornad[ao]|reembolsad[ao]|devolvid[ao]|cancelled|canceled|refunded|chargeback)$/;
function transactions(rows, leads, notes) {
  const entries = new Map();
  let invalid = 0, conflicts = 0;
  const reversed = new Set();
  for (const row of rows) {
    const id = row.transaction_id;
    if (!/^[\w.:-]{1,128}$/.test(id)) { invalid++; continue; }
    const status = normalize(row.status);
    if (cancelled.test(status)) reversed.add(id);
    if (!paid.has(status)) continue;
    const amount = cents(row.value);
    if (!uuid.test(row.lead_id) || amount === null) {
      invalid++;
      entries.set(id, null);
      continue;
    }
    register(entries, id, { lead: row.lead_id.toLowerCase(), amount });
  }
  const linked = new Map();
  for (const [id, sale] of entries) {
    if (reversed.has(id)) continue;
    if (!sale) { conflicts++; continue; }
    if (!leads.has(sale.lead)) continue;
    const result = linked.get(sale.lead) || { sales: 0, cents: 0 };
    result.sales++;
    result.cents += sale.amount;
    linked.set(sale.lead, result);
  }
  if (invalid || conflicts) notes.push("Vendas excluídas · " + invalid + " linhas inválidas e " + conflicts + " transações inválidas ou conflitantes.");
  return linked;
}

function aggregate(leads, sales, analytics, notes) {
  const by = { page: new Map(), product: new Map(), city: new Map(), service: new Map(), placement: new Map() };
  const bucket = () => ({ events: analytics ? {} : null, leads: leads ? 0 : null, sales: sales ? 0 : null, cents: sales ? 0 : null });
  const totals = bucket();
  const group = (dimension, key) => {
    const map = by[dimension];
    if (!map.has(key)) map.set(key, { [dimension]: key, ...bucket() });
    return map.get(key);
  };
  for (const row of analytics?.rows || []) {
    const page = publicPath(row.page);
    if (!page || !events.has(row.event) || !Number.isSafeInteger(row.total) || row.total < 0) continue;
    for (const target of [totals, group("page", page)]) {
      const total = (target.events[row.event] || 0) + row.total;
      check(Number.isSafeInteger(total), "Contagem de eventos acima do limite.");
      target.events[row.event] = total;
    }
  }
  for (const [id, lead] of leads || []) {
    const sale = sales?.get(id);
    const groups = Object.keys(by).filter(key => lead[key]).map(key => group(key, lead[key]));
    for (const target of [totals, ...groups]) {
      target.leads++;
      if (sale) {
        target.sales += sale.sales;
        target.cents += sale.cents;
        check(Number.isSafeInteger(target.cents), "Receita acima do limite de centavos.");
      }
    }
  }
  const finish = ({ cents, ...rest }) => ({ ...rest, revenue: cents === null ? null : cents / 100 });
  const rank = key => [...by[key].values()].map(row => {
    const result = finish(row);
    if (key !== "page") delete result.events;
    return result;
  }).sort((a, b) => b.sales - a.sales || b.leads - a.leads || (b.events?.page_view || 0) - (a.events?.page_view || 0) ||
    a[key].localeCompare(b[key]));
  const pages = rank("page");
  const missing = totals.leads - pages.reduce((n, page) => n + page.leads, 0);
  if (missing) notes.push("Contatos sem página pública atribuível, incluídos apenas nos totais e recortes disponíveis · " + missing + ".");
  return { pages, products: rank("product"), cities: rank("city"), services: rank("service"),
    placements: rank("placement"), totals: finish(totals) };
}

function funnel({ folder, dates, ga }) {
  const notes = [];
  const analytics = ga?.current;
  if (!analytics) notes.push("GA4 ausente.");
  else if (analytics.partial || analytics.discarded) notes.push("GA4 parcial ou com linhas descartadas. Confira a dimensão source_path.");
  const forms = load(folder, "contatos.csv", ["lead_id", "created_at"], notes);
  const orders = load(folder, "vendas.csv", ["lead_id", "transaction_id", "status", "value"], notes);
  const leads = forms && contacts(forms, dates.current, notes);
  const sales = leads && orders ? transactions(orders, leads, notes) : null;
  if (orders && !leads) notes.push("Vendas sem base de contatos para atribuição.");
  return { ...aggregate(leads, sales, analytics, notes), notes };
}

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const table = items => "| " + items.map(value => value ?? "—").join(" | ") + " |";
const measures = item => [item.leads, item.sales, item.revenue === null ? null : money.format(item.revenue)];
function pageRow(item) {
  const metric = (...keys) => item.events ? keys.reduce((n, key) => n + (item.events[key] || 0), 0) : null;
  return table([item.page || "Total", metric("page_view"), metric("article_read"), metric("article_cta_click", "cta_click"),
    metric("whatsapp_click"), metric("email_click"), metric("form_start"), metric("generate_lead"), ...measures(item)]);
}

function markdown(result) {
  const lines = ["## Funil por origem", "",
    "Os eventos do GA4 contam ações. Os contatos vêm dos formulários verificados. As vendas confirmadas são atribuídas à data do contato em São Paulo.",
    "O traço indica uma fonte indisponível. Cada recorte agrupa os mesmos contatos e pode omitir itens sem identificação.",
    "", ...result.notes.map(note => "- " + note), "",
    "| Origem | Vistas | Leituras | Cliques CTA | WhatsApp | E-mail | Inícios | Envios GA4 | Contatos | Vendas | Receita |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|", pageRow(result.totals), ...result.pages.map(pageRow)];
  for (const [label, key, rows] of [["Produto", "product", result.products], ["Cidade", "city", result.cities],
    ["Serviço", "service", result.services], ["Posição da chamada", "placement", result.placements]]) {
    if (!rows.length) continue;
    lines.push("", table([label, "Contatos", "Vendas", "Receita"]), "|---|---:|---:|---:|",
      ...rows.map(row => table([row[key], ...measures(row)])));
  }
  return lines.join("\n");
}

module.exports = { funnel, markdown };
