import styles from "../styles/EditorialFaq.module.scss";

export default function EditorialFaq({ items, title = "Perguntas frequentes" }) {
  if (!items?.length) return null;
  return (
    <section id="duvidas" aria-labelledby="titulo-duvidas" className={styles.faq}>
      <h2 id="titulo-duvidas">{title}</h2>
      {items.map(({ question, answer }) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  );
}
