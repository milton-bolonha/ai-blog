import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import business from "@/content/settings/business.json";
import { markLogo } from "../lib/blog-brand";
import { loadStory } from "../lib/load-story";
import { formats, prepareCards } from "../lib/social-cards.mjs";
import styles from "../styles/SocialDialog.module.scss";

const host = new URL(business.siteUrl).host;

function canShare(files) {
  try {
    return Boolean(navigator.share && navigator.canShare?.({ files }));
  } catch {
    return false;
  }
}

function useImages(story, format) {
  const [images, setImages] = useState([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const urls = [];
    prepareCards({
      story, format, host, brand: business.brandName, mark: markLogo,
      signal: controller.signal,
      onCard(file) {
        const url = URL.createObjectURL(file);
        urls.push(url);
        setImages(current => [...current, { file, url }]);
      },
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [story, format]);
  return { images, failed };
}

function Gallery({ story, format, initial, retry }) {
  const single = format.id === "summary";
  const [index, setIndex] = useState(single ? 0 : initial);
  const [message, setMessage] = useState("");
  const [packing, setPacking] = useState(false);
  const { images, failed } = useImages(story, format);
  const count = single ? 1 : story.pages.length;
  const card = images[index];
  const ready = images.length === count;
  const files = images.map(item => item.file);
  const page = story.pages[index];
  const first = story.pages[0];
  const link = new URL("/blog/" + encodeURIComponent(story.slug) + "/", business.siteUrl).href;
  const caption = [first.title, first.text, business.brandName + " · " + link].filter(Boolean).join("\n\n");

  async function share(selected) {
    setMessage("");
    try {
      await navigator.share({ files: selected });
    } catch (error) {
      if (error.name !== "AbortError") setMessage("Baixe as imagens e escolha os arquivos no aplicativo.");
    }
  }

  async function downloadAll() {
    setPacking(true);
    setMessage("");
    try {
      const { zipSync, strToU8 } = await import("fflate");
      const contents = { "legenda.txt": strToU8(caption) };
      for (const file of files) contents[file.name] = new Uint8Array(await file.arrayBuffer());
      const zip = new Blob([zipSync(contents, { level: 0 })], { type: "application/zip" });
      const url = URL.createObjectURL(zip);
      const a = document.createElement("a");
      a.download = story.slug + "-" + format.id + ".zip";
      a.href = url;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setMessage("Não foi possível criar o ZIP. Baixe cada tela separadamente.");
    } finally {
      setPacking(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(caption);
      setMessage("Legenda copiada com o link do artigo.");
    } catch {
      setMessage("Selecione a legenda abaixo para copiar.");
    }
  }

  function navigate(next) {
    setMessage("");
    setIndex(next);
  }

  if (failed) return <Failure retry={retry} />;
  return <>
    <div className={styles.preview}>
      {card ? <Image src={card.url} width={1080} height={format.height} unoptimized
        alt={single ? "Resumo de " + page.title : page.title + ". " + page.text} /> : <span>Preparando imagem…</span>}
    </div>
    <div className={styles.actions}>
      <div className={styles.pager}>
        {!single && <button type="button" aria-label="Imagem anterior" disabled={!index}
          onClick={() => navigate(index - 1)}>←</button>}
        <span aria-live="polite">{single ? "Resumo" : (index + 1) + " de " + count} · 1080 × {format.height}</span>
        {!single && <button type="button" aria-label="Próxima imagem" disabled={!images[index + 1]}
          onClick={() => navigate(index + 1)}>→</button>}
      </div>
      {card && <a className={styles.primary} href={card.url} download={card.file.name}>Baixar imagem PNG</a>}
      {!single && <button type="button" disabled={!ready || packing} onClick={downloadAll}>
        {packing ? "Criando ZIP…" : ready ? "Baixar todas em ZIP" : "Preparando " + images.length + " de " + count + "…"}
      </button>}
      {card && canShare([card.file]) && <button type="button" onClick={() => share([card.file])}>Compartilhar imagem</button>}
      {ready && !single && canShare(files) &&
        <button type="button" onClick={() => share(files)}>Compartilhar todas</button>}
      <button type="button" onClick={copy}>Copiar legenda e link</button>
      <div role="status">{message}</div>
      <details>
        <summary>Ver legenda</summary>
        <p>{caption}</p>
      </details>
    </div>
  </>;
}

function Failure({ retry }) {
  return <div role="alert" className={styles.error}>
    <p>Não conseguimos preparar as imagens. Confira a conexão.</p>
    <button type="button" onClick={retry}>Tentar novamente</button>
  </div>;
}

export default function SocialDialog({ slug, data, slide, close }) {
  const ref = useRef(null);
  const [story, setStory] = useState(data);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [format, setFormat] = useState(data ? formats.find(item => item.id === "story") : formats[0]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const root = document.documentElement;
    const previous = root.style.overflow;
    dialog.showModal();
    root.style.overflow = "hidden";
    return () => {
      dialog.close();
      root.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (story) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let active = true;
    loadStory(slug, controller.signal).then(result => {
      if (active) setStory(result);
    }).catch(() => {
      if (active) setFailed(true);
    }).finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [story, slug, attempt]);

  function retry() {
    setFailed(false);
    setAttempt(value => value + 1);
  }

  return createPortal(
    <dialog className={styles.dialog} ref={ref} aria-labelledby="share-art-title"
      onKeyDown={event => event.stopPropagation()}
      onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }}
      onClick={event => {
        event.stopPropagation();
        if (event.target === ref.current) close();
      }}>
      <div className={styles.content}>
        <div className={styles.head}>
          <h2 id="share-art-title">Imagens para redes</h2>
          <button type="button" aria-label="Fechar imagens" onClick={close}>×</button>
        </div>
        <div role="group" aria-label="Formato da imagem" className={styles.choices}>
          {formats.map(item => <button key={item.id} type="button" aria-pressed={format === item}
            onClick={() => setFormat(item)}>{item.label}</button>)}
        </div>
        <div className={styles.body}>
          {story ? <Gallery key={format.id + attempt} story={story} initial={slide} format={format} retry={retry} />
            : failed ? <Failure retry={retry} /> : <p role="status">Abrindo o story…</p>}
        </div>
      </div>
    </dialog>, document.body
  );
}
