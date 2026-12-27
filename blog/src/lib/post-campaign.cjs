// A referral from a search engine or newsletter is not an excerpt campaign by default.
function isPostCampaign(refs, allowed) {
  if (!Array.isArray(refs) || refs.length !== 1 || !Array.isArray(allowed)) return false;
  const [ref] = refs;
  return typeof ref === "string" && ref.trim() !== "" && ref.trim() === ref && allowed.includes(ref);
}

module.exports = { isPostCampaign };
