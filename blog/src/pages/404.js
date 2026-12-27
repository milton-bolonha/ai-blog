import Link from "next/link";
import business from "@/content/settings/business.json";
import SeoContainer from "@/containers/SeoContainer";
import HeaderContainer from "@/containers/HeaderContainer";
import FooterContainer from "@/containers/FooterContainer";
import styles from "../styles/ReadingDirectory.module.scss";

const infos = {
  noindex: true,
  slug: "/404",
  title: `Página não encontrada | ${business.brandName}`,
  description: "Volte ao blog ou encontre um guia sobre arte-final e impressão.",
  author: business.brandName,
};

export default function NotFoundPage() {
  return (
    <>
      <SeoContainer killSeo={false} data={infos} />
      <HeaderContainer />
      <main id="conteudo" tabIndex={-1} className={styles.directory}>
        <div className={styles.heroCopy}>
          <h1>Página não encontrada</h1>
          <p>O endereço pode ter mudado. Consulte os artigos e tutoriais sobre arte-final e impressão.</p>
          <div className={styles.actions}>
            <Link href="/" className="blog-reading-cta blog-reading-cta--primary">Voltar ao blog</Link>
            <Link href="/tutoriais/" className="blog-reading-cta blog-reading-cta--secondary">Ver tutoriais</Link>
          </div>
        </div>
      </main>
      <FooterContainer />
    </>
  );
}
