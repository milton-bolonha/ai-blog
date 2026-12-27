type AdSettings = {
  adsEnabled?: boolean;
  adsClientID?: string;
  adsSlot?: string;
  adsAccount?: string;
};

// The landing has a single optional ad unit. Only send validated public values.
export function getAdsenseConfig(settings?: AdSettings) {
  const { adsEnabled, adsAccount, adsClientID: client, adsSlot: slot } = settings ?? {};
  if (adsEnabled !== true || typeof client !== "string" || !/^ca-pub-\d{16}$/.test(client) ||
    client === "ca-pub-0000000000000000" || client === "ca-pub-1234567890123456" ||
    typeof slot !== "string" || !/^\d{10}$/.test(slot) || slot === "0000000000" ||
    (adsAccount && adsAccount !== client)) return { account: null, unit: null };
  return { account: client, unit: { client, slot } };
}
