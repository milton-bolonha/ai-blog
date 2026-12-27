const { parse } = require("node-html-parser");
const { renderEditorialHtml } = require("../../markdownToHtml.mjs");

const sentences = new Intl.Segmenter("pt-BR", { granularity: "sentence" });
const textLimit = 145;
const ancillary = /^(?:faqs?|perguntas frequentes|dúvidas frequentes|referências|fontes(?=\s*(?:consultadas|de consulta|e referências)?[.:]?$)|citações|citations|leia também|artigos relacionados|veja também)\b/iu;
const codeMarker = "\uFFFC";
const clean = value => (value || "").replace(/\s+/g, " ").trim();
const key = value => clean(value).toLocaleLowerCase("pt-BR").replace(/[.!?:…]+$/, "");

function fit(value, limit) {
  if (value.length <= limit) return value;
  const boundary = value.lastIndexOf(" ", limit - 1);
  const end = boundary > 0 ? boundary : limit - 1;
  return value.slice(0, end).replace(/[,;:.\uD800-\uDBFF]+$/, "") + "…";
}

// Um exemplo de orçamento pode ter várias frases entre aspas.
// Não solte metade da citação nem uma chamada de lista sem os itens.
function* sentencesOf(block) {
  let pending = "";
  for (const { segment } of sentences.segment(block)) {
    pending += segment;
    if (/“[^”]*$/u.test(pending)) continue;
    const text = pending.trim();
    if (text && !text.includes(codeMarker) && !/[:;]$/.test(text)) yield text;
    pending = "";
  }
}

function excerpt(blocks, used) {
  let fallback = "";
  let scenario = "";
  for (const block of blocks) {
    if (used.has(key(block))) continue;
    let result = "";
    for (const sentence of sentencesOf(block)) {
      if (!sentence || used.has(key(sentence)) || /\b(?:abaixo|acima)\b/i.test(sentence) ||
          /^(?:em outro caso|procure essas datas|pergunte também)\b/i.test(sentence)) {
        if (result) break;
        continue;
      }
      const next = result ? result + " " + sentence : sentence;
      if (next.length > textLimit) {
        if (result) break;
        if (!sentence.includes("“")) fallback ||= fit(sentence, textLimit);
        continue;
      }
      result = next;
    }
    if (!result || used.has(key(result))) continue;
    // Prefira uma ação completa a uma abertura que só apresenta o cenário.
    if (/^(?:imagine|considere|suponha)\b/i.test(result) && !/[.?!] /.test(result)) {
      scenario ||= result;
      continue;
    }
    return result;
  }
  return scenario || fallback;
}

function remember(used, text) {
  if (!text) return;
  used.add(key(text));
  for (const sentence of sentencesOf(text)) used.add(key(sentence));
}

