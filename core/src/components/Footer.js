import React from "react";
import Link from "next/link";
import Image from "next/image";

import { markLogo } from "../lib/blog-brand";
import mainMenu from "@/content/settings/mainMenu.json";
import general from "@/content/settings/general.json";
import business from "@/content/settings/business.json";
import theme from "@/content/settings/theme.json";

const Footer = ({ topCategories }) => {
  return (
    <footer>
      <div className="main-footer">
        <div className="left footer-bottom">
          <Link href="/">
            <Image
              src={markLogo}
              alt={business.brandName}
              width={52}
              height={52}
              style={{ objectFit: 'contain' }}
            />
          </Link>
        </div>
        {theme?.header?.bottomMainMenu ? (
          <div className="right footer-bottom">
            <nav className="footer-links" aria-labelledby="footer-school">
              <h2 id="footer-school" className="footer-heading">Institucional</h2>
              <ul>
                {mainMenu.mainMenu.map(item => (
                  <li key={item.href}><Link href={"/" + item.href}>{item.label}</Link></li>
                ))}
              </ul>
            </nav>
            <nav className="footer-links" aria-labelledby="footer-categories">
              <h2 id="footer-categories" className="footer-heading">Categorias do blog</h2>
              <ul>
                {topCategories.map(cat => (
                  <li key={cat.href}>
                    <Link href={"/" + cat.href}>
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
        <br />
        <p>
          © {new Date().getFullYear()} {business.brandName}. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
};
export default Footer;
