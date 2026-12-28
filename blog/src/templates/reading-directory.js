import { useEffect, useMemo } from "react";
import { useRouter } from "next/router";
import Image from "next/image";
import useReadingProgress from "../services/useReadingProgress";
import Link from "next/link";
import HeaderContainer from "../containers/HeaderContainer";
import FooterContainer from "../containers/FooterContainer";
import SeoContainer from "../containers/SeoContainer";
import business from "@/content/settings/business.json";
import { registerPageTool } from "../lib/webmcp.mjs";
import { readingDirectory } from "../lib/reading-directory.cjs";
import workbench from "../../../landing-page/public/bg-fundo-white.jpg";
import styles from "../styles/ReadingDirectory.module.scss";

const routeFor = (slug, tutorials) => `/${slug}/${tutorials ? "#tutorial" : ""}`;

export default function ReadingDirectory({ entries, levels, tutorials = false, faq, children }) {
  const { articles, activeLevels, tool } = useMemo(
    () => readingDirectory(entries, levels, tutorials),
    [entries, levels, tutorials]
  );
  const { read } = useReadingProgress();
  useEffect(() => {
    if (tool) return registerPageTool(tool);
  }, [tool]);
  const router = useRouter();
  const selected = activeLevels.find(level => level.slug === router.query.nivel);
  const levelFilter = selected?.slug || "";
  const visible = selected ? articles.filter(post => post.level === levelFilter) : articles;
  const first = visible[0];

  function setLevelFilter(slug) {
    const query = { ...router.query };
    if (slug) query.nivel = slug;
    else delete query.nivel;
    void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
  }
  const route = tutorials ? "tutoriais" : "trilha";
  const heading = tutorials ? "Tutoriais de arte-final" : "Trilha de arte-final";
  const description = tutorials
    ? "Encontre exercícios de arte-final por nível. Pratique sangria, preflight, imposição e montagem de capas com exemplos e apps pedagógicos."
    : "Aprenda arte-final para impressão digital e offset em uma sequência do básico ao avançado. Comece pelos materiais e chegue ao fechamento do arquivo.";

  return (
    <>
      <SeoContainer killSeo={false} data={{
        slug: "/" + route,
        title: `${heading} para impressão | ${business.brandName}`,
        description, author: business.brandName, headline: heading, featuredImage: workbench.src, items: articles, faq,
      }} />
      <div className="page-wrapper">
        <HeaderContainer pathname={route} opt={{ pageHasMenu: true }} />
        <main id="conteudo" tabIndex={-1} className={styles.directory}>
          <div className={styles.hero}>
            <div className={styles.heroCopy}>
              <Link className={styles.back} href="/">Blog de arte-final</Link>
              <h1>{heading}</h1>
              <p>{description}</p>
              <div className={styles.actions}>
                {first && <Link className="blog-reading-cta blog-reading-cta--primary" href={routeFor(first.slug, tutorials)}>
                  {selected ? "Começar no nível " + selected.title : tutorials ? "Começar pelos tutoriais" : "Começar a trilha"} <span aria-hidden="true">→</span>
                </Link>}
                <Link className="blog-reading-cta blog-reading-cta--secondary" href={tutorials ? "/trilha/" : "/tutoriais/"}>
                  {tutorials ? "Ver trilha completa" : "Explorar tutoriais"}
                </Link>
                <Link href="/workshop/" prefetch={false} className="blog-reading-cta blog-reading-cta--secondary">Workshop de PDF</Link>
                <Link href="/workshop/capa-dura/" prefetch={false} className="blog-reading-cta blog-reading-cta--secondary">Workshop de capa dura</Link>
              </div>
            </div>
            <Image className={styles.cover} src={workbench} loading="eager" fetchPriority="high" alt="" sizes="(min-width: 721px) 440px, 0px" />
          </div>
          <div className={styles.index}>
            <h2>{tutorials ? "Escolha um tutorial" : "Roteiro de leitura"}</h2>
            <p>{tutorials
              ? `${articles.length} tutoriais. Siga a sequência ou selecione a tarefa que deseja concluir.`
              : `${articles.length} leituras em ${activeLevels.length} níveis. Siga a ordem ou comece pelo assunto que você já estuda.`}</p>
            <div className={styles.filters} role="group" aria-label="Filtrar por nível">
              {[{ slug: "", title: "Todos os níveis" }, ...activeLevels].map(({ slug, title }) => (
                <button key={slug} type="button" aria-pressed={slug === levelFilter} onClick={() => setLevelFilter(slug)}>{title}</button>
              ))}
            </div>
            <span role="status" className="blog-visually-hidden">
              {selected?.title || "Todos os níveis"} · {visible.length} {visible.length === 1 ? "resultado" : "resultados"}
            </span>
            {activeLevels.map(({ slug, title, description: levelDescription }) => {
              if (levelFilter && slug !== levelFilter) return null;
              const items = articles.filter(entry => entry.level === slug);
              if (!items.length) return null;
              return <section key={slug} id={slug} className={styles.level} aria-labelledby={`level-${slug}`}>
                <div className={styles.levelTitle}>
                  <h3 id={`level-${slug}`}>{title}</h3>
                  <span>{items.length} {items.length === 1 ? (tutorials ? "tutorial" : "leitura") : (tutorials ? "tutoriais" : "leituras")}</span>
                </div>
                <p>{levelDescription}</p>
                <ol>
                  {items.map(post => <li key={post.slug} value={post.position}>
                    <Link href={routeFor(post.slug, tutorials)} prefetch={false}>
                      <span className={styles.number} aria-label={`${tutorials ? "Tutorial" : "Leitura"} ${post.position}`}>{String(post.position).padStart(2, "0")}</span>
                      <span className={styles.postTitle}>
                        {post.title}
                        {read.has(post.slug) && <span className={styles.read}>Lido</span>}
                      </span>
                      {!tutorials && post.tutorial && <span className={styles.tag}>Tutorial</span>}
                      <span className={styles.arrow} aria-hidden="true">→</span>
                    </Link>
                  </li>)}
                </ol>
              </section>;
            })}
          </div>
          {children}
        </main>
        <FooterContainer />
      </div>
    </>
  );
}
