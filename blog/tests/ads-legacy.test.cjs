const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const yaml = require("js-yaml");

test("legacy publishing only permits an untracked draft on the expected CMYK branch", () => {
  const script = fs.readFileSync(path.resolve(__dirname, "../../.github/scripts/publish-editorial.sh"), "utf8");
  assert.match(script, /refs\/heads\/cmyk/);
  assert.match(script, /git ls-files --others/);
  assert.match(script, /push https:\/\/github\.com\/milton-bolonha\/ai-blog\.git HEAD:refs\/heads\/cmyk/);
  assert.doesNotMatch(script, /HEAD:master|git add -A|--force/);
  const verify = yaml.load(fs.readFileSync(path.resolve(__dirname, "../../.github/workflows/verify-site.yml"), "utf8"));
  assert.equal(verify.jobs.audit.steps.at(-1).run, "npm audit --audit-level=high");
  assert.equal(verify.jobs.verify.needs, undefined);
  assert.ok(verify.jobs.verify.steps.some(s => s.run === "npm run build"));
});

test("single-click and titled legacy drafts use controlled sources, preserve originals and never upload media", async t => {
  const previous = process.env.EDITORIAL_PROMPT;
  delete process.env.EDITORIAL_PROMPT;
  t.after(() => {
    if (previous !== undefined) process.env.EDITORIAL_PROMPT = previous;
  });
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "cmyk-editorial-"));
  const drafts = path.join(folder, "ai_drafts");
  const posts = path.join(folder, "posts");
  fs.mkdirSync(posts);
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));

  const prompts = [];
  const directory = "../src/lib/prompt-digestion/";
  const stubs = {
    "services/gpt-completions": async (_, prompt) => {
      prompts.push(prompt);
      return {
        title: "Teste de prova", body: "Use uma prova em escala real.",
        description: "Como revisar sua prova.", categories: ["Fundamentos"], tags: ["prova"],
        faq: [{question: "O que verificar?", answer: "O tamanho final."}],
      };
    },
    "lib/web-scraping": async urls => urls[0] ? {content: "Referência de impressão"} : null,
    "lib/process-image": assert.fail,
    "services/cloudinary": assert.fail,
  };
  for (const [file, stub] of Object.entries(stubs)) {
    const id = require.resolve(directory + file);
    const saved = require.cache[id];
    require.cache[id] = { exports: stub };
    t.after(() => saved ? require.cache[id] = saved : delete require.cache[id]);
  }

  const run = require(directory + "prompts-to-post");
  const authors = [{ frontmatter: { title: "Redatora" }, content: "Perfil de revisão" }];
  const settings = { aiUrlSource: [{ href: "https://example.invalid" }] };
  const generate = (automatic, sources = settings) =>
    run(folder, automatic ? null : drafts, {}, sources, authors, null, automatic, false);
  await generate(false);
  await assert.rejects(generate(true, { aiUrlSource: [] }), /indisponível/);
  assert.equal(prompts.length, 0);
  await generate(true);
  assert.match(prompts[0], /Referência de impressão/);
  assert.match(prompts[0], /Perfil de revisão/);
  assert.match(prompts[0], /pt-BR/);
  const read = file => yaml.load(fs.readFileSync(path.join(posts, file), "utf8").split(/^---$/m)[1]);
  assert.equal(read("teste-de-prova.md").draft, true);

  fs.mkdirSync(drafts);
  const original = path.join(drafts, "modelo.md");
  const text = "---\ntitle: Impressão em transparência?\nauthor: Redatora\ndate: '2030-07-07T15:00:00-03:00'\n---\nExplique o processo.";
  fs.writeFileSync(original, text);
  await generate(false);
  assert.match(prompts[1], /Impressão em transparência\?/);
  assert.match(prompts[1], /Perfil de revisão/);
  const result = read("impressao-em-transparencia.md");
  assert.equal(result.title, "Impressão em transparência?");
  assert.equal(result.author, "Redatora");
  assert.equal(result.date, "2030-07-07T15:00:00-03:00");
  assert.equal(result.faq[0].question, "O que verificar?");
  await assert.rejects(generate(false), /Já existe/);
  assert.equal(prompts.length, 2);
  assert.equal(fs.readFileSync(original, "utf8"), text);
  assert.deepEqual(read("impressao-em-transparencia.md"), result);
});
