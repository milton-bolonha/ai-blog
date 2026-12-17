import { CatalogContent } from '@/components/catalog/CatalogContent';
import { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';
import { getPostData, PostData, PostSummary, getSortedPostsData } from '@/lib/posts';
import { getSeoSettings } from '@/lib/seoSettings';
import Seo from '@/components/commons/Seo';
import { FaMapMarkerAlt, FaHome, FaExternalLinkAlt } from 'react-icons/fa';
import citiesData from "../../../../content/cities.json";
import { GridBackground } from "@/components/commons/GridBackground";
import ContactSection from "@/components/Home/ContactSection";
import { normalizeImage } from "@/lib/media";
import { extractTableData, getSpecValue } from '@/lib/extractTableData';
import { TechnicalSidebar } from '@/components/catalog/TechnicalSidebar';


interface CityPostProps {
    postData: PostData;
    seoSettings: any;
    city: { id: string, name: string };
    relatedPosts: PostSummary[];
}

const CityCatalogItem = ({ postData, seoSettings, city, relatedPosts }: CityPostProps) => {
    if (!postData || !city) {
        return <div className="min-h-screen flex items-center justify-center text-white bg-black">Carregando...</div>;
    }

    // Extract technical specs from markdown
    const { specs, contentWithoutTable } = extractTableData(postData.content);

    // Generate placeholder images (4 images for gallery)
    const galleryImages = [
        normalizeImage(postData.featuredImage, postData.title),
        normalizeImage(null, `${postData.title} em ${city.name} - Vista 2`),
        normalizeImage(null, `${postData.title} em ${city.name} - Vista 3`),
        normalizeImage(null, `${postData.title} em ${city.name} - Detalhes`),
    ];

    // Get link from specs if available (fallback) or frontmatter (primary)
    const linkSpec = getSpecValue(specs, 'Link') || getSpecValue(specs, 'Demo');
    const externalLink = postData.link || (linkSpec && !linkSpec.includes('N/A') && !linkSpec.includes('Sob') ? linkSpec : undefined);

    const bannerImage = galleryImages[0];

    // SEO Injection: "Item em City"
    const localTitle = `${postData.title} em ${city.name}`;
    const localDescription = `Encontre ${postData.title} de alta qualidade em ${city.name}. Soluções de ${postData.category} verificadas e disponíveis para ${city.name} e região.`;

    const seoData = {
        title: localTitle,
        description: localDescription,
        keywords: [...(postData.keywords || []), city.name, `em ${city.name}`, "Ribeirão Preto região"],
        author: postData.author,
        siteUrl: seoSettings.siteUrl,
        slug: `/cities/${city.id}/${postData.slug}`,
        articleUrl: `${seoSettings.siteUrl}/cities/${city.id}/${postData.slug}`,
        featuredImage: bannerImage || seoSettings.defaultImage,
        brandCardImage: seoSettings.brandCardImage,
        topology: 'post' as const,
        datePublished: postData.date,
        themeColor: seoSettings.themeColor,
        twitterHandle: seoSettings.twitterHandle,
        locale: seoSettings.locale,
    };

    return (
        <>
            <Seo data={seoData} />
            <div className="min-h-screen bg-[#f4ece4] text-[#1d2d44] font-sans relative catalog-page">
                {/* Background Grid */}
                <div className="fixed inset-0 z-0 pointer-events-none opacity-50">
                    <GridBackground inverted={false} />
                </div>

                <div className="relative z-10 flex flex-col min-h-screen">
                    {/* Navigation */}
                    <div className="sticky top-0 z-50 bg-[#f4ece4]/90 backdrop-blur-md border-b border-[#1d2d44]/10 px-6 py-4">
                        <div className="max-w-7xl mx-auto grid grid-cols-3 items-center">
                            {/* Left: Back */}
                            <div className="flex justify-start">
                                <Link href={`/cities/${city.id}`} className="inline-flex items-center gap-2 text-[#1d2d44] hover:text-[#D47E30] transition-colors font-medium text-sm">
                                    &larr; Voltar
                                </Link>
                            </div>

                            {/* Center: Home */}
                            <div className="flex justify-center">
                                <Link href="/" className="inline-flex items-center gap-2 text-[#1d2d44] hover:text-[#D47E30] transition-colors font-semibold uppercase tracking-widest text-xs">
                                    <FaHome size={16} />
                                    <span className="hidden md:inline">Home</span>
                                </Link>
                            </div>

                            {/* Right: Location + Link */}
                            <div className="flex justify-end items-center gap-4">
                                <div className="text-[#3b5068] text-xs font-semibold uppercase tracking-wider flex items-center gap-1">
                                    <FaMapMarkerAlt /> <span className="hidden md:inline">{city.name}</span>
                                </div>
                                {externalLink && (
                                    <a
                                        href={externalLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 text-[#D47E30] hover:underline transition-colors font-semibold text-xs uppercase tracking-wider"
                                    >
                                        <span className="hidden md:inline">Visitar</span>
                                        <FaExternalLinkAlt size={12} />
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Hero Header */}
                    <div className="pt-16 pb-12 px-6 bg-[#e6d8cc] border-b border-[#1d2d44]/10">
                        <div className="max-w-7xl mx-auto">
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#1d2d44]/15 bg-[#f4ece4] text-[#D47E30] font-semibold text-xs mb-4 uppercase tracking-widest shadow-sm">
                                <FaMapMarkerAlt />
                                Disponível em {city.name}
                            </div>
                            <h1 className="text-4xl md:text-5xl font-normal text-[#1d2d44] mb-4" style={{ fontFamily: 'Federo, serif' }}>
                                {postData.title}
                            </h1>
                            {postData.description && (
                                <p className="text-lg text-[#3b5068] max-w-3xl font-sans leading-relaxed">
                                    {postData.description}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Main Content with Sidebar */}
                    <div className="container mx-auto px-6 max-w-7xl py-16">
                        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12">
                            {/* Main Content */}
                            <CatalogContent specs={specs} contentWithoutTable={contentWithoutTable} />

                            {/* Sidebar */}
                            <TechnicalSidebar
                                specs={specs}
                                images={galleryImages}
                                title={`${postData.title} em ${city.name}`}
                                link={externalLink}
                                technologies={postData.technologies}
                                relatedPosts={relatedPosts}
                                category={postData.category}
                            />
                        </div>
                    </div>

                    {/* Contact Footer */}
                    <div className="relative z-10 w-full bg-black">
                        <ContactSection
                            contacts={[
                                { name: "LinkedIn", link: "https://www.linkedin.com/in/miltonbolonha/" },
                                { name: "GitHub", link: "https://github.com/miltonbolonha" },
                                { name: "Email", link: "contato@miltonbolonha.com.br", isMail: true },
                                { name: "Baixar Currículo", link: "/files/Curriculo 02072025.pdf", isDownload: true },
                            ]}
                        />
                    </div>
                </div>
            </div>
        </>
    );
};

export const getStaticPaths: GetStaticPaths = async () => {
    const posts = getSortedPostsData();
    const paths: any[] = [];

    // Generate Cartesian Product: Cities * Posts
    citiesData.forEach(city => {
        posts.forEach(post => {
            paths.push({
                params: {
                    city: city.id,
                    slug: post.slug
                }
            });
        });
    });

    return {
        paths,
        fallback: false,
    };
};

export const getStaticProps: GetStaticProps<CityPostProps> = async ({ params }) => {
    const postData = getPostData(params?.slug);
    if (!postData) return { notFound: true };
    const seoSettings = getSeoSettings();
    const city = citiesData.find(c => c.id === params?.city);
    if (!city) return { notFound: true };
    const allPosts = getSortedPostsData();

    const relatedPosts = allPosts
        .filter(p => p.category === postData.category && p.slug !== postData.slug && p.published)
        .slice(0, 3);

    return {
        props: {
            postData,
            seoSettings,
            city,
            relatedPosts
        },
    };
};

export default CityCatalogItem;
