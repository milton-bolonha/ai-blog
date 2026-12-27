import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "../styles/StoryStrip.module.scss";

// Optional pictograms distinguish articles that share the same cover.
const symbols = {
  paper: "M5 2h9l5 5v15H5z M14 2v6h5M8 13h8m-8 4h5",
  print: "M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM18 11h1",
  color: "M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-12zM9 15a3 3 0 0 0 3 3",
  book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  crop: "M6 2v16h16M2 6h16v16",
};

function Thumbnail({ image, icon, index }) {
  if (Object.hasOwn(symbols, icon)) return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" fill="none">
      <rect x="7" y="7" width="34" height="34" rx="9" fill="#09090b" stroke="#ffd400" strokeWidth="2" />
      <path transform="translate(12 12)" d={symbols[icon]} stroke="#fff" strokeWidth="1.65"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  return image ? <Image src={image} width={80} height={80} alt="" loading="lazy" />
    : String(index + 1).padStart(2, "0");
}

function Arrow({ previous, onClick }) {
  return (
    <button type="button" className={previous ? styles.previous : styles.next} onClick={onClick}
      aria-label={previous ? "Mostrar stories anteriores" : "Mostrar próximos stories"}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d={previous ? "M12.5 4 6.5 10l6 6" : "m7.5 4 6 6-6 6"}
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function StoryRow({ stories, onOpen, linkArticles }) {
  const track = useRef(null);
  const [previous, setPrevious] = useState(false);
  const [next, setNext] = useState(false);

  useEffect(() => {
    const list = track.current;
    const update = () => {
      setPrevious(list.scrollLeft > 1);
      setNext(list.scrollWidth - list.clientWidth - list.scrollLeft > 1);
    };
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener("scroll", update, { passive: true });
    return () => {
      list.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [stories]);

  function move(direction) {
    const list = track.current;
    // Keep one circle in view so partial items at either edge stay reachable.
    const itemWidth = list.firstElementChild.offsetWidth;
    list.scrollBy({ left: direction * Math.max(itemWidth, list.clientWidth - itemWidth) });
  }
  function open(event, index) {
    if (!onOpen || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onOpen(index);
  }

  // Keep the full title outside the clipping area of the horizontal scroller.
  function positionTitle(event) {
    const item = event.currentTarget;
    const center = item.getBoundingClientRect().left + item.clientWidth / 2;
    item.style.setProperty("--center", (center - track.current.getBoundingClientRect().left) + "px");
  }

  return (
    <section className={styles.strip} aria-label="Stories">
      <div className={styles.rail}>
        {previous && <Arrow previous onClick={() => move(-1)} />}
        {next && <Arrow onClick={() => move(1)} />}
        <ol className={styles.track} ref={track} data-articles={linkArticles}>
          {stories.map(({ slug, title, image, caption, icon }, index) => (
            <li key={slug} onMouseEnter={positionTitle} onFocus={positionTitle}>
              <a className={styles.story} href={`/blog/amp/${encodeURIComponent(slug)}.stories.amp.html`}
                aria-label={`Ver story ${caption && caption !== title ? caption + " · " : ""}${title}`} onClick={event => open(event, index)}>
                <span className={styles.ring} aria-hidden="true">
                  <span className={styles.cover}>
                    <Thumbnail icon={icon} image={image} index={index} />
                  </span>
                </span>
                {!linkArticles && <span className={styles.caption}>{caption || title}</span>}
              </a>
              {linkArticles && (
                <Link href={`/${slug}/`} prefetch={false} className={styles.article} aria-label={`Ler artigo ${caption || title}`}>
                  <span className={styles.caption}>{caption || title}</span><span aria-hidden="true">↗</span>
                </Link>
              )}
              <span className={styles.tooltip} aria-hidden="true">{title}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function StoryStrip({ stories, onOpen, linkArticles = false }) {
  return stories?.length ? <StoryRow stories={stories} onOpen={onOpen} linkArticles={linkArticles} /> : null;
}
