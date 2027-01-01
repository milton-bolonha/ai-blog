import { siteConfig as site } from "@/config/site";
import { Header } from "@/components/commons/Header";
import { Footer } from "@/components/commons/Footer";
import Seo from "@/components/commons/Seo";
import ContactSection from "@/components/Home/ContactSection";
import { useRouter } from "next/router";
import { contactProducts } from "@/lib/contacts";
import { inquiryFromQuery } from "@/lib/city-services";
import settings from "../../content/settings/seo.json";

export default function Contato() {
  const router = useRouter();
  const product = contactProducts.find(item => item.slug === router.query.produto)?.slug ?? "";
  const cityInquiry = inquiryFromQuery(router.query);
  function changeProduct(slug: string) {
    const query = { ...router.query };
    if (slug) query.produto = slug;
    else delete query.produto;
    void router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
  }
  return (
    <>
      <Seo data={{
        title: "Contato | Escola de Artes Gráficas e Design",
        description: "Fale com a escola sobre o manual de impressão offset e digital, os apps pedagógicos e os materiais de cada kit.",
        author: settings.defaultAuthor,
        siteUrl: site.url,
        slug: "/contato/",
        featuredImage: "/bg-fundo-white.jpg",
        imageAlt: "Mesa de trabalho de produção gráfica",
      }} />
      <Header />
      <ContactSection product={product} cityInquiry={cityInquiry} onProductChange={changeProduct} heading="h1" title="Contato com a escola" />
      <Footer />
    </>
  );
}
