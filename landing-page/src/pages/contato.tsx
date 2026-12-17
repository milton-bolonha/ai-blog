import { Header } from "@/components/commons/Header";
import { Footer } from "@/components/commons/Footer";
import Seo from "@/components/commons/Seo";
import ContactSection from "@/components/Home/ContactSection";
import { useRouter } from "next/router";
import { purchaseMessage } from "@/lib/contacts";
import settings from "../../content/settings/seo.json";

export default function Contato() {
  const { query } = useRouter();
  const message = purchaseMessage(query.produto);
  return (
    <>
      <Seo data={{
        title: "Contato | Escola de Artes Gráficas e Design",
        description: "Fale com a escola sobre o manual de impressão offset e digital, os apps pedagógicos e os materiais de cada kit.",
        author: settings.defaultAuthor,
        siteUrl: settings.siteUrl,
        slug: "/contato/",
        featuredImage: "/bg-fundo-white.jpg",
        imageAlt: "Mesa de trabalho de produção gráfica",
      }} />
      <Header />
      <ContactSection key={message} initialMessage={message} heading="h1" title="Contato com a escola" />
      <Footer />
    </>
  );
}
