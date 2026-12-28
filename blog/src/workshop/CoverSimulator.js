import { useState } from "react";
import { fields, exampleA, exampleB, validMeasurement, coverTemplate } from "./cover-template.cjs";
import styles from "./CoverSimulator.module.scss";

const format = n => String(n).replace(".", ",");
const size = dimensions => dimensions.map(format).join(" × ") + " mm";
const guides = marks => marks.map(format).join(" · ") + " mm";

export default function CoverSimulator() {
  const [values, setValues] = useState(exampleA);
  const result = coverTemplate(values);
  return (
    <section className={styles.tool} data-cover-simulator="" aria-labelledby="simulator-title">
      <h3 id="simulator-title">Simulador da capa aberta</h3>
      <p>Use as medidas de cada placa de papelão. Deixe a sangria extra em zero se a gráfica pedir só a virada.</p>
      <div className={styles.inputs}>
        {fields.map(([key, label, min]) => (
          <label key={key}>{label} (mm)
            <input inputMode="decimal" maxLength={6} value={values[key]}
              aria-invalid={!validMeasurement(values[key], min)}
              aria-describedby="measure-help"
              onChange={event => setValues({ ...values, [key]: event.target.value })} />
          </label>
        ))}
      </div>
      <p id="measure-help">Use valores positivos com até uma casa decimal. Só a sangria extra pode ser zero.</p>
      <div className={styles.buttons}>
        <button type="button" onClick={() => setValues(exampleA)}>Restaurar exemplo</button>
        <button type="button" onClick={() => setValues(exampleB)}>Usar ficha B</button>
      </div>
      <output className={styles.total} aria-live="polite" aria-atomic="true">
        {result ? <>Tamanho do arquivo <strong>{size(result.file)}</strong></> : "Confira as medidas destacadas para calcular."}
      </output>
      {result && (
        <>
          <div className={styles.strip} style={{ gridTemplateColumns: result.fractions }} aria-hidden="true">
            <i /><i /><b>4</b><i /><i /><i /><b>1</b><i /><i />
          </div>
          <p>Da esquerda para a direita, a contracapa (4), a lombada em preto e a frente (1). As faixas amarelas são as viradas e as rosas, as charneiras.</p>
          <dl>
            <dt>Sem viradas</dt><dd>{size(result.base)}</dd>
            <dt>Com viradas</dt><dd>{size(result.wrap)}</dd>
            <dt>Guias a partir da esquerda</dt><dd>{guides(result.x)}</dd>
            <dt>Guias a partir do topo</dt><dd>{guides(result.y)}</dd>
          </dl>
        </>
      )}
    </section>
  );
}