// O encerramento deve ter sentido sem o restante do parágrafo e sem links.
function lastAdvice(parts, used) {
  for (const { blocks, links } of parts.slice().reverse()) {
    for (const block of blocks.slice().reverse()) {
      for (const text of sentencesOf(block)) {
        if (text.length > textLimit || !/^\p{Lu}.+[.!]$/u.test(text) || used.has(key(text))) continue;
        if (/\[|\.\.\.|\b(?:abaixo|acima|clique|acesse|leia|veja)\b/iu.test(text)) continue;
        if (/^(?:(?:com |por )?(?:isso|esses?|essas?)|ness[ae]s?|também|por exemplo|no exemplo|aqui|imagine|suponha|agora imagine|no segundo|a resposta|assim|el[ae]s?|sem essa|volt[e] aos)\b/iu.test(text)) continue;
        if (/\b(?:em ambas|em ambos|em cada uma delas)\b/iu.test(text)) continue;
        if (links?.some(label => text.includes(label))) continue;
        return text;
      }
    }
  }
  return "";
}

// Agrupe o conteúdo efetivamente publicado. A quantidade de ilustrações não
// determina quantas páginas o leitor terá para acompanhar os passos.
function storyContent(item) {
  const doc = parse(renderEditorialHtml(item.content || ""));
  for (const node of doc.querySelectorAll("pre, script, style, del, sup")) node.remove();
  const heading = doc.querySelector("h2") ? "h2" : "h3";
  const intro = { blocks: [] };
  const sections = [];
  let section = intro;
  for (const node of doc.querySelectorAll(heading + ", p, li, img, figcaption, tr")) {
    if (node.localName === heading) {
      section = { title: node.querySelector("code") ? "" : clean(node.text), blocks: [] };
      sections.push(section);
    } else if (node.localName === "img") {
      const src = node.getAttribute("src");
      if (src && !section.image) {
        section.image = src;
        section.alt = clean(node.getAttribute("alt"));
      }
    } else if (node.localName === "p" || node.localName === "li") {
      // Preserve frases inteiras fora do trecho de código, mesmo no mesmo parágrafo.
      for (const code of node.querySelectorAll("code")) code.set_content(codeMarker);
      const value = clean(node.text);
      if (!value || /https?:\/\/|^\|/i.test(value)) continue;
      for (const link of node.querySelectorAll("a")) {
        if (clean(link.text)) (section.links ||= []).push(clean(link.text));
      }
      if (/^resposta esperada[.:] /i.test(value)) {
        section.blocks.unshift(value.replace(/^resposta esperada[.:] /i, ""));
      } else {
        section.blocks.push(value);
      }
    } else if (node.querySelector("code")) {
      continue;
    } else if (node.localName === "tr") {
      const cells = node.querySelectorAll("td").map(cell => clean(cell.text)).filter(Boolean);
      if (cells.length > 1) section.row ||= cells.join(" — ");
    } else if (node.localName === "figcaption") {
      section.caption ||= clean(node.text);
    }
  }

  // Caches antigos podem fornecer títulos sem os blocos Markdown originais.
  if (!sections.length) {
    for (const [index, headingText] of (item.headings || []).entries()) {
      const title = clean(parse(renderEditorialHtml(headingText)).text);
      if (title) sections.push({ title, blocks: intro.blocks.slice(index, index + 1), links: intro.links });
    }
    if (!sections.length && intro.blocks.length) sections.push(intro);
  }

  const used = new Set();
  remember(used, item.frontmatter?.title);
  remember(used, item.frontmatter?.description);
  const result = [];
  const included = [];
  for (const part of sections) {
    const title = fit(part.title || "", 80);
    if (part !== intro && (!title || ancillary.test(title) || used.has(key(title)))) continue;
    used.add(key(title));
    const blocks = [...part.blocks, part.row, part.caption, part.alt].filter(Boolean);
    // Opcional no Markdown. A chave é o próprio H2, assim uma reordenação não troca os resumos.
    const highlights = item.frontmatter?.storyHighlights;
    const highlight = highlights && Object.hasOwn(highlights, part.title) && highlights[part.title];
    const text = typeof highlight === "string" && highlight.trim()
      ? fit(clean(highlight), textLimit)
      : excerpt(blocks, used);
    if (!title && !text) continue;
    remember(used, text);
    const page = { title, text };
    if (part.image) Object.assign(page, { image: part.image, alt: part.alt });
    result.push(page);
    included.push(part);
  }
  // Comece pela resposta do artigo se a frase se sustenta fora do parágrafo.
  const first = intro.blocks[0] || "";
  const [opening = ""] = sentencesOf(first);
  const lead = opening.length >= 45 && opening.length <= textLimit && /[.!]$/.test(opening) &&
    !/\b(?:abaixo|acima|três coisas|seguintes)\b/i.test(opening) && !used.has(key(opening)) ? opening : "";
  remember(used, lead);
  return { sections: result, conclusion: lastAdvice(included, used), lead };
}

function storySections(item) {
  return storyContent(item).sections;
}

module.exports = { storyContent, storySections, fit };
