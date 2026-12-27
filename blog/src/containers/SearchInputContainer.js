import React from "react";
import SearchInput from "../components/SearchInput";
const { siteUrl } = require("../lib/blog-settings.cjs");
const custom = require("../../../content/settings/custom.json");

const SearchInputContainer = () => {
  const { hostname, pathname } = new URL(siteUrl);
  const cleansiteUrl = hostname.replace(/^www\./, "") + pathname;
  return (
    <SearchInput siteUrl={cleansiteUrl} subDomain={custom.rampSubdomain} />
  );
};
export default SearchInputContainer;
