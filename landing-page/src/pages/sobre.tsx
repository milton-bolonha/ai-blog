import { siteConfig as site } from "@/config/site";
import { blogUrl } from "@/lib/blog-url";
import Image from "next/image";
import Link from "next/link";
import { FaArrowRight, FaBookOpen, FaCogs, FaLayerGroup, FaPalette, FaPrint, FaRulerCombined } from "react-icons/fa";
import { Header } from "@/components/commons/Header";
import { Footer } from "@/components/commons/Footer";
import Seo from "@/components/commons/Seo";
import { ProductionCTASection } from "@/components/Home/ProductionCTASection";
import bookContent from "../../content/home/hero.json";
import seo from "../../content/settings/seo.json";

const cover = bookContent.hero.photo;

const topics = [
  { icon: FaPrint, title: "Pré-impressão", description: "Confira sangria, fontes incorporadas e caixas de página antes de fechar o PDF para a gráfica." },
  { icon: FaPalette, title: "Gerenciamento de cor", description: "Entenda quando trabalhar em RGB ou CMYK e como combinar o perfil de saída com a gráfica." },
  { icon: FaLayerGroup, title: "Impressão offset e digital", description: "Compare a preparação, a tiragem e o papel para escolher um processo de impressão." },
  { icon: FaBookOpen, title: "Produção editorial", description: "Relacione a paginação do miolo com a encadernação e as medidas da capa aberta." },
  { icon: FaRulerCombined, title: "Imposição e acabamento", description: "Experimente a distribuição das peças na folha e reserve espaço para cortes, dobras e vincos." },
  { icon: FaCogs, title: "Ordem de produção", description: "Registre formatos, quantidades, cores e acabamentos para que quem imprime receba as especificações do trabalho." },
];

export default function Sobre() {
  return (
    <>
      <Seo data={{
        title: "O livro Arte-Final para Designers | Escola de Artes Gráficas e Design",
        description: "Conheça o manual de impressão digital e offset, os temas de pré-impressão e os apps para praticar com um projeto gráfico.",
        siteUrl: site.url,
        author: seo.defaultAuthor,
        slug: "/sobre/",
        featuredImage: cover.url,
        imageAlt: cover.alt,
      }} />
      <div className="min-h-screen bg-white font-sans text-zinc-900">
        <Header />
        <section className="bg-[#09090b] px-6 py-16 text-white md:py-24">
          <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1.5fr_1fr]">
            <div>
              <h1 className="mb-6 text-4xl font-bold leading-tight md:text-6xl" style={{ fontFamily: "Federo, serif" }}>
                Arte-Final para Designers <span className="block text-[#d4af37]">Manual de Impressão Digital e Offset</span>
              </h1>
              <p className="mb-8 max-w-2xl text-lg leading-relaxed text-zinc-300">
                Como saber se o arquivo que você fechou vai sair como o cliente aprovou? O manual acompanha o trabalho da tela à gráfica, da escolha do papel à conferência da prova.
              </p>
              <Link href="/catalogo/arte-final-para-designers/" className="inline-flex items-center gap-3 rounded-full bg-[#ffd400] px-7 py-4 font-bold text-black hover:bg-white">
                Ver o livro no catálogo <FaArrowRight aria-hidden />
              </Link>
            </div>
            <Image src={cover.url} alt={cover.alt} width={cover.width} height={cover.height}
              sizes="(min-width: 768px) 320px, 65vw" className="mx-auto h-auto w-2/3 max-w-80 md:w-full" />
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="mb-8 text-3xl font-bold text-zinc-950 md:text-4xl" style={{ fontFamily: "Federo, serif" }}>O que você encontra no manual</h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {topics.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-zinc-200 p-6">
                <Icon aria-hidden className="mb-4 text-2xl text-zinc-700" />
                <h3 className="mb-2 text-xl font-bold">{title}</h3>
                <p className="leading-relaxed text-zinc-600">{description}</p>
              </article>
            ))}
          </div>
          <h2 className="mb-3 mt-12 text-3xl font-bold" style={{ fontFamily: "Federo, serif" }}>Do livro para a bancada</h2>
          <p className="mb-4 max-w-3xl leading-relaxed text-zinc-600">
            Use as medidas de um trabalho seu para calcular o aproveitamento da folha, planejar a lombada ou preencher uma ordem de produção.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-3 font-semibold">
            <Link href="/#apps" className="underline underline-offset-4">Explorar os apps pedagógicos</Link>
            <Link href="/catalogo/" className="underline underline-offset-4">Consultar os kits</Link>
          </div>
          <h2 className="mb-3 mt-12 text-3xl font-bold" style={{ fontFamily: "Federo, serif" }}>A Escola de Artes Gráficas e Design em sala de aula</h2>
          <p className="mb-4 max-w-3xl leading-relaxed text-zinc-600">
            Para quem dá aulas em cursos de design, uma sugestão de exercício é entregar o mesmo arquivo a duas duplas.
            Uma prepara o PDF para a gráfica. A outra confere o corte, a sangria e a montagem da capa antes de aprovar a impressão.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-3 font-semibold">
            <a href={blogUrl("workshop")} className="underline underline-offset-4">Praticar o fechamento de PDF</a>
            <a href={blogUrl("workshop/capa-dura")} className="underline underline-offset-4">Montar uma capa dura</a>
          </div>
        </section>
        <ProductionCTASection />
        <Footer />
      </div>
    </>
  );
}
