import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useMemo, useSyncExternalStore } from "react";

const isTutorialHash = () => window.location.hash === "#tutorial";
const serverMode = () => false;
const firstRecommendation = () => 0;
const lastSeenInMemory = new Map();

export function useTutorialRoute() {
  const { events } = useRouter();
  const subscribe = useCallback(notify => {
    window.addEventListener("hashchange", notify);
    events.on("hashChangeComplete", notify);
    events.on("routeChangeComplete", notify);
    return () => {
      window.removeEventListener("hashchange", notify);
      events.off("hashChangeComplete", notify);
      events.off("routeChangeComplete", notify);
    };
  }, [events]);
  return useSyncExternalStore(subscribe, isTutorialHash, serverMode);
}

// Each mounted article owns its selection. Other tabs can advance the rotation
// without changing the link while the reader is on this page.
function createRecommendationVisit(slug, candidates) {
  let selected = -1;
  const advance = () => {
    const key = "arte-final:related:" + slug;
    let previous = lastSeenInMemory.get(slug);
    try {
      previous = window.localStorage.getItem(key) ?? previous;
    } catch { /* Storage may be disabled. */ }
    selected = (candidates.findIndex(item => item.slug === previous) + 1) % candidates.length;
    const nextSlug = candidates[selected].slug;
    lastSeenInMemory.set(slug, nextSlug);
    try {
      window.localStorage.setItem(key, nextSlug);
    } catch { /* The in-memory rotation still works for client navigation. */ }
  };
  return {
    snapshot: () => Math.max(0, selected),
    subscribe(notify) {
      if (selected < 0) advance();
      const onRestore = event => {
        if (event.persisted) {
          advance();
          notify();
        }
      };
      window.addEventListener("pageshow", onRestore);
      return () => window.removeEventListener("pageshow", onRestore);
    },
  };
}

function RelatedReading({ slug, candidates }) {
  const visit = useMemo(() => createRecommendationVisit(slug, candidates), [slug, candidates]);
  const index = useSyncExternalStore(visit.subscribe, visit.snapshot, firstRecommendation);
  const { slug: relatedSlug, title } = candidates[index];
  return (
    <section className="trail-related" aria-label="Leitura relacionada">
      <h2>Leitura relacionada</h2>
      <Link href={`/${relatedSlug}/`}>{title}</Link>
    </section>
  );
}

export function ReadingPosition({ path, tutorialMode }) {
  return (
    <div className="post-reading-position">
      <Link href="/trilha/">Trilha de leitura</Link>
      <span>{path.level}</span>
      <span>Leitura {path.trail.position} de {path.trail.total}</span>
      {path.tutorials && (
        <Link href="/tutoriais/">
          {tutorialMode ? `Tutorial ${path.tutorials.position} de ${path.tutorials.total}` : "Tutorial"}
        </Link>
      )}
    </div>
  );
}

function ReadingStep({ item, level, href, label, fallbackLabel, fallbackTitle, tutorial }) {
  return (
    <Link className="reading-step" href={item ? `/${item.slug}/${tutorial ? "#tutorial" : ""}` : href}>
      <span>{item ? label : fallbackLabel}{item && item.level !== level && ` · ${item.level}`}</span>
      <strong>{item?.title || fallbackTitle}</strong>
    </Link>
  );
}

export default function PostReadingPath({ path, tutorialMode }) {
  const sequence = tutorialMode ? path.tutorials : path.trail;
  const index = tutorialMode ? "/tutoriais/" : "/trilha/";
  const indexTitle = tutorialMode ? "Índice de tutoriais" : "Índice da trilha";
  return (
    <div className="post-reading-path">
      {path.resources.length > 0 && (
        <section className="trail-resources" aria-label="Recursos desta leitura">
          <h2>Para praticar e consultar</h2>
          <ul>
            {path.resources.map(resource => (
              <li key={resource.href}><a href={resource.href}>{resource.title}</a></li>
            ))}
          </ul>
        </section>
      )}
      {path.related.length > 0 && <RelatedReading slug={path.slug} candidates={path.related} />}
      <nav className="trail-steps" aria-label={tutorialMode ? "Ordem dos tutoriais" : "Ordem de leitura"}>
        <h2>{tutorialMode ? "Seguir nos tutoriais" : "Seguir na trilha"}</h2>
        <div className="reading-step-grid">
          <ReadingStep item={sequence.previous} level={path.level} tutorial={tutorialMode} href={index}
            label={tutorialMode ? "← Tutorial anterior" : "← Leitura anterior"}
            fallbackLabel="← Voltar ao índice" fallbackTitle={indexTitle} />
          <ReadingStep item={sequence.next} level={path.level} tutorial={tutorialMode} href={index}
            label={tutorialMode ? "Próximo tutorial →" : "Próxima leitura →"}
            fallbackLabel={tutorialMode ? "Concluir os tutoriais" : "Concluir a trilha"} fallbackTitle={indexTitle} />
        </div>
        <div className="reading-index-links">
          <Link className="blog-reading-cta blog-reading-cta--primary" href={tutorialMode ? `/${path.slug}/` : "/trilha/"}>
            {tutorialMode ? "Ler na ordem da trilha completa" : "Ver a trilha completa"}
          </Link>
          <Link className="blog-reading-cta blog-reading-cta--secondary" href="/tutoriais/">Ver todos os tutoriais</Link>
        </div>
      </nav>
    </div>
  );
}
