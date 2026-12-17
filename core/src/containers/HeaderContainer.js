import Header from "@/components/Header";
import logos from "@/content/settings/logos.json";
import { useCampaignContext } from "../services/context";

export default function HeaderContainer({ pathname, gtagCounter }) {
  const { campaignMode } = useCampaignContext();
  const [logoW, logoH] = logos.mainLogoWH.split("x");
  return <Header pathname={pathname} gtagCounter={gtagCounter}
    campaignMode={campaignMode} logoW={logoW} logoH={logoH} />;
}
