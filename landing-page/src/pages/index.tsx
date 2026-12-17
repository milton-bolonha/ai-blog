import React, { useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";
import { Inicio } from "@/components/Home/Inicio";
import { IntroSection } from "@/components/Home/IntroSection";
import { GetStaticProps } from "next";
import {
  getGeneralSettings,
  getNavigatorSettings,
  getThemeSettings,
} from "@/lib/settings";
import Seo from "@/components/commons/Seo";
import FloatingNavigator from "@/components/commons/FloatingNavigator";
import {
  ScrollContainer,
  SectionWrapper,
} from "@/components/commons/SectionWrapper";
import { SlideshowLayout } from "@/components/layouts/SlideshowLayout";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ImmersiveModal } from "@/components/commons/ImmersiveModal";
import { Header } from "@/components/commons/Header";
import { FloatingObjects } from "@/components/Home/FloatingObjects";
import { AppsSection } from "@/components/Home/AppsSection";

const sectionFallback = () => (
  <div className="min-h-[50vh] w-full" aria-hidden />
);

const HorizontalPanoramaSection = dynamic(
  () =>
    import("@/components/Home/HorizontalPanoramaSection").then((mod) => ({
      default: mod.HorizontalPanoramaSection,
    })),
  { loading: sectionFallback },
);

const NewStatsSection = dynamic(
  () =>
    import("@/components/Home/NewStatsSection").then((mod) => ({
      default: mod.NewStatsSection,
    })),
  { loading: sectionFallback },
);

const PricingSection = dynamic(
  () =>
    import("@/components/Home/PricingSection").then((mod) => ({
      default: mod.PricingSection,
    })),
  { loading: sectionFallback },
);

const TestimonialsSection = dynamic(
  () => import("@/components/Home/TestimonialsSection"),
  { loading: sectionFallback },
);

const ContactSection = dynamic(
  () => import("@/components/Home/ContactSection"),
  { loading: sectionFallback },
);

const ProductionCTASection = dynamic(
  () => import("@/components/Home/ProductionCTASection"),
  { loading: sectionFallback },
);

const Footer = dynamic(
  () =>
    import("@/components/commons/Footer").then((mod) => ({
      default: mod.Footer,
    })),
  { loading: () => null },
);

const sections = ["intro", "header", "inicio", "depoimentos", "panorama", "o-que-faco", "planos", "contato", "apps", "cta"];

interface HomeProps {
  siteUrl: string;
  navigatorSettings: React.ComponentProps<typeof FloatingNavigator>["config"];
  layoutMode: "vertical" | "horizontal";
}

