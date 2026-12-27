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
import heroPT from "../../content/home/hero.json";
import seoSettings from "../../content/settings/seo.json";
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

import { BookQuestions } from "@/components/Home/BookQuestions";
import questions from "../../content/home/faq.json";
import { getAdsenseConfig } from "@/lib/adsense";
import integrations from "../../../content/settings/integrations.json";

const HomeAdUnit = dynamic(() => import("@/components/Home/HomeAdUnit"), { ssr: false });
const sectionFallback = () => (
  <div className="min-h-[50vh] w-full bg-[#09090b]" aria-hidden />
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

const sections = ["intro", "header", "inicio", "depoimentos", "panorama", "apps", "contato", "o-que-faco", "planos", "cta"];

interface HomeProps {
  unit: ReturnType<typeof getAdsenseConfig>["unit"];
  siteUrl: string;
  navigatorSettings: React.ComponentProps<typeof FloatingNavigator>["config"];
  layoutMode: "vertical" | "horizontal";
}

export default function Home({ unit, siteUrl, navigatorSettings, layoutMode }: HomeProps) {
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
    const container = sectionContent.current;
    // Let the fragment own positioning while lazy sections settle. Native scroll
    // anchoring can otherwise apply the height change a second time.
    container.style.overflowAnchor = "none";
    const observer = new ResizeObserver(alignSection);
    observer.observe(container);
    alignSection();
    const events = new AbortController();
    function stop() {
      observer.disconnect();
      container.style.removeProperty("overflow-anchor");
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

  const bookTitle = heroPT.hero.title.replace(/<br\s*\/?\s*>/gi, " ");
  const seoData = {
    title: `${bookTitle} | ${seoSettings.organization.name}`,
    description:
      "Conheça o manual de arte-final para designers, os apps pedagógicos e os materiais para praticar pré-impressão, gerenciamento de cor e fechamento de arquivos.",
    siteUrl: siteUrl,
    slug: "/",
    author: seoSettings.organization.name,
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
    featuredImage: heroPT.hero.photo.url,
    imageAlt: "Capa do manual Arte-Final para Designers",
    bookTitle,
    faq: questions,
    topology: "page" as const,
  };

  return (
    <>
      <Seo data={seoData} />
      <ImmersiveModal />
      <ScrollContainer>

        <div>
          <div ref={sectionContent} className="relative">
            <FloatingObjects />
            <SlideshowLayout
              mode={layoutMode}
              currentSlide={currentSlide}
              onSlideChange={(index) => navigateTo(sections[index])}
              sections={sections}
            >
            <SectionWrapper id="intro" vPadding="py-0" fullHeight>
              <IntroSection onNavigate={navigateTo} />
            </SectionWrapper>

            <Header />

            <SectionWrapper id="inicio" vPadding="py-0" fullHeight>
              <Inicio onNavigate={navigateTo} />
            </SectionWrapper>

            <SectionWrapper id="depoimentos" vPadding="py-0" fullHeight>
              <TestimonialsSection />
            </SectionWrapper>

            <SectionWrapper vPadding="py-0">
              <HorizontalPanoramaSection />
            </SectionWrapper>

            <SectionWrapper id="apps" vPadding="py-0">
              <AppsSection />
            </SectionWrapper>

            <SectionWrapper vPadding="pt-0 pb-0">
              <ContactSection />
            </SectionWrapper>

            <SectionWrapper
              id="o-que-faco"
              vPadding="py-0"
              className="relative flex flex-col w-full bg-[#09090b]"
            >
              <NewStatsSection />
            </SectionWrapper>

            <SectionWrapper
              vPadding="py-0"
              className="relative flex flex-col w-full bg-[#09090b]"
            >
              <PricingSection />
              <BookQuestions />
              {unit && <HomeAdUnit {...unit} />}
            </SectionWrapper>

            <SectionWrapper id="cta" vPadding="pt-0 pb-0">
              <ProductionCTASection />
            </SectionWrapper>
          </SlideshowLayout>
          </div>

          <FloatingNavigator
            config={navigatorSettings}
            mode={layoutMode}
            currentSlide={currentSlide}
            onNavigate={(index) => navigateTo(sections[index])}
            sections={sections}
            isMobile={isMobile}
          />
          <Footer />
        </div>
      </ScrollContainer>
    </>
  );
};

export const getStaticProps: GetStaticProps<HomeProps> = async () => ({
  props: {
    siteUrl: getGeneralSettings().siteUrl,
    unit: getAdsenseConfig(integrations.googleIntegration).unit,
    navigatorSettings: getNavigatorSettings(),
    layoutMode: getThemeSettings()?.generalThemeSettings?.layoutMode === "horizontal" ? "horizontal" : "vertical",
  },
});
