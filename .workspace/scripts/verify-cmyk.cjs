// Execute depois de npm run build. O export e todos os dados de referência
// são da mesma compilação isolada, mesmo que o editor já tenha salvo outro post.
const fs = require("node:fs");
const path = require("node:path");
const { isDeepStrictEqual } = require("node:util");
const { parse } = require("node-html-parser");
const { loadPolicy, verifyPublicExport } = require("./verify-public-export.cjs");

const root = path.resolve(__dirname, "../..");
const build = fs.existsSync(path.join(root, ".cmyk-workspace")) ? root : path.join(root, ".build/cmyk");
const out = path.join(build, "landing-page/out");
if (!fs.existsSync(path.join(out, "llms.txt"))) throw Error("Execute npm run build antes da validação do export.");
const fromBuild = name => require(path.join(build, name));
const { siteUrl, brandName } = fromBuild("content/settings/business.json");
const posts = fromBuild("content/cache/postsDatas.json");
const { allPages } = fromBuild("content/cache/allPagesData.json");
const categories = fromBuild("content/cache/categoryLinks.json");
const { buildReadingTrail } = fromBuild("blog/src/lib/reading-trail.cjs");
const { latestStories } = fromBuild("blog/src/lib/story-sequence.cjs");
const { overview } = fromBuild(".workspace/scripts/generate-llms.cjs");
const { pricingSection } = fromBuild("landing-page/content/home/pricing.json");
const trail = buildReadingTrail(posts);
const tutorials = trail.filter(post => post.tutorial);
const queue = latestStories(posts);
const { socialIndex } = require("./social-index.cjs");
const articlesForSocial = socialIndex(path.join(out, "blog/amp"));
if (articlesForSocial.length !== queue.length ||
    !isDeepStrictEqual(JSON.parse(fs.readFileSync(path.join(out, "blog/amp/indice-social.json"), "utf8")), articlesForSocial)) {
  throw Error("Índice de artes do CRM incompatível com os Stories publicados.");
}
const article = post => "/blog/" + encodeURIComponent(post.slug) + "/";
const story = post => "/blog/amp/" + encodeURIComponent(post.slug) + ".stories.amp.html";
const articles = new Map(posts.map(post => [article(post), post]));
const stories = new Map(queue.map((post, index) => [story(post), { post, next: queue[index + 1] }]));
const products = new Map(pricingSection.plans.filter(plan => !plan.business).map(plan => ["/catalogo/" + plan.slug + "/", plan]));
const apps = fs.readdirSync(path.join(build, "landing-page/src/pages/apps"))
  .filter(file => file.endsWith(".tsx")).map(file => "/apps/" + file.slice(0, -4) + "/");
const manual = "/catalogo/arte-final-para-designers/";
const issues = new Set();
const check = (ok, detail) => { if (!ok) issues.add(detail); };
const count = verifyPublicExport(out, loadPolicy(build));
const files = new Set(fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
  .map(entry => path.relative(out, path.join(entry.parentPath, entry.name)).split(path.sep).join("/")));
