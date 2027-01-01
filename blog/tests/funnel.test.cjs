const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { funnel, markdown } = require("../../.workspace/scripts/marketing/funnel.cjs");

const dates = { current: { startDate: "2030-07-01", endDate: "2030-07-31" } };
const page = "/blog/calcular-lombada-de-livro/";
const ga = { current: { rows: [
  { page, event: "page_view", total: 100 }, { page, event: "article_read", total: 9 },
  { page, event: "article_cta_click", total: 5 }, { page, event: "generate_lead", total: 3 },
  { page: "/admin/", event: "page_view", total: 98 }, { page, event: "segredo", total: 2 },
], partial: true } };
const saleHeader = "lead_id;transaction_id;status;value\n";

function files(t) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "funil-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const save = (name, value) => fs.writeFileSync(path.join(folder, name + ".csv"), value);
  return { folder, save };
}

test("funil · distingue ausência, export vazio e eventos do navegador", t => {
  const { folder, save } = files(t);
  const empty = funnel({ folder, dates, ga: null });
  assert.deepEqual(empty.totals, { events: null, leads: null, sales: null, revenue: null });
  assert.match(markdown(empty), /Total \| (?:— \| ){9}— \|/);
  save("contatos", "created_at,lead_id\n");
  const report = funnel({ folder, dates, ga });
  assert.equal(report.pages.length, 1);
  assert.equal(report.pages[0].events.generate_lead, 3);
  assert.equal(report.pages[0].events.segredo, undefined);
  assert.equal(report.pages[0].leads, 0);
  assert.equal(report.pages[0].sales, null);
  assert.match(markdown(report), /GA4 parcial/);
});

test("funil · vincula contatos únicos no fuso da escola a vendas pagas sem exportar campos pessoais", t => {
  const { folder, save } = files(t);
  const [one, two, before, after] = Array.from({ length: 4 }, () => randomUUID());
  const contact = (lead, time) => [lead, time, page, "kit-premium", "ribeirao-preto", "kit-premium",
    "privado@example.com", '"Linha 1,\nLinha 2"', "article_body"].join(",");
  save("contatos", [
    "lead_id,created_at,source_path,product_id,city_id,service_id,email,message,placement",
    contact(one, "2030-07-01T03:00:00Z"), contact(one, "2030-07-01T03:00:00Z"),
    contact(two, "2030-08-01T02:59:59Z"),
    contact(before, "2030-07-01T02:59:59Z"), contact(after, "2030-08-01T03:00:00Z"),
    contact("identificador-fora-do-formato", "2030-07-22"),
  ].join("\r\n"));
  save("vendas", saleHeader + [
    one.toUpperCase() + ";tx-1;confirmada;R$ 129,90", one + ";tx-1;paid;129.90",
    one + ";tx-2;pago;0,10", two + ";tx-3;pago;15", two + ";tx-3;estornado;15",
    before + ";tx-4;pago;20", after + ";tx-5;pago;30", two + ";tx-6;pendente;500",
    two + ";tx-7;confirmed;5.99", two + ";tx-8;paid;-9",
  ].join("\n"));
  const report = funnel({ folder, ga, dates });
  for (const item of [report.totals, report.pages[0], report.products[0], report.cities[0], report.services[0]]) {
    assert.equal(item.leads, 2);
    assert.equal(item.sales, 3);
    assert.equal(item.revenue, 135.99);
  }
  assert.equal(report.pages[0].page, page);
  assert.equal(report.products[0].product, "kit-premium");
  assert.equal(report.placements[0].placement, "article_body");
  assert.equal(report.placements[0].sales, 3);
  assert.match(markdown(report), /135,99/);
  assert.doesNotMatch(JSON.stringify(report) + markdown(report), /@|Linha 2|tx-1|identificador-fora|[a-f0-9]{12}/);
});

test("funil · desconsidera conflitos, mantém totais sem origem e atribui artigo sem copiar texto livre", t => {
  const { folder, save } = files(t);
  const [one, two, three] = [randomUUID(), randomUUID(), randomUUID()];
  save("contatos", [
    "lead_id,created_at,source_path,article_slug,product_id",
    one + ",2030-07-12,,calcular-lombada-de-livro,qualquer-nome",
    two + ",2030-07-13,/contato/?email=privado,https://externo.example/,outra-empresa",
    three + ",2030-07-13,/catalogo/,,kit-premium",
    three + ",2030-07-13,/contato/,,kit-premium",
  ].join("\n"));
  save("vendas", saleHeader + [one + ";venda;paid;19", two + ";venda;paid;19", two + ";outro;paid;11"].join("\n"));
  const result = funnel({ folder, ga: null, dates });
  assert.deepEqual(result.totals, { events: null, leads: 2, sales: 1, revenue: 11 });
  assert.deepEqual(result.pages, [{ page, events: null, leads: 1, sales: 0, revenue: 0 }]);
  assert.deepEqual(result.products, []);
  assert.doesNotMatch(markdown(result), /privado|externo|qualquer-nome|outra-empresa/);
  assert.match(markdown(result), /sem página pública/);
});

test("funil · CSV antigo ou malformado não recebe zeros artificiais", t => {
  const { folder, save } = files(t);
  save("contatos", "name,email,message\nPrivado,a@example.com,teste");
  save("vendas", saleHeader + '"sem fechamento');
  const result = funnel({ folder, dates, ga });
  assert.equal(result.totals.leads, null);
  assert.equal(result.totals.sales, null);
  assert.match(markdown(result), /sem as colunas/);
  assert.match(markdown(result), /vendas.csv inválido/);
});
