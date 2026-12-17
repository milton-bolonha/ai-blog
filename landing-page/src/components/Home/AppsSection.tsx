import Image from "next/image";
import Link from "next/link";
import { FiArrowRight, FiArrowUpRight, FiCheckSquare, FiGrid } from "react-icons/fi";
import { appIllustrations, type GraphicAppSlug } from "@/components/apps/catalog";
import { purchaseUrl } from "@/lib/contacts";
import styles from "./AppsSection.module.css";

const practiceApps = [
  { slug: "op", title: "Ordem de produção", task: "Registre o papel, a tiragem e o acabamento de um pedido gráfico." },
  { slug: "modelagem", title: "Modelagem do contêiner", task: "Defina o formato da peça e visualize o corte, a sangria e a margem de segurança." },
  { slug: "livro", title: "Lombada de livro", task: "Calcule a lombada a partir do miolo e confira as dimensões da capa aberta." },
] satisfies { slug: GraphicAppSlug; title: string; task: string }[];

const kitMaterials = [
  { title: "Imposição", detail: "Use os moldes de imposição do Kit Premium para distribuir as peças na folha.", Icon: FiGrid },
  { title: "Preflight", detail: "Consulte os protocolos do Kit Premium ao conferir o arquivo para a gráfica.", Icon: FiCheckSquare },
];

export function AppsSection() {
  return (
    <div className={styles.workshop}>
      <div className={styles.inner}>
        <div className={styles.intro}>
          <h2>App&apos;s <em>Pedagógicos</em></h2>
          <p>Pratique com um projeto seu. Abra uma das três ferramentas e experimente as decisões que levam uma peça do arquivo ao papel.</p>
        </div>
        <ul className={styles.apps}>
          {practiceApps.map(({ slug, title, task }) => (
            <li key={slug}>
              <Link className={styles.card} href={`/apps/${slug}/`}>
                <div className={styles.photo}>
                  <Image src={appIllustrations[slug].src} alt="" width={640} height={360}
                    sizes="(max-width: 740px) 92vw, 360px" />
                </div>
                <div className={styles.copy}>
                  <h3>{title}</h3>
                  <p>{task}</p>
                  <span className={styles.open}>Abrir app <FiArrowUpRight aria-hidden="true" /></span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <h3 className={styles.materialsHeading}>Para praticar com o Kit Premium</h3>
        <ul className={styles.materials}>
          {kitMaterials.map(({ title, detail, Icon }) => (
            <li key={title}>
              <div className={styles.materialIcon}><Icon aria-hidden="true" /></div>
              <div>
                <h4>{title}</h4>
                <p>{detail}</p>
                <Link className={styles.buy} href={purchaseUrl("kit-premium")}>
                  Comprar Kit Premium <FiArrowRight aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
