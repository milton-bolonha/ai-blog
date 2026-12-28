import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import HeaderContainer from "../containers/HeaderContainer";
import FooterContainer from "../containers/FooterContainer";
import SeoContainer from "../containers/SeoContainer";
import business from "@/content/settings/business.json";
import Certificate from "./Certificate";
import { Progress, StorageHint, useWorkshopProgress } from "./Progress";
import { lessonHref } from "./program";
import styles from "./Workshop.module.scss";

function useCourseAnchors(course, lessons, complete) {
  const router = useRouter();
  useEffect(() => {
    function followAnchor() {
      const hash = window.location.hash.slice(1);
      if (!hash) return;
      // Endereços salvos antes da separação das aulas.
      const lesson = lessons.find(item => item.slug === hash);
      if (lesson) {
        void router.replace(lessonHref(course, lesson));
      } else if (complete && hash === "certificate-heading") {
        document.getElementById(hash)?.focus();
      }
    }
    followAnchor();
    window.addEventListener("hashchange", followAnchor);
    return () => window.removeEventListener("hashchange", followAnchor);
  }, [course, lessons, complete, router]);
}

export default function Workshop({ course, lessons, artwork, resource, children }) {
  const { title, slug, summary, materials } = course;
  const progress = useWorkshopProgress(course, lessons);
  const { read, pending, completed, total } = progress;
  useCourseAnchors(course, lessons, !pending);
  const seo = {
    slug, headline: title, title: `Workshop de ${title} | ${business.brandName}`,
    description: summary, author: business.brandName, socialImage: course.socialImage, lessons,
  };

  return (
    <>
      <SeoContainer killSeo={false} data={seo} />
      <HeaderContainer pathname="workshop" opt={{ pageHasMenu: true }} />
      <main id="conteudo" tabIndex={-1} className={styles.page}>
        <div className={styles.hero}>
          <div className={styles.copy}>
            <Link href="/">Blog de arte-final</Link>
            <p className={styles.tag}>Workshop · {total} aulas</p>
            <h1>{title}</h1>
            <p>{summary}</p>
            {pending ? (
              <Link className="blog-reading-cta blog-reading-cta--primary" href={lessonHref(course, pending)}>
                {completed ? "Continuar o workshop" : "Começar a primeira aula"} <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <a className="blog-reading-cta blog-reading-cta--primary" href="#certificate-heading">Ir para o certificado →</a>
            )}
          </div>
          <div className={styles.art} aria-hidden="true">{artwork}</div>
        </div>
        <div className={styles.program}>
          <div>
            <h2 id="programa">Seu roteiro de produção</h2>
            <p>{materials} Faça cada exercício e acerte a questão da aula. Ao concluir as {total} aulas, você poderá gerar seu certificado de participação.</p>
          </div>
          <Progress {...progress} />
        </div>
        <StorageHint temporary={progress.temporary} />
        <noscript>Você pode ler todas as aulas. Ative o JavaScript para conferir as respostas e emitir o certificado.</noscript>
        <ol className={styles.programList} aria-labelledby="programa">
          {lessons.map((lesson, index) => (
            <li key={lesson.slug} id={lesson.slug}>
              <Link href={lessonHref(course, lesson)} prefetch={false}>
                <span className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{lesson.title}</h3>
                  <p>{lesson.summary}</p>
                  {read.has(lesson.slug) && <strong>✓ Concluída</strong>}
                </div>
                <span className={styles.arrow} aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ol>
        {!pending && <Certificate title={title} school={business.brandName} total={total} />}
        <nav className={styles.more} aria-label="Outros guias da escola">
          <Link href="/trilha/">Trilha de leitura</Link>
          <Link href="/tutoriais/">Tutoriais</Link>
          {children}
          <a href={resource.href}>{resource.title}</a>
        </nav>
      </main>
      <FooterContainer />
    </>
  );
}
