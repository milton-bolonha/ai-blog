import { createContext, useState, useContext } from "react";
import { useSearchParams } from "next/navigation";
import general from "@/content/settings/general.json";
import { isPostCampaign } from "../lib/post-campaign.cjs";

const CampaignContext = createContext({ campaignMode: false });

export const useCampaignContext = () => useContext(CampaignContext);

export const CampaignProvider = ({ children }) => {
  const [expanded, setExpanded] = useState(false);
  const refs = useSearchParams()?.getAll("ref");
  const campaignMode = !expanded && isPostCampaign(refs, general.campaignRefs);

  return (
    <CampaignContext.Provider value={{ campaignMode, expand: () => setExpanded(true) }}>
      {children}
    </CampaignContext.Provider>
  );
};