const read = file => fs.readFileSync(path.join(out, file), "utf8");
function checkAdmin() {
  const config = require("js-yaml").load(read("blog/admin/config.yml"));
  const backend = config.backend;
  check(backend.branch === "cmyk" && ["git-gateway", "github"].includes(backend.name),
    "Confira branch e backend do Decap.");
  const settings = config.collections.find(collection => collection.name === "settings").files;
  const file = name => settings.find(entry => entry.name === name);
  check(file("cities")?.file === "landing-page/content/cities.json", "Decap sem cadastro de cidades.");
  check(file("competitors")?.file === "content/settings/competitors.json", "Decap sem cadastro do radar.");
  const fields = file("integrations")?.fields.find(entry => entry.name === "googleIntegration")?.fields;
  check(["gaID", "gtmID"].every(key => fields?.some(field => field.name === key)), "Decap sem as opções de medição.");
  const button = file("adsPost")?.fields.find(field => field.name === "adsButton");
  check(button?.widget === (backend.name === "github" ? "hidden" : "adsPost"), "Botão de IA incompatível com o login.");
}
checkAdmin();
const attribute = (doc, selector, name) => doc.querySelector(selector)?.getAttribute(name);
const missing = new Map();
const targets = new Set();
const ids = new Map();
const anchors = [];
function decode(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}
function checkLink(value, route, asset = false) {
  if (!value || /^(?:mailto|tel|data|blob):/i.test(value)) return;
  const dest = URL.parse(value, siteUrl + route);
  if (!dest || !["http:", "https:"].includes(dest.protocol)) {
    issues.add("Destino inválido em " + route);
    return;
  }
  if (dest.origin !== siteUrl) {
    check(!["localhost", "127.0.0.1", "relogiodeponto.digital"].includes(dest.hostname), "Destino de outra edição em " + route);
    return;
  }
  const name = decode(dest.pathname).slice(1);
  const page = name && !name.endsWith("/") ? name + "/index.html" : name + "index.html";
  const file = files.has(name) ? name : page;
  if (!files.has(file) || (asset && file === page)) {
    if (!missing.has(dest.pathname)) missing.set(dest.pathname, route);
    return;
  }
  targets.add(file);
  if (dest.hash && !dest.hash.startsWith("#story=")) anchors.push([file, decode(dest.hash.slice(1)), route]);
}

function sitemap(name, expected, exact = true) {
  const xml = read(name);
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, value]) => value);
  const paths = new Set();
  for (const value of locations) {
    const url = URL.parse(value);
    check(url && value === siteUrl + url.pathname && !paths.has(url.pathname), "URL inválida ou repetida em " + name);
    if (url) paths.add(url.pathname);
    checkLink(value, "/" + name);
  }
  for (const [, image] of xml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) checkLink(image, "/" + name, true);
  for (const route of expected) check(paths.has(route), "Falta " + route + " em " + name);
  if (exact) check(paths.size === expected.length, "URLs extras em " + name);
  return paths;
}
const coverWorkshop = "/blog/workshop/capa-dura/";
const workshops = new Map([
  ["/blog/workshop/", fromBuild("blog/src/workshop/lessons.json")],
  [coverWorkshop, fromBuild("blog/src/workshop/capa-dura.json")],
]);
const lessonPages = new Map([...workshops].flatMap(([base, lessons]) => lessons.map((lesson, index) =>
  [base + lesson.slug + "/", { base, lessons, lesson, index }])));
const pages = ["/blog/", "/blog/trilha/", "/blog/tutoriais/", ...workshops.keys(), ...lessonPages.keys(), ...allPages.map(article),
  ...categories.map(category => article({ slug: category.href }))];
sitemap("blog/sitemaps.xml", ["/blog/page-sitemap.xml", "/blog/post-sitemap.xml", "/blog/stories-sitemap.xml"]);
sitemap("blog/post-sitemap.xml", [...articles.keys()]);
sitemap("blog/page-sitemap.xml", pages);
sitemap("blog/stories-sitemap.xml", [...stories.keys()]);
const { directory, indexableCityIds } = fromBuild("landing-page/src/lib/city-directory.cjs");
const cityRoutes = new Map(directory.cities.map(city => ["/cities/" + city.id + "/", city]));
const indexedCities = indexableCityIds(directory.cities);
const index = sitemap("sitemap.xml", ["/", "/sobre/", "/catalogo/", "/servicos/", "/contato/", "/cities/", manual,
  ...apps, ...products.keys(), ...pages, ...articles.keys()], false);
for (const [route, city] of cityRoutes) {
  const prefix = route.slice(1);
  check(files.has(prefix + "index.html"), "Falta destino " + route);
  check(files.has(prefix + "design-arte-finalista/index.html") === files.has("posts/design-arte-finalista/index.html"),
    "Link antigo divergente do estado de publicação em " + route);
  check(index.has(route) === indexedCities.has(city.id), "Indexação divergente em " + route);
}
check(posts.length === articles.size && posts.length > 0 && apps.length && products.size, "Verifique artigos, apps e kits.");
for (const route of ["/sitemap.xml", "/blog/sitemaps.xml"]) {
  check(read("robots.txt").includes("Sitemap: " + siteUrl + route), "Sitemap ausente no robots.txt " + route);
}
const llms = read("llms.txt");
check(llms.startsWith("# " + brandName + "\n") && !files.has("blog/llms.txt") && llms === overview(posts),
  "llms.txt ausente, duplicado ou divergente do catálogo e da trilha.");
