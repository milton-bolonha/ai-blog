const assert = require("node:assert/strict");
const test = require("node:test");
const { parse } = require("node-html-parser");
const { getAdUnitSettings, getMeasurementId } = require("../src/lib/adsense.cjs");
const { getArticleParts } = require("../src/lib/inline-ad-parts.cjs");

test("AdSense is enabled only for a publisher and slot in the expected formats", () => {
  const client = "ca-pub-8123456789012345";
  const slot = "5467891234";
  assert.deepEqual(getAdUnitSettings(client, slot), { client, slot });
  for (const value of [null, "", "ca-pub-", "ca-pub-0000000000000000", "ca-pub-XXXXXXXX", "ca-pub-1234567890123456"]) {
    assert.equal(getAdUnitSettings(value, slot), null);
  }
  for (const value of [null, "", "0000000000", "XXXXXXXXXX", "invalid", slot + "0"]) {
    assert.equal(getAdUnitSettings(client, value), null);
  }
  assert.equal(getMeasurementId("G-XXXXXXXXXX"), null);
  assert.equal(getMeasurementId(client), null);
  assert.equal(getMeasurementId("G-8Z61Y5A239"), "G-8Z61Y5A239");
});

test("optional inline units split long articles between complete blocks without changing their HTML", () => {
  const blocks = (tag, length) => Array.from({ length }, (_, i) =>
    `<${tag}>Seção ${i}</${tag}><p>Parágrafo ${i}</p>`).join("");
  const doc = parse(blocks("h2", 14) + blocks("h3", 13));
  const parts = getArticleParts(doc, true);
  assert.equal(parts.length, 3);
  assert.match(parts[1], /^<h2>Seção 8/);
  assert.match(parts[2], /^<h3>Seção 8/);
  assert.equal(parts.join(""), doc.toString());
  assert.deepEqual(getArticleParts(doc, false), [doc.toString()]);
  for (const html of [blocks("h2", 13), blocks("h3", 12), "<blockquote>" + blocks("h2", 14) + "</blockquote>"]) {
    assert.deepEqual(getArticleParts(parse(html), true), [html]);
  }
});
