import { siteConfig as site } from "@/config/site";
import type { ReactNode } from "react";
import Image from "next/image";
import { Header } from "@/components/commons/Header";
import { Footer } from "@/components/commons/Footer";
import Seo from "@/components/commons/Seo";
import settings from "../../../content/settings/seo.json";
import type { GraphicCatalogItem } from "@/lib/graphic-catalog";
import styles from "./GraphicCatalog.module.css";

interface CatalogLayoutProps {
  title: string;
  description: string;
  path: string;
  image?: GraphicCatalogItem["image"];
  bookTitle?: string;
  noindex?: boolean;
  children: ReactNode;
}

export function GraphicCatalogLayout({ title, description, path, image, bookTitle, noindex, children }: CatalogLayoutProps) {
  return (
    <>
      <Seo data={{
        title: `${title} | ${settings.organization.name}`,
        description,
        slug: path,
        siteUrl: site.url,
        author: settings.organization.name,
        featuredImage: image?.src,
        imageAlt: image?.alt,
        bookTitle,
        noindex,
      }} />
      <div className={styles.page}>
        <Header />
        {children}
        <Footer />
      </div>
    </>
  );
}

export function BookCover({ image }: { image: NonNullable<GraphicCatalogItem["image"]> }) {
  return (
    <div className={styles.coverPanel}>
      <Image src={image.src} alt={image.alt} width={900} height={1350} sizes="(max-width: 720px) 101px, 210px" loading="eager" fetchPriority="high" />
    </div>
  );
}

export function CatalogIllustration({ image }: { image: NonNullable<GraphicCatalogItem["image"]> }) {
  return (
    <div className={styles.illustration}>
      <Image src={image.src} alt={image.alt} fill loading="eager" fetchPriority="high" sizes="(max-width: 720px) 100vw, 470px" />
    </div>
  );
}
