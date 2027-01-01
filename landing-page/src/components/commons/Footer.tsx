import Image from "next/image";
import { MeasurementPreferences } from "../../../../content/measurement/Measurement";
import Link from "next/link";
import { blogUrl } from "@/lib/blog-url";
import { CONTACT_EMAIL } from "@/lib/contacts";
import menuSettings from "../../../content/settings/mainMenu.json";

const footerLinks = [
  ...menuSettings.mainMenu,
  { label: "Catálogo", href: "/catalogo/" },
  { label: "Blog", href: blogUrl(), separateSite: true },
  { label: "Serviços", href: "/servicos/" },
];

interface FooterProps {
  className?: string;
}

export const Footer = ({ className = "" }: FooterProps) => {
  return (
    <footer className={`relative bg-[#09090b] text-zinc-300 ${className}`}>
      {/* Barra de Calibração CMYK */}
      <div className="absolute top-0 left-0 right-0 h-0.5 flex">
        <div className="w-1/4 bg-[#00a8c6]" />
        <div className="w-1/4 bg-[#e4007d]" />
        <div className="w-1/4 bg-[#ffd400]" />
        <div className="w-1/4 bg-[#09090b]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <Image
                src="/logo-mobile.png"
                alt="Instituto Organizacionista"
                width={40}
                height={40}
                className="w-10 h-10 rounded-xl object-cover border border-zinc-700"
              />
              <div>
                <span className="text-lg font-bold tracking-tight text-white block">
                  Escola de Artes Gráficas e Design
                </span>
                <span className="text-xs uppercase tracking-widest text-zinc-400 font-mono">
                  Arte Final • Digital • Offset
                </span>
              </div>
            </div>
            <p className="text-zinc-400 leading-relaxed text-sm font-sans max-w-md">
              O Instituto Organizacionista é especializado em produzir manual
              prático técnico de qualidade, com material complementar pedagógico
              especializado.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs font-mono text-[#d4af37]">
              <span>Ordem de Produção</span>
              <span>•</span>
              <span>Modelagem</span>
              <span>•</span>
              <span>Imposição</span>
              <span>•</span>
              <span>RIP</span>
              <span>•</span>
              <span>Acabamentos</span>
            </div>
          </div>

          {/* Links */}
          <nav aria-label="Navegação do rodapé">
            <h4 className="text-xs font-bold text-[#d4af37] uppercase tracking-widest block mb-4">
              Navegação
            </h4>
            <ul className="space-y-3 text-sm font-sans text-zinc-400">
              {footerLinks.map(link => (
                <li key={link.href}>
                  {"separateSite" in link
                    ? <a href={link.href} className="hover:text-white transition-colors">{link.label}</a>
                    : <Link href={link.href} className="hover:text-white transition-colors">{link.label}</Link>}
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-bold text-[#d4af37] uppercase tracking-widest mb-4">
              Atendimento e Aquisição
            </h4>
            <div className="space-y-3 text-sm font-sans">
              <p className="text-zinc-400">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="hover:text-[#d4af37] transition-colors"
                >
                  {CONTACT_EMAIL}
                </a>
              </p>
              <p className="text-zinc-400">
                <Link href="/contato/" className="hover:text-[#d4af37] transition-colors">
                  Fale com a escola
                </Link>
              </p>
              <p className="text-zinc-400">
                <Link href="/cities/" className="hover:text-[#d4af37] transition-colors">
                  Consultar envio por cidade
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="pt-8 text-center">
          <div className="text-zinc-400 text-xs font-sans">
            <p>
              © {new Date().getFullYear()} Escola de Artes Gráficas e Design.
              Todos os direitos reservados.
            </p>
            <MeasurementPreferences />
          </div>
        </div>
      </div>
    </footer>
  );
};
