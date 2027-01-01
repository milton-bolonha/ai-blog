import { useSyncExternalStore } from "react";
import { track } from "../../../content/measurement/events.cjs";
import { createReadingProgress } from "../lib/reading-progress.cjs";
import styles from "./Workshop.module.scss";

// Uma instância por curso na aba mantém o avanço ao navegar mesmo sem localStorage.
const stores = new Map();
function storeFor(key) {
  if (!stores.has(key)) {
    stores.set(key, createReadingProgress(typeof window === "undefined" ? null : window, key));
  }
  return stores.get(key);
}

export function useWorkshopProgress(course, lessons) {
  const store = storeFor(course.storageKey);
  const { read, temporary } = useSyncExternalStore(store.subscribe, store.snapshot, store.serverSnapshot);
  const pending = lessons.find(item => !read.has(item.slug));
  const completed = lessons.filter(item => read.has(item.slug)).length;
  function finish(slug) {
    if (store.snapshot().read.has(slug)) return;
    const course_id = course.slug === "workshop" ? "pdf" : "capa-dura";
    if (!completed) track("workshop_start", { course_id });
    store.toggle(slug);
    if (lessons.every(item => store.snapshot().read.has(item.slug))) track("workshop_complete", { course_id });
  }
  return { read, temporary, pending, completed, total: lessons.length, finish };
}

export function Progress({ completed, total }) {
  return (
    <div className={styles.meter}>
      <label htmlFor="andamento">{completed} de {total} aulas concluídas</label>
      <progress id="andamento" value={completed} max={total} />
    </div>
  );
}

export function StorageHint({ temporary }) {
  return (
    <p className={styles.hint} role="status">{temporary
      ? "O armazenamento está indisponível. Navegue pelos links das aulas e salve seu certificado antes de fechar ou recarregar a página."
      : "O progresso fica neste navegador. Você não precisa enviar o arquivo para a escola."}</p>
  );
}
