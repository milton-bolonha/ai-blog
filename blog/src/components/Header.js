import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import DarkModeContainer from "../containers/DarkModeContainer";
import mainMenu from "@/content/settings/mainMenu.json";
import general from "@/content/settings/general.json";
import theme from "@/content/settings/theme.json";
import business from "@/content/settings/business.json";
import { mainLogo } from "../lib/blog-brand";
import { headerCategories } from "../lib/getCategory";

const menuPosition = theme.header.headerMainMenu;
const configuredMenu = theme.header.headerMainMenuType === "category" ? headerCategories : (mainMenu.mainMenu || []);
const sections = configuredMenu.filter(({ href }) => href !== "trilha" && href !== "tutoriais");

export default function Header({ pathname, gtagCounter, logoW, logoH, campaignMode }) {
  const [open, setOpen] = useState(false);
  const headerRef = useRef(null);
  const toggleRef = useRef(null);
  const showNavigation = !campaignMode && menuPosition !== "off";

  useEffect(() => {
    if (!open) return;
    function closeOutside(event) {
      if (!headerRef.current?.contains(event.target)) setOpen(false);
    }
    function onEscape(event) {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    }
    const desktop = window.matchMedia("(min-width: 960px)");
    function onResize() {
      if (desktop.matches) setOpen(false);
    }
    desktop.addEventListener("change", onResize);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      desktop.removeEventListener("change", onResize);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <header className="blog-masthead" ref={headerRef}>
      <div className={`main-header blog-masthead__bar blog-masthead__bar--${menuPosition}`}>
        <Link href="/" prefetch={false} className="blog-masthead__brand" onClick={() => {
          setOpen(false);
          gtagCounter?.(`${pathname}-logo-link`);
        }}>
          <Image src={mainLogo} alt="" width={logoW} height={logoH} />
          <span>{business.brandName}</span>
        </Link>
        {showNavigation && (
          <>
            <button type="button" ref={toggleRef} className="blog-menu-toggle"
              aria-label={open ? "Fechar menu do blog" : "Abrir menu do blog"}
              aria-controls="site-navigation" aria-expanded={open} onClick={() => setOpen(current => !current)}>
              <span>Menu</span>
              <span className="blog-menu-toggle__icon" aria-hidden="true" />
            </button>
            <nav id="site-navigation" aria-label="Menu principal do blog"
              className="blog-menu" data-open={open} itemScope itemType="https://schema.org/SiteNavigationElement">
              <ul id="mainmenu">
                {sections.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={"/" + href + "/"} prefetch={false} itemProp="url" onClick={() => setOpen(false)}
                      className="blog-menu__category"
                      aria-current={pathname === href ? "page" : undefined}>
                      {label}
                    </Link>
                  </li>
                ))}
                <li>
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- The origin root belongs to the landing app, outside the blog basePath. */}
                  <a href="/" itemProp="url" className="blog-reading-cta blog-reading-cta--primary">
                    Kit Arte Finalista
                  </a>
                </li>
                <li>
                  <Link href="/trilha/" itemProp="url" onClick={() => setOpen(false)}
                    className="blog-reading-cta blog-reading-cta--secondary"
                    aria-current={pathname === "trilha" ? "page" : undefined}>
                    Trilha de leitura
                  </Link>
                </li>
              </ul>
            </nav>
          </>
        )}
      </div>
      {general.darkModeSwitcher && <DarkModeContainer />}
    </header>
  );
}
