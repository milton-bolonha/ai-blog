import { ReactNode } from 'react';
import { FloatingContactButton } from './FloatingContactButton';
import { GlobalClickFeedback } from '../ui/Animocon';

import { BoutiqueCursor } from './BoutiqueCursor';
import { useRouter } from 'next/router';

interface LayoutProps {
  children: ReactNode;
}

function SkipLink() {
  return (
    <a className="skip-content" href="#conteudo-principal" onClick={event => {
      const main = document.getElementById('conteudo-principal');
      if (!main) return;
      event.preventDefault();
      // Keep the current hash, which also controls the presentation slides.
      const target = main.querySelector<HTMLElement>('h1:not([inert] h1)') || main;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    }}>
      Pular para o conteúdo
    </a>
  );
}

export const Layout = ({ children }: LayoutProps) => {
  const { pathname } = useRouter();
  if (pathname.startsWith('/apps/')) return <><SkipLink /><main id="conteudo-principal" tabIndex={-1}>{children}</main></>;
  return (
    <div className="min-h-screen bg-white text-zinc-900 flex flex-col selection:bg-[#d4af37] selection:text-black">
      <SkipLink />
      <BoutiqueCursor />
      <main id="conteudo-principal" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <FloatingContactButton />
      <GlobalClickFeedback />
      <style>{`
        body {
          background-color: #ffffff;
        }
      `}</style>
    </div>
  );
};