export default function Home({ siteUrl, navigatorSettings, layoutMode }: HomeProps) {
  const router = useRouter();
  const sectionContent = useRef<HTMLDivElement>(null);

  const isMobile = useMediaQuery("(max-width: 768px)");
  const subscribeToSection = useCallback((notify: () => void) => {
    router.events.on("hashChangeComplete", notify);
    window.addEventListener("hashchange", notify);
    return () => {
      router.events.off("hashChangeComplete", notify);
      window.removeEventListener("hashchange", notify);
    };
  }, [router.events]);
  const id = useSyncExternalStore(subscribeToSection, () => window.location.hash.slice(1), () => "");
  const currentSlide = Math.max(0, sections.indexOf(id));

  useEffect(() => {
    if (layoutMode !== "vertical" || !sections.includes(id) || !sectionContent.current) return;
    let previousTop: number | undefined;
    function alignSection() {
      const target = document.getElementById(id);
      if (!target) return;
      const top = Math.round(target.getBoundingClientRect().top + window.scrollY);
      if (top === previousTop) return;
      previousTop = top;
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }

    // Lazy sections can grow above the fragment after the router finishes scrolling.
    // Keep the anchor in view until the reader takes control of the page.
    const observer = new ResizeObserver(alignSection);
    observer.observe(sectionContent.current);
    alignSection();
    const events = new AbortController();
    function stop() {
      observer.disconnect();
      events.abort();
    }
    for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      window.addEventListener(event, stop, { passive: true, signal: events.signal });
    }
    return stop;
  }, [layoutMode, id]);

  function navigateTo(destination: string) {
    if (!sections.includes(destination)) return;
    if (window.location.hash === "#" + destination) {
      if (layoutMode === "vertical") document.getElementById(destination)?.scrollIntoView({ block: "start" });
      return;
    }
    void router.push("#" + destination, undefined, { shallow: true, scroll: false });
  }

  const seoData = {
    title:
      "Arte-Final para Designers: Manual da Impressão Digital e Offset | Escola de Artes Gráficas e Design",
    description:
      "Formação profissional em Arte-Final, Pré-Impressão, Fechamento de Arquivos, Impressão Digital e Offset com mais de 20 anos de experiência de mercado.",
    siteUrl: siteUrl,
    slug: "/",
    author: "Escola de Artes Gráficas e Design",
    keywords: [
      "arte-final",
      "design gráfico",
      "pré-impressão",
      "offset",
      "gráfica digital",
      "fechamento de arquivos",
      "pitstop pro",
      "cmyk",
      "escola de artes graficas",
    ],
    featuredImage: `${siteUrl}/img/og-image.jpg`,
    topology: "page" as const,
  };

  return (
    <>
      <Seo data={seoData} />
      <ImmersiveModal />
      <ScrollContainer>

        {/* Floating Navigator */}
        <FloatingNavigator
          config={navigatorSettings}
          mode={layoutMode}
          currentSlide={currentSlide}
          onNavigate={(index) => navigateTo(sections[index])}
          sections={sections}
          isMobile={isMobile}
        />

        <div>
          <div ref={sectionContent} className="relative">
            <FloatingObjects />
            <SlideshowLayout
              mode={layoutMode}
              currentSlide={currentSlide}
              onSlideChange={(index) => navigateTo(sections[index])}
              sections={sections}
            >
            {/* Slide 0: Selo 3D Circular Centralizado */}
            <SectionWrapper id="intro" vPadding="py-0" fullHeight>
              <IntroSection onNavigate={navigateTo} />
            </SectionWrapper>

            <Header />

            {/* Slide 1: Hero 3D Perspective */}
            <SectionWrapper id="inicio" vPadding="py-0" fullHeight>
              <Inicio onNavigate={navigateTo} />
            </SectionWrapper>

            {/* Slide 2: Depoimentos de alunos e profissionais */}
            <SectionWrapper id="depoimentos" vPadding="py-0" fullHeight>
              <TestimonialsSection />
            </SectionWrapper>

            {/* Slide 3: Panorama Scroll Horizontal (+20 Anos de História) */}
            <SectionWrapper vPadding="py-0">
              <HorizontalPanoramaSection />
            </SectionWrapper>

            {/* Slide 4: Resultados e métricas */}
            <SectionWrapper
              id="o-que-faco"
              vPadding="py-0"
              className="relative flex flex-col w-full bg-[#09090b]"
            >
              <NewStatsSection />
            </SectionWrapper>

            {/* Slide 5: Planos & Kits (Tabela de Preços) */}
            <SectionWrapper
              vPadding="py-0"
              className="relative flex flex-col w-full bg-[#09090b]"
            >
              <PricingSection />
            </SectionWrapper>

            {/* Slide 8: Contact Section */}
            <SectionWrapper vPadding="pt-0 pb-0">
              <ContactSection
                contacts={[
                  {
                    name: "WhatsApp Pedagógico: (16) 99999-9999",
                    link: "https://wa.me/5516999999999",
                    isWhatsapp: true,
                  },
                  {
                    name: "E-mail: arte@instituto.app",
                    link: "arte@instituto.app",
                    isMail: true,
                  },
                ]}
                title="Garanta Seu Exemplar"
                formTitle="Fale com a Equipe"
              />
            </SectionWrapper>

            {/* Slide 9: CTA Final */}
            <SectionWrapper id="apps" vPadding="py-0">
              <AppsSection />
            </SectionWrapper>

            <SectionWrapper id="cta" vPadding="pt-0 pb-0">
              <ProductionCTASection />
            </SectionWrapper>
          </SlideshowLayout>
          </div>

          {/* Footer as the absolute last element */}
          <Footer />
        </div>
      </ScrollContainer>
    </>
  );
};

export const getStaticProps: GetStaticProps<HomeProps> = async () => ({
  props: {
    siteUrl: getGeneralSettings()?.siteUrl || "https://escoladeartesgraficas.com.br",
    navigatorSettings: getNavigatorSettings(),
    layoutMode: getThemeSettings()?.generalThemeSettings?.layoutMode === "horizontal" ? "horizontal" : "vertical",
  },
});
