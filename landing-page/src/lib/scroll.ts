import { useEffect, useState } from "react";
import type Lenis from "lenis";

export const useLenis = () => {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  useEffect(() => {
    let disposed = false;
    let instance: Lenis | undefined;
    void import("lenis").then(({ default: LenisController }) => {
      if (disposed) return;
      instance = new LenisController({ autoRaf: true, duration: 1.2, touchMultiplier: 2 });
      setLenis(instance);
    });
    return () => {
      disposed = true;
      instance?.destroy();
    };
  }, []);
  const scrollToSection = (target: string | HTMLElement, offset = 0) =>
    lenis?.scrollTo(target, { offset, duration: 1.5, easing: t => 1 - Math.pow(2, -10 * t) });
  return { lenis, scrollToSection };
};

// Hook para detectar seção ativa durante scroll
export const useActiveSection = (sectionIds: string[]) => {
  const [activeSection, setActiveSection] = useState<string>("");

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + window.innerHeight / 2;

      for (const id of sectionIds) {
        const element = document.getElementById(id);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (
            scrollPosition >= offsetTop &&
            scrollPosition < offsetTop + offsetHeight
          ) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // Check initial position

    return () => window.removeEventListener("scroll", handleScroll);
  }, [sectionIds]);

  return activeSection;
};

// Hook para rolagem suave entre seções
export const useSectionNavigation = () => {
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      const offset = 80; // Ajuste para header fixo
      const targetPosition = element.offsetTop - offset;

      window.scrollTo({
        top: targetPosition,
        behavior: "smooth",
      });
    }
  };

  return { scrollToSection };
};
