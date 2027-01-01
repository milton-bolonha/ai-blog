import { useEffect, type CSSProperties } from "react";
import { registerCatalogTool } from "@/lib/catalog-tool";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { FiArrowRight, FiArrowUpRight, FiBookOpen, FiGrid, FiLayers, FiMonitor, FiPackage } from "react-icons/fi";
import { GraphicCatalogLayout } from "@/components/catalog/GraphicCatalogLayout";
import { CardTemplateExample } from "@/components/catalog/CardTemplateExample";
import { ACQUISITION_URL, purchaseUrl } from "@/lib/contacts";
import { catalogCategories, graphicCatalog, type CatalogCategory, type GraphicCatalogItem } from "@/lib/graphic-catalog";
import styles from "@/components/catalog/GraphicCatalog.module.css";

const groupStyles = {
  livro: { ink: "#a27d00", paper: "#ffe98a", Icon: FiBookOpen },
  apps: { ink: "#16829a", paper: "#d7f2f1", Icon: FiMonitor },
  kits: { ink: "#af4769", paper: "#fbe4eb", Icon: FiPackage },
  materiais: { ink: "#646990", paper: "#e7e6f6", Icon: FiLayers },
} satisfies Record<CatalogCategory, { ink: string; paper: string; Icon: typeof FiGrid }>;

const groups = catalogCategories.map(category => ({
  ...category, ...groupStyles[category.id], items: graphicCatalog.filter(item => item.category === category.id),
}));
const filters = [
  { id: undefined, label: "Todos", Icon: FiGrid, paper: "#ffd400", items: graphicCatalog },
  ...groups,
];
const manual = graphicCatalog.find(item => item.category === "livro")!;

function CatalogCard({ item }: { item: GraphicCatalogItem }) {
  const isBook = item.category === "livro";
  const isPlan = item.category === "kits";
  const isEnterprise = item.slug === "empresarial";
  const cover = item.image?.src === manual.image?.src;
  return (
    <li className={styles.card} data-feature={isBook} data-product-id={item.slug}>
      {item.image && (
        <div className={styles.thumbnail} data-cover={cover}>
          <Image src={item.image.src} alt="" fill loading={isBook ? "eager" : "lazy"} fetchPriority={isBook ? "high" : undefined} sizes={isBook ? "(max-width: 600px) 105px, 250px" : "(max-width: 600px) 92vw, 380px"} />
        </div>
      )}
      <div className={styles.cardBody}>
        <h3 className={styles.itemTitle}>
          <Link href={`/catalogo/${item.slug}/`} className={styles.detailLink}
            aria-label={isPlan ? `Ver detalhes de ${item.title}` : undefined}>
            {item.title}
            <FiArrowUpRight aria-hidden="true" />
          </Link>
        </h3>
        <p>{item.description}</p>
        {isPlan && (
          <div className={styles.kitActions}>
            <strong>{item.price}</strong>
            <Link href={purchaseUrl(item.slug)} className={styles.order}
              aria-label={isEnterprise ? "Consultar plano Empresarial" : undefined}>
              {isEnterprise ? "Consultar plano" : item.title} <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </li>
  );
}

export default function Catalogo() {
  const router = useRouter();
  useEffect(registerCatalogTool, []);
  const selected = groups.find(group => group.id === router.query.category);

  function selectCategory(category?: CatalogCategory) {
    const query = { ...router.query };
    if (category) query.category = category;
    else delete query.category;
    void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
  }

  return (
    <GraphicCatalogLayout title="Catálogo de arte-final" path="/catalogo/" image={manual.image}
      description="Conheça o manual impresso de arte-final, experimente os apps pedagógicos e compare os moldes e protocolos incluídos em cada kit.">
      <div className={`${styles.shell} ${styles.directory}`}>
        <div className={styles.directoryHeader}>
          <h1 className={styles.title}>Catálogo de <span className={styles.term}>arte-final</span></h1>
          <p>Explore o manual impresso, os apps da escola e os materiais de cada kit para praticar arte-final.</p>
        </div>
        <div className={styles.filters} role="group" aria-label="Filtrar catálogo por categoria">
          {filters.map(({ id, label, Icon, paper, items }) => (
            <button key={id ?? "todos"} type="button" className={styles.filter} aria-pressed={selected?.id === id}
              aria-controls="catalogo-resultados" onClick={() => selectCategory(id)} style={{ "--paper": paper } as CSSProperties}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
              <small aria-label={`${items.length} ${items.length === 1 ? "item" : "itens"}`}>{items.length}</small>
            </button>
          ))}
        </div>
        <span role="status" className="sr-only">
          {selected ? `Exibindo ${selected.items.length} em ${selected.label}.` : `Exibindo todos os ${graphicCatalog.length} itens.`}
        </span>
        <div id="catalogo-resultados">
          {(selected ? [selected] : groups).map(({ id, label, Icon, ink, paper, items }) => (
            <section key={id} className={styles.group} aria-labelledby={`grupo-${id}`}
              style={{ "--ink": ink, "--paper": paper } as CSSProperties}>
              <h2 id={`grupo-${id}`} className={styles.groupTitle}><Icon aria-hidden="true" />{label}</h2>
              <ul className={styles.items}>{items.map(item => <CatalogCard key={item.slug} item={item} />)}</ul>
            </section>
          ))}
          {(!selected || selected.id === "kits" || selected.id === "materiais") && <CardTemplateExample />}
        </div>
      </div>
      <section className={styles.bookOffer} aria-labelledby="pedido-do-manual">
        <div className={`${styles.shell} ${styles.offerInner}`}>
          <div>
            <h2 id="pedido-do-manual" className={styles.title}>Leve o manual para <em>a sua bancada.</em></h2>
            <p className={styles.lead}>Tenha o Arte-Final para Designers à mão para conferir o arquivo, fechar o PDF e acompanhar a impressão. Peça sua cópia física à escola.</p>
            <div className={styles.actions}>
              <Link href={ACQUISITION_URL} className={styles.button}>Garantir meu exemplar <FiArrowRight aria-hidden="true" /></Link>
            </div>
          </div>
          {manual.image && (
            <div className={styles.offerArt}>
              <Image src={manual.image.src} alt={manual.image.alt} width={220} height={330} sizes="(max-width: 720px) 120px, 190px" />
            </div>
          )}
        </div>
      </section>
    </GraphicCatalogLayout>
  );
}
