import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import { FaCheck, FaTag, FaLayerGroup, FaCode, FaDatabase } from 'react-icons/fa';
import type { TechnicalSpec } from '@/lib/extractTableData';

export function CatalogContent({ specs, contentWithoutTable }: { specs: TechnicalSpec[]; contentWithoutTable: string }) {
  return <article>
    {specs.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-12 border-b border-[#1d2d44]/15 pb-12">
            {specs.map((spec, idx) => {
                if (['Link', 'Demo'].includes(spec.label)) return null;

                let icon = <FaCheck className="text-green-600" />;
                let colorClass = "text-[#1d2d44]";

                if (spec.label === 'Categoria') { icon = <FaTag className="text-[#D47E30]" />; colorClass = "text-[#D47E30] font-semibold"; }
                if (spec.label === 'Tipo') { icon = <FaLayerGroup className="text-purple-600" />; }
                if (spec.label === 'Stack Principal') { icon = <FaCode className="text-[#D47E30]" />; colorClass = "text-[#1d2d44] font-bold"; }
                if (spec.label === 'Tecnologias') { icon = <FaDatabase className="text-cyan-600" />; }
                if (spec.label === 'Status') { icon = <FaCheck className="text-green-600" />; }

                return (
                    <div key={idx} className="bg-[#e6d8cc] rounded-xl p-4 border border-[#1d2d44]/15 shadow-sm">
                        <div className="flex items-center gap-2 mb-2 text-xs font-bold uppercase tracking-widest text-[#3b5068]">
                            {icon}
                            {spec.label}
                        </div>
                        <div className={`text-sm leading-relaxed ${colorClass}`}>
                            {spec.value}
                        </div>
                    </div>
                );
            })}
        </div>
    )}

    <div className="prose prose-lg max-w-none
        prose-headings:text-[#1d2d44] prose-h2:text-[#1d2d44] prose-h3:text-[#1d2d44]
        prose-p:text-[#3b5068] prose-li:text-[#3b5068] prose-strong:text-[#1d2d44]
        prose-a:text-[#D47E30] hover:prose-a:text-[#b86924] prose-a:underline
        prose-blockquote:border-l-[#D47E30] prose-blockquote:bg-[#e6d8cc] prose-blockquote:text-[#1d2d44]
        prose-code:text-[#1d2d44] prose-code:bg-[#e6d8cc] prose-code:px-1 prose-code:rounded
        prose-th:text-[#1d2d44] prose-td:text-[#3b5068]">
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw, rehypeSanitize]}
            components={{
                img: ({ src, alt }) => typeof src === "string" ? (
                    <Image src={src} alt={alt || "Imagem do catálogo"} width={800} height={600} className="mx-auto mb-8 h-auto w-full max-w-3xl rounded-xl shadow-2xl" />
                  ) : null,
                p: ({ children }) => <p className="mb-6 leading-relaxed text-base text-[#3b5068] font-sans">{children}</p>,
                h2: ({ children }) => <h2 className="text-2xl font-normal text-[#1d2d44] mt-8 mb-4" style={{fontFamily: "Federo, serif"}}>{children}</h2>,
            }}
        >
            {contentWithoutTable}
        </ReactMarkdown>
    </div>
  </article>;
}
