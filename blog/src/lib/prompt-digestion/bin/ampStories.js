const { escapeMarkup: esc } = require("../lib/markup");
const { fit } = require("../lib/storySections");
const { storyDurationMs } = require("../../story-duration.cjs");
const serializeJsonLd = require("../../serialize-json-ld.cjs");

function storyActions(articleUrl, nextStory, blogUrl, language) {
  const [read, back, next, previewLabel] = {
    pt: ["Ler o artigo completo", "Voltar ao blog", "Próximo story", "A seguir"],
    es: ["Leer el artículo completo", "Volver al blog", "Siguiente historia", "A continuación"],
    en: ["Read the full article", "Back to the blog", "Next story", "Up next"],
  }[language.slice(0, 2)];
  const article = { className: "article-link", href: articleUrl, label: read };
  if (!nextStory) {
    return { primary: article, secondary: { className: "continue", href: blogUrl, label: back } };
  }
  return {
    primary: { className: "continue", href: nextStory.href, label: next },
    secondary: article,
    previewLabel,
    preview: fit(nextStory.title.trim(), 80),
  };
}

function storyHtml({ title, canonical, description, category, author, date, dateModified, brandName, logo, cover, articleUrl, pages, nextStory, blogUrl, region }) {
  const { card, poster, alt, width, height } = cover;
  const actions = storyActions(articleUrl, nextStory, blogUrl, region.language);
  const publisher = { "@type": "Organization", name: brandName, logo: { "@type": "ImageObject", url: logo } };
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    url: canonical,
    mainEntityOfPage: canonical,
    isBasedOn: articleUrl,
    image: [...new Set([poster, card])],
    datePublished: date,
    ...(dateModified && { dateModified }),
    articleSection: category,
    author: author || { "@type": "Organization", name: brandName },
    publisher,
    inLanguage: region.language,
    ...(region.audience && { audience: region.audience }),
  };
  return `<!doctype html>
<html amp lang="${esc(region.language)}">
  <head>
    <meta charset="utf-8">
    <script async src="https://cdn.ampproject.org/v0.js"></script>
    <script async custom-element="amp-story" src="https://cdn.ampproject.org/v0/amp-story-1.0.js"></script>
    <title>${esc(title)}</title>
    <link rel="canonical" href="${esc(canonical)}">
    <meta name="viewport" content="width=device-width,minimum-scale=1,initial-scale=1">
    <meta name="description" content="${esc(description)}">
    <meta name="robots" content="max-image-preview:large">
    <meta property="og:site_name" content="${esc(brandName)}">
    <meta property="og:locale" content="${esc(region.locale)}">
    <meta property="og:type" content="article">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${esc(canonical)}">
    <meta property="og:image" content="${esc(card)}">
    <meta property="og:image:alt" content="${esc(alt || title)}">${width && height ? `
    <meta property="og:image:width" content="${width}">
    <meta property="og:image:height" content="${height}">` : ""}
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${esc(card)}">
    <meta name="twitter:image:alt" content="${esc(alt || title)}">
    <script type="application/ld+json">${serializeJsonLd(schema)}</script>
    <link rel="icon" href="${esc(logo)}">
    <style amp-boilerplate>body{-webkit-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-moz-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-ms-animation:-amp-start 8s steps(1,end) 0s 1 normal both;animation:-amp-start 8s steps(1,end) 0s 1 normal both}@-webkit-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-moz-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-ms-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-o-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}</style>
    <noscript><style amp-boilerplate>body{-webkit-animation:none;-moz-animation:none;-ms-animation:none;animation:none}</style></noscript>
    <style amp-custom>
      amp-story-page {
        font-family: Arial, Helvetica, sans-serif;
        color: #fafafa;
        background: #09090b;
      }
      amp-story-page.paper { color: #09090b; background: #fff8d6; }
      amp-story-page.finish { color: #09090b; background: #ffd400; }
      amp-story-grid-layer.frame {
        padding: 0;
        grid-template-rows: 100%;
        grid-template-columns: 100%;
      }
      .layout {
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: center;
        box-sizing: border-box;
        padding: 12% 7% 10%;
        overflow-wrap: anywhere;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: .6em;
        font-size: .205em;
        font-weight: 700;
        letter-spacing: -.015em;
      }
      .mark { display: block; position: relative; width: 2.25em; height: 2.25em; background: #fff; border-radius: 50%; overflow: hidden; }
      .art {
        position: relative;
        flex: 0 0 32%;
        margin: .28em 0 .39em;
        background: radial-gradient(#d6d5cf 1px, transparent 1px) 0 0/8px 8px, #f9f8f2;
        border-radius: .21em;
        box-shadow: .07em .08em 0 #ffd400;
        overflow: hidden;
      }
      .art img { object-fit: cover; }
      .illustrated .art img, .mark img { object-fit: contain; }
      .illustrated .art { background: linear-gradient(163deg, #f6f5ee 37%, #ffd400 37%, #ffd400 67%, #f6f5ee 67%); }
      .illustrated .art amp-img { margin: .1em; }
      .paper .art, .finish .art { box-shadow: .07em .08em 0 #09090b; border: 1px solid #09090b; }
      .label {
        margin: 0 0 .85em;
        display: flex;
        gap: .8em;
        align-items: center;
        font-size: .174em;
        font-weight: 700;
        letter-spacing: .11em;
        line-height: 1.25;
        text-transform: uppercase;
      }
      .label b {
        background: #ffd400;
        color: #09090b;
        border-radius: .35em;
        font-size: 1.25em;
        padding: .34em .55em;
        letter-spacing: .02em;
        white-space: nowrap;
      }
      .finish .label b { color: #fff; background: #09090b; }
      h1, h2 { margin: 0; font-weight: 800; letter-spacing: -.04em; line-height: 1.06; text-wrap: balance; }
      h1 { font-size: .535em; }
      h2 { font-size: .43em; }
      h1.long { font-size: .44em; }
      h2.long { font-size: .37em; }
      .detail { font-size: .268em; line-height: 1.35; margin: .75em 0 0; }
      .cover .detail { color: #e5e5e2; font-size: .247em; }
      .credit { font-size: .181em; font-weight: 700; margin: 1.3em 0 0; }
      .finish .layout { padding-bottom: 26%; }
      .finish .art { flex: 0 1 25%; margin: .24em 0 .3em; }
      .secondary {
        align-self: flex-start;
        padding: .7em 0;
        color: #09090b;
        font-size: .23em;
        font-weight: bold;
        text-decoration: underline;
        text-underline-offset: .2em;
      }
      .up-next {
        margin: .5em 0 0;
        padding-top: .85em;
        border-top: 1px solid #09090b;
        font-size: .235em;
        font-weight: 700;
        line-height: 1.25;
        text-wrap: balance;
      }
      .up-next span { display: block; margin-bottom: .45em; font-size: .75em; letter-spacing: .1em; text-transform: uppercase; }
    </style>
  </head>
  <body>
    <amp-story standalone title="${esc(title)}" publisher="${esc(brandName)}" publisher-logo-src="${esc(logo)}" poster-portrait-src="${esc(poster)}">
      ${pages.map((page, index) => storyPage(page, index, { brandName, logo, category, author, count: pages.length, actions })).join("\n      ")}
    </amp-story>
  </body>
</html>`;
}

