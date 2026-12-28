import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import HeaderContainer from "../containers/HeaderContainer";
import FooterContainer from "../containers/FooterContainer";
import SeoContainer from "../containers/SeoContainer";
import business from "@/content/settings/business.json";
import { resources } from "@/content/trilha-arte-final.json";
import lessons from "../workshop/lessons.json";
import Certificate from "../workshop/Certificate";
import { createReadingProgress } from "../lib/reading-progress.cjs";
import Lesson from "../workshop/Lesson";
import styles from "../workshop/Workshop.module.scss";

const title = "Fechamento de PDF para impressão";
const summary = "Prepare um convite de livraria, da ordem de produção à prova final. Pratique sangria, resolução, cor, fontes e exportação em PDF/X-4.";
const progress = createReadingProgress(typeof window === "undefined" ? null : window, "escola:workshop:pdf:v1");
const total = lessons.length;
const seo = {
  slug: "workshop", headline: title, title: `Workshop de ${title} | ${business.brandName}`,
  description: summary, author: business.brandName,
  lessons: lessons.map(({ title, slug, summary }) => ({ title, slug, summary })),
};

function openLesson(slug) {
  const panel = document.getElementById(slug);
  if (!panel) return;
  panel.open = true;
  panel.querySelector("summary").focus({ preventScroll: true });
  panel.scrollIntoView({ block: "start" });
}

export default function Workshop() {
  const { read, temporary } = useSyncExternalStore(progress.subscribe, progress.snapshot, progress.serverSnapshot);
  const next = lessons.find(lesson => !read.has(lesson.slug));
  const completed = lessons.filter(lesson => read.has(lesson.slug)).length;

  useEffect(() => {
    const goToHash = () => {
      const slug = window.location.hash.slice(1);
      if (lessons.some(item => item.slug === slug)) openLesson(slug);
    };
    goToHash();
    window.addEventListener("hashchange", goToHash);
    return () => window.removeEventListener("hashchange", goToHash);
  }, []);

  function finish(slug) {
    if (!progress.snapshot().read.has(slug)) progress.toggle(slug);
  }

  return (
    <>
      <SeoContainer killSeo={false} data={seo} />
      <HeaderContainer pathname="workshop" opt={{ pageHasMenu: true }} />
      <main id="conteudo" tabIndex={-1} className={styles.page}>
        <div data-workshop-screen="">
          <div className={styles.hero}>
            <div className={styles.copy}>
              <Link href="/">Blog de arte-final</Link>
              <p className={styles.tag}>Workshop · {total} aulas</p>
              <h1>{title}</h1>
              <p>{summary}</p>
              <a className="blog-reading-cta blog-reading-cta--primary" href={next ? "#" + next.slug : "#certificate-heading"}
                onClick={() => next && openLesson(next.slug)}>
                {next ? completed ? "Continuar o workshop" : "Começar a primeira aula" : "Ir para o certificado"} →
              </a>
            </div>
            <div className={styles.art} aria-hidden="true">
              <div className={styles.proof}>
                <small>PROVA DE COR &nbsp; / &nbsp; 01</small>
                <div className={styles.inks}><i /><i /><i /></div>
                <b>Convite</b><span>100 × 150 mm</span>
              </div>
            </div>
          </div>
          <div className={styles.program}>
            <div>
              <h2>Seu roteiro de produção</h2>
              <p>Use um editor que exporte PDF para impressão. Faça cada exercício e acerte a questão da aula. Ao concluir as {total} aulas, você poderá gerar seu certificado de participação.</p>
            </div>
            <div className={styles.meter}>
              <label htmlFor="andamento">{completed} de {total} aulas concluídas</label>
              <progress id="andamento" value={completed} max={total} />
            </div>
          </div>
          <p className={styles.hint} role="status">{temporary
            ? "O armazenamento está indisponível. Conclua as aulas e salve o certificado antes de fechar ou atualizar a página."
            : "O progresso fica neste navegador. Você não precisa enviar o arquivo para a escola."}</p>
          <noscript>Você pode ler todas as aulas. Ative o JavaScript para conferir as respostas e emitir o certificado.</noscript>
          {lessons.map((lesson, index) => (
            <Lesson key={lesson.slug} lesson={lesson} number={index + 1}
              done={read.has(lesson.slug)} onFinish={() => finish(lesson.slug)}
              onNext={next ? () => openLesson(next.slug) : undefined} />
          ))}
        </div>
        {!next && <Certificate title={title} school={business.brandName} total={total} />}
        <nav className={styles.more} aria-label="Outros guias da escola">
          <Link href="/trilha/">Trilha de leitura</Link>
          <Link href="/tutoriais/">Tutoriais</Link>
          <a href={resources.preflight.href}>{resources.preflight.title}</a>
        </nav>
      </main>
      <FooterContainer />
    </>
  );
}
