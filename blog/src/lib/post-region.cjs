// ISO 3166-1 alfa-2. O Intl também nomeia regiões agregadas (ex. EU) que não são países.
const markets = Object.freeze(`AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ
BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ
DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR
GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY
HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP
KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY
MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ
NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY
QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ
TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ
VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(/\s+/));

function validRegion(language, market) {
  return markets.includes(market) && typeof language === "string" &&
    /^(pt|es|en)-[A-Z]{2}$/.test(language) && language.endsWith("-" + market);
}

function faqHeading(language) {
  return { en: "Frequently asked questions", es: "Preguntas frecuentes" }[language?.slice(0, 2)] || "Perguntas frequentes";
}

// Cada artigo conserva sua região mesmo quando o editor muda o país de pesquisa.
function postRegion({ adsLanguage, adsMarket } = {}, fallback = "pt-BR") {
  const regional = validRegion(adsLanguage, adsMarket);
  const language = regional ? adsLanguage : fallback;
  const region = { language, locale: language.replace("-", "_") };
  if (regional) {
    const name = new Intl.DisplayNames(language, { type: "region" }).of(adsMarket);
    region.audience = {
      "@type": "Audience",
      geographicArea: { "@type": "Country", name, identifier: adsMarket },
    };
  }
  return region;
}

module.exports = { markets, validRegion, postRegion, faqHeading };
