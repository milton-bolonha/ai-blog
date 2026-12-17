// A literal less-than sign can close a script element even inside a JSON string.
module.exports = function serializeJsonLd(value) {
  return (JSON.stringify(value) ?? "").replace(/</g, "\\u003c");
};
