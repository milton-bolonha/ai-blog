const { editorialFaq } = require("../../blog/src/lib/editorial-faq.cjs");
const { postRegion } = require("../../blog/src/lib/post-region.cjs");
const { socialCardUrl, storyPosterUrl } = require("../../blog/src/lib/post-image.cjs");
const { storyContent, fit } = require("../../blog/src/lib/prompt-digestion/lib/storySections.js");
const { escapeMarkup: escape } = require("../../blog/src/lib/prompt-digestion/lib/markup.js");

const labels = {
  pt: { read: "Ler o artigo completo", story: "Ver o Story", save: "Salve para consultar depois.",
    blog: "Leia no blog", more: "Veja o exemplo completo", link: "Artigo para a descrição", article: "Artigo" },
  en: { read: "Read the full article", story: "View the Story", save: "Save this for later.",
    blog: "Read on the blog", more: "See the full example", link: "Article for the description", article: "Article" },
  es: { read: "Leer el artículo completo", story: "Ver la historia", save: "Guárdalo para después.",
    blog: "Leer en el blog", more: "Ver el ejemplo completo", link: "Artículo para la descripción", article: "Artículo" },
};
const clean = text => typeof text === "string"
  ? text.replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim() : "";
const join = (...parts) => parts.filter(Boolean).join("\n\n");

function campaign(post, business, trail) {
  const { frontmatter: meta, slug } = post;
  const { siteUrl } = business;
  const { language } = postRegion(meta);
  const words = labels[language.slice(0, 2)];
  const blog = siteUrl + "/blog/";
  const url = blog + encodeURIComponent(slug) + "/";
  const story = blog + "amp/" + encodeURIComponent(slug) + ".stories.amp.html";
  function tagged(source, destination = url, placement = "article") {
    const link = new URL(destination, siteUrl);
    if (link.origin !== siteUrl || link.username || link.password) throw new Error("Confira o destino da campanha.");
    const medium = source === "newsletter" ? "email" : "social";
    for (const [name, value] of Object.entries({ source, medium, campaign: slug, content: placement })) {
      link.searchParams.set("utm_" + name, value);
    }
    return link.href;
  }

  // Os mesmos resumos revisáveis por seção alimentam os Stories e os outros canais.
  const { lead, sections, conclusion } = storyContent(post);
  const title = clean(meta.title);
  const intro = clean(lead) || clean(meta.description);
  if (!title || !intro) throw new Error("Confira título e descrição dos artigos públicos.");
  const faq = editorialFaq(meta.faq)[0];
  const question = clean(faq?.question);
  const answer = clean(faq?.answer);
  const tips = sections.filter(section => section.text).slice(0, 3)
    .map(section => ({ title: clean(section.title), text: clean(section.text) }));
  const advice = clean(conclusion);
  const practice = language.startsWith("pt") && trail?.resources.find(r => r?.href?.startsWith("/apps/"));
  const newsletter = {
    subject: title,
    preheader: fit(clean(meta.description) || intro, 145),
    intro,
    tips,
    question,
    answer,
    read: { label: words.read, url: tagged("newsletter") },
    story: { label: words.story, url: tagged("newsletter", story, "story") },
    ...(practice && { practice: { label: clean(practice.title), url: tagged("newsletter", practice.href, "practice") } }),
  };
  const cover = socialCardUrl(slug, blog);
  const poster = storyPosterUrl(slug, blog);
  const hashtags = (Array.isArray(meta.tags) ? meta.tags : []).slice(0, 4)
    .map(tag => clean(tag).replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean).map(tag => "#" + tag).join(" ");
  const highlights = tips.map(tip => tip.text);
  const carousel = [title, ...tips.map(tip => join(tip.title, tip.text)), advice, words.read].filter(Boolean);
  const narration = [title, intro, ...highlights.slice(0, 2), advice, words.read].filter(Boolean);
  return {
    slug, title, language, url, story, cover, poster,
    brand: clean(business.brandName), category: clean(meta.categories?.[0]) || words.article,
    newsletter,
    linkedin: join(title, intro, highlights.map(text => "• " + text).join("\n"), advice, words.blog + " → " + tagged("linkedin")),
    instagram: { caption: join(title, intro, words.save, hashtags), carousel, url: tagged("instagram") },
    whatsapp: join(question || title, fit(answer || intro, 200), tagged("whatsapp")),
    facebook: join(question || title, answer || intro, words.more + " → " + tagged("facebook")),
    shorts: { narration, description: words.link + " → " + tagged("youtube") },
    pinterest: { title: fit(title, 100), description: fit(join(intro, advice), 450), image: poster, url: tagged("pinterest") },
  };
}