for (const route of workshops.keys()) {
  check(llms.includes("](" + siteUrl + route + ")"), "Workshop ausente de llms.txt " + route);
}
for (const [, link] of llms.matchAll(/\]\(([^)\s]+)\)/g)) {
  check(index.has(new URL(link).pathname), "Link de llms.txt fora do índice " + link);
  checkLink(link, "/llms.txt");
}

const pngs = new Map();
function checkPng(href, width, height) {
  const file = decode(new URL(href).pathname).slice(1);
  if (!pngs.has(file)) {
    const data = files.has(file) && fs.readFileSync(path.join(out, file));
    const png = data?.length >= 24 && data.toString("hex", 0, 8) === "89504e470d0a1a0a";
    pngs.set(file, png && data.readUInt32BE(16) + "x" + data.readUInt32BE(20));
  }
  check(pngs.get(file) === width + "x" + height, "Imagem ausente ou dimensão incorreta " + file);
}
// Evite que uma publicação removida sobreviva em imagens ou na versão JSON.
const coverCard = "blog/social/workshop-capa-dura.png";
const social = new Set([coverCard]);
checkPng(siteUrl + "/" + coverCard, 1200, 630);
for (const slug of ["manual-impresso", ...posts.map(post => post.slug)]) {
  for (const [suffix, width, height] of [["", 1200, 630], ["-vertical", 720, 1280]]) {
    const file = "blog/social/" + slug + suffix + ".png";
    social.add(file);
    checkPng(siteUrl + "/" + file, width, height);
  }
}
const storyFiles = new Set(queue.flatMap(post => ["json", "amp.html"].map(ext => "blog/amp/" + post.slug + ".stories." + ext)));
for (const file of files) {
  if (/^blog\/amp\/.*\.stories\.(?:amp\.html|json)$/.test(file)) check(storyFiles.has(file), "Story sem artigo " + file);
  if (/^blog\/social\/.*\.png$/.test(file)) check(social.has(file), "Capa sem artigo " + file);
}

function checkFaq(doc, schema, expected, route) {
  const questions = schema?.mainEntity || [];
  const normalize = s => s?.replace(/\s+/g, " ").trim();
  const visible = normalize(doc.querySelector("main")?.text) || "";
  check(Array.isArray(questions) && questions.length > 0, "Falta FAQ em " + route);
  if (!Array.isArray(questions)) return;
  const entries = questions.map(item => {
    const question = item.name;
    const answer = item.acceptedAnswer?.text;
    check(item["@type"] === "Question" && item.acceptedAnswer?.["@type"] === "Answer" && question && answer &&
      visible.includes(normalize(question)) && visible.includes(normalize(answer)), "FAQ diverge do texto visível em " + route);
    return { question, answer };
  });
  if (expected) check(isDeepStrictEqual(entries, expected), "FAQ diverge da fonte em " + route);
}

