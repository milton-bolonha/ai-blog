// Entradas históricas (blog/src/lib/cron e build-lib/cron) ainda importam este arquivo.
// A edição atual usa os workflows versionados. Nunca criar tarefas recorrentes por artigo.
module.exports = function cron() {
  throw new Error("Geração de YAML aposentada. Use ads-post.yml e publish-due.yml.");
};
