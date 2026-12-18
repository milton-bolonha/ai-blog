import { useState } from "react";
import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import HeaderContainer from "../containers/HeaderContainer";
import FooterContainer from "../containers/FooterContainer";
import SeoContainer from "../containers/SeoContainer";
import serializeJsonLd from "../lib/serialize-json-ld.cjs";
import business from "@/content/settings/business.json";
import general from "@/content/settings/general.json";
import workbench from "../../../landing-page/public/bg-fundo-white.jpg";
import styles from "../styles/ReadingDirectory.module.scss";

const routeFor = (slug, tutorials) => `/${slug}/${tutorials ? "#tutorial" : ""}`;

export default function ReadingDirectory({ entries, levels, tutorials = false }) {
  const [levelFilter, setLevelFilter] = useState("");
  const articles = tutorials ? entries.filter(post => post.tutorial) : entries;
  const first = articles[0];
  const route = tutorials ? "tutoriais" : "trilha";
  const heading = tutorials ? "Tutoriais de arte-final" : "Trilha de arte-final";
  const description = tutorials
    ? "Encontre exercícios de arte-final por nível. Pratique sangria, preflight, imposição e montagem de capas com exemplos e apps pedagógicos."
    : "Aprenda arte-final para impressão digital e offset em uma sequência do básico ao avançado. Comece pelos materiais e chegue ao fechamento do arquivo.";
  const url = `${general.siteUrl}/${route}/`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: heading,
    description,
    url,
    inLanguage: "pt-BR",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: articles.length,
      itemListElement: articles.map(({ slug, title }, index) => ({
        "@type": "ListItem", position: index + 1, name: title, url: `${general.siteUrl}/${slug}/`,
      })),
    },
  };

  return (
    <>
      <SeoContainer killSeo={false} data={{
        slug: "/" + route,
        title: `${heading} para impressão | ${business.brandName}`,
        description, author: business.brandName, articleUrl: url, topology: "page",
      }} />
      <Head>
        <script type="application/ld+json" data-schema="CollectionPage" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      </Head>
      <div className="page-wrapper">
        <HeaderContainer pathname={route} opt={{ pageHasMenu: true }} />
        <main className={styles.directory}>
          <div className={styles.hero}>
            <div className={styles.heroCopy}>
              <Link className={styles.back} href="/">Blog de arte-final</Link>
              <h1>{heading}</h1>
              <p>{description}</p>
              <div className={styles.actions}>
                {first && <Link className="blog-reading-cta blog-reading-cta--primary" href={routeFor(first.slug, tutorials)}>
                  {tutorials ? "Começar pelos tutoriais" : "Começar a trilha"} <span aria-hidden="true">→</span>
                </Link>}
                <Link className="blog-reading-cta blog-reading-cta--secondary" href={tutorials ? "/trilha/" : "/tutoriais/"}>
                  {tutorials ? "Ver trilha completa" : "Explorar tutoriais"}
                </Link>
              </div>
            </div>
            <Image className={styles.cover} src={workbench} alt="" sizes="(min-width: 721px) 440px, 0px" />
          </div>
          <div className={styles.index}>
            <h2>{tutorials ? "Escolha um tutorial" : "Roteiro de leitura"}</h2>
            <p>{tutorials
              ? `${articles.length} tutoriais. A numeração indica a posição de cada exercício na trilha completa.`
              : `${articles.length} leituras em ${levels.length} níveis. Siga a ordem ou comece pelo assunto que você já estuda.`}</p>
            <div className={styles.filters} role="group" aria-label="Filtrar por nível">
              {[{ slug: "", title: "Todos os níveis" }, ...levels].map(({ slug, title }) => (
                <button key={slug} type="button" aria-pressed={slug === levelFilter} onClick={() => setLevelFilter(slug)}>{title}</button>
              ))}
            </div>
            {levels.map(({ slug, title, description: levelDescription }) => {
              if (levelFilter && slug !== levelFilter) return null;
              const items = articles.filter(entry => entry.level === slug);
              if (!items.length) return null;
              return <section key={slug} id={slug} className={styles.level} aria-labelledby={`level-${slug}`}>
                <div className={styles.levelTitle}>
                  <h3 id={`level-${slug}`}>{title}</h3>
                  <span>{items.length} {tutorials ? "tutoriais" : "leituras"}</span>
                </div>
                <p>{levelDescription}</p>
                <ol>
                  {items.map(post => <li key={post.slug} value={post.position}>
                    <Link href={routeFor(post.slug, tutorials)}>
                      <span className={styles.number} aria-label={`Leitura ${post.position}`}>{String(post.position).padStart(2, "0")}</span>
                      <span className={styles.postTitle}>{post.title}</span>
                      {!tutorials && post.tutorial && <span className={styles.tag}>Tutorial</span>}
                      <span className={styles.arrow} aria-hidden="true">→</span>
                    </Link>
                  </li>)}
                </ol>
              </section>;
            })}
          </div>
        </main>
        <FooterContainer />
      </div>
    </>
  );
}
