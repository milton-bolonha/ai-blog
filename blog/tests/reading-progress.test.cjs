const assert = require("node:assert/strict");
const test = require("node:test");
const { createReadingProgress, storageKey } = require("../src/lib/reading-progress.cjs");

test("a conclusão de uma aula não altera as leituras da trilha", () => {
  const target = new EventTarget();
  const data = new Map([[storageKey, '["artigo"]']]);
  target.localStorage = {
    getItem: key => data.get(key),
    setItem: (key, value) => data.set(key, value),
  };
  const course = createReadingProgress(target, "aulas");
  const end = course.subscribe(() => {});
  course.toggle("aula");
  assert.equal(data.get("aulas"), '["aula"]');
  assert.equal(data.get(storageKey), '["artigo"]');
  end();
});

test("só o leitor grava o progresso e abas diferentes acompanham as marcações", () => {
  const target = new EventTarget();
  const stored = new Map();
  target.localStorage = {
    getItem: key => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: key => stored.delete(key),
  };
  const progress = createReadingProgress(target);
  const unsubscribe = progress.subscribe(() => {});
  assert.equal(stored.size, 0);
  progress.toggle("arte-final");
  assert.equal(stored.get(storageKey), '["arte-final"]');
  assert.equal(progress.serverSnapshot().read.size, 0);
  stored.set(storageKey, '["sangria", "../privado", "sangria"]');
  target.dispatchEvent(Object.assign(new Event("storage"), { key: storageKey }));
  assert.deepEqual([...progress.snapshot().read], ["sangria"]);
  progress.toggle("sangria");
  assert.equal(stored.size, 0);
  unsubscribe();
});

test("a trilha permanece utilizável quando o navegador bloqueia armazenamento", () => {
  const target = new EventTarget();
  Object.defineProperty(target, "localStorage", { get() { throw new Error("indisponível"); } });
  const progress = createReadingProgress(target);
  const unsubscribe = progress.subscribe(() => {});
  progress.toggle("sangria");
  assert.equal(progress.snapshot().temporary, true);
  assert.equal(progress.snapshot().read.has("sangria"), true);
  unsubscribe();
});
