import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { CONTACT_EMAIL } from "@/lib/contacts";
import {
  cities, cityByNameOrId, cityPath, cityServices, inquiryFor, otherLocation, publicCities,
  type Destination,
} from "@/lib/city-services";
import { getCatalogItem } from "@/lib/graphic-catalog";
import { BookCover, GraphicCatalogLayout } from "./GraphicCatalogLayout";
import styles from "./GraphicCatalog.module.css";

const manual = getCatalogItem("arte-final-para-designers")!;
const destinations = [...cities].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
const field = "min-w-0 w-full rounded-xl border border-zinc-400 bg-white p-3 text-base font-normal";

export default function CityServices({ destination }: { destination?: Destination }) {
  const router = useRouter();
  // Também aceita os favoritos da consulta antiga, por exemplo ?cidade=Ribeirão%20Preto.
  const city = destination ?? cityByNameOrId(router.query.cidade);
  const [typedCity, setTypedCity] = useState("");
  const custom = !city && router.query.cidade === "outra";
  const available = cityServices(city);
  const service = available.find(item => item.id === router.query.servico) ?? available[0];
  const inquiry = inquiryFor(city, service, custom ? typedCity : "");
  const invalidCity = custom && !!typedCity.trim() && !otherLocation(typedCity);
  const email = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(inquiry.subject)}&body=${encodeURIComponent(inquiry.message)}`;

  function chooseCity(id: string) {
    const next = cities.find(item => item.id === id);
    const query = new URLSearchParams();
    if (id === "outra") query.set("cidade", "outra");
    if (cityServices(next).some(item => item.id === service.id)) query.set("servico", service.id);
    void router.push(cityPath(next) + (query.size ? "?" + query : ""), undefined, { scroll: false });
  }

  function chooseService(id: string) {
    void router.replace({ pathname: router.pathname, query: { ...router.query, servico: id } },
      undefined, { scroll: false, shallow: true });
  }

  const title = destination ? `Serviços de arte-final para ${destination.name}` : "Livros, kits e serviços por cidade";
  const description = destination?.localDetails?.trim().slice(0, 155) ||
    `Consulte a escola sobre o manual, kits e formação de equipes${destination ? " para " + destination.name : ""}. Confira os serviços e solicite condições para o seu destino.`;
  return (
    <GraphicCatalogLayout path={cityPath(destination)} title={title} description={description}
      noindex={!!destination && !publicCities.has(destination.id)} image={manual.image}>
      <div className={styles.hero}>
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <h1 className={styles.title}>Livro, kits e serviços <em>{destination ? "para " + destination.name : "na sua cidade"}</em></h1>
            <p className={styles.lead}>Escolha o destino e o que você precisa. A escola confirma a disponibilidade, o formato do atendimento, os prazos e os valores antes do pedido.</p>
          </div>
          {manual.image && <BookCover image={manual.image} />}
        </div>
      </div>
      <div className={`${styles.shell} ${styles.detail}`}>
        <div className={styles.detailLayout}>
          <section aria-labelledby="consulta" className="min-w-0">
            <h2 id="consulta" className={styles.sectionTitle}>Prepare sua consulta</h2>
            <div className="grid gap-5">
              <label className="grid min-w-0 gap-2 font-semibold">
                Cidade ou região
                <select id="cidade" value={city?.id ?? (custom ? "outra" : "")} className={field}
                  onChange={event => chooseCity(event.target.value)}>
                  <option value="">Selecione um destino</option>
                  {destinations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                  <option value="outra">Outra cidade ou região</option>
                </select>
              </label>
              {custom && (
                <label className="grid min-w-0 gap-2 font-semibold">
                  Cidade e estado ou país
                  <input className={field} placeholder="Ex.: Recife, PE" maxLength={80} autoComplete="address-level2"
                    aria-invalid={invalidCity} value={typedCity} onChange={event => setTypedCity(event.target.value)} />
                  {invalidCity && <span role="alert">Informe apenas a localidade, sem números ou dados de contato.</span>}
                </label>
              )}
              <label className="grid min-w-0 gap-2 font-semibold">
                Assunto
                <select id="assunto-consulta" className={field} value={service.id} onChange={event => chooseService(event.target.value)}>
                  {available.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <div className="rounded-xl border border-zinc-300 bg-white p-5">
                <div role="status">
                  <strong>{inquiry.subject}</strong>
                  <p className="mt-2">{service.description}</p>
                </div>
                {!invalidCity && <div className={styles.actions} data-contact="" data-product-id={service.product}
                  data-city-id={inquiry.cityId} data-service-id={inquiry.serviceId}>
                  <Link className={styles.button} href={inquiry.url} prefetch={false} data-placement="city_service">Usar o formulário da escola →</Link>
                  <a className="text-sm font-semibold underline underline-offset-4" href={email} data-placement="city_service">Abrir consulta no e-mail</a>
                </div>}
              </div>
            </div>
          </section>
          <aside aria-labelledby="preparar" className="min-w-0">
            {city?.localDetails && <div className="mb-6 rounded-xl border-l-4 border-yellow-400 bg-white p-5">
              <h2 className="mb-2 font-bold">{city.name}</h2>
              <p className="whitespace-pre-line">{city.localDetails}</p>
            </div>}
            <h2 id="preparar" className={styles.sectionTitle}>Antes de pedir</h2>
            <p className="mb-5">Para livros e kits, tenha em mãos a quantidade e o CEP de entrega. Para treinamento, informe quantas pessoas participariam e qual etapa da produção precisam praticar.</p>
            <ul className={styles.related}>
              <li><Link href="/catalogo/?category=kits">Comparar os kits →</Link></li>
              <li><Link href="/servicos/">Ver os serviços para equipes →</Link></li>
              <li><Link href="/catalogo/?category=apps">Experimentar os apps pedagógicos →</Link></li>
            </ul>
          </aside>
        </div>
        <section className={`${styles.group} mt-12`} aria-labelledby="servicos-cidade">
          <h2 className={styles.sectionTitle} id="servicos-cidade">O que consultar{city ? " para " + city.name : ""}</h2>
          <ul className={styles.items}>
            {available.map(item => <li key={item.id} className={styles.card}>
              <div className={styles.cardBody}>
                <h3 className={styles.itemTitle}>{item.name}</h3>
                <p>{item.description}</p>
                <div className={styles.kitActions}>
                  <Link className="font-semibold underline underline-offset-4" href={`/catalogo/${item.product}/`} prefetch={false}>Ver no catálogo</Link>
                  {!invalidCity && <Link className={styles.order} data-placement="city_service" prefetch={false}
                    data-contact="" data-product-id={item.product} data-city-id={inquiry.cityId} data-service-id={item.id}
                    aria-label={"Consultar " + item.name} href={inquiryFor(city, item, custom ? typedCity : "").url}>Consultar →</Link>}
                </div>
              </div>
            </li>)}
          </ul>
        </section>
        <nav className="mt-12" aria-labelledby="destinos">
          <h2 className={styles.sectionTitle} id="destinos">Cidades e regiões</h2>
          {destination && <Link className="mb-3 inline-block underline" href="/cities/">Ver todos os serviços</Link>}
          <ul className="grid gap-x-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {destinations.map(item => <li className="border-t border-zinc-300" key={item.id}>
              <Link href={cityPath(item)} prefetch={false} aria-current={item.id === destination?.id ? "page" : undefined}
                className="block py-3 text-sm font-medium underline-offset-4 hover:underline aria-[current]:font-bold">{item.name}</Link>
            </li>)}
          </ul>
        </nav>
      </div>
    </GraphicCatalogLayout>
  );
}
