import { getAdUnitSettings, getMeasurementId, isPublisherId } from "./adsense.cjs";

export const adUnitSettings = getAdUnitSettings(
  process.env.PUBLIC_GOOGLE_ADS_CLIENT, process.env.PUBLIC_GOOGLE_ADS_SLOT
);

const googleIntegration = {
  gaID: getMeasurementId(process.env.PUBLIC_GOOGLE_ANALYTICS_ID),
  adsAccount: isPublisherId(process.env.PUBLIC_GOOGLE_ADS_ACCOUNT) ? process.env.PUBLIC_GOOGLE_ADS_ACCOUNT : null,
};

export function trackBlogClick(id) {
  if (googleIntegration.gaID) window.gtag?.("event", id);
}
export default googleIntegration;
