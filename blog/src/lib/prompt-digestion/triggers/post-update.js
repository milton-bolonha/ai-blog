const { createJsonAllMDFiles } = require("../../sync-lib");

async function update() {
  await createJsonAllMDFiles();
  // Ler o cache somente depois de sincronizar as fontes.
  const DigestPipeline = require("..");
  await new DigestPipeline({
    staticFiles: {
      indexSitemap: true, postSitemap: true, pageSitemap: true, feedsSitemaps: true,
      atom: true, rss: true, ampStories: true,
    },
    finalPipe: { syncPublicFolder: true },
  }).run();
}

update();
