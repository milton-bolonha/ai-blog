const { sourceLabels } = require("./source-catalog.cjs");
const { marketName } = require("./settings.cjs");

const labels = {
  titulo: "no título", resumo: "no título ou resumo",
  portal: "sem termo no título ou resumo",
};

function showRows(rows, limit, log) {
  for (const [index, item] of rows.slice(0, limit).entries()) {
    const origin = item.publisher || item.network || sourceLabels[item.fonte];
    const reason = item.match === "parcial" ? "parcial · " + item.hits.join(", ") : labels[item.match];
    const status = item.selected ? "selecionado" : reason;
    log((index + 1) + ". " + item.title);
    log("   " + [origin, item.network ? item.date?.slice(0, 10) : item.date, status].filter(Boolean).join(" · "));
    const text = item.excerpt || item.text;
    if (text) log("   " + (limit && text.length > 180 ? text.slice(0, 179) + "…" : text));
    if (item.url) log("   " + item.url);
  }
}

function showNews({ research, note }, log, full) {
  const { items, unconfirmed, diagnostics, duplicates, unavailable, consulted, displayLimit } = research;
  for (const row of diagnostics) {
    const stats = row.status === "ok"
      ? row.received + " recebidas · " + row.matched + " com todos os termos · " +
        row.unconfirmed + " sem confirmação · " + row.invalid + " inválidas"
      : "indisponível";
    log("  " + row.method + " " + row.publisher + " · " + stats);
  }
  log((consulted - unavailable.length) + "/" + consulted + " portais responderam · " +
    duplicates + " repetições · " + items.length + " notícias distintas com todos os termos de “" + research.term + "”");
  showRows(items, full ? undefined : displayLimit, log);
  if (unconfirmed.length && (full || !items.length)) {
    log("Outras respostas dos portais · " + unconfirmed.length + " sem confirmação de todos os termos");
    showRows(unconfirmed, full ? undefined : displayLimit, log);
  }
  log(note);
}

function showArchive({ archive, sources }, log) {
  const { received, examined, ignored, url, term } = archive;
  log("GET Ad Repository · “" + term + "” · " + received + " cartões na página · " + examined + " examinados");
  log("  " + url);
  log("Arquivo independente. Veiculação atual, idioma da peça e alcance não confirmados.");
  const networks = { meta: "Facebook/Instagram", google: "Google", linkedin: "LinkedIn", tiktok: "TikTok", youtube: "YouTube (contexto)" };
  log("Com texto nesta página · " + sources.filter(row => row.fonte in networks && row.estado !== "desligada")
    .map(row => networks[row.fonte] + " " + row.quantidade).join(" · "));
  log("Descartes · " + ignored.generic + " anunciantes genéricos · " + ignored.noText + " sem texto · " +
    ignored.disabled + " fontes excluídas · " + ignored.unknown + " não reconhecidos");
}

function showAds(report, log, full) {
  if (report.archive) showArchive(report, log);
  for (const row of report.metaResults || []) {
    log("  Meta · “" + row.term + "” · " + row.received + " na primeira página · " +
      row.retained + " após validação da peça");
  }
  if (report.matches) {
    const origin = report.method || "pesquisa salva";
    const count = report.matches.length;
    log(origin + " · " + count + (count === 1 ? " anúncio" : " anúncios") + " com todos os termos no texto ou título");
    showRows(report.matches, full ? undefined : 10, log);
    if (report.other.length) {
      log("Outras peças recebidas · " + report.other.length + " sem confirmação de todos os termos");
      if (full || (report.archive && !report.matches.length)) showRows(report.other, full ? undefined : 5, log);
      else log("Confira essas peças em resultados.txt. Elas ficaram fora da pauta.");
    }
  }
  if (report.videos?.length) {
    log("Vídeos do arquivo · contexto separado da seleção de anúncios");
    showRows(report.videos, full ? undefined : 3, log);
  }
  if (report.skipped?.foraDaEscola) log("Fora do setor do projeto · " + report.skipped.foraDaEscola);
  if (report.skipped?.vagaOuOutroSetor) log("Categoria excluída pelo projeto · " + report.skipped.vagaOuOutroSetor);
  if (report.skipped?.foraDaPauta) log("Fora do tema solicitado · " + report.skipped.foraDaPauta);
  if (report.sources) {
    log(report.total + " registros únicos · " + report.adsWithText + " anúncios com texto · " +
      report.eligible + " selecionados para o projeto");
  }
  if (report.libraries?.length) log("Atalhos para consulta manual no navegador");
  for (const { fonte, url } of report.libraries || []) log("  " + sourceLabels[fonte] + " · " + url);
}

function showResults(report, log, full = false) {
  if (report.request.theme) {
    log((report.research ? "Notícias" : "Anúncios") + " para “" + report.request.theme + "” · " + marketName(report.market));
  }
  if (report.research) showNews(report, log, full);
  else showAds(report, log, full);
}

module.exports = { showResults };