function newsletter({ brand, language, title, category, newsletter: issue }) {
  const links = [issue.read, issue.practice, issue.story].filter(Boolean);
  const text = join(brand, title, issue.intro, ...issue.tips.map(tip => join(tip.title, tip.text)),
    issue.question, issue.answer, ...links.map(link => link.label + "\n" + link.url));
  const paragraph = value => '<p style="margin:0 0 16px;font-size:17px;line-height:1.55">' + escape(value) + '</p>';
  const heading = value => value ? '<h2 style="margin:22px 0 6px;font-size:20px;line-height:1.3">' + escape(value) + '</h2>' : "";
  const html = `<!doctype html>
<html lang="${escape(language)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>${escape(issue.subject)}</title>
  <style>@media(max-width:480px){.sheet{padding:24px 18px!important}.headline{font-size:28px!important}}</style>
</head>
<body style="margin:0;background:#f3f2f0;color:#141219;font-family:Arial,Helvetica,sans-serif;overflow-wrap:anywhere">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escape(issue.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:18px 8px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;text-align:left;background:#fff;border-top:8px solid #ffde00">
      <tr><td style="padding:16px 24px;background:#141219;color:#fff;font-size:17px;font-weight:bold">${escape(brand)}</td></tr>
      <tr><td class="sheet" style="padding:32px">
        <strong style="display:inline-block;padding:5px 9px;background:#ffde00;font:700 14px monospace">${escape(category)}</strong>
        <h1 class="headline" style="margin:14px 0 18px;font-size:34px;line-height:1.15">${escape(title)}</h1>
        ${paragraph(issue.intro)}
        ${issue.tips.map(tip => heading(tip.title) + paragraph(tip.text)).join("\n")}
        ${issue.question ? heading(issue.question) + paragraph(issue.answer) : ""}
        <a href="${escape(issue.read.url)}" style="display:inline-block;padding:15px 20px;background:#ffde00;color:#141219;font-size:17px;font-weight:bold;text-decoration:none">${escape(issue.read.label)} →</a>
        ${links.slice(1).map(link => '<p style="margin:20px 0 0"><a style="color:#141219;font-size:16px" href="' +
          escape(link.url) + '">' + escape(link.label) + '</a></p>').join("\n")}
      </td></tr>
    </table>
  </td></tr></table>
</body>
</html>`;
  return { text, html };
}

// Blocos de código preservam a cópia das redes e impedem que texto editorial vire marcação.
function block(value) {
  return String(value).split("\n").map(line => "    " + line).join("\n");
}

function socialCopy(issue) {
  const { newsletter: mail, instagram, shorts, pinterest } = issue;
  const sequence = lines => lines.map((line, index) => index + 1 + ". " + line).join("\n\n");
  return join("# Materiais para revisão",
    "## Sumário", "[Newsletter](#newsletter) · [LinkedIn](#linkedin) · [Instagram](#instagram) · [WhatsApp](#whatsapp) · [Facebook](#facebook) · [Shorts](#shorts) · [Pinterest](#pinterest)",
    "## Newsletter", "Assunto", block(mail.subject), "Prévia na caixa de entrada", block(mail.preheader),
    "Confira newsletter.html e newsletter.txt. Inclua o rodapé e o descadastro na plataforma de envio.",
    "## LinkedIn", block(issue.linkedin), "Capa horizontal", block(issue.cover),
    "## Instagram", "Legenda", block(instagram.caption), "Carrossel", block(sequence(instagram.carousel)),
    "Link do perfil ou adesivo", block(instagram.url),
    "## WhatsApp", block(issue.whatsapp), "## Facebook", block(issue.facebook),
    "## Shorts", "Narração por cena", block(sequence(shorts.narration)), block(shorts.description),
    "## Pinterest", block(join(pinterest.title, pinterest.description, pinterest.image, pinterest.url)));
}

module.exports = { campaign, newsletter, socialCopy };
