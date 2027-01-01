import { getAdUnitSettings, isPublisherId } from "./adsense.cjs";
import { track } from "../../../content/measurement/events.cjs";

export const adUnitSettings = getAdUnitSettings(
  process.env.PUBLIC_GOOGLE_ADS_CLIENT, process.env.PUBLIC_GOOGLE_ADS_SLOT
);

const googleIntegration = {
  adsAccount: isPublisherId(process.env.PUBLIC_GOOGLE_ADS_ACCOUNT) ? process.env.PUBLIC_GOOGLE_ADS_ACCOUNT : null,
};

export function trackBlogClick() {
  track("cta_click", { placement: "blog_logo" });
}
export default googleIntegration;
