import type { GetStaticPaths, GetStaticProps } from "next";
import Link from "next/link";
import { BookCover, CatalogIllustration, GraphicCatalogLayout } from "@/components/catalog/GraphicCatalogLayout";
import { CardTemplateExample } from "@/components/catalog/CardTemplateExample";
import { catalogCategories, getCatalogItem, graphicCatalog, type GraphicCatalogItem } from "@/lib/graphic-catalog";
import styles from "@/components/catalog/GraphicCatalog.module.css";
import { blogUrl } from "@/lib/blog-url";

interface ItemProps {
  item: GraphicCatalogItem;
  categoryLabel: string;
  related: Pick<GraphicCatalogItem, "slug" | "title">[];
}

export default function CatalogItem({ item, categoryLabel, related }: ItemProps) {
  const path = `/catalogo/${item.slug}/`;
  const tutorial = item.category === "apps";
  return (
    <GraphicCatalogLayout title={item.title} description={item.description} path={path} image={item.image}
      bookTitle={item.category === "livro" ? item.title : undefined}>
      <div className={`${styles.shell} ${styles.detail}`}>
        <nav className={styles.crumb} aria-label="Caminho do catálogo">
          <Link href="/catalogo/">Catálogo</Link><span aria-hidden="true">/</span>
          <Link href={`/catalogo/?category=${item.category}`}>{categoryLabel}</Link>
        </nav>
        <div className={`${styles.detailBanner} ${item.image ? styles.withCover : ""}`}>
          <div className={styles.detailCopy}>
            <h1 className={styles.title}>{item.title}</h1>
            <p className={styles.lead}>{item.description}</p>
            {item.price && <p className={styles.price}>{item.price}</p>}
            <div className={styles.actions}>
              <Link href={item.action.href} data-product-id={item.slug} data-placement="product_detail" className={styles.button}>{item.action.label} <span aria-hidden="true">→</span></Link>
              <a href={blogUrl(tutorial ? "tutoriais" : "trilha")} className={styles.secondary}>
                {tutorial ? "Ver tutoriais no blog" : "Ver a trilha de leitura"}
              </a>
            </div>
          </div>
          {item.image && (item.category === "livro" || (item.category === "kits" && item.slug !== "empresarial")
            ? <BookCover image={item.image} />
            : <CatalogIllustration image={item.image} />)}
        </div>
        <div className={styles.detailLayout}>
          <section aria-labelledby="detalhes">
            <h2 id="detalhes" className={styles.sectionTitle}>{item.detailTitle}</h2>
            <ul className={styles.details}>{item.details.map(line => <li key={line}>{line}</li>)}</ul>
          </section>
          {related.length > 0 && (
            <aside aria-labelledby="relacionados">
              <h2 id="relacionados" className={styles.sectionTitle}>No catálogo</h2>
              <ul className={styles.related}>{related.map(other => (
                <li key={other.slug}><Link href={`/catalogo/${other.slug}/`}>{other.title} <span aria-hidden="true">→</span></Link></li>
              ))}</ul>
            </aside>
          )}
        </div>
        {(item.slug === "kit-completo" || item.slug === "kit-premium" || item.slug === "moldes-digitais") && (
          <CardTemplateExample kit={item.slug === "kit-premium" ? item.slug : "kit-completo"} />
        )}
      </div>
    </GraphicCatalogLayout>
  );
}

export const getStaticPaths: GetStaticPaths = () => ({
  paths: graphicCatalog.map(({ slug }) => ({ params: { slug } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps<ItemProps> = ({ params }) => {
  const item = typeof params?.slug === "string" ? getCatalogItem(params.slug) : undefined;
  if (!item) return { notFound: true };
  const categoryLabel = catalogCategories.find(category => category.id === item.category)!.label;
  const related = item.relatedSlugs.flatMap(slug => {
    const other = getCatalogItem(slug);
    return other ? [{ slug, title: other.title }] : [];
  });
  return { props: { item, categoryLabel, related } };
};
