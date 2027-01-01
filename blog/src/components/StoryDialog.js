import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { track } from "../../../content/measurement/events.cjs";
import Image from "next/image";
import { markLogo } from "../lib/blog-brand";
import { storyDurationMs } from "../lib/story-duration.cjs";
import business from "@/content/settings/business.json";
import styles from "../styles/StoryDialog.module.scss";

import { loadStory } from "../lib/load-story";
import SocialButton from "./SocialButton";

// Keep only the current story and its neighbour. A slow or failed prefetch
// must never block the current story or overwrite a later selection.
function useStory(slug, nextSlug, slide) {
  const [cache, setCache] = useState(() => new Map());
  const [failed, setFailed] = useState(null);
  const story = cache.get(slug);
  const ahead = story && slide >= story.pages.length - 2 ? nextSlug : null;
  const requested = story ? ahead : slug;
  const pending = requested && !cache.has(requested) && failed !== requested;
  const currentSlug = useRef(slug);
  useLayoutEffect(() => { currentSlug.current = slug; }, [slug]);

  useEffect(() => {
    if (!pending) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    let current = true;
    loadStory(requested, controller.signal).then(data => {
      if (!current) return;
      const keep = currentSlug.current;
      setCache(previous => new Map([[keep, previous.get(keep)], [requested, data]]));
    }).catch(() => {
      if (current && requested === currentSlug.current) setFailed(requested);
    }).finally(() => clearTimeout(timer));
    return () => {
      current = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [requested, pending]);
  return { story, error: failed === slug, retry: () => setFailed(null) };
}

function Chevron({ back }) {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d={back ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function watchVisibility(update) {
  document.addEventListener("visibilitychange", update);
  return () => document.removeEventListener("visibilitychange", update);
}
const isHidden = () => document.hidden;

// Mount a fresh clock per slide. Loading another story or re-rendering this
// dialog must not reset the remaining time or advance an outdated slide.
function SlideClock({ duration, paused, onElapsed }) {
  const remaining = useRef(duration);
  const hidden = useSyncExternalStore(watchVisibility, isHidden);
  const stopped = paused || hidden;
  const advance = useEffectEvent(onElapsed);
  useLayoutEffect(() => {
    if (stopped) return;
    const start = performance.now();
    const timer = window.setTimeout(() => {
      if (!document.hidden) advance();
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - start));
    };
  }, [stopped]);

  return <span className={styles.fill} style={{
    animationDuration: duration + "ms", animationPlayState: stopped ? "paused" : "running",
    "--seconds": duration / 1000,
  }} />;
}

export default function StoryDialog({ stories, index, slide, move, close, showStoryCount }) {
  const dialog = useRef(null);
  const touch = useRef(null);
  const surface = useRef(null);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [sharing, setSharing] = useState(false);
  const { slug, title } = stories[index];
  const articlePath = "/blog/" + encodeURIComponent(slug) + "/";
  // The fragment changes with the slide. Restore the tutorial only on its original article.
  const fromTutorial = window.history.state?.fromTutorial && window.location.pathname === articlePath;
  const next = stories[index + 1];
  const { story, error, retry } = useStory(slug, next?.slug, slide);
  const count = story?.pages.length || 0;
  const position = Math.min(slide, count - 1);
  const page = story?.pages[position];
  const last = count > 0 && position === count - 1;
  const timed = Boolean(page && (!last || next));
  const playbackLabel = paused ? "Continuar avanço automático" : "Pausar avanço automático";
  const canGoBack = index > 0 || position > 0;
  const action = !last ? "Próxima tela" : next ? "Próximo story" : "Concluir";
  const progress = useRef(null);
  useEffect(() => {
    if (!page) return;
    if (progress.current?.slug !== slug) {
      progress.current = { slug, seen: new Set(), complete: false };
      track("story_view", { story_slug: slug });
    }
    const visit = progress.current;
    visit.seen.add(position);
    if (last && visit.seen.size === count && !visit.complete) {
      visit.complete = true;
      track("story_complete", { story_slug: slug });
    }
  }, [slug, page, position, count, last]);

  useLayoutEffect(() => {
    const element = dialog.current;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    element.showModal();
    root.style.overflow = "hidden";
    return () => {
      element.close();
      root.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pauseIfRequested = event => { if (event.matches) setPaused(true); };
    preference.addEventListener("change", pauseIfRequested);
    return () => preference.removeEventListener("change", pauseIfRequested);
  }, []);

  useLayoutEffect(() => {
    if (surface.current) surface.current.scrollTop = 0;
  }, [slug, position]);

  function advance() {
    if (!page) return;
    if (!last) move(index, position + 1);
    else if (next) move(index + 1);
    else close();
  }
  function back() {
    if (position > 0) move(index, position - 1);
    else if (index > 0) move(index - 1);
  }
  function keyboard(event) {
    if (!page || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (event.key === "ArrowLeft") back();
    else if (event.key === "ArrowRight") advance();
    else return;
    event.preventDefault();
  }
  function endSwipe(event) {
    const start = touch.current;
    touch.current = null;
    if (!start || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5) {
      if (dx < 0) advance();
      else back();
    }
  }

  return createPortal(
    <dialog className={styles.dialog} ref={dialog} aria-label="Leitor de stories"
      onCancel={event => { event.preventDefault(); close(); }} onKeyDown={keyboard}
      onClick={event => { if (event.target === dialog.current) close(); }}>
      <div className={styles.reader}>
        <div className={styles.header}>
          <Image src={markLogo} alt="" width={27} height={27} />
          {showStoryCount && <span>Story {index + 1} de {stories.length}</span>}
          {timed && <button type="button" aria-label={playbackLabel} title={playbackLabel}
            onClick={() => setPaused(value => !value)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d={paused ? "M6 4v16l13-8z" : "M5 4h5v16H5zM14 4h5v16h-5z"} />
            </svg>
          </button>}
          {page && <SocialButton key={slug} slug={slug} story={story} slide={position} onToggle={setSharing} />}
          <button type="button" aria-label="Fechar stories" onClick={() => close()}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M4 4l12 12M16 4 4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className={styles.progress} aria-hidden="true">
          {story?.pages.map((_, i) => (
            <span key={slug + ":" + i} data-complete={i < position || !timed}>
              {timed && i === position && <SlideClock duration={storyDurationMs(page, last ? next.title : undefined)}
                paused={paused || sharing} onElapsed={advance} />}
            </span>
          ))}
        </div>
        {page ? <>
          <div ref={surface} className={styles.surface} data-theme={last ? "finish" : position % 2 ? "paper" : "ink"}
            aria-live="polite" aria-atomic="true"
            onClick={event => {
              const { left, width } = event.currentTarget.getBoundingClientRect();
              if (event.clientX - left < width * 0.3) back();
              else advance();
            }}
            onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null; }}
            onTouchCancel={() => { touch.current = null; }} onTouchEnd={endSwipe}>
            <div key={slug + ":" + position} className={styles.screen}>
              <div className={styles.art}>
                <Image src={page.image} alt={page.alt || ""} width={600} height={320} loading="eager" unoptimized />
              </div>
              <div className={styles.topic}>
                <span>{position + 1} / {count}</span>{story.category || business.brandName}
              </div>
              <strong className={styles.title} data-long={page.title.length > 56}>{page.title}</strong>
              {page.text && <p>{page.text}</p>}
            </div>
          </div>
          <div className={styles.footer}>
            {last && next && <div className={styles.upNext}>A seguir <strong>{next.title}</strong></div>}
            <div className={styles.actions}>
              <button className={styles.back} type="button" disabled={!canGoBack} onClick={back}
                aria-label={position ? "Tela anterior" : "Story anterior"}><Chevron back /></button>
              <a href={articlePath + (fromTutorial ? "#tutorial" : "")}>Ler artigo</a>
              <button type="button" className={styles.next} onClick={advance}>
                {action}<Chevron />
              </button>
            </div>
          </div>
        </> : <div className={styles.loading} role="status">
          <strong>{title}</strong>
          {error ? <>
            <p>Não foi possível carregar este story.</p>
            <button type="button" className={styles.next} onClick={retry}>Tentar novamente</button>
            <a href={"/blog/amp/" + encodeURIComponent(slug) + ".stories.amp.html"}>Abrir versão AMP</a>
          </> : <p>Carregando story…</p>}
        </div>}
      </div>
    </dialog>,
    document.body
  );
}
