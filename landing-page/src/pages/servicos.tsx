import Image from "next/image";
import Link from "next/link";
import { GraphicCatalogLayout } from "@/components/catalog/GraphicCatalogLayout";
import styles from "@/components/catalog/GraphicCatalog.module.css";
import { getCatalogItem } from "@/lib/graphic-catalog";
import { purchaseUrl } from "@/lib/contacts";

const plan = getCatalogItem("empresarial")!;
const illustration = { src: "/box-1.jpg", alt: "Ordem de produção gráfica com uma ficha de especificações" };

export default function Servicos() {
  return (
    <GraphicCatalogLayout title="Formação e consultoria em arte-final" description="Conheça o atendimento para equipes de design e gráficas. Consulte a escola sobre treinamento, kits e protocolos de produção." path="/servicos/" image={illustration}>
      <div className={styles.hero}>
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <h1 className={styles.title}>Formação e consultoria <em>em arte-final</em></h1>
            <p className={styles.lead}>Sua equipe recebe a arte, prepara o PDF e acompanha a impressão? Leve uma peça do seu fluxo para a escola ajudar a definir o que praticar, do registro do pedido à conferência da prova.</p>
            <div className={styles.actions}>
              <Link className={styles.button} href={purchaseUrl(plan.slug)}>Consultar a escola →</Link>
              <Link className={styles.secondary} href="/catalogo/empresarial/">Conhecer o plano empresarial</Link>
            </div>
          </div>
          <Image src={illustration.src} alt={illustration.alt} width={780} height={480}
            sizes="(max-width: 720px) 100vw, 46vw" className="h-full min-h-0 w-full object-cover" />
        </div>
      </div>
      <div className={`${styles.shell} ${styles.detail}`}>
        <div className={styles.detailLayout}>
          <section aria-labelledby="equipes">
            <h2 id="equipes" className={styles.sectionTitle}>O que a equipe pode solicitar</h2>
            <ul className={styles.details}>{plan.details.map(item => <li key={item}>{item}</li>)}</ul>
            <p className="mt-5">Ao pedir uma proposta, informe o número de participantes, os tipos de impresso e em qual etapa surgem as dúvidas. A escola confirma formato, valores e disponibilidade.</p>
          </section>
          <aside aria-labelledby="pratica">
            <h2 id="pratica" className={styles.sectionTitle}>Comece pela prática</h2>
            <ul className={styles.related}>
              <li><Link href="/apps/op/">Experimentar a ordem de produção →</Link></li>
              <li><Link href="/catalogo/arte-final-para-designers/">Consultar os assuntos do manual →</Link></li>
              <li><Link href="/cities/?servico=treinamento" data-placement="city_service">Consultar serviços na sua cidade →</Link></li>
            </ul>
          </aside>
        </div>
      </div>
    </GraphicCatalogLayout>
  );
}
