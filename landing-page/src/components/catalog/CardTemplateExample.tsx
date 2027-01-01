import Link from "next/link";
import { blogUrl } from "@/lib/blog-url";
import { purchaseUrl } from "@/lib/contacts";
import styles from "./GraphicCatalog.module.css";

const cardDiagram = (
  <svg className={styles.templateDiagram} viewBox="0 0 360 222" role="img"
    aria-label="Exemplo de cartão de visita. O fundo amarelo ultrapassa o corte tracejado. Os textos ficam dentro da margem pontilhada.">
    <path fill="#ffd400" d="M12 12H348V210H12Z" />
    <circle cx="243" cy="111" r="62" fill="#151619" />
    <path d="M239 76a35 35 0 1 0 35 35h-35Z" fill="#ffd400" />
    <path d="M244 106V71a35 35 0 0 1 35 35Z" fill="#ff577c" />
    <g fill="#151619" fontFamily="Geologica Variable, sans-serif">
      <text x="58" y="109" fontWeight="750" fontSize="34">Forma</text>
      <text x="60" y="133" fontSize="11" letterSpacing="2">ATELIÊ GRÁFICO</text>
    </g>
    <g fill="none" stroke="#151619">
      <path d="M25 0v9m0 204v9M335 0v9m0 204v9M0 25h9m342 0h9M0 197h9m342 0h9" strokeWidth="1.5" />
      <rect x="25" y="25" width="310" height="172" strokeDasharray="7 4" strokeWidth="2" />
      <rect x="42" y="42" width="276" height="138" strokeDasharray="1 4" strokeWidth="1.5" />
    </g>
  </svg>
);

export function CardTemplateExample({ kit = "kit-completo" }: { kit?: "kit-completo" | "kit-premium" }) {
  return (
    <figure className={styles.template}>
      <div className={styles.templateArt}>{cardDiagram}</div>
      <figcaption>
        <p className={styles.templateLabel}>Exemplo didático · Cartão de visita</p>
        <h2 className={styles.sectionTitle}>Onde termina o cartão?</h2>
        <p>A linha tracejada marca o <strong>corte</strong>. Estenda o fundo até a borda do amarelo para criar a <strong>sangria</strong>. Mantenha o texto dentro da linha pontilhada, na área segura.</p>
        <p>Confira as medidas com a gráfica. Os kits Completo e Premium incluem moldes de cartão e flyer.</p>
        <div className={styles.actions}>
          <Link href={purchaseUrl(kit)} data-product-id={kit} data-placement="product_detail" className={styles.button}>
            Quero o Kit {kit === "kit-completo" ? "Completo" : "Premium"} com os moldes
          </Link>
          <a className={styles.groupLink} href={blogUrl("sangria-corte-margem-de-seguranca")}>Entender as margens</a>
        </div>
      </figcaption>
    </figure>
  );
}
