import dynamic from "next/dynamic";
import { useState } from "react";

const SocialDialog = dynamic(() => import("./SocialDialog"), { ssr: false });

export default function SocialButton({ slug, story, slide = 0, onToggle }) {
  const [open, setOpen] = useState(false);
  function toggle(value) {
    setOpen(value);
    onToggle?.(value);
  }
  return <>
    <button type="button" className="share-art" aria-haspopup="dialog" onClick={() => toggle(true)}
      aria-label={story ? "Compartilhar imagens do story" : undefined} title="Baixar ou compartilhar imagens">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 15V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>
      </svg>
      {!story && "Imagens para redes"}
    </button>
    {open && <SocialDialog key={slug} slug={slug} data={story} slide={slide} close={() => toggle(false)} />}
  </>;
}
