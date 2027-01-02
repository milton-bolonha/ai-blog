const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const matter = require("gray-matter");
const { makeKit } = require("../../.workspace/scripts/ads-kit.cjs");

test("o kit isolado rejeita perfil incompleto e gera um rascunho de outro negócio com fontes simuladas", async t => {
  const folder = makeKit();
  const build = path.resolve(__dirname, "../../.build");
  assert.equal(path.dirname(folder), build);
  assert.match(path.basename(folder), /^ads-kit-[a-zA-Z0-9]{6}$/);
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const local = name => path.join(folder, name);
  const files = fs.readdirSync(folder, { recursive: true }).map(p => p.replaceAll("\\", "/"));
  assert.ok(files.every(file => !/\.env|\.github|netlify|\.jpg|\.png|\.svg|^\.build|ads-pautas|relatorio\.json/.test(file)));
  const manifest = require(local("package.json"));
  assert.equal(manifest.private, true);
  assert.match(manifest.scripts["ads:noticias"], /cli\.cjs --news$/);
  assert.equal(manifest.scripts["ads:post"], "node blog/src/lib/ads-post/cli.cjs");
  assert.equal(manifest.scripts.ads, undefined);
  assert.ok(files.includes("blog/src/lib/ads-post/results.cjs"));
  assert.ok(!manifest.scripts.build && !manifest.scripts.deploy);
  const read = name => fs.readFileSync(local(name), "utf8");
  const profile = "blog/src/lib/ads-post/profile.cjs";
  const settings = require(local("content/settings/adsPost.json"));
  assert.equal(JSON.parse(read("content/settings/business.json")).siteUrl, "");
  assert.match(read("README.md"), /--search "seu tema" --sem-ia/);
  assert.ok(Object.values(settings.sources).every(Boolean));
  assert.ok(files.includes("blog/src/lib/ads-post/public-ads.cjs"));
  assert.ok(manifest.dependencies["node-html-parser"]);
  for (const flag of ["enabled", "manualEnabled", "autoPublish", "publishEnabled", "scheduleEnabled"]) {
    assert.equal(settings[flag], false);
  }
  assert.doesNotMatch(read(profile), /gráfica|cmyk|relogiodeponto|arte-final/i);
  const save = (name, value) => fs.writeFileSync(local("content/settings/" + name + ".json"), JSON.stringify(value));
  save("business", { siteUrl: "https://atelie.example", brandName: "Ateliê de bolos", brandDescription: "Bolos de festa", brandKeywords: ["bolo"] });
  save("ai", { gptModel: "teste", body: "Ajude quem organiza festas." });
  fs.writeFileSync(local(profile), read(profile)
    .replace("const terms = []", 'const terms = ["bolo"]')
    .replace("const categories = []", 'const categories = ["Festas"]')
    .replace('const author = ""', 'const author = "Redação do ateliê"')
    .replace('pt: ""', 'pt: "Bolo de festa"'));
  const { validateProject } = require(local("blog/src/lib/ads-post/check.cjs"));
  assert.throws(validateProject, /Nenhum tema/);
  Object.assign(settings, { enabled: true, manualEnabled: true, themes: ["Bolo de festa"] });
  assert.throws(validateProject, /ilustração/);
  await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40" fill="blue"/></svg>'))
    .png().toFile(local("assets/ads-cover.png"));
  assert.deepEqual(validateProject(), { entries: 0, images: 1, categories: 1 });
  const { run } = require(local("blog/src/lib/ads-post/cli.cjs"));
  const calls = [];
  const title = "Como calcular as fatias do bolo de festa?";
  const result = await run([], {
    env: { META_AD_LIBRARY_TOKEN: "simulado", CHATGPT_API_KEY: "simulado" },
    log() {},
    fetchImpl: async (url, options) => {
      calls.push(options.method);
      if (url.hostname === "graph.facebook.com") {
        assert.equal(url.searchParams.get("search_terms"), "Bolo de festa");
        return Response.json({ data: ["Morango", "Limão"].map((flavor, i) => ({
          page_name: "Cozinha " + i, id: String(i + 1), ad_creative_link_titles: ["Bolo de festa " + flavor],
        })) });
      }
      assert.equal(url, "https://api.openai.com/v1/chat/completions");
      assert.doesNotMatch(options.body, /gráfica|CMYK|arte-final|Cozinha/);
      const first = JSON.parse(options.body).response_format.json_schema.name === "selecao";
      const answer = first ? { candidates: [{ title, evidence: [0, 1], scores: [30,25,19,15,5,5,4,4],
        offer: "Bolos", format: "tutorial", promise: "Calcular porções", interest: "Evitar sobras",
        explanation: "Orienta a decisão com base na quantidade de convidados." }] } : {
        category: "Festas", tags: ["bolo"],
        description: "Aprenda a estimar quantas fatias servir na sua festa.",
        intro: "Calcule o tamanho do bolo de festa pela quantidade de pessoas e pelo tamanho da fatia.",
        sections: ["Liste os convidados", "Confira o tamanho da fatia"].map(heading => ({
          heading, paragraphs: ["Combine o tamanho da porção com a confeitaria e faça uma simulação antes da festa. ".repeat(4).trim()],
        })),
        faq: [{ question: "Como evitar sobras?", answer: "Confira as confirmações de presença." }],
      };
      return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(answer) } }] });
    },
  });
  assert.deepEqual(calls, ["GET", "POST", "POST"]);
  const { data } = matter(result.markdown);
  assert.equal(data.title, title);
  assert.equal(data.author, "Redação do ateliê");
  assert.equal(data.draft, true);
  assert.deepEqual(data.categories, ["Festas"]);
  assert.doesNotMatch(result.markdown, /workshop|arte-final|escola|CMYK/i);
  assert.ok(result.folder.startsWith(local(".build/ads/")));
  assert.equal(JSON.parse(fs.readFileSync(path.join(result.folder, "relatorio.json"), "utf8")).site, "https://atelie.example");
  assert.equal((await sharp(result.cover.buffer).metadata()).format, "jpeg");
});
