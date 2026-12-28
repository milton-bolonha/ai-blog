import { useState } from "react";
import { createPortal } from "react-dom";
import styles from "./Certificate.module.scss";

export default function Certificate({ title, school, total }) {
  const [recipient, setRecipient] = useState(null);

  function generate(event) {
    event.preventDefault();
    const field = event.currentTarget.querySelector("input");
    const name = field.value.trim().replace(/\s+/g, " ");
    if (!name) {
      field.setCustomValidity("Informe seu nome para gerar o certificado.");
      field.reportValidity();
      return;
    }
    field.value = name;
    setRecipient({ name, date: new Date().toLocaleDateString("pt-BR", { dateStyle: "long" }) });
  }

  const sheet = recipient && (
    <div className={styles.sheet} data-clarity-mask="true">
      <div className={styles.imprint}>
        <span>{school}</span>
        <span className={styles.inks} aria-hidden="true"><i /><i /><i /><i /></span>
      </div>
      <div className={styles.statement}>
        <strong className={styles.title}>Certificado de participação</strong>
        <p>Certificamos que</p>
        <bdi className={styles.name}>{recipient.name}</bdi>
        <p>participou das {total} aulas do workshop</p>
        <strong className={styles.course}>{title}</strong>
      </div>
      <div className={styles.date}>Emitido em {recipient.date}</div>
    </div>
  );

  return (
    <section className={styles.panel} aria-labelledby="certificate-heading" data-clarity-mask="true">
      <h2 id="certificate-heading" tabIndex={-1}>Certificado de participação</h2>
      <p id="certificate-note">
        Digite seu nome como deve aparecer no certificado. Ele fica apenas nesta página.
        Salve o PDF antes de sair.
      </p>
      <form className={styles.form} onSubmit={generate} autoComplete="off">
        <label>
          Nome no certificado
          <input type="text" required maxLength={80} aria-describedby="certificate-note"
            onChange={event => {
              event.currentTarget.setCustomValidity("");
              setRecipient(null);
            }}
          />
        </label>
        <button type="submit">Gerar certificado</button>
      </form>
      <div role="status">
        {sheet && <div data-certificate-preview="">{sheet}</div>}
      </div>
      {sheet && (
        <>
          <button type="button" onClick={() => window.print()}>Imprimir ou salvar em PDF</button>
          {createPortal(
            <div className={styles.print} data-certificate-print="" aria-hidden="true">
              <style>{`@media print {
                @page { size: A4 landscape; margin: 10mm; }
                body > :not([data-certificate-print]) { display: none !important; }
              }`}</style>
              {sheet}
            </div>,
            document.body,
          )}
        </>
      )}
    </section>
  );
}
