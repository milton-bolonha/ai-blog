import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { BookCover, GraphicCatalogLayout } from "@/components/catalog/GraphicCatalogLayout";
import styles from "@/components/catalog/GraphicCatalog.module.css";
import { CONTACT_EMAIL } from "@/lib/contacts";
import { getCatalogItem } from "@/lib/graphic-catalog";

const manual = getCatalogItem("arte-final-para-designers")!;
const subjects = [
  "Envio do livro impresso",
  "Envio de kits para uma equipe",
  "Treinamento e consultoria",
];

export default function CityInquiry() {
  const { query } = useRouter();
  const [editedCity, setEditedCity] = useState<string | null>(null);
  const [subject, setSubject] = useState(subjects[0]);
  const city = editedCity ?? (typeof query.cidade === "string" ? query.cidade.slice(0, 100) : "");
  const destination = city.trim();
  const body = [
    "Olá! Gostaria de informações sobre " + subject.toLocaleLowerCase("pt-BR") + ".",
    destination && "Cidade e região: " + destination + ".",
  ].filter(Boolean).join("\n");
  const email = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <GraphicCatalogLayout path="/cities/" title="Consulta sobre livro e kits por cidade"
      description="Consulte a escola sobre envio do manual, quantidade de kits e formação da equipe. Informe a cidade de destino para receber as condições." image={manual.image}>
      <div className={styles.hero}>
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <h1 className={styles.title}>Livro e kits <em>na sua cidade</em></h1>
            <p className={styles.lead}>Para consultar o envio do manual impresso ou conversar sobre treinamento da equipe, diga onde está e o que procura. A escola confirma disponibilidade, prazos e condições para o seu pedido.</p>
          </div>
          {manual.image && <BookCover image={manual.image} />}
        </div>
      </div>
      <div className={`${styles.shell} ${styles.detail}`}>
        <div className={styles.detailLayout}>
          <section aria-labelledby="consulta">
            <h2 id="consulta" className={styles.sectionTitle}>Prepare sua consulta</h2>
            <div className="mt-5 grid gap-5">
              <label className="grid gap-1 font-semibold">
                Cidade e estado ou país
                <input className="rounded-lg border border-zinc-400 bg-white px-3 py-2 font-normal" placeholder="Ex.: Ribeirão Preto, SP" maxLength={100}
                  type="text" autoComplete="address-level2" value={city} onChange={event => setEditedCity(event.target.value)} />
              </label>
              <div className="grid gap-1">
                <label htmlFor="assunto-consulta" className="font-semibold">Assunto</label>
                <select id="assunto-consulta" className="rounded-lg border border-zinc-400 bg-white px-3 py-2" value={subject} onChange={event => setSubject(event.target.value)}>
                  {subjects.map(option => <option key={option}>{option}</option>)}
                </select>
              </div>
              <div><a href={email} className={styles.button}>Abrir consulta no e-mail →</a></div>
              <Link className="w-fit underline" href="/contato/">Usar o formulário da escola</Link>
            </div>
          </section>
          <aside aria-labelledby="preparar">
            <h2 id="preparar" className={styles.sectionTitle}>Antes de pedir</h2>
            <p className="my-4">Para livros e kits, tenha em mãos a quantidade e o CEP de entrega. Para treinamento, informe quantas pessoas participariam e que etapa da produção elas querem praticar.</p>
            <ul className={styles.related}>
              <li><Link href="/catalogo/?category=kits">Comparar os kits →</Link></li>
              <li><Link href="/servicos/">Ver os serviços para equipes →</Link></li>
              <li><Link href="/catalogo/?category=apps">Experimentar os apps pedagógicos →</Link></li>
            </ul>
          </aside>
        </div>
      </div>
    </GraphicCatalogLayout>
  );
}
