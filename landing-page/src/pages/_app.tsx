import React from "react";
import Head from "next/head";
import { Layout } from "@/components/commons/Layout";
// import { SmoothScroll } from "@/components/commons/SmoothScroll";
import { ThemeProvider } from "@/components/commons/ThemeProvider";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { GoogleAnalytics } from "@/components/commons/GoogleAnalytics";
import { useRouter } from "next/router";
import { useEffect } from "react";
import * as gtag from "@/lib/gtag";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import dynamic from "next/dynamic";

// Preserve server rendering while keeping the optional account client out of the public entry.
const ClerkProvider = dynamic(() => import("@clerk/nextjs").then(mod => mod.ClerkProvider));

function App({ Component, pageProps }: AppProps) {
  const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const router = useRouter();

  useEffect(() => {
    const handleRouteChange = (url: string) => {
      gtag.pageview(url);
    };
    router.events.on("routeChangeComplete", handleRouteChange);
    return () => {
      router.events.off("routeChangeComplete", handleRouteChange);
    };
  }, [router.events]);

  const page = <>
    <Head>
      <meta key="og:locale" property="og:locale" content="pt_BR" />
      <meta key="og:type" property="og:type" content="website" />
      <meta key="og:site_name" property="og:site_name" content="Escola de Artes Gráficas e Design" />
      <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
    </Head>
    <Layout><Component {...pageProps} /></Layout>
  </>;

  // Se não há chave do Clerk, renderiza sem autenticação
  if (!PUBLISHABLE_KEY) {
    return (
      <LanguageProvider>
        <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
          {page}
        </ThemeProvider>
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider>
      <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
        <GoogleAnalytics />
        <ClerkProvider
          publishableKey={PUBLISHABLE_KEY}
          initialState={pageProps.initialState}
          appearance={{
            baseTheme: undefined,
            variables: {
              colorPrimary: "#3b82f6",
              colorBackground: "#ffffff",
              colorInputBackground: "#ffffff",
              colorInputText: "#000000",
            },
            elements: {
              modalContent: {
                boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
                borderRadius: "0.75rem",
              },
              modalBackdrop: {
                backgroundColor: "rgba(0, 0, 0, 0.5)",
              },
            },
          }}
        >
          {page}
        </ClerkProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
