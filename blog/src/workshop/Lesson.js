import { useState } from "react";
import Link from "next/link";
import styles from "./Workshop.module.scss";

export default function Lesson({ lesson, number, done, onFinish, onNext, children }) {
  const [retry, setRetry] = useState(false);
  function checkAnswer(event) {
    event.preventDefault();
    const chosen = new FormData(event.currentTarget).get("answer");
    if (chosen === String(lesson.correctIndex)) onFinish();
    else setRetry(true);
  }
  return (
    <details className={styles.lesson} id={lesson.slug}>
      <summary>
        <span className={styles.number}>{String(number).padStart(2, "0")}</span>
        <span>{lesson.title}{done && <small>Concluída</small>}</span>
      </summary>
      <div className={styles.body}>
        <p>{lesson.summary}</p>
        {lesson.steps.map(step => (
          <section key={step.title}><h3>{step.title}</h3><p>{step.text}</p></section>
        ))}
        <Link href={`/${lesson.postSlug}/`} prefetch={false}>Leitura complementar da aula {number} →</Link>
        <h3>Agora é sua vez</h3>
        <p>{lesson.exercise}</p>
        {children}
        {!done && (
          <form onSubmit={checkAnswer}>
            <label><input type="checkbox" required />Fiz o exercício e conferi o resultado.</label>
            <fieldset>
              <legend>{lesson.question}</legend>
              {lesson.answers.map((text, index) => (
                <label key={text}><input type="radio" name="answer" value={index} required
                  onChange={() => setRetry(false)} />{text}</label>
              ))}
            </fieldset>
            <button type="submit">Conferir resposta</button>
          </form>
        )}
        <div role="status">
          {done && <p><strong>Resposta correta!</strong> {lesson.explanation}</p>}
          {retry && !done && <p><strong>Tente outra vez.</strong> {lesson.explanation}</p>}
        </div>
        {done && (onNext ? <button type="button" onClick={onNext}>Próxima aula</button>
          : <a href="#certificate-heading">Gerar meu certificado de participação →</a>)}
      </div>
    </details>
  );
}