function checkSeo(doc, route) {
  const canonical = siteUrl + route;
  const meta = key => attribute(doc, 'meta[name="' + key + '"],meta[property="' + key + '"]', "content");
  check(doc.querySelectorAll('link[rel="canonical"]').length === 1 &&
    attribute(doc, 'link[rel="canonical"]', "href") === canonical, "Canônica incorreta em " + route);
  check(doc.querySelector("title")?.text && meta("description") && !/noindex/i.test(meta("robots")),
    "Confira título, descrição e indexação em " + route);
  const post = articles.get(route);
  const amp = stories.get(route);
  const card = meta("og:image");
  check(meta("og:url") === canonical && card?.startsWith(siteUrl + "/") && meta("og:image:alt") &&
    card === meta("twitter:image") && meta("twitter:image:alt"), "Metadados de compartilhamento incompletos em " + route);
  checkLink(card, route, true);
  if (post || amp) {
    check(card === siteUrl + "/blog/social/" + (post || amp.post).slug + ".png", "Capa de outro artigo em " + route);
  }
  if (card?.startsWith(siteUrl + "/blog/social/")) checkPng(card, 1200, 630);
  const schema = doc.querySelectorAll('script[type="application/ld+json"]').flatMap(script => {
    try {
      const data = JSON.parse(script.rawText);
      return data["@graph"] || data;
    } catch {
      issues.add("JSON-LD inválido em " + route);
      return [];
    }
  });
  const entity = type => schema.find(entry => [entry["@type"]].flat().includes(type));
  if (route.startsWith(coverWorkshop)) {
    check(card === siteUrl + "/" + coverCard, "Capa do workshop de capa dura incorreta em " + route);
  }
  if (workshops.has(route)) {
    const course = entity("Course");
    const lessons = workshops.get(route);
    const links = doc.querySelectorAll("main ol li a");
    check(!doc.querySelector("main details, main form") && links.length === lessons.length, "Confira o índice em " + route);
    check(course?.url === canonical && course.provider?.name === brandName &&
      course.name === doc.querySelector("main h1")?.text.trim() &&
      course.educationalCredentialAwarded === "Certificado de participação" &&
      course.hasPart?.length === lessons.length && lessons.every(({ slug, title, summary }, i) =>
        course.hasPart[i]?.url === canonical + slug + "/" &&
        course.hasPart[i].name === title && course.hasPart[i].position === i + 1 &&
        course.hasPart[i].description === summary &&
        links[i]?.getAttribute("href") === route + slug + "/" &&
        links[i].text.includes(title) && links[i].text.includes(summary)), "Programa divergente em " + route);
  }
  if (lessonPages.has(route)) {
    const { base, lesson, index, lessons } = lessonPages.get(route);
    const resource = entity("LearningResource");
    check(resource?.url === canonical && resource.name === lesson.title && resource.position === index + 1 &&
      resource.isPartOf?.["@id"] === siteUrl + base + "#course" &&
      resource.description === lesson.summary && entity("WebPage")?.mainEntity?.["@id"] === resource["@id"],
      "Dados da aula divergentes em " + route);
    const article = doc.querySelector("main article");
    check(article?.querySelector("h1")?.text === lesson.title && article.text.includes(lesson.exercise) &&
      lesson.steps.every(step => article.text.includes(step.text)) && !article.querySelector("details") &&
      article.querySelectorAll("form").length === 1, "Aula incompleta em " + route);
    const pager = article?.querySelector('nav[aria-label="Sequência de aulas"]');
    for (const item of [lessons[index - 1], lessons[index + 1]].filter(Boolean)) {
      check(pager?.querySelector('a[href="' + base + item.slug + '/"]'), "Navegação incompleta em " + route);
    }
  }
  if (route === "/" || route === manual) check(entity("Book")?.name, "Falta o livro em " + route);
  if (route === "/blog/") {
    check(!doc.querySelector("main #duvidas") && !entity("FAQPage"), "FAQ indevido na home do blog");
  }
  if (route === "/" || route === "/blog/trilha/" || post) {
    const faq = post ? post.frontmatter.faq : fromBuild(route === "/" ? "landing-page/content/home/faq.json" : "content/settings/blog-faq.json");
    checkFaq(doc, entity("FAQPage"), faq, route);
  }
  if (apps.includes(route)) {
    const app = entity("WebApplication");
    check(app?.url === canonical && app.name && app.applicationCategory === "EducationalApplication",
      "WebApplication ausente ou inválida em " + route);
  }
  if (products.has(route)) {
    const plan = products.get(route);
    const product = entity("Product");
    check(product?.url === canonical && product.name === plan.name && product.offers?.priceCurrency === "BRL" &&
      product.offers.price === plan.ctaLabel.replace(/^R\$\s*/, "").replace(",", "."), "Produto ou preço divergente em " + route);
  }
  if (post) {
    const articleData = entity("BlogPosting");
    check(articleData?.url === canonical && articleData.headline === post.frontmatter.title && articleData.image === card,
      "BlogPosting divergente em " + route);
    check(doc.querySelector('a[href="' + story(post) + '"]'), "Falta o link do Story em " + route);
  }
  if (amp) {
    const { post, next } = amp;
    check(entity("Article")?.url === canonical && entity("Article").isBasedOn === siteUrl + article(post),
      "Artigo de origem incorreto em " + route);
    const poster = siteUrl + "/blog/social/" + post.slug + "-vertical.png";
    check(attribute(doc, "amp-story", "poster-portrait-src") === poster, "Pôster incorreto em " + route);
    checkPng(poster, 720, 1280);
    check(attribute(doc, "amp-story-page-outlink a", "href") === siteUrl + (next ? story(next) : article(post)),
      "Story fora da sequência em " + route);
    const json = "blog/amp/" + post.slug + ".stories.json";
    const reader = files.has(json) && JSON.parse(read(json));
    check(reader?.slug === post.slug && reader.pages.length === doc.querySelectorAll("amp-story-page").length,
      "Leitor JSON incompleto em " + route);
    for (const page of reader?.pages || []) checkLink(page.image, route, true);
  }
}
const expectedRoutes = new Set([...index, ...stories.keys()]);
for (const file of files) {
  if (!file.endsWith(".html") || file === "blog/admin/index.html") continue;
  const route = ("/" + file.split("/").map(encodeURIComponent).join("/")).replace(/\/index\.html$/, "/");
  const doc = parse(read(file));
  const city = cityRoutes.get(route);
  if (city) {
    check(attribute(doc, 'link[rel="canonical"]', "href") === siteUrl + route, "Canônica incorreta em " + route);
    const controls = doc.querySelectorAll('section[aria-labelledby="servicos-cidade"] a[data-placement="city_service"]');
    const services = directory.services.filter(item => !city.serviceIds?.length || city.serviceIds.includes(item.id));
    check(controls.length === services.length && services.every((item, i) => {
      const link = URL.parse(controls[i].getAttribute("href"), siteUrl);
      return link?.pathname === "/contato/" && link.searchParams.get("cidade") === city.id &&
        link.searchParams.get("servico") === item.id && link.searchParams.get("produto") === item.product;
    }), "Serviços ou formulários incorretos em " + route);
  }
  ids.set(file, new Set(doc.querySelectorAll("[id]").map(node => node.getAttribute("id"))));
  for (const node of doc.querySelectorAll("a[href], link[href]")) {
    checkLink(node.getAttribute("href"), route);
  }
  for (const node of doc.querySelectorAll("img[src], amp-img[src], source[src], script[src], video[poster]")) {
    checkLink(node.getAttribute("src") || node.getAttribute("poster"), route, true);
  }
  if (expectedRoutes.delete(route)) checkSeo(doc, route);
  else if (doc.querySelector('link[rel="canonical"]')) {
    check(/noindex/i.test(attribute(doc, 'meta[name="robots"]', "content")), "Página indexável fora do sitemap " + route);
  }
  if (route === "/blog/trilha/" || route === "/blog/tutoriais/") {
    const full = route === "/blog/trilha/";
    const links = doc.querySelectorAll("main ol li a").map(node => node.getAttribute("href"));
    const expected = (full ? trail : tutorials).map(post => article(post) + (full ? "" : "#tutorial"));
    check(isDeepStrictEqual(links, expected), "Sequência divergente em " + route);
  }
}
for (const route of expectedRoutes) issues.add("Falta o HTML de " + route);
for (const [target, route] of missing) issues.add("Destino ausente " + target + " em " + route);
for (const [file, id, source] of anchors) {
  if (ids.has(file) && !ids.get(file).has(id)) issues.add("Âncora ausente " + file + "#" + id + " em " + source);
}
if (issues.size) {
  console.error([...issues].slice(0, 40).join("\n"));
  throw Error(issues.size + " falha(s) no export CMYK.");
}
console.log(count + " arquivos de texto, " + index.size + " páginas no sitemap, " + articles.size + " artigos, " +
  tutorials.length + " tutoriais, " + workshops.size + " workshops, " + stories.size + " Stories, " + apps.length + " apps, " + products.size +
  " kits, " + pngs.size + " imagens sociais e " + targets.size + " destinos internos verificados.");
