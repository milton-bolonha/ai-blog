import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import AdUnit from "../components/AdUnit";
import HeaderContainer from "@/containers/HeaderContainer";
import FooterContainer from "@/containers/FooterContainer";
import SeoContainer from "@/containers/SeoContainer";
import business from "@/content/settings/business.json";
import general from "@/content/settings/general.json";
import { trackBlogClick } from "../lib/public-google-settings";
import serializeJsonLd from "../lib/serialize-json-ld.cjs";
import useLocation, { hasLocationPlaceholder } from "../services/use-location";
import styles from "../styles/CategoryPage.module.scss";

const descriptions = {
  fundamentos: "Conheça os processos de impressão e os tipos de papel. Explore também a imposição das páginas na folha e o acabamento da peça impressa.",
  imposicao: "Distribua as peças na folha, confira a ordem das páginas e planeje a montagem dos cadernos.",
  acabamento: "Planeje cortes, dobras, vernizes e encadernações a partir da peça impressa.",
  "producao-grafica": "Acompanhe o impresso da ordem de produção à aprovação da tiragem.",
  "pre-impressao": "Prepare imagens, cores e PDFs e confira as especificações antes de liberar o arquivo.",
};

function ArticleCard({ post, variant, showImage = true }) {
  const lead = variant === "lead";
  return (
    <article className={styles[variant]}>
      <Link href={`/${post.slug}/`} className={styles.card} aria-labelledby={`titulo-${post.slug}`}>
        {showImage && post.image && (
          <div className={styles.media}>
            <Image src={post.image} alt="" width={760} height={430} preload={lead}
              sizes={lead ? "(min-width: 800px) 670px, 94vw" : "(min-width: 800px) 160px, 100px"} />
          </div>
        )}
        <div className={styles.copy}>
          {post.level && <span className={styles.level}>{post.level}</span>}
          <h3 id={`titulo-${post.slug}`}>{post.title}</h3>
          {variant !== "index" && post.excerpt && <p>{post.excerpt}</p>}
        </div>
      </Link>
    </article>
  );
}

export default function CategoryPage({ categorySlug, category, featured, articles, topics, parentCategory }) {
  const allPosts = [...featured, ...articles];
  const needsLocation = allPosts.some(({ title }) => hasLocationPlaceholder(title));
  const { city, state } = useLocation(needsLocation && `${general.siteUrl}/geolocation`);
  function localize(post) {
    return needsLocation ? {
      ...post, title: post.title.replaceAll("{{city}}", city || "Los Angeles").replaceAll("{{state}}", state || "CA"),
    } : post;
  }
  const [lead, ...secondary] = featured.map(localize);
  const url = `${general.siteUrl}/${categorySlug}/`;
  const description = descriptions[categorySlug] || `Artigos sobre ${category} na ${business.brandName}.`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: category, url, description, inLanguage: "pt-BR",
    ...(parentCategory && { isPartOf: { "@type": "CollectionPage", name: parentCategory.label, url: `${general.siteUrl}/${parentCategory.href}/` } }),
    mainEntity: {
      "@type": "ItemList", numberOfItems: allPosts.length,
      itemListElement: allPosts.map((post, index) => ({
        "@type": "ListItem", position: index + 1, name: localize(post).title, url: `${general.siteUrl}/${post.slug}/`,
      })),
    },
  };
  return (
    <div className="page-wrapper">
      <SeoContainer killSeo={false} data={{
        slug: "/" + categorySlug, title: `${category} - ${business.brandName}`, description,
        author: business.brandName, keywords: [category], articleUrl: url, topology: "page",
        featuredImage: lead?.image && new URL(lead.image, url).href,
      }} />
      <Head>
        <script type="application/ld+json" data-schema="CollectionPage"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      </Head>
      <HeaderContainer pathname={categorySlug} opt={{ pageHasMenu: true }} gtagCounter={trackBlogClick} />
      <main className={styles.page}>
        <div className={styles.intro}>
          <div>
            <nav aria-label="Caminho de navegação" className={styles.breadcrumb}>
              <Link href="/">Blog</Link><span aria-hidden="true">/</span>
              {parentCategory
                ? <Link href={`/${parentCategory.href}/`}>{parentCategory.label}</Link>
                : <span>Categorias</span>}
            </nav>
            <h1>{category}</h1>
            <p>{description}</p>
            {topics.length > 0 && (
              <nav className={styles.topics} aria-label={`Temas de ${category}`}>
                {topics.map(topic => <Link key={topic.href} href={`/${topic.href}/`}>{topic.label} ({topic.count})</Link>)}
              </nav>
            )}
          </div>
          <nav className={styles.shortcuts} aria-label="Guias de leitura">
            <Link className="blog-reading-cta blog-reading-cta--primary" href="/trilha/">Trilha de leitura</Link>
            <Link className="blog-reading-cta blog-reading-cta--secondary" href="/tutoriais/">Tutoriais</Link>
          </nav>
        </div>
        {lead && (
          <section aria-labelledby="destaques">
            <div className={styles.heading}>
              <h2 id="destaques">{featured.length > 1 ? "Em destaque" : "Artigo em destaque"}</h2>
              <span>{allPosts.length} {allPosts.length === 1 ? "artigo" : "artigos"} na categoria</span>
            </div>
            <div className={styles.features}>
              <ArticleCard post={lead} variant="lead" />
              {secondary.length > 0 && (
                <div className={styles.side}>
                  {secondary.map((post, i) => (
                    <ArticleCard key={post.slug} post={post} variant="secondary"
                      showImage={!featured.slice(0, i + 1).some(item => item.image === post.image)} />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
        <AdUnit key={categorySlug} />
        {articles.length > 0 && (
          <section className={styles.directory} aria-labelledby="mais-artigos">
            <div className={styles.heading}><h2 id="mais-artigos">Mais artigos de {category}</h2></div>
            <div className={styles.grid}>
              {articles.map(post => <ArticleCard key={post.slug} post={localize(post)} variant="index" />)}
            </div>
          </section>
        )}
      </main>
      <FooterContainer />
    </div>
  );
}