function storyPage(page, index, { logo, category, brandName, author, count, actions }) {
  const { image, alt, title, text } = page;
  const { primary, secondary, preview } = actions;
  const first = index === 0;
  const last = index === count - 1;
  // The AMP viewer owns navigation between documents. Keep a direct outlink too.
  const advance = last && !preview ? "" :
    ` auto-advance-after="${storyDurationMs(page, last ? preview : undefined) / 1000}s"`;
  const theme = first ? "cover" : last ? "finish" : index % 2 ? "paper" : "ink";
  const illustrated = /\/3d-mark[-\w]*\.png$/i.test(image);
  const tag = first ? "h1" : "h2";
  const number = String(index + 1).padStart(2, "0");
  const label = category || brandName;
  const heading = title && `<${tag}${title.length > 56 ? ' class="long"' : ""}>${esc(title)}</${tag}>`;
  return `<amp-story-page id="page-${number}" class="${theme}${illustrated ? " illustrated" : ""}"${advance}>
        <amp-story-grid-layer class="frame" template="vertical" aspect-ratio="9:16">
          <div class="layout">
            ${first ? `<div class="brand"><span class="mark"><amp-img layout="fill" src="${esc(logo)}" alt=""></amp-img></span>${esc(brandName)}</div>` : ""}
            <div class="art"><amp-img layout="fill" src="${esc(image)}" alt="${esc(alt)}"></amp-img></div>
            <p class="label"><b>${number} / ${String(count).padStart(2, "0")}</b> ${esc(label)}</p>
            ${heading || ""}
            ${text ? `<p class="detail">${esc(text)}</p>` : ""}
            ${last ? `<p class="credit">${esc(author?.name || brandName)}</p>
            <a class="secondary ${secondary.className}" href="${esc(secondary.href)}" data-tooltip-text="${secondary.label}">${secondary.label} →</a>${preview ? `
            <p class="up-next"><span>${actions.previewLabel}</span> ${esc(preview)}</p>` : ""}` : ""}
          </div>
        </amp-story-grid-layer>${last ? `
        <amp-story-page-outlink layout="nodisplay" theme="dark">
          <a class="${primary.className}" href="${esc(primary.href)}" title="${esc(preview || primary.label)}">${primary.label}</a>
        </amp-story-page-outlink>` : ""}
      </amp-story-page>`;
}

module.exports = { storyHtml };
