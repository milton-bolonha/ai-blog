import Header from "@/components/Header";
import logos from "@/content/settings/logos.json";
import { useCampaignContext } from "../services/context";

// Preserve the tutorial fragment and the native focus return of the story dialog.
function skipToContent(event) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const main = document.getElementById("conteudo");
  if (!main) return;
  event.preventDefault();
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
}

export default function HeaderContainer({ pathname, gtagCounter }) {
  const { campaignMode } = useCampaignContext();
  const [logoW, logoH] = logos.mainLogoWH.split("x");
  return <>
    <a className="blog-skip" href="#conteudo" onClick={skipToContent}>Pular para o conteúdo</a>
    <Header pathname={pathname} gtagCounter={gtagCounter}
      campaignMode={campaignMode} logoW={logoW} logoH={logoH} />
  </>;
}
