import { useState } from "react";
import {
  EmailIcon, FacebookIcon, FacebookShareButton, LinkedinIcon, LinkedinShareButton,
  PinterestIcon, PinterestShareButton, TwitterIcon, TwitterShareButton,
} from "next-share";
import general from "@/content/settings/general.json";
import logos from "@/content/settings/logos.json";
import styles from "../styles/PostShare.module.scss";

function articleUrl(slug) {
  return new URL(encodeURIComponent(slug) + "/", general.siteUrl.replace(/\/+$/, "") + "/").href;
}

export function DesktopPostShare({ title, slug, image }) {
  if (!slug) return null;
  const url = articleUrl(slug);
  const media = new URL(image || logos.cardLogo, url).href;
  const mail = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`;
  return (
    <div role="group" aria-label="Compartilhar artigo" className={styles.networks}>
      <FacebookShareButton url={url} quote={title} aria-label="Compartilhar no Facebook">
        <FacebookIcon size={32} round />
      </FacebookShareButton>
      <PinterestShareButton url={url} description={title} media={media} aria-label="Compartilhar no Pinterest">
        <PinterestIcon size={32} round />
      </PinterestShareButton>
      <TwitterShareButton url={url} title={title} aria-label="Compartilhar no X">
        <TwitterIcon size={32} round />
      </TwitterShareButton>
      <LinkedinShareButton url={url} title={title} aria-label="Compartilhar no LinkedIn">
        <LinkedinIcon size={32} round />
      </LinkedinShareButton>
      <a href={mail} aria-label="Compartilhar por e-mail"><EmailIcon size={32} round /></a>
    </div>
  );
}

export function MobilePostShare({ title, slug }) {
  const [status, setStatus] = useState("");
  if (!slug) return null;
  const url = articleUrl(slug);

  async function share() {
    setStatus("");
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setStatus("copied");
        return;
      } catch {
        // The browser may deny clipboard access even after a user gesture.
      }
    }
    setStatus("manual");
  }

  return (
    <div className={styles.mobile}>
      <button type="button" onClick={share}>Compartilhar artigo</button>
      <div role="status">
        {status === "copied" && "Link copiado."}
        {status === "manual" && (
          <label>Selecione e copie o link do artigo
            <input type="text" readOnly value={url} spellCheck={false} onFocus={event => event.currentTarget.select()} />
          </label>
        )}
      </div>
    </div>
  );
}
