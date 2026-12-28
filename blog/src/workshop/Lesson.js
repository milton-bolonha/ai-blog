import { useState } from "react";
import Link from "next/link";
import HeaderContainer from "../containers/HeaderContainer";
import FooterContainer from "../containers/FooterContainer";
import SeoContainer from "../containers/SeoContainer";
import business from "@/content/settings/business.json";
import { Progress, StorageHint, useWorkshopProgress } from "./Progress";
import { lessonHref } from "./program";
import styles from "./Workshop.module.scss";

function Exercise({ lesson, done, onFinish }) {
  const [retry, setRetry] = useState(false);
  const [selected, setSelected] = useState(null);
  function checkAnswer(event) {
    event.preventDefault();
    if (selected === lesson.correctIndex) onFinish();
    else setRetry(true);
  }
  return (
    <>
      <form onSubmit={checkAnswer} className={styles.quiz}>
        <fieldset disabled={done}>
          <legend>{lesson.question}</legend>
          {lesson.answers.map((text, index) => (
            <label key={text}>
              <input type="radio" name="answer" value={index} required
                checked={index === (done ? lesson.correctIndex : selected)}
                onChange={() => { setSelected(index); setRetry(false); }} />
              {text}
            </label>
          ))}
        </fieldset>
        {!done && (
          <>
            <label><input type="checkbox" required />Fiz o exercício e conferi o resultado.</label>
            <button type="submit">Conferir resposta</button>
          </>
        )}
        <div role="status">
          {done && <p><strong>Resposta correta!</strong> {lesson.explanation}</p>}
          {retry && !done && <p><strong>Tente outra vez.</strong> {lesson.explanation}</p>}
        </div>
      </form>
      <noscript>
        <style>{`.${styles.quiz} button, .${styles.quiz} > label { display: none; }`}</style>
        Ative o JavaScript para conferir a resposta e guardar o progresso.
      </noscript>
    </>
  );
}

function CourseNav({ course, program, current, progress }) {
  return (
    <aside className={styles.sidebar} aria-label="Seu progresso">
      <Progress {...progress} />
      <nav aria-label="Aulas do workshop">
        <h2>Roteiro de aulas</h2>
        <ol>
          {program.map((item, index) => (
            <li key={item.slug}>
              <Link href={lessonHref(course, item)} aria-current={current === index ? "page" : undefined} prefetch={false}>
                <span>{String(index + 1).padStart(2, "0")}</span>{item.title}
                {progress.read.has(item.slug) && <b aria-label="Concluída">✓</b>}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <StorageHint temporary={progress.temporary} />
    </aside>
  );
}

export default function Lesson({ course, lesson, program, index, children }) {
  const progress = useWorkshopProgress(course, program);
  const { pending, read, total } = progress;
  const previous = program[index - 1];
  const next = program[index + 1];
  const number = index + 1;
  const done = read.has(lesson.slug);
  const courseHref = `/${course.slug}/`;
  const seo = {
    slug: course.slug + "/" + lesson.slug, headline: lesson.title,
    title: `${lesson.title} | Aula ${number} · ${course.title}`,
    description: lesson.summary, author: business.brandName, socialImage: course.socialImage,
    parentCourse: { title: course.title, slug: course.slug }, position: number,
  };

  return (
    <>
      <SeoContainer killSeo={false} data={seo} />
      <HeaderContainer pathname="workshop" opt={{ pageHasMenu: true }} />
      <main id="conteudo" tabIndex={-1} className={styles.page}>
        <nav className={styles.crumbs} aria-label="Caminho de navegação">
          <Link href="/">Blog</Link><span aria-hidden="true">/</span>
          <Link href={courseHref}>{course.title}</Link>
        </nav>
        <div className={styles.layout}>
          <article className={styles.body}>
            <span className={styles.kicker}>Aula {number} de {total}{done && " · Concluída"}</span>
            <h1>{lesson.title}</h1>
            <p className={styles.summary}>{lesson.summary}</p>
            {lesson.steps.map(step => (
              <section key={step.title}><h2>{step.title}</h2><p>{step.text}</p></section>
            ))}
            <Link className={styles.reading} href={`/${lesson.postSlug}/`} prefetch={false}>Leitura complementar da aula {number} →</Link>
            <h2>Agora é sua vez</h2>
            <p>{lesson.exercise}</p>
            {children}
            <Exercise lesson={lesson} done={done} onFinish={() => progress.finish(lesson.slug)} />
            {!pending ? (
              <Link className={styles.certificate} href={courseHref + "#certificate-heading"}>Gerar meu certificado de participação →</Link>
            ) : !next && done && (
              <Link className={styles.certificate} href={lessonHref(course, pending)}>Concluir as aulas que faltam →</Link>
            )}
            <nav className={styles.pager} aria-label="Sequência de aulas">
              <Link href={previous ? lessonHref(course, previous) : courseHref}>
                <span aria-hidden="true">←</span> {previous ? "Aula anterior" : "Programa"}
              </Link>
              {next && <Link href={lessonHref(course, next)}>
                Próxima aula <span aria-hidden="true">→</span>
              </Link>}
            </nav>
          </article>
          <CourseNav course={course} program={program} current={index} progress={progress} />
        </div>
      </main>
      <FooterContainer />
    </>
  );
}
