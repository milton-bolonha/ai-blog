import React from "react";
import { MeasurementPreferences } from "../../../content/measurement/Measurement";
import Link from "next/link";
import Image from "next/image";

import { markLogo } from "../lib/blog-brand";
import slugify from "slugify";
import social from "@/content/settings/linkTree.json";
import mainMenu from "@/content/settings/mainMenu.json";
import general from "@/content/settings/general.json";
import business from "@/content/settings/business.json";
import theme from "@/content/settings/theme.json";

const Footer = ({ topCategories }) => {
  return (
    <footer>
      <div className="main-footer">
        <div className="left footer-bottom">
          <Link href="/" prefetch={false}>
            <Image
              src={markLogo}
              alt={business.brandName}
              width={52}
              height={52}
              style={{ objectFit: 'contain' }}
            />
          </Link>
          <p className="footer-intro">
            O Instituto Organizacionista capacita profissionais para o novo mercado gráfico com manuais práticos de arte-final e apps pedagógicos.
          </p>
          <nav className="footer-guides" aria-label="Guias de leitura">
            <Link href="/trilha/" prefetch={false}>Trilha de leitura</Link>
            <Link href="/tutoriais/" prefetch={false}>Tutoriais</Link>
            <Link href="/workshop/" prefetch={false}>Workshop de PDF</Link>
            <Link href="/workshop/capa-dura/" prefetch={false}>Workshop de capa dura</Link>
          </nav>
          {social.linkTree.length > 0 && (
            <nav className="footer-social" aria-labelledby="footer-social-heading">
              <h2 id="footer-social-heading" className="footer-heading">Acompanhe a escola</h2>
              <ul>
                {social.linkTree.map(({ label, href }) => (
                  <li key={href}>
                    <a href={href} target="_blank" rel="noreferrer">
                      <Image src={`/blog/brandimages/${slugify(label).toLowerCase()}.svg`} alt="" width={20} height={20} />
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        {theme?.header?.bottomMainMenu ? (
          <div className="right footer-bottom">
            <nav className="footer-links" aria-labelledby="footer-school">
              <h2 id="footer-school" className="footer-heading">Institucional</h2>
              <ul>
                {mainMenu.mainMenu.map(item => (
                  <li key={item.href}><Link href={"/" + item.href + "/"} prefetch={false}>{item.label}</Link></li>
                ))}
              </ul>
            </nav>
            <nav className="footer-links" aria-labelledby="footer-categories">
              <h2 id="footer-categories" className="footer-heading">Categorias do blog</h2>
              <ul>
                {topCategories.map(cat => (
                  <li key={cat.href}>
                    <Link href={"/" + cat.href + "/"} prefetch={false}>
                      {cat.label} <span>({cat.count})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        ) : null}
      </div>
      <div className="bottom new-footer">
        <hr className="gray" />
        <p>
          <small>{general.footerText}</small>
        </p>
        <MeasurementPreferences />
        <br />
        <p>
          © {new Date().getFullYear()} {business.brandName}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
};
export default Footer;
